import time
import uuid
from datetime import date, datetime, timedelta
from pathlib import Path
from flask import current_app

from db import query_one

PROJECT_ROOT = Path(__file__).resolve().parent.parent


def iso_date(value) -> str:
    if isinstance(value, (date, datetime)):
        return value.strftime("%Y-%m-%d")
    return str(value)


def iso_datetime(value) -> str | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.strftime("%Y-%m-%dT%H:%M:%S")
    return str(value)


def record_status_history(
    cur,
    booking_id: str,
    from_status: str | None,
    to_status: str,
    changed_by: str | None = None,
    note: str = "",
) -> None:
    cur.execute(
        """
        INSERT INTO booking_status_history (id, booking_id, from_status, to_status, changed_by, note, changed_at)
        VALUES (%s, %s, %s, %s, %s, %s, NOW())
        """,
        (
            f"hist-{time.time_ns() // 1000:016d}-{uuid.uuid4().hex[:6]}",
            booking_id,
            from_status,
            to_status,
            changed_by,
            (note or "")[:255],
        ),
    )


def release_expired_holds(cur) -> list[str]:
    """Expire pending bookings whose deposit hold window has elapsed and log history."""
    cur.execute(
        """
        SELECT id
        FROM bookings
        WHERE status = 'pending'
          AND hold_expires_at IS NOT NULL
          AND hold_expires_at <= NOW()
        FOR UPDATE
        """
    )
    expired_ids = [row["id"] for row in cur.fetchall()]
    for booking_id in expired_ids:
        cur.execute(
            "UPDATE bookings SET status = 'expired' WHERE id = %s AND status = 'pending'",
            (booking_id,),
        )
        record_status_history(
            cur,
            booking_id=booking_id,
            from_status="pending",
            to_status="expired",
            changed_by=None,
            note="Hết thời hạn giữ phòng chờ đặt cọc; hệ thống tự động giải phóng phòng.",
        )
    return expired_ids


def find_overlapping_booking(
    cur,
    room_id: str,
    check_in: date,
    check_out: date,
    exclude_booking_id: str | None = None,
) -> dict | None:
    """Check overlap on [check_in, check_out) only for bookings that have reported deposit or been confirmed."""
    sql = """
        SELECT id, code, status, check_in, check_out
        FROM bookings
        WHERE room_id = %s
          AND status IN ('deposit_reported', 'confirmed', 'checked_in')
          AND check_in < %s
          AND check_out > %s
    """
    params: list = [room_id, check_out.isoformat(), check_in.isoformat()]
    if exclude_booking_id:
        sql += " AND id <> %s"
        params.append(exclude_booking_id)
    sql += " LIMIT 1"
    cur.execute(sql, tuple(params))
    return cur.fetchone()


def generate_booking_code(cur, _today: date | None = None) -> str:
    """Generate unique booking code in the format SH-1001, SH-1002, ..."""
    cur.execute(
        "SELECT code FROM bookings WHERE code LIKE 'SH-%' ORDER BY LENGTH(code) DESC, code DESC LIMIT 1 FOR UPDATE"
    )
    last_row = cur.fetchone()
    next_seq = 1001
    if last_row and last_row["code"]:
        tail = last_row["code"].split("-")[-1]
        if tail.isdigit():
            next_seq = max(1001, int(tail) + 1)
    return f"SH-{next_seq}"


def compute_hold_expires_at(from_dt: datetime | None = None) -> datetime:
    minutes = max(1, int(current_app.config.get("BOOKING_HOLD_MINUTES", 30)))
    base = from_dt or datetime.now()
    return base + timedelta(minutes=minutes)


def get_payment_settings_row() -> dict | None:
    return query_one(
        """
        SELECT bank_name, account_number, account_name, qr_image_url, updated_by, updated_at
        FROM payment_settings
        WHERE id = 1
        """
    )


def build_payment_info(booking_code: str, deposit_amount: int, hold_expires_at=None) -> dict:
    """Build static QR & transfer info from admin-configured payment_settings.

    Never fabricates a fake QR image or bank account when unconfigured or when local QR file is missing.
    """
    row = get_payment_settings_row() or {}
    bank_name = (row.get("bank_name") or "").strip()
    account_number = (row.get("account_number") or "").strip()
    account_name = (row.get("account_name") or "").strip()
    qr_image_url = (row.get("qr_image_url") or "").strip()

    # Verify local static QR file exists inside public/ if a relative path is configured
    qr_file_missing = False
    if qr_image_url.startswith("/"):
        local_path = PROJECT_ROOT / "public" / qr_image_url.lstrip("/")
        if not local_path.is_file():
            qr_file_missing = True
            qr_image_url = ""

    configured = bool(qr_image_url or (bank_name and account_number))
    transfer_content = booking_code

    if not configured:
        return {
            "configured": False,
            "bankName": "",
            "accountNumber": "",
            "accountName": "",
            "qrImageUrl": "",
            "depositAmount": int(deposit_amount),
            "transferContent": transfer_content,
            "holdExpiresAt": iso_datetime(hold_expires_at),
            "manualVerificationRequired": True,
            "message": "Vui lòng liên hệ khách sạn để thanh toán",
            "note": (
                "Ảnh QR chưa có trong thư mục tài nguyên dự án; vui lòng chép ảnh QR vào đúng đường dẫn cấu hình hoặc liên hệ khách sạn để thanh toán."
                if qr_file_missing
                else "Khách sạn chưa thiết lập ảnh QR/tài khoản nhận tiền trên hệ thống. Vui lòng liên hệ khách sạn để thanh toán và giữ mã đặt phòng để đối soát."
            ),
        }

    return {
        "configured": True,
        "bankName": bank_name,
        "accountNumber": account_number,
        "accountName": account_name,
        "qrImageUrl": qr_image_url,
        "depositAmount": int(deposit_amount),
        "transferContent": transfer_content,
        "holdExpiresAt": iso_datetime(hold_expires_at),
        "manualVerificationRequired": True,
        "message": "Quét mã QR, kiểm tra đúng số tiền cọc và nhập mã đặt phòng vào nội dung chuyển khoản nếu QR tĩnh chưa điền sẵn.",
        "note": (
            "QR tĩnh không tự xác nhận thanh toán. Sau khi chuyển khoản, bấm 'Tôi đã chuyển khoản' — "
            "nhân viên sẽ mở ứng dụng ngân hàng đối chiếu mã booking và xác nhận thủ công."
        ),
    }
