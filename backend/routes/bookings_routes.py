import uuid
from datetime import date, datetime
from flask import Blueprint, g, jsonify, request

from auth import require_role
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
from routes.rooms_routes import serialize_room

bookings_bp = Blueprint("bookings", __name__, url_prefix="/api/bookings")

BOOKING_STATUSES = ("pending", "deposit_reported", "confirmed", "checked_in", "checked_out", "cancelled", "expired")
INITIAL_BOOKING_STATUSES = ("pending", "confirmed")
PAYMENT_METHODS = ("bank_transfer", "cash", "card_pos")

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    "pending": {"deposit_reported", "confirmed", "cancelled", "expired"},
    "deposit_reported": {"confirmed", "cancelled"},
    "confirmed": {"checked_in", "cancelled"},
    "checked_in": {"checked_out"},
    "checked_out": set(),
    "cancelled": set(),
    "expired": set(),
}


def serialize_booking(row: dict) -> dict:
    total_price = int(row["total_price"])
    deposit_amount = int(row.get("deposit_amount") or (total_price // 2))
    paid_amount = int(row.get("paid_amount") or 0)
    return {
        "id": row["id"],
        "code": row["code"],
        "customerId": row["customer_id"],
        "roomId": row["room_id"],
        "guests": int(row.get("guests") or 1),
        "checkIn": iso_date(row["check_in"]),
        "checkOut": iso_date(row["check_out"]),
        "pricePerNight": int(row["price_per_night"]),
        "totalPrice": total_price,
        "depositAmount": deposit_amount,
        "paidAmount": paid_amount,
        "remainingAmount": max(0, total_price - paid_amount),
        "status": row["status"],
        "holdExpiresAt": iso_datetime(row.get("hold_expires_at")),
        "depositReportedAt": iso_datetime(row.get("deposit_reported_at")),
        "notes": row.get("notes") or "",
        "createdAt": iso_date(row["created_at"]),
    }


def serialize_payment(row: dict) -> dict:
    return {
        "id": row["id"],
        "bookingId": row["booking_id"],
        "paymentType": row["payment_type"],
        "amount": int(row["amount"]),
        "method": row["method"],
        "referenceCode": row.get("reference_code") or "",
        "confirmedBy": row.get("confirmed_by"),
        "confirmedByName": row.get("confirmed_by_name"),
        "paidAt": iso_datetime(row.get("paid_at")),
        "note": row.get("note") or "",
    }


def serialize_history(row: dict) -> dict:
    return {
        "id": row["id"],
        "bookingId": row["booking_id"],
        "fromStatus": row.get("from_status"),
        "toStatus": row["to_status"],
        "changedBy": row.get("changed_by"),
        "changedByName": row.get("changed_by_name"),
        "note": row.get("note") or "",
        "changedAt": iso_datetime(row.get("changed_at")),
    }


def _parse_iso_date(raw: str | None) -> date | None:
    if not raw:
        return None
    try:
        return date.fromisoformat(str(raw).strip())
    except ValueError:
        return None


def _get_booking_payments(booking_id: str) -> list[dict]:
    rows = query_all(
        """
        SELECT p.*, u.name AS confirmed_by_name
        FROM payments p
        LEFT JOIN users u ON u.id = p.confirmed_by
        WHERE p.booking_id = %s
        ORDER BY p.paid_at ASC
        """,
        (booking_id,),
    )
    return [serialize_payment(r) for r in rows]


def _get_booking_history(booking_id: str) -> list[dict]:
    rows = query_all(
        """
        SELECT h.*, u.name AS changed_by_name
        FROM booking_status_history h
        LEFT JOIN users u ON u.id = h.changed_by
        WHERE h.booking_id = %s
        ORDER BY h.changed_at ASC, h.id ASC
        """,
        (booking_id,),
    )
    return [serialize_history(r) for r in rows]


@bookings_bp.get("")
@require_role("admin", "staff")
def list_bookings():
    q = (request.args.get("q") or "").strip().lower()
    code = (request.args.get("code") or "").strip().upper()
    room_id = (request.args.get("roomId") or "").strip()
    status = (request.args.get("status") or "").strip()
    check_in_from = (request.args.get("checkInFrom") or "").strip()
    check_in_to = (request.args.get("checkInTo") or "").strip()

    conn = get_db()
    with conn.cursor() as cur:
        if release_expired_holds(cur):
            conn.commit()

    clauses = []
    params: list = []

    if status and status != "all":
        if status not in BOOKING_STATUSES:
            return jsonify({"error": "Trạng thái đặt phòng không hợp lệ."}), 400
        clauses.append("b.status = %s")
        params.append(status)

    if code:
        clauses.append("b.code = %s")
        params.append(code)

    if room_id and room_id != "all":
        clauses.append("b.room_id = %s")
        params.append(room_id)

    if check_in_from:
        if not _parse_iso_date(check_in_from):
            return jsonify({"error": "Ngày bắt đầu không hợp lệ."}), 400
        clauses.append("b.check_in >= %s")
        params.append(check_in_from)

    if check_in_to:
        if not _parse_iso_date(check_in_to):
            return jsonify({"error": "Ngày kết thúc không hợp lệ."}), 400
        clauses.append("b.check_in <= %s")
        params.append(check_in_to)

    if q:
        like = f"%{q}%"
        clauses.append(
            "(LOWER(b.code) LIKE %s OR LOWER(c.name) LIKE %s OR LOWER(c.phone) LIKE %s OR LOWER(r.number) LIKE %s)"
        )
        params.extend([like, like, like, like])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    rows = query_all(
        f"""
        SELECT b.*
        FROM bookings b
        JOIN customers c ON c.id = b.customer_id
        JOIN rooms r ON r.id = b.room_id
        {where_sql}
        ORDER BY b.check_in ASC, b.code ASC
        """,
        tuple(params),
    )
    return jsonify([serialize_booking(row) for row in rows]), 200


@bookings_bp.get("/<booking_id>")
@require_role("admin", "staff")
def get_booking_detail(booking_id: str):
    conn = get_db()
    with conn.cursor() as cur:
        if release_expired_holds(cur):
            conn.commit()

    booking = query_one("SELECT * FROM bookings WHERE id = %s", (booking_id,))
    if not booking:
        return jsonify({"error": "Không tìm thấy đặt phòng."}), 404

    customer = query_one(
        "SELECT id, name, phone, id_number, email FROM customers WHERE id = %s",
        (booking["customer_id"],),
    )
    room = query_one("SELECT * FROM rooms WHERE id = %s", (booking["room_id"],))

    return (
        jsonify(
            {
                "booking": serialize_booking(booking),
                "customer": (
                    {
                        "id": customer["id"],
                        "name": customer["name"],
                        "phone": customer["phone"],
                        "idNumber": customer["id_number"],
                        "email": customer["email"],
                    }
                    if customer
                    else None
                ),
                "room": serialize_room(room) if room else None,
                "payments": _get_booking_payments(booking_id),
                "statusHistory": _get_booking_history(booking_id),
                "paymentInfo": build_payment_info(
                    booking["code"],
                    int(booking.get("deposit_amount") or int(booking["total_price"]) // 2),
                    booking.get("hold_expires_at"),
                ),
            }
        ),
        200,
    )


@bookings_bp.post("/release-expired")
@require_role("admin", "staff")
def trigger_release_expired():
    conn = get_db()
    with conn.cursor() as cur:
        expired_ids = release_expired_holds(cur)
    conn.commit()
    return jsonify({"expiredCount": len(expired_ids), "expiredBookingIds": expired_ids}), 200


@bookings_bp.post("")
@require_role("admin", "staff")
def create_booking():
    data = request.get_json(silent=True) or {}
    customer_id = str(data.get("customerId") or "").strip()
    room_id = str(data.get("roomId") or "").strip()
    check_in_raw = str(data.get("checkIn") or "").strip()
    check_out_raw = str(data.get("checkOut") or "").strip()
    initial_status = str(data.get("status") or "confirmed").strip()
    notes = str(data.get("notes") or "").strip()[:500]

    try:
        guests = int(data.get("guests", 1))
    except (TypeError, ValueError):
        guests = 0

    if not customer_id:
        return jsonify({"error": "Vui lòng chọn khách hàng."}), 400
    if not room_id:
        return jsonify({"error": "Vui lòng chọn phòng."}), 400
    if guests < 1:
        return jsonify({"error": "Số khách phải từ 1 trở lên."}), 400
    if initial_status not in INITIAL_BOOKING_STATUSES:
        return jsonify({"error": "Trạng thái ban đầu chỉ hỗ trợ pending hoặc confirmed."}), 400

    check_in = _parse_iso_date(check_in_raw)
    check_out = _parse_iso_date(check_out_raw)
    if not check_in or not check_out:
        return jsonify({"error": "Vui lòng chọn ngày nhận và trả phòng hợp lệ (YYYY-MM-DD)."}), 400

    today = date.today()
    if check_in < today:
        return jsonify({"error": "Ngày nhận phòng không được trước hôm nay."}), 400
    if check_out <= check_in:
        return jsonify({"error": "Ngày trả phòng phải sau ngày nhận phòng."}), 400

    conn = get_db()
    try:
        with conn.cursor() as cur:
            release_expired_holds(cur)

            cur.execute("SELECT id FROM customers WHERE id = %s", (customer_id,))
            if not cur.fetchone():
                conn.rollback()
                return jsonify({"error": "Khách hàng không tồn tại."}), 404

            cur.execute(
                "SELECT id, number, capacity, price_per_night, status FROM rooms WHERE id = %s FOR UPDATE",
                (room_id,),
            )
            room = cur.fetchone()
            if not room:
                conn.rollback()
                return jsonify({"error": "Phòng không tồn tại."}), 404
            if room["status"] == "inactive":
                conn.rollback()
                return jsonify({"error": f"Phòng {room['number']} đã ngừng kinh doanh, không thể đặt."}), 409
            if room["status"] == "maintenance":
                conn.rollback()
                return jsonify({"error": f"Phòng {room['number']} đang bảo trì, không thể đặt."}), 409
            if guests > int(room["capacity"]):
                conn.rollback()
                return (
                    jsonify(
                        {
                            "error": f"Số khách ({guests}) vượt quá sức chứa của phòng {room['number']} ({room['capacity']} khách)."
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
                                f"trùng lịch trong khoảng ngày đã chọn."
                            )
                        }
                    ),
                    409,
                )

            nights = (check_out - check_in).days
            price_per_night = int(room["price_per_night"])
            total_price = nights * price_per_night
            deposit_amount = total_price // 2
            hold_expires_at = compute_hold_expires_at() if initial_status == "pending" else None

            booking_code = generate_booking_code(cur, today)
            booking_id = f"booking-{uuid.uuid4().hex[:8]}"

            cur.execute(
                """
                INSERT INTO bookings (
                  id, code, customer_id, room_id, guests, check_in, check_out,
                  price_per_night, total_price, deposit_amount, paid_amount,
                  status, hold_expires_at, notes, created_at
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 0, %s, %s, %s, %s)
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
                    initial_status,
                    hold_expires_at.strftime("%Y-%m-%d %H:%M:%S") if hold_expires_at else None,
                    notes,
                    today.isoformat(),
                ),
            )
            record_status_history(
                cur,
                booking_id=booking_id,
                from_status=None,
                to_status=initial_status,
                changed_by=g.current_user["id"],
                note="Nhân viên tạo đơn đặt phòng trên hệ thống.",
            )
        conn.commit()
    except Exception:
        conn.rollback()
        raise

    row = query_one("SELECT * FROM bookings WHERE id = %s", (booking_id,))
    return jsonify(serialize_booking(row)), 201


@bookings_bp.post("/<booking_id>/confirm-deposit")
@require_role("admin", "staff")
def confirm_deposit(booking_id: str):
    """Receptionist/Admin manually confirms deposit received and transitions pending -> confirmed."""
    data = request.get_json(silent=True) or {}
    method = str(data.get("method") or "bank_transfer").strip()
    reference_code = str(data.get("referenceCode") or "").strip()[:100]
    allow_mismatch = bool(data.get("allowMismatch", False))
    raw_note = str(data.get("note") or "").strip()[:255]
    note = raw_note or "Đã đối chiếu tiền cọc vào tài khoản."

    if method not in PAYMENT_METHODS:
        return jsonify({"error": "Phương thức thanh toán không hợp lệ."}), 400

    conn = get_db()
    try:
        with conn.cursor() as cur:
            release_expired_holds(cur)

            cur.execute("SELECT * FROM bookings WHERE id = %s FOR UPDATE", (booking_id,))
            booking = cur.fetchone()
            if not booking:
                conn.rollback()
                return jsonify({"error": "Không tìm thấy đặt phòng."}), 404

            if booking["status"] == "expired":
                conn.rollback()
                return jsonify({"error": "Đặt phòng đã hết hạn giữ phòng chờ cọc."}), 409
            if booking["status"] == "cancelled":
                conn.rollback()
                return jsonify({"error": "Đặt phòng đã bị hủy, không thể xác nhận cọc."}), 409
            if booking["status"] not in ("pending", "deposit_reported"):
                conn.rollback()
                return (
                    jsonify(
                        {
                            "error": f"Đặt phòng không ở trạng thái chờ đặt cọc/chờ kiểm tra (hiện tại: '{booking['status']}')."
                        }
                    ),
                    409,
                )

            # Prevent duplicate deposit payment recording
            cur.execute(
                "SELECT id FROM payments WHERE booking_id = %s AND payment_type = 'deposit' LIMIT 1",
                (booking_id,),
            )
            if cur.fetchone():
                conn.rollback()
                return jsonify({"error": "Khoản tiền cọc của đặt phòng này đã được ghi nhận trước đó."}), 409

            prev_status = booking["status"]

            # Re-verify room lock & overlap right before confirming
            cur.execute("SELECT * FROM rooms WHERE id = %s FOR UPDATE", (booking["room_id"],))
            room = cur.fetchone()
            if not room:
                conn.rollback()
                return jsonify({"error": "Phòng của đặt phòng này không tồn tại."}), 404
            if room["status"] in ("maintenance", "inactive"):
                conn.rollback()
                return jsonify({"error": f"Phòng {room['number']} không còn sẵn sàng để xác nhận."}), 409

            conflict = find_overlapping_booking(
                cur,
                booking["room_id"],
                booking["check_in"],
                booking["check_out"],
                exclude_booking_id=booking_id,
            )
            if conflict:
                conn.rollback()
                return (
                    jsonify(
                        {
                            "error": f"Phòng {room['number']} bị trùng lịch với đặt phòng {conflict['code']}."
                        }
                    ),
                    409,
                )

            required_deposit = int(booking.get("deposit_amount") or int(booking["total_price"]) // 2)
            total_price = int(booking["total_price"])
            paid_so_far = int(booking.get("paid_amount") or 0)

            raw_amount = data.get("amount")
            if raw_amount is None or raw_amount == "":
                amount = required_deposit
            else:
                try:
                    amount = int(raw_amount)
                except (TypeError, ValueError):
                    conn.rollback()
                    return jsonify({"error": "Số tiền cọc không hợp lệ."}), 400

            if amount <= 0:
                conn.rollback()
                return jsonify({"error": "Số tiền cọc thực nhận phải lớn hơn 0."}), 400
            if paid_so_far + amount > total_price:
                conn.rollback()
                return jsonify({"error": "Tổng số tiền thanh toán không được vượt quá tổng tiền đặt phòng."}), 400
            if amount != required_deposit:
                if not allow_mismatch or not raw_note:
                    conn.rollback()
                    return (
                        jsonify(
                            {
                                "error": (
                                    f"Số tiền thực nhận ({amount} đ) không khớp tiền cọc yêu cầu ({required_deposit} đ). "
                                    "Nếu cần xử lý sai lệch, vui lòng bật xác nhận sai lệch kèm ghi chú lý do."
                                )
                            }
                        ),
                        400,
                    )

            payment_id = f"pay-{uuid.uuid4().hex[:10]}"
            cur.execute(
                """
                INSERT INTO payments (
                  id, booking_id, payment_type, amount, method, reference_code, confirmed_by, paid_at, note
                )
                VALUES (%s, %s, 'deposit', %s, %s, %s, %s, NOW(), %s)
                """,
                (
                    payment_id,
                    booking_id,
                    amount,
                    method,
                    reference_code or f"COC {booking['code']}",
                    g.current_user["id"],
                    note,
                ),
            )
            cur.execute(
                """
                UPDATE bookings
                SET status = 'confirmed',
                    paid_amount = paid_amount + %s,
                    hold_expires_at = NULL
                WHERE id = %s
                """,
                (amount, booking_id),
            )
            record_status_history(
                cur,
                booking_id=booking_id,
                from_status=prev_status,
                to_status="confirmed",
                changed_by=g.current_user["id"],
                note=f"Xác nhận đã nhận tiền cọc {amount} đ ({method}). {note}".strip(),
            )
        conn.commit()
    except Exception:
        conn.rollback()
        raise

    updated_booking = query_one("SELECT * FROM bookings WHERE id = %s", (booking_id,))
    payment_row = query_one(
        """
        SELECT p.*, u.name AS confirmed_by_name
        FROM payments p
        LEFT JOIN users u ON u.id = p.confirmed_by
        WHERE p.id = %s
        """,
        (payment_id,),
    )
    return (
        jsonify(
            {
                "booking": serialize_booking(updated_booking),
                "payment": serialize_payment(payment_row),
                "statusHistory": _get_booking_history(booking_id),
            }
        ),
        200,
    )


@bookings_bp.post("/<booking_id>/payments")
@require_role("admin", "staff")
def record_payment(booking_id: str):
    """Record remaining balance payment (e.g. at check-in or check-out)."""
    data = request.get_json(silent=True) or {}
    method = str(data.get("method") or "cash").strip()
    payment_type = str(data.get("paymentType") or "balance").strip()
    reference_code = str(data.get("referenceCode") or "").strip()[:100]
    note = str(data.get("note") or "Thanh toán phần tiền còn lại.").strip()[:255]

    if method not in PAYMENT_METHODS:
        return jsonify({"error": "Phương thức thanh toán không hợp lệ."}), 400
    if payment_type not in ("deposit", "balance"):
        return jsonify({"error": "Loại giao dịch chỉ hỗ trợ deposit hoặc balance."}), 400

    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM bookings WHERE id = %s FOR UPDATE", (booking_id,))
            booking = cur.fetchone()
            if not booking:
                conn.rollback()
                return jsonify({"error": "Không tìm thấy đặt phòng."}), 404
            if booking["status"] in ("cancelled", "expired"):
                conn.rollback()
                return jsonify({"error": "Không thể ghi nhận thanh toán cho đặt phòng đã hủy hoặc hết hạn."}), 409

            remaining = max(0, int(booking["total_price"]) - int(booking.get("paid_amount") or 0))
            if remaining <= 0:
                conn.rollback()
                return jsonify({"error": "Đặt phòng này đã thanh toán đủ."}), 409

            raw_amount = data.get("amount")
            if raw_amount is None or raw_amount == "":
                amount = remaining
            else:
                try:
                    amount = int(raw_amount)
                except (TypeError, ValueError):
                    conn.rollback()
                    return jsonify({"error": "Số tiền thanh toán không hợp lệ."}), 400

            if amount <= 0 or amount > remaining:
                conn.rollback()
                return (
                    jsonify({"error": f"Số tiền phải lớn hơn 0 và không vượt quá phần còn lại ({remaining} đ)."}),
                    400,
                )

            payment_id = f"pay-{uuid.uuid4().hex[:10]}"
            cur.execute(
                """
                INSERT INTO payments (
                  id, booking_id, payment_type, amount, method, reference_code, confirmed_by, paid_at, note
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, NOW(), %s)
                """,
                (
                    payment_id,
                    booking_id,
                    payment_type,
                    amount,
                    method,
                    reference_code or booking["code"],
                    g.current_user["id"],
                    note,
                ),
            )
            cur.execute(
                "UPDATE bookings SET paid_amount = paid_amount + %s WHERE id = %s",
                (amount, booking_id),
            )
        conn.commit()
    except Exception:
        conn.rollback()
        raise

    updated_booking = query_one("SELECT * FROM bookings WHERE id = %s", (booking_id,))
    payment_row = query_one(
        """
        SELECT p.*, u.name AS confirmed_by_name
        FROM payments p
        LEFT JOIN users u ON u.id = p.confirmed_by
        WHERE p.id = %s
        """,
        (payment_id,),
    )
    return (
        jsonify(
            {
                "booking": serialize_booking(updated_booking),
                "payment": serialize_payment(payment_row),
            }
        ),
        201,
    )


@bookings_bp.patch("/<booking_id>/status")
@require_role("admin", "staff")
def update_booking_status(booking_id: str):
    data = request.get_json(silent=True) or {}
    next_status = str(data.get("status") or "").strip()
    note = str(data.get("note") or "").strip()[:255]
    pay_remaining = bool(data.get("payRemaining", False))
    payment_method = str(data.get("paymentMethod") or "cash").strip()

    if next_status not in BOOKING_STATUSES:
        return jsonify({"error": "Trạng thái đặt phòng không hợp lệ."}), 400
    if pay_remaining and payment_method not in PAYMENT_METHODS:
        return jsonify({"error": "Phương thức thanh toán không hợp lệ."}), 400

    conn = get_db()
    try:
        with conn.cursor() as cur:
            release_expired_holds(cur)

            cur.execute("SELECT * FROM bookings WHERE id = %s FOR UPDATE", (booking_id,))
            booking = cur.fetchone()
            if not booking:
                conn.rollback()
                return jsonify({"error": "Không tìm thấy đặt phòng."}), 404

            current_status = booking["status"]
            allowed = ALLOWED_TRANSITIONS.get(current_status, set())
            if next_status not in allowed:
                conn.rollback()
                return (
                    jsonify(
                        {
                            "error": f"Không thể chuyển trạng thái từ '{current_status}' sang '{next_status}'."
                        }
                    ),
                    400,
                )

            cur.execute("SELECT * FROM rooms WHERE id = %s FOR UPDATE", (booking["room_id"],))
            room = cur.fetchone()
            if not room:
                conn.rollback()
                return jsonify({"error": "Không tìm thấy phòng của đặt phòng này."}), 404

            if next_status == "confirmed":
                # Re-check overlap when confirming a pending booking
                if room["status"] in ("maintenance", "inactive"):
                    conn.rollback()
                    return jsonify({"error": f"Phòng {room['number']} không còn sẵn sàng để xác nhận."}), 409
                conflict = find_overlapping_booking(
                    cur,
                    booking["room_id"],
                    booking["check_in"],
                    booking["check_out"],
                    exclude_booking_id=booking_id,
                )
                if conflict:
                    conn.rollback()
                    return (
                        jsonify(
                            {
                                "error": f"Phòng {room['number']} bị trùng lịch với đặt phòng {conflict['code']}."
                            }
                        ),
                        409,
                    )
                cur.execute(
                    "UPDATE bookings SET status = 'confirmed', hold_expires_at = NULL WHERE id = %s",
                    (booking_id,),
                )
            elif next_status == "checked_in":
                if room["status"] in ("maintenance", "inactive"):
                    conn.rollback()
                    return jsonify({"error": f"Phòng {room['number']} đang bảo trì/ngừng kinh doanh, không thể check-in."}), 409
                if room["status"] == "occupied":
                    conn.rollback()
                    return jsonify({"error": f"Phòng {room['number']} hiện đang có khách ở."}), 409
                cur.execute("UPDATE rooms SET status = 'occupied' WHERE id = %s", (room["id"],))
                cur.execute("UPDATE bookings SET status = 'checked_in' WHERE id = %s", (booking_id,))
            elif next_status == "checked_out":
                if pay_remaining:
                    remaining = max(0, int(booking["total_price"]) - int(booking.get("paid_amount") or 0))
                    if remaining > 0:
                        cur.execute(
                            """
                            INSERT INTO payments (
                              id, booking_id, payment_type, amount, method, reference_code, confirmed_by, paid_at, note
                            )
                            VALUES (%s, %s, 'balance', %s, %s, %s, %s, NOW(), %s)
                            """,
                            (
                                f"pay-{uuid.uuid4().hex[:10]}",
                                booking_id,
                                remaining,
                                payment_method,
                                booking["code"],
                                g.current_user["id"],
                                note or "Thu phần tiền còn lại khi trả phòng.",
                            ),
                        )
                        cur.execute(
                            "UPDATE bookings SET paid_amount = paid_amount + %s WHERE id = %s",
                            (remaining, booking_id),
                        )
                if room["status"] not in ("maintenance", "inactive"):
                    cur.execute("UPDATE rooms SET status = 'available' WHERE id = %s", (room["id"],))
                cur.execute("UPDATE bookings SET status = 'checked_out' WHERE id = %s", (booking_id,))
            else:
                cur.execute("UPDATE bookings SET status = %s WHERE id = %s", (next_status, booking_id))

            record_status_history(
                cur,
                booking_id=booking_id,
                from_status=current_status,
                to_status=next_status,
                changed_by=g.current_user["id"],
                note=note or f"Chuyển trạng thái từ {current_status} sang {next_status}.",
            )

            cur.execute("SELECT * FROM bookings WHERE id = %s", (booking_id,))
            updated_booking = cur.fetchone()
            cur.execute("SELECT * FROM rooms WHERE id = %s", (room["id"],))
            updated_room = cur.fetchone()
        conn.commit()
    except Exception:
        conn.rollback()
        raise

    return (
        jsonify(
            {
                "booking": serialize_booking(updated_booking),
                "room": serialize_room(updated_room),
                "statusHistory": _get_booking_history(booking_id),
            }
        ),
        200,
    )


@bookings_bp.delete("/<booking_id>")
@require_role("admin")
def delete_booking(booking_id: str):
    """Admin deletes a single booking (blocks deleting an active checked_in stay)."""
    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id, code, status FROM bookings WHERE id = %s FOR UPDATE", (booking_id,))
            booking = cur.fetchone()
            if not booking:
                conn.rollback()
                return jsonify({"error": "Không tìm thấy đặt phòng."}), 404
            if booking["status"] == "checked_in":
                conn.rollback()
                return jsonify({"error": f"Không thể xóa đặt phòng {booking['code']} đang lưu trú (checked_in). Hãy check-out trước."}), 409

            cur.execute("DELETE FROM booking_status_history WHERE booking_id = %s", (booking_id,))
            cur.execute("DELETE FROM payments WHERE booking_id = %s", (booking_id,))
            cur.execute("DELETE FROM bookings WHERE id = %s", (booking_id,))
        conn.commit()
    except Exception:
        conn.rollback()
        raise

    return jsonify({"ok": True, "deletedId": booking_id}), 200


@bookings_bp.post("/bulk-delete")
@require_role("admin")
def bulk_delete_bookings():
    """Admin bulk-deletes selected bookings (skips/blocks active checked_in stays)."""
    data = request.get_json(silent=True) or {}
    raw_ids = data.get("ids")
    if not isinstance(raw_ids, list) or len(raw_ids) == 0:
        return jsonify({"error": "Vui lòng chọn ít nhất một đặt phòng để xóa."}), 400

    booking_ids = [str(bid).strip() for bid in raw_ids if str(bid).strip()]
    if not booking_ids:
        return jsonify({"error": "Danh sách đặt phòng cần xóa không hợp lệ."}), 400

    deleted_ids: list[str] = []
    skipped_checked_in: list[str] = []

    conn = get_db()
    try:
        with conn.cursor() as cur:
            for bid in booking_ids:
                cur.execute("SELECT id, code, status FROM bookings WHERE id = %s FOR UPDATE", (bid,))
                booking = cur.fetchone()
                if not booking:
                    continue
                if booking["status"] == "checked_in":
                    skipped_checked_in.append(booking["code"])
                    continue
                cur.execute("DELETE FROM booking_status_history WHERE booking_id = %s", (bid,))
                cur.execute("DELETE FROM payments WHERE booking_id = %s", (bid,))
                cur.execute("DELETE FROM bookings WHERE id = %s", (bid,))
                deleted_ids.append(bid)
        conn.commit()
    except Exception:
        conn.rollback()
        raise

    return (
        jsonify(
            {
                "ok": True,
                "deletedIds": deleted_ids,
                "deletedCount": len(deleted_ids),
                "skippedCheckedIn": skipped_checked_in,
            }
        ),
        200,
    )
