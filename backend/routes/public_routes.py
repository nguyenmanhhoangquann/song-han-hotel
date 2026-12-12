import re
import uuid
from datetime import date
from flask import Blueprint, current_app, g, jsonify, request
from pymysql.err import IntegrityError

from anti_spam import enforce_public_rate_limit, get_client_ip
from auth import create_token, hash_password, require_auth, serialize_user
from booking_utils import (
    build_payment_info,
    compute_hold_expires_at,
    find_overlapping_booking,
    generate_booking_code,
    iso_date,
    iso_datetime,
    record_status_history,
    release_expired_holds,
)
from db import get_db, query_all, query_one
from routes.rooms_routes import ROOM_TYPES, serialize_room

public_bp = Blueprint("public", __name__, url_prefix="/api/public")

PHONE_RE = re.compile(r"^0\d{9,10}$")
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
USERNAME_RE = re.compile(r"^[a-z0-9._-]{3,60}$")


@public_bp.post("/register")
def register_customer():
    """Public customer registration endpoint required before online booking."""
    allowed, retry_after = enforce_public_rate_limit("public_register")
    if not allowed:
        resp = jsonify(
            {
                "error": f"Bạn thao tác quá nhanh. Vui lòng thử lại sau {retry_after} giây."
            }
        )
        resp.status_code = 429
        resp.headers["Retry-After"] = str(retry_after)
        return resp

    data = request.get_json(silent=True) or {}
    name = str(data.get("name") or "").strip()
    phone = re.sub(r"\s+", "", str(data.get("phone") or ""))
    email = str(data.get("email") or "").strip()
    username = str(data.get("username") or "").strip().lower()
    password = str(data.get("password") or "")

    errors: dict[str, str] = {}
    if len(name) < 2:
        errors["name"] = "Vui lòng nhập họ tên (tối thiểu 2 ký tự)."
    if not PHONE_RE.match(phone):
        errors["phone"] = "Số điện thoại Việt Nam bắt đầu bằng 0 và gồm 10–11 chữ số."
    if email and not EMAIL_RE.match(email):
        errors["email"] = "Địa chỉ email không đúng định dạng."
    if not USERNAME_RE.match(username):
        errors["username"] = "Tên đăng nhập gồm 3–60 ký tự chữ thường, số, dấu chấm hoặc gạch dưới."
    if len(password) < 5:
        errors["password"] = "Mật khẩu phải có ít nhất 5 ký tự."

    if errors:
        return jsonify({"error": next(iter(errors.values())), "errors": errors}), 400

    existing = query_one("SELECT id FROM users WHERE username = %s", (username,))
    if existing:
        return jsonify({"error": "Tên đăng nhập này đã tồn tại.", "errors": {"username": "Tên đăng nhập này đã tồn tại."}}), 409

    user_id = f"cus-u-{uuid.uuid4().hex[:8]}"
    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO users (id, name, username, password_hash, phone, email, role, active)
                VALUES (%s, %s, %s, %s, %s, %s, 'customer', 1)
                """,
                (user_id, name, username, hash_password(password), phone, email),
            )
            cur.execute("SELECT id FROM customers WHERE phone = %s FOR UPDATE", (phone,))
            if not cur.fetchone():
                cur.execute(
                    """
                    INSERT INTO customers (id, name, phone, id_number, email)
                    VALUES (%s, %s, %s, '', %s)
                    """,
                    (f"cus-{uuid.uuid4().hex[:8]}", name, phone, email),
                )
        conn.commit()
    except IntegrityError:
        conn.rollback()
        return jsonify({"error": "Tên đăng nhập đã tồn tại."}), 409
    except Exception:
        conn.rollback()
        raise

    created = query_one("SELECT id, name, username, phone, email, role, active FROM users WHERE id = %s", (user_id,))
    token = create_token(user_id, remember_me=True)
    return jsonify({"token": token, "user": serialize_user(created)}), 201


def _parse_iso_date(raw: str | None) -> date | None:
    if not raw:
        return None
    try:
        return date.fromisoformat(str(raw).strip())
    except ValueError:
        return None


@public_bp.get("/site-settings")
def get_public_site_settings():
    """Public site settings (homepage cover image URL)."""
    row = query_one("SELECT hero_image_url FROM site_settings WHERE id = 1")
    return jsonify({"heroImageUrl": (row.get("hero_image_url") or "").strip() if row else ""}), 200


@public_bp.get("/rooms")
def list_public_rooms():
    """Public room catalog for website visitors (no login required)."""
    q = (request.args.get("q") or "").strip().lower()
    room_type = (request.args.get("type") or "").strip().lower()
    check_in = (request.args.get("checkIn") or "").strip()
    check_out = (request.args.get("checkOut") or "").strip()
    guests_raw = (request.args.get("guests") or "").strip()

    clauses = ["r.status <> 'inactive'"]
    params: list = []

    if room_type and room_type != "all":
        if room_type not in ROOM_TYPES:
            return jsonify({"error": "Loại phòng không hợp lệ."}), 400
        clauses.append("r.type = %s")
        params.append(room_type)

    if guests_raw:
        try:
            guests = int(guests_raw)
            if guests < 1:
                raise ValueError()
        except ValueError:
            return jsonify({"error": "Số khách phải là số nguyên dương."}), 400
        clauses.append("r.capacity >= %s")
        params.append(guests)

    if q:
        like = f"%{q}%"
        clauses.append("(LOWER(r.number) LIKE %s OR LOWER(r.type) LIKE %s OR LOWER(r.description) LIKE %s)")
        params.extend([like, like, like])

    if check_in and check_out:
        ci = _parse_iso_date(check_in)
        co = _parse_iso_date(check_out)
        if not ci or not co:
            return jsonify({"error": "Định dạng ngày không hợp lệ (YYYY-MM-DD)."}), 400
        if co <= ci:
            return jsonify({"error": "Ngày trả phòng phải sau ngày nhận phòng."}), 400

        conn = get_db()
        with conn.cursor() as cur:
            if release_expired_holds(cur):
                conn.commit()

        clauses.append("r.status <> 'maintenance'")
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

    where_sql = f"WHERE {' AND '.join(clauses)}"
    rows = query_all(
        f"""
        SELECT r.id, r.number, r.floor, r.type, r.capacity, r.price_per_night,
               r.amenities, r.description, r.image_url, r.gallery_urls, r.status
        FROM rooms r
        {where_sql}
        ORDER BY r.price_per_night ASC, r.number ASC
        """,
        tuple(params),
    )
    return jsonify([serialize_room(row) for row in rows]), 200


def _serialize_public_booking_response(booking: dict) -> dict:
    ci = booking["check_in"] if isinstance(booking["check_in"], date) else date.fromisoformat(str(booking["check_in"]))
    co = booking["check_out"] if isinstance(booking["check_out"], date) else date.fromisoformat(str(booking["check_out"]))
    nights = max(1, (co - ci).days)
    payment_info = build_payment_info(booking["code"], booking["deposit_amount"], booking["hold_expires_at"])
    return {
        "booking": {
            "id": booking["id"],
            "code": booking["code"],
            "customerId": booking["customer_id"],
            "roomId": booking["room_id"],
            "guests": int(booking["guests"]),
            "checkIn": iso_date(booking["check_in"]),
            "checkOut": iso_date(booking["check_out"]),
            "nights": nights,
            "pricePerNight": int(booking["price_per_night"]),
            "totalPrice": int(booking["total_price"]),
            "depositAmount": int(booking["deposit_amount"]),
            "paidAmount": int(booking["paid_amount"]),
            "remainingAmount": max(0, int(booking["total_price"]) - int(booking["paid_amount"])),
            "status": booking["status"],
            "holdExpiresAt": iso_datetime(booking["hold_expires_at"]),
            "depositReportedAt": iso_datetime(booking.get("deposit_reported_at")),
            "notes": booking["notes"] or "",
            "createdAt": iso_date(booking["created_at"]),
        },
        "paymentInfo": payment_info,
    }


@public_bp.post("/bookings")
@require_auth
def create_public_booking():
    """Online guest booking endpoint (requires registered/logged-in account).

    Calculates nights, total price, and 50% deposit exclusively on the server.
    Protected by IP rate limiting, per-phone/email pending quota, and idempotency key.
    """
    data = request.get_json(silent=True) or {}
    request_id = (
        str(request.headers.get("Idempotency-Key") or data.get("requestId") or "").strip()[:64]
        or None
    )

    # Idempotency check: retry with the same requestId returns the existing booking without duplicating
    if request_id:
        existing_req = query_one("SELECT * FROM bookings WHERE request_id = %s", (request_id,))
        if existing_req:
            return jsonify(_serialize_public_booking_response(existing_req)), 200

    allowed, retry_after = enforce_public_rate_limit("public_booking_create")
    if not allowed:
        resp = jsonify(
            {
                "error": f"Bạn đã gửi quá nhiều yêu cầu đặt phòng trong thời gian ngắn. Vui lòng thử lại sau {retry_after} giây."
            }
        )
        resp.status_code = 429
        resp.headers["Retry-After"] = str(retry_after)
        return resp

    guest_name = str(data.get("guestName") or data.get("name") or g.current_user.get("name") or "").strip()
    phone = re.sub(r"\s+", "", str(data.get("phone") or g.current_user.get("phone") or ""))
    id_number = str(data.get("idNumber") or "").strip()
    email = str(data.get("email") or g.current_user.get("email") or "").strip()
    room_id = str(data.get("roomId") or "").strip()
    check_in_raw = str(data.get("checkIn") or "").strip()
    check_out_raw = str(data.get("checkOut") or "").strip()
    notes = str(data.get("notes") or "").strip()[:500]

    errors: dict[str, str] = {}
    if len(guest_name) < 2:
        errors["guestName"] = "Vui lòng nhập họ tên khách hàng (tối thiểu 2 ký tự)."
    if not PHONE_RE.match(phone):
        errors["phone"] = "Số điện thoại Việt Nam bắt đầu bằng 0 và gồm 10–11 chữ số."
    if email and not EMAIL_RE.match(email):
        errors["email"] = "Địa chỉ email không đúng định dạng."
    if not room_id:
        errors["roomId"] = "Vui lòng chọn phòng muốn đặt."

    try:
        guests = int(data.get("guests", 1))
    except (TypeError, ValueError):
        guests = 0
    if guests < 1:
        errors["guests"] = "Số khách phải từ 1 trở lên."

    check_in = _parse_iso_date(check_in_raw)
    check_out = _parse_iso_date(check_out_raw)
    today = date.today()
    if not check_in or not check_out:
        errors["dates"] = "Vui lòng chọn ngày nhận và trả phòng hợp lệ (YYYY-MM-DD)."
    else:
        if check_in < today:
            errors["checkIn"] = "Ngày nhận phòng không được trước hôm nay."
        if check_out <= check_in:
            errors["checkOut"] = "Ngày trả phòng phải sau ngày nhận phòng."

    if errors:
        first_msg = next(iter(errors.values()))
        return jsonify({"error": first_msg, "errors": errors}), 400

    conn = get_db()
    try:
        with conn.cursor() as cur:
            # Release expired pending holds before checking quotas and availability
            release_expired_holds(cur)

            # Enforce per-phone / per-email active pending booking quota
            max_pending = max(1, int(current_app.config.get("MAX_PENDING_BOOKINGS_PER_PHONE", 2)))
            if email:
                cur.execute(
                    """
                    SELECT COUNT(*) AS cnt
                    FROM bookings b
                    JOIN customers c ON c.id = b.customer_id
                    WHERE b.status IN ('pending', 'deposit_reported')
                      AND (c.phone = %s OR (c.email <> '' AND LOWER(c.email) = LOWER(%s)))
                    """,
                    (phone, email),
                )
            else:
                cur.execute(
                    """
                    SELECT COUNT(*) AS cnt
                    FROM bookings b
                    JOIN customers c ON c.id = b.customer_id
                    WHERE b.status IN ('pending', 'deposit_reported')
                      AND c.phone = %s
                    """,
                    (phone,),
                )
            pending_count = int((cur.fetchone() or {}).get("cnt") or 0)
            if pending_count >= max_pending:
                conn.rollback()
                current_app.logger.warning(
                    "ANTI_SPAM_PENDING_QUOTA ip=%s phone=%s pending_count=%s max=%s",
                    get_client_ip(),
                    phone,
                    pending_count,
                    max_pending,
                )
                return (
                    jsonify(
                        {
                            "error": (
                                f"Số điện thoại/email này đang có {pending_count} đặt phòng chờ đặt cọc "
                                f"(tối đa {max_pending}). Vui lòng hoàn tất đơn hiện có hoặc chờ đơn cũ hết hạn."
                            )
                        }
                    ),
                    429,
                )

            # Lock room row to prevent race conditions
            cur.execute(
                "SELECT id, number, type, capacity, price_per_night, status FROM rooms WHERE id = %s FOR UPDATE",
                (room_id,),
            )
            room = cur.fetchone()
            if not room:
                conn.rollback()
                return jsonify({"error": "Phòng không tồn tại."}), 404
            if room["status"] == "inactive":
                conn.rollback()
                return jsonify({"error": f"Phòng {room['number']} đã ngừng kinh doanh."}), 409
            if room["status"] == "maintenance":
                conn.rollback()
                return jsonify({"error": f"Phòng {room['number']} đang bảo trì, không thể đặt."}), 409
            if guests > int(room["capacity"]):
                conn.rollback()
                return (
                    jsonify(
                        {
                            "error": f"Số khách ({guests}) vượt quá sức chứa tối đa của phòng {room['number']} ({room['capacity']} khách)."
                        }
                    ),
                    400,
                )

            conflict = find_overlapping_booking(cur, room_id, check_in, check_out)
            if conflict:
                conn.rollback()
                return (
                    jsonify(
                        {
                            "error": (
                                f"Phòng {room['number']} đã có đặt phòng ({conflict['code']}) "
                                f"trong khoảng ngày đã chọn."
                            )
                        }
                    ),
                    409,
                )

            # Upsert customer by phone
            cur.execute("SELECT id FROM customers WHERE phone = %s FOR UPDATE", (phone,))
            existing_customer = cur.fetchone()
            if existing_customer:
                customer_id = existing_customer["id"]
                cur.execute(
                    """
                    UPDATE customers
                    SET name = %s,
                        id_number = CASE WHEN %s <> '' THEN %s ELSE id_number END,
                        email = CASE WHEN %s <> '' THEN %s ELSE email END
                    WHERE id = %s
                    """,
                    (guest_name, id_number, id_number, email, email, customer_id),
                )
            else:
                customer_id = f"cus-{uuid.uuid4().hex[:8]}"
                cur.execute(
                    """
                    INSERT INTO customers (id, name, phone, id_number, email)
                    VALUES (%s, %s, %s, %s, %s)
                    """,
                    (customer_id, guest_name, phone, id_number, email),
                )

            # Always compute price and 50% deposit server-side
            nights = (check_out - check_in).days
            price_per_night = int(room["price_per_night"])
            total_price = nights * price_per_night
            deposit_amount = total_price // 2
            hold_expires_at = compute_hold_expires_at()

            booking_code = generate_booking_code(cur, today)
            booking_id = f"booking-{uuid.uuid4().hex[:8]}"

            cur.execute(
                """
                INSERT INTO bookings (
                  id, code, customer_id, room_id, guests, check_in, check_out,
                  price_per_night, total_price, deposit_amount, paid_amount,
                  status, hold_expires_at, request_id, notes, created_at
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 0, 'pending', %s, %s, %s, %s)
                """,
                (
                    booking_id,
                    booking_code,
                    customer_id,
                    room_id,
                    guests,
                    check_in.isoformat(),
                    check_out.isoformat(),
                    price_per_night,
                    total_price,
                    deposit_amount,
                    hold_expires_at.strftime("%Y-%m-%d %H:%M:%S"),
                    request_id,
                    notes,
                    today.isoformat(),
                ),
            )
            record_status_history(
                cur,
                booking_id=booking_id,
                from_status=None,
                to_status="pending",
                changed_by=None,
                note="Khách gửi yêu cầu đặt phòng trên website (Chờ đặt cọc 50%).",
            )
        conn.commit()
    except Exception:
        conn.rollback()
        raise

    booking = query_one("SELECT * FROM bookings WHERE id = %s", (booking_id,))
    return jsonify(_serialize_public_booking_response(booking)), 201


@public_bp.get("/bookings/<booking_code>")
def lookup_public_booking(booking_code: str):
    """Allow guest to check their booking status and QR transfer details using code + phone."""
    phone = re.sub(r"\s+", "", str(request.args.get("phone") or ""))
    if not phone:
        return jsonify({"error": "Vui lòng cung cấp số điện thoại đặt phòng để tra cứu."}), 400

    conn = get_db()
    with conn.cursor() as cur:
        if release_expired_holds(cur):
            conn.commit()

    row = query_one(
        """
        SELECT b.*, c.name AS customer_name, c.phone AS customer_phone, r.number AS room_number, r.type AS room_type
        FROM bookings b
        JOIN customers c ON c.id = b.customer_id
        JOIN rooms r ON r.id = b.room_id
        WHERE b.code = %s AND c.phone = %s
        """,
        (booking_code.strip().upper(), phone),
    )
    if not row:
        return jsonify({"error": "Không tìm thấy đặt phòng khớp với mã và số điện thoại."}), 404

    payment_info = (
        build_payment_info(row["code"], row["deposit_amount"], row["hold_expires_at"])
        if row["status"] == "pending"
        else None
    )
    return (
        jsonify(
            {
                "booking": {
                    "code": row["code"],
                    "guestName": row["customer_name"],
                    "roomNumber": row["room_number"],
                    "roomType": row["room_type"],
                    "guests": int(row["guests"]),
                    "checkIn": iso_date(row["check_in"]),
                    "checkOut": iso_date(row["check_out"]),
                    "totalPrice": int(row["total_price"]),
                    "depositAmount": int(row["deposit_amount"]),
                    "paidAmount": int(row["paid_amount"]),
                    "remainingAmount": max(0, int(row["total_price"]) - int(row["paid_amount"])),
                    "status": row["status"],
                    "holdExpiresAt": iso_datetime(row["hold_expires_at"]),
                    "depositReportedAt": iso_datetime(row.get("deposit_reported_at")),
                },
                "paymentInfo": payment_info,
            }
        ),
        200,
    )


@public_bp.post("/bookings/<booking_code>/report-transfer")
def report_guest_transfer(booking_code: str):
    """Guest clicks 'Tôi đã chuyển khoản'.

    Only marks status as 'deposit_reported' (Chờ kiểm tra) and records timestamp.
    Does NOT record collected money and does NOT confirm the booking.
    """
    allowed, retry_after = enforce_public_rate_limit("public_report_transfer")
    if not allowed:
        resp = jsonify(
            {
                "error": f"Bạn thao tác quá nhanh. Vui lòng thử lại sau {retry_after} giây."
            }
        )
        resp.status_code = 429
        resp.headers["Retry-After"] = str(retry_after)
        return resp

    data = request.get_json(silent=True) or {}
    phone = re.sub(r"\s+", "", str(data.get("phone") or ""))
    if not phone:
        return jsonify({"error": "Vui lòng cung cấp số điện thoại đặt phòng để xác nhận thao tác."}), 400

    conn = get_db()
    try:
        with conn.cursor() as cur:
            release_expired_holds(cur)

            cur.execute(
                """
                SELECT b.*
                FROM bookings b
                JOIN customers c ON c.id = b.customer_id
                WHERE b.code = %s AND c.phone = %s
                FOR UPDATE
                """,
                (booking_code.strip().upper(), phone),
            )
            booking = cur.fetchone()
            if not booking:
                conn.rollback()
                return jsonify({"error": "Không tìm thấy đặt phòng khớp với mã và số điện thoại."}), 404

            if booking["status"] == "expired":
                conn.rollback()
                return jsonify({"error": "Đặt phòng đã hết hạn giữ phòng chờ đặt cọc."}), 409
            if booking["status"] == "cancelled":
                conn.rollback()
                return jsonify({"error": "Đặt phòng đã bị hủy."}), 409
            if booking["status"] in ("confirmed", "checked_in", "checked_out"):
                conn.rollback()
                return jsonify({"error": "Đặt phòng này đã được xác nhận trước đó."}), 409

            if booking["status"] == "pending":
                # Lock room and check overlap right when guest confirms they transferred deposit
                cur.execute("SELECT id, number, status FROM rooms WHERE id = %s FOR UPDATE", (booking["room_id"],))
                room = cur.fetchone()
                if not room or room["status"] in ("maintenance", "inactive"):
                    conn.rollback()
                    return jsonify({"error": "Phòng này hiện không còn sẵn sàng để giữ lịch."}), 409

                conflict = find_overlapping_booking(
                    cur,
                    booking["room_id"],
                    booking["check_in"],
                    booking["check_out"],
                    exclude_booking_id=booking["id"],
                )
                if conflict:
                    conn.rollback()
                    return (
                        jsonify(
                            {
                                "error": (
                                    f"Phòng {room['number']} vừa có đơn khác ({conflict['code']}) "
                                    f"đặt cọc trước trong khoảng ngày này. Vui lòng liên hệ Zalo 0978399177 để được hỗ trợ."
                                )
                            }
                        ),
                        409,
                    )

                cur.execute(
                    """
                    UPDATE bookings
                    SET status = 'deposit_reported',
                        deposit_reported_at = NOW()
                    WHERE id = %s
                    """,
                    (booking["id"],),
                )
                record_status_history(
                    cur,
                    booking_id=booking["id"],
                    from_status="pending",
                    to_status="deposit_reported",
                    changed_by=None,
                    note="Khách bấm 'Tôi đã chuyển khoản' — bắt đầu giữ lịch chờ kiểm tra, chưa ghi nhận tiền đã thu.",
                )
        conn.commit()
    except Exception:
        conn.rollback()
        raise

    updated = query_one("SELECT * FROM bookings WHERE id = %s", (booking["id"],))
    return (
        jsonify(
            {
                "booking": {
                    "id": updated["id"],
                    "code": updated["code"],
                    "status": updated["status"],
                    "paidAmount": int(updated.get("paid_amount") or 0),
                    "depositAmount": int(updated.get("deposit_amount") or 0),
                    "depositReportedAt": iso_datetime(updated.get("deposit_reported_at")),
                },
                "message": "Đã ghi nhận thông báo chuyển khoản. Lễ tân sẽ kiểm tra tài khoản ngân hàng và xác nhận thủ công.",
            }
        ),
        200,
    )
