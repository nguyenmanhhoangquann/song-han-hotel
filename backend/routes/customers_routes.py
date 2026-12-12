import re
import uuid
from flask import Blueprint, jsonify, request
from pymysql.err import IntegrityError

from auth import require_role
from db import execute, query_all, query_one

customers_bp = Blueprint("customers", __name__, url_prefix="/api/customers")

PHONE_RE = re.compile(r"^(0|\+84)\d{9}$")
ID_NUMBER_RE = re.compile(r"^[A-Za-z0-9]{9,12}$")
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def serialize_customer(row: dict) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "phone": row["phone"],
        "idNumber": row["id_number"],
        "email": row["email"] or "",
    }


def _validate_customer_payload(data: dict) -> tuple[dict | None, dict]:
    errors: dict[str, str] = {}
    name = str(data.get("name") or "").strip()
    phone = re.sub(r"\s+", "", str(data.get("phone") or ""))
    id_number = str(data.get("idNumber") or "").strip().upper()
    email = str(data.get("email") or "").strip()

    if len(name) < 2:
        errors["name"] = "Vui lòng nhập họ và tên (ít nhất 2 ký tự)."
    if not PHONE_RE.match(phone):
        errors["phone"] = "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0 hoặc +84."
    if not ID_NUMBER_RE.match(id_number):
        errors["idNumber"] = "CCCD gồm 9 hoặc 12 số, hoặc số hộ chiếu 9 đến 12 ký tự."
    if email and not EMAIL_RE.match(email):
        errors["email"] = "Email không đúng định dạng."

    if errors:
        return None, errors

    return {
        "name": name,
        "phone": phone,
        "id_number": id_number,
        "email": email,
    }, {}


@customers_bp.get("")
@require_role("admin", "staff")
def list_customers():
    q = (request.args.get("q") or "").strip().lower()
    if q:
        like = f"%{q}%"
        rows = query_all(
            """
            SELECT id, name, phone, id_number, email
            FROM customers
            WHERE LOWER(name) LIKE %s
               OR LOWER(phone) LIKE %s
               OR LOWER(id_number) LIKE %s
               OR LOWER(email) LIKE %s
            ORDER BY created_at ASC, id ASC
            """,
            (like, like, like, like),
        )
    else:
        rows = query_all(
            "SELECT id, name, phone, id_number, email FROM customers ORDER BY created_at ASC, id ASC"
        )
    return jsonify([serialize_customer(row) for row in rows]), 200


@customers_bp.post("")
@require_role("admin", "staff")
def create_customer():
    data = request.get_json(silent=True) or {}
    cleaned, errors = _validate_customer_payload(data)
    if errors or cleaned is None:
        first_msg = next(iter(errors.values()), "Dữ liệu khách hàng không hợp lệ.")
        return jsonify({"error": first_msg, "errors": errors}), 400

    dup = query_one("SELECT id FROM customers WHERE phone = %s", (cleaned["phone"],))
    if dup:
        msg = "Số điện thoại này đã có trong danh sách khách hàng."
        return jsonify({"error": msg, "errors": {"phone": msg}}), 409

    customer_id = f"cus-{uuid.uuid4().hex[:8]}"
    try:
        execute(
            """
            INSERT INTO customers (id, name, phone, id_number, email)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (
                customer_id,
                cleaned["name"],
                cleaned["phone"],
                cleaned["id_number"],
                cleaned["email"],
            ),
        )
    except IntegrityError:
        return jsonify({"error": "Số điện thoại này đã có trong danh sách khách hàng."}), 409

    created = query_one("SELECT id, name, phone, id_number, email FROM customers WHERE id = %s", (customer_id,))
    return jsonify(serialize_customer(created)), 201


@customers_bp.put("/<customer_id>")
@require_role("admin", "staff")
def update_customer(customer_id: str):
    existing = query_one("SELECT id FROM customers WHERE id = %s", (customer_id,))
    if not existing:
        return jsonify({"error": "Không tìm thấy khách hàng."}), 404

    data = request.get_json(silent=True) or {}
    cleaned, errors = _validate_customer_payload(data)
    if errors or cleaned is None:
        first_msg = next(iter(errors.values()), "Dữ liệu khách hàng không hợp lệ.")
        return jsonify({"error": first_msg, "errors": errors}), 400

    dup = query_one("SELECT id FROM customers WHERE phone = %s AND id <> %s", (cleaned["phone"], customer_id))
    if dup:
        msg = "Số điện thoại này đã có trong danh sách khách hàng."
        return jsonify({"error": msg, "errors": {"phone": msg}}), 409

    execute(
        """
        UPDATE customers
        SET name = %s, phone = %s, id_number = %s, email = %s
        WHERE id = %s
        """,
        (
            cleaned["name"],
            cleaned["phone"],
            cleaned["id_number"],
            cleaned["email"],
            customer_id,
        ),
    )
    updated = query_one("SELECT id, name, phone, id_number, email FROM customers WHERE id = %s", (customer_id,))
    return jsonify(serialize_customer(updated)), 200


@customers_bp.delete("/<customer_id>")
@require_role("admin", "staff")
def delete_customer(customer_id: str):
    existing = query_one("SELECT id FROM customers WHERE id = %s", (customer_id,))
    if not existing:
        return jsonify({"error": "Không tìm thấy khách hàng."}), 404

    has_booking = query_one("SELECT id FROM bookings WHERE customer_id = %s LIMIT 1", (customer_id,))
    if has_booking:
        return jsonify({"error": "Không thể xóa khách hàng đã có đặt phòng."}), 409

    execute("DELETE FROM customers WHERE id = %s", (customer_id,))
    return jsonify({"ok": True}), 200


@customers_bp.post("/bulk-delete")
@require_role("admin", "staff")
def bulk_delete_customers():
    """Delete multiple customers at once, skipping any customer with existing bookings."""
    data = request.get_json(silent=True) or {}
    raw_ids = data.get("ids")
    if not isinstance(raw_ids, list) or len(raw_ids) == 0:
        return jsonify({"error": "Vui lòng chọn ít nhất một khách hàng để xóa."}), 400

    ids = [str(item).strip() for item in raw_ids if str(item).strip()]
    if not ids:
        return jsonify({"error": "Danh sách khách hàng cần xóa không hợp lệ."}), 400

    deleted_ids: list[str] = []
    skipped_with_bookings: list[str] = []

    for cid in ids:
        existing = query_one("SELECT id, name FROM customers WHERE id = %s", (cid,))
        if not existing:
            continue
        has_booking = query_one("SELECT id FROM bookings WHERE customer_id = %s LIMIT 1", (cid,))
        if has_booking:
            skipped_with_bookings.append(existing["name"])
            continue
        execute("DELETE FROM customers WHERE id = %s", (cid,))
        deleted_ids.append(cid)

    return jsonify({"deletedIds": deleted_ids, "skippedWithBookings": skipped_with_bookings}), 200
