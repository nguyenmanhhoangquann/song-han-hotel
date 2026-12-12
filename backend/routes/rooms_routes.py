import re
import uuid
from datetime import date
from flask import Blueprint, jsonify, request
from pymysql.err import IntegrityError

from auth import require_auth, require_role
from booking_utils import release_expired_holds
from db import execute, get_db, query_all, query_one

rooms_bp = Blueprint("rooms", __name__, url_prefix="/api/rooms")

ROOM_TYPES = ("standard", "superior", "deluxe", "suite", "family")
ROOM_STATUSES = ("available", "occupied", "maintenance", "inactive")
ROOM_NUMBER_RE = re.compile(r"^\d{3}$")
MIN_ROOM_PRICE = 100000
MAX_CAPACITY = 8


def _parse_amenities_list(raw) -> list[str]:
    if not raw:
        return []
    if isinstance(raw, list):
        return [str(item).strip() for item in raw if str(item).strip()]
    return [part.strip() for part in str(raw).split(",") if part.strip()]


def _parse_gallery_urls(raw) -> list[str]:
    if not raw:
        return []
    if isinstance(raw, list):
        items = [str(item).strip() for item in raw]
    else:
        items = [part.strip() for part in str(raw).replace(",", "\n").splitlines()]
    return [item for item in items if item][:5]


def _is_valid_media_url(url: str) -> bool:
    if not url:
        return True
    return url.startswith("http://") or url.startswith("https://") or url.startswith("/")


def serialize_room(row: dict) -> dict:
    amenities_list = _parse_amenities_list(row.get("amenities", ""))
    gallery_urls = _parse_gallery_urls(row.get("gallery_urls", ""))
    image_url = (row.get("image_url") or "").strip()
    if not image_url and gallery_urls:
        image_url = gallery_urls[0]
    return {
        "id": row["id"],
        "number": row["number"],
        "floor": int(row["floor"]),
        "type": row["type"],
        "capacity": int(row["capacity"]),
        "pricePerNight": int(row["price_per_night"]),
        "amenities": amenities_list,
        "description": row.get("description") or "",
        "imageUrl": image_url,
        "galleryUrls": gallery_urls,
        "status": row["status"],
    }


def _validate_room_payload(data: dict) -> tuple[dict | None, dict]:
    errors: dict[str, str] = {}
    number = str(data.get("number") or "").strip()
    room_type = str(data.get("type") or "").strip()
    status = str(data.get("status") or "available").strip()
    description = str(data.get("description") or "").strip()
    image_url = str(data.get("imageUrl") or data.get("image_url") or "").strip()
    amenities_list = _parse_amenities_list(data.get("amenities"))

    try:
        capacity = int(data.get("capacity"))
    except (TypeError, ValueError):
        capacity = -1

    try:
        price = int(data.get("pricePerNight"))
    except (TypeError, ValueError):
        price = -1

    if not ROOM_NUMBER_RE.match(number):
        errors["number"] = "Số phòng gồm 3 chữ số, ví dụ 305."
    if room_type not in ROOM_TYPES:
        errors["type"] = "Loại phòng không hợp lệ."
    if capacity < 1 or capacity > MAX_CAPACITY:
        errors["capacity"] = f"Sức chứa từ 1 đến {MAX_CAPACITY} khách."
    if price < MIN_ROOM_PRICE:
        errors["pricePerNight"] = f"Giá tối thiểu là {MIN_ROOM_PRICE} đ mỗi đêm."
    if status not in ROOM_STATUSES:
        errors["status"] = "Trạng thái phòng không hợp lệ."
    if len(image_url) > 500:
        errors["imageUrl"] = "Đường dẫn ảnh tối đa 500 ký tự."

    if errors:
        return None, errors

    return {
        "number": number,
        "floor": int(number[0]),
        "type": room_type,
        "capacity": capacity,
        "price_per_night": price,
        "amenities": ", ".join(amenities_list),
        "description": description,
        "image_url": image_url,
        "status": status,
    }, {}


@rooms_bp.get("")
@require_role("admin", "staff")
def list_rooms():
    q = (request.args.get("q") or "").strip().lower()
    status = (request.args.get("status") or "").strip()
    room_type = (request.args.get("type") or "").strip()
    check_in = (request.args.get("checkIn") or "").strip()
    check_out = (request.args.get("checkOut") or "").strip()

    clauses = []
    params: list = []

    if status and status != "all":
        if status not in ROOM_STATUSES:
            return jsonify({"error": "Trạng thái phòng không hợp lệ."}), 400
        clauses.append("r.status = %s")
        params.append(status)
    if room_type and room_type != "all":
        if room_type not in ROOM_TYPES:
            return jsonify({"error": "Loại phòng không hợp lệ."}), 400
        clauses.append("r.type = %s")
        params.append(room_type)
    if q:
        like = f"%{q}%"
        clauses.append("(LOWER(r.number) LIKE %s OR LOWER(r.type) LIKE %s OR LOWER(r.description) LIKE %s)")
        params.extend([like, like, like])

    if check_in and check_out:
        try:
            ci = date.fromisoformat(check_in)
            co = date.fromisoformat(check_out)
            if co <= ci:
                return jsonify({"error": "Ngày trả phòng phải sau ngày nhận phòng."}), 400
        except ValueError:
            return jsonify({"error": "Định dạng ngày không hợp lệ (YYYY-MM-DD)."}), 400

        conn = get_db()
        with conn.cursor() as cur:
            if release_expired_holds(cur):
                conn.commit()

        clauses.append("r.status NOT IN ('maintenance', 'inactive')")
        clauses.append(
            """
            NOT EXISTS (
              SELECT 1 FROM bookings b
              WHERE b.room_id = r.id
                AND b.status IN ('deposit_reported', 'confirmed', 'checked_in')
                AND b.check_in < %s
                AND b.check_out > %s
            )
            """
        )
        params.extend([co.isoformat(), ci.isoformat()])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    rows = query_all(
        f"""
        SELECT r.id, r.number, r.floor, r.type, r.capacity, r.price_per_night,
               r.amenities, r.description, r.image_url, r.gallery_urls, r.status
        FROM rooms r
        {where_sql}
        ORDER BY r.number ASC
        """,
        tuple(params),
    )
    return jsonify([serialize_room(row) for row in rows]), 200


@rooms_bp.post("")
@require_role("admin")
def create_room():
    data = request.get_json(silent=True) or {}
    cleaned, errors = _validate_room_payload(data)
    if errors or cleaned is None:
        first_msg = next(iter(errors.values()), "Dữ liệu phòng không hợp lệ.")
        return jsonify({"error": first_msg, "errors": errors}), 400

    existing = query_one("SELECT id FROM rooms WHERE number = %s", (cleaned["number"],))
    if existing:
        return jsonify({"error": "Số phòng này đã tồn tại.", "errors": {"number": "Số phòng này đã tồn tại."}}), 409

    room_id = f"room-{cleaned['number']}"
    if query_one("SELECT id FROM rooms WHERE id = %s", (room_id,)):
        room_id = f"room-{uuid.uuid4().hex[:8]}"

    try:
        execute(
            """
            INSERT INTO rooms (
              id, number, floor, type, capacity, price_per_night,
              amenities, description, image_url, gallery_urls, status
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                room_id,
                cleaned["number"],
                cleaned["floor"],
                cleaned["type"],
                cleaned["capacity"],
                cleaned["price_per_night"],
                cleaned["amenities"],
                cleaned["description"],
                cleaned["image_url"],
                "\n".join(_parse_gallery_urls(data.get("galleryUrls"))),
                cleaned["status"],
            ),
        )
    except IntegrityError:
        return jsonify({"error": "Số phòng này đã tồn tại."}), 409

    created = query_one("SELECT * FROM rooms WHERE id = %s", (room_id,))
    return jsonify(serialize_room(created)), 201


@rooms_bp.put("/<room_id>")
@require_role("admin")
def update_room(room_id: str):
    existing = query_one("SELECT * FROM rooms WHERE id = %s", (room_id,))
    if not existing:
        return jsonify({"error": "Không tìm thấy phòng."}), 404

    data = request.get_json(silent=True) or {}
    cleaned, errors = _validate_room_payload(data)
    if errors or cleaned is None:
        first_msg = next(iter(errors.values()), "Dữ liệu phòng không hợp lệ.")
        return jsonify({"error": first_msg, "errors": errors}), 400

    dup = query_one("SELECT id FROM rooms WHERE number = %s AND id <> %s", (cleaned["number"], room_id))
    if dup:
        return jsonify({"error": "Số phòng này đã tồn tại.", "errors": {"number": "Số phòng này đã tồn tại."}}), 409

    gallery_urls_str = (
        "\n".join(_parse_gallery_urls(data.get("galleryUrls")))
        if "galleryUrls" in data
        else (existing.get("gallery_urls") or "")
    )
    execute(
        """
        UPDATE rooms
        SET number = %s, floor = %s, type = %s, capacity = %s, price_per_night = %s,
            amenities = %s, description = %s, image_url = %s, gallery_urls = %s, status = %s
        WHERE id = %s
        """,
        (
            cleaned["number"],
            cleaned["floor"],
            cleaned["type"],
            cleaned["capacity"],
            cleaned["price_per_night"],
            cleaned["amenities"],
            cleaned["description"],
            cleaned["image_url"],
            gallery_urls_str,
            cleaned["status"],
            room_id,
        ),
    )
    updated = query_one("SELECT * FROM rooms WHERE id = %s", (room_id,))
    return jsonify(serialize_room(updated)), 200


@rooms_bp.patch("/<room_id>/images")
@require_role("admin", "staff")
def update_room_images(room_id: str):
    """Admin and receptionist can update a room's cover photo, gallery (up to 5 photos), and public description."""
    existing = query_one("SELECT * FROM rooms WHERE id = %s", (room_id,))
    if not existing:
        return jsonify({"error": "Không tìm thấy phòng."}), 404

    data = request.get_json(silent=True) or {}
    gallery_urls = _parse_gallery_urls(data.get("galleryUrls"))
    image_url = str(data.get("imageUrl") or "").strip()

    if not image_url and gallery_urls:
        image_url = gallery_urls[0]

    for url in ([image_url] if image_url else []) + gallery_urls:
        if len(url) > 500:
            return jsonify({"error": "Đường dẫn ảnh tối đa 500 ký tự."}), 400
        if not _is_valid_media_url(url):
            return jsonify({"error": "Đường dẫn ảnh phải bắt đầu bằng http://, https:// hoặc /."}), 400

    description = (
        str(data.get("description") or "").strip()
        if "description" in data
        else (existing.get("description") or "")
    )
    if len(description) > 1000:
        return jsonify({"error": "Mô tả / ghi chú phòng tối đa 1000 ký tự."}), 400

    execute(
        "UPDATE rooms SET image_url = %s, gallery_urls = %s, description = %s WHERE id = %s",
        (image_url, "\n".join(gallery_urls), description, room_id),
    )
    updated = query_one("SELECT * FROM rooms WHERE id = %s", (room_id,))
    return jsonify(serialize_room(updated)), 200


@rooms_bp.patch("/<room_id>/deactivate")
@require_role("admin")
def deactivate_room(room_id: str):
    """Hide / stop selling a room without deleting historical booking data."""
    existing = query_one("SELECT * FROM rooms WHERE id = %s", (room_id,))
    if not existing:
        return jsonify({"error": "Không tìm thấy phòng."}), 404
    if existing["status"] == "occupied":
        return jsonify({"error": "Phòng hiện đang có khách ở, không thể ngừng kinh doanh."}), 409

    execute("UPDATE rooms SET status = 'inactive' WHERE id = %s", (room_id,))
    updated = query_one("SELECT * FROM rooms WHERE id = %s", (room_id,))
    return jsonify(serialize_room(updated)), 200


@rooms_bp.delete("/<room_id>")
@require_role("admin")
def delete_room(room_id: str):
    existing = query_one("SELECT id FROM rooms WHERE id = %s", (room_id,))
    if not existing:
        return jsonify({"error": "Không tìm thấy phòng."}), 404

    has_booking = query_one("SELECT id FROM bookings WHERE room_id = %s LIMIT 1", (room_id,))
    if has_booking:
        return (
            jsonify(
                {
                    "error": (
                        "Không thể xóa phòng đã có lịch sử đặt phòng. "
                        "Vui lòng dùng chức năng ẩn/ngừng kinh doanh (status = 'inactive')."
                    )
                }
            ),
            409,
        )

    execute("DELETE FROM rooms WHERE id = %s", (room_id,))
    return jsonify({"ok": True}), 200
