from pathlib import Path
import uuid
from flask import Blueprint, g, jsonify, request

from auth import require_auth, require_role
from booking_utils import get_payment_settings_row, iso_datetime
from db import execute, query_one

settings_bp = Blueprint("settings", __name__, url_prefix="/api/settings")

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
UPLOADS_DIR = PROJECT_ROOT / "public" / "uploads"
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def _is_valid_media_url(url: str) -> bool:
    if not url:
        return True
    return url.startswith("http://") or url.startswith("https://") or url.startswith("/")


def _serialize_site_settings(row: dict | None) -> dict:
    row = row or {}
    return {
        "heroImageUrl": (row.get("hero_image_url") or "").strip(),
        "updatedAt": iso_datetime(row.get("updated_at")),
    }


def _get_site_settings_row() -> dict | None:
    return query_one("SELECT * FROM site_settings WHERE id = 1")


@settings_bp.get("/site")
@require_role("admin", "staff")
def get_site_settings():
    return jsonify(_serialize_site_settings(_get_site_settings_row())), 200


@settings_bp.put("/site")
@require_role("admin", "staff")
def update_site_settings():
    """Admin and receptionist can update homepage Hero cover photo."""
    data = request.get_json(silent=True) or {}
    hero_image_url = str(data.get("heroImageUrl") or "").strip()

    if len(hero_image_url) > 500:
        return jsonify({"error": "Đường dẫn ảnh bìa tối đa 500 ký tự."}), 400
    if not _is_valid_media_url(hero_image_url):
        return jsonify({"error": "Đường dẫn ảnh bìa phải bắt đầu bằng http://, https:// hoặc /."}), 400

    execute(
        """
        INSERT INTO site_settings (id, hero_image_url, updated_by, updated_at)
        VALUES (1, %s, %s, NOW())
        ON DUPLICATE KEY UPDATE
          hero_image_url = VALUES(hero_image_url),
          updated_by = VALUES(updated_by),
          updated_at = NOW()
        """,
        (hero_image_url, g.current_user["id"]),
    )
    return jsonify(_serialize_site_settings(_get_site_settings_row())), 200


@settings_bp.post("/upload-image")
@require_role("admin", "staff")
def upload_image():
    """Upload a cover or room photo from computer and return its immediate /api/uploads/<file> URL."""
    file = request.files.get("file")
    if not file or not file.filename:
        return jsonify({"error": "Vui lòng chọn tệp ảnh để tải lên."}), 400

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        return jsonify({"error": "Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WebP."}), 400

    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    target_path = UPLOADS_DIR / filename
    file.save(target_path)

    return jsonify({"url": f"/api/uploads/{filename}"}), 201


def _serialize_payment_settings(row: dict | None) -> dict:
    row = row or {}
    bank_name = (row.get("bank_name") or "").strip()
    account_number = (row.get("account_number") or "").strip()
    account_name = (row.get("account_name") or "").strip()
    qr_image_url = (row.get("qr_image_url") or "").strip()
    configured = bool(qr_image_url or (bank_name and account_number))
    return {
        "configured": configured,
        "bankName": bank_name,
        "accountNumber": account_number,
        "accountName": account_name,
        "qrImageUrl": qr_image_url,
        "updatedAt": iso_datetime(row.get("updated_at")),
    }


@settings_bp.get("/payment")
@require_role("admin", "staff")
def get_payment_settings():
    return jsonify(_serialize_payment_settings(get_payment_settings_row())), 200


@settings_bp.put("/payment")
@require_role("admin")
def update_payment_settings():
    """Admin configures bank transfer info & real QR image URL (never bank logins or card data)."""
    data = request.get_json(silent=True) or {}
    bank_name = str(data.get("bankName") or "").strip()
    account_number = str(data.get("accountNumber") or "").strip()
    account_name = str(data.get("accountName") or "").strip()
    qr_image_url = str(data.get("qrImageUrl") or "").strip()

    errors: dict[str, str] = {}
    if len(bank_name) > 120:
        errors["bankName"] = "Tên ngân hàng tối đa 120 ký tự."
    if len(account_number) > 60:
        errors["accountNumber"] = "Số tài khoản tối đa 60 ký tự."
    if len(account_name) > 120:
        errors["accountName"] = "Tên chủ tài khoản tối đa 120 ký tự."
    if len(qr_image_url) > 500:
        errors["qrImageUrl"] = "Đường dẫn ảnh QR tối đa 500 ký tự."
    if qr_image_url and not (
        qr_image_url.startswith("http://")
        or qr_image_url.startswith("https://")
        or qr_image_url.startswith("/")
    ):
        errors["qrImageUrl"] = "Đường dẫn ảnh QR phải bắt đầu bằng http://, https:// hoặc /."

    if errors:
        first_msg = next(iter(errors.values()))
        return jsonify({"error": first_msg, "errors": errors}), 400

    execute(
        """
        INSERT INTO payment_settings (id, bank_name, account_number, account_name, qr_image_url, updated_by, updated_at)
        VALUES (1, %s, %s, %s, %s, %s, NOW())
        ON DUPLICATE KEY UPDATE
          bank_name = VALUES(bank_name),
          account_number = VALUES(account_number),
          account_name = VALUES(account_name),
          qr_image_url = VALUES(qr_image_url),
          updated_by = VALUES(updated_by),
          updated_at = NOW()
        """,
        (bank_name, account_number, account_name, qr_image_url, g.current_user["id"]),
    )
    return jsonify(_serialize_payment_settings(get_payment_settings_row())), 200
