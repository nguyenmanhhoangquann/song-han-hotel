import os
import re
from pathlib import Path

from werkzeug.security import generate_password_hash

from app import create_app
from db import create_connection

# 8 rooms divided into 3 categories:
# - 3 Standard (2 guests)
# - 3 Deluxe (2-3 guests)
# - 2 Family (4 guests)
# (number, type, capacity, price_per_night, status, amenities, description, image_url)
ROOM_ROWS = [
    (
        "101",
        "standard",
        2,
        650000,
        "available",
        "Wi-Fi tốc độ cao, Điều hòa, TV 43 inch, Ấm siêu tốc",
        "Phòng Standard Sông Hàn gọn gàng, ánh sáng tự nhiên, phù hợp cho 2 khách.",
        "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=80",
    ),
    (
        "102",
        "standard",
        2,
        650000,
        "available",
        "Wi-Fi tốc độ cao, Điều hòa, Bàn làm việc, Phòng tắm đứng",
        "Phòng Standard hướng phố yên tĩnh, đầy đủ tiện nghi cơ bản cho cặp đôi hoặc công tác.",
        "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80",
    ),
    (
        "103",
        "standard",
        2,
        700000,
        "available",
        "Wi-Fi tốc độ cao, Ban công nhỏ, Điều hòa, Minibar",
        "Phòng Standard tầng 1 có cửa sổ lớn thoáng mát, tối đa 2 khách.",
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
    ),
    (
        "201",
        "deluxe",
        2,
        1100000,
        "available",
        "Ban công hướng sông, Giường King, Wi-Fi, Minibar, Bồn tắm đứng",
        "Phòng Deluxe hướng sông Hàn thoáng đãng, nội thất gỗ ấm cúng cho 2 khách.",
        "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80",
    ),
    (
        "202",
        "deluxe",
        3,
        1200000,
        "available",
        "Ban công rộng, 1 giường lớn + sofa bed, TV 50 inch, Minibar",
        "Phòng Deluxe rộng rãi với góc nghỉ thư giãn, phù hợp nhóm nhỏ 2–3 khách.",
        "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=900&q=80",
    ),
    (
        "203",
        "deluxe",
        3,
        1250000,
        "available",
        "2 mặt kính hướng sông, Giường King + giường phụ, Bồn tắm, Máy pha cà phê",
        "Phòng Deluxe góc nhìn sông Hàn và cầu Rồng, sức chứa tối đa 3 khách.",
        "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80",
    ),
    (
        "301",
        "family",
        4,
        1450000,
        "available",
        "2 giường đôi lớn, Khu tiếp khách, TV 55 inch, Tủ lạnh, Ban công",
        "Phòng Family Sông Hàn rộng 45 m² với 2 giường lớn, thoải mái cho gia đình 4 khách.",
        "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=900&q=80",
    ),
    (
        "302",
        "family",
        4,
        1600000,
        "available",
        "2 giường King, Ban công toàn cảnh sông, Bồn tắm, Khu sinh hoạt chung",
        "Phòng Family cao cấp tầng 3 với tầm nhìn rộng hướng sông Hàn cho 4 khách.",
        "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=900&q=80",
    ),
]

# 1 Admin + 1 Lễ tân
STAFF_USERS = [
    ("usr-01", "Nguyễn Thu Hà", "thuha", "admin", 1),
    ("usr-02", "Trần Minh Khang", "khang.tran", "staff", 1),
]


DB_NAME_RE = re.compile(r"^[A-Za-z0-9_]+$")


def _column_exists(cur, db_name: str, table_name: str, column_name: str) -> bool:
    cur.execute(
        """
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s AND COLUMN_NAME = %s
        LIMIT 1
        """,
        (db_name, table_name, column_name),
    )
    return cur.fetchone() is not None


def _migrate_existing_tables(cur, db_name: str) -> None:
    """Idempotently upgrade older installations of songhan_hotel without losing schema integrity."""
    if not _column_exists(cur, db_name, "users", "phone"):
        cur.execute("ALTER TABLE users ADD COLUMN phone VARCHAR(20) NOT NULL DEFAULT '' AFTER password_hash")
    if not _column_exists(cur, db_name, "users", "email"):
        cur.execute("ALTER TABLE users ADD COLUMN email VARCHAR(120) NOT NULL DEFAULT '' AFTER phone")
    cur.execute(
        "ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'staff', 'customer') NOT NULL DEFAULT 'customer'"
    )

    if not _column_exists(cur, db_name, "rooms", "amenities"):
        cur.execute("ALTER TABLE rooms ADD COLUMN amenities TEXT NOT NULL AFTER price_per_night")
    if not _column_exists(cur, db_name, "rooms", "description"):
        cur.execute("ALTER TABLE rooms ADD COLUMN description TEXT NOT NULL AFTER amenities")
    if not _column_exists(cur, db_name, "rooms", "image_url"):
        cur.execute("ALTER TABLE rooms ADD COLUMN image_url VARCHAR(500) NOT NULL DEFAULT '' AFTER description")
    if not _column_exists(cur, db_name, "rooms", "gallery_urls"):
        cur.execute("ALTER TABLE rooms ADD COLUMN gallery_urls TEXT NOT NULL AFTER image_url")
    cur.execute(
        "ALTER TABLE rooms MODIFY COLUMN status ENUM('available', 'occupied', 'maintenance', 'inactive') NOT NULL DEFAULT 'available'"
    )

    cur.execute("ALTER TABLE customers MODIFY COLUMN id_number VARCHAR(20) NOT NULL DEFAULT ''")

    if not _column_exists(cur, db_name, "bookings", "guests"):
        cur.execute("ALTER TABLE bookings ADD COLUMN guests TINYINT UNSIGNED NOT NULL DEFAULT 1 AFTER room_id")
    if not _column_exists(cur, db_name, "bookings", "deposit_amount"):
        cur.execute("ALTER TABLE bookings ADD COLUMN deposit_amount INT UNSIGNED NOT NULL DEFAULT 0 AFTER total_price")
    if not _column_exists(cur, db_name, "bookings", "paid_amount"):
        cur.execute("ALTER TABLE bookings ADD COLUMN paid_amount INT UNSIGNED NOT NULL DEFAULT 0 AFTER deposit_amount")
    if not _column_exists(cur, db_name, "bookings", "hold_expires_at"):
        cur.execute("ALTER TABLE bookings ADD COLUMN hold_expires_at DATETIME NULL AFTER status")
    if not _column_exists(cur, db_name, "bookings", "deposit_reported_at"):
        cur.execute("ALTER TABLE bookings ADD COLUMN deposit_reported_at DATETIME NULL AFTER hold_expires_at")
    if not _column_exists(cur, db_name, "bookings", "request_id"):
        cur.execute("ALTER TABLE bookings ADD COLUMN request_id VARCHAR(64) NULL AFTER deposit_reported_at")
        cur.execute("ALTER TABLE bookings ADD UNIQUE KEY uq_bookings_request_id (request_id)")
    if not _column_exists(cur, db_name, "bookings", "notes"):
        cur.execute("ALTER TABLE bookings ADD COLUMN notes VARCHAR(500) NOT NULL DEFAULT '' AFTER deposit_reported_at")
    cur.execute(
        "ALTER TABLE bookings MODIFY COLUMN status ENUM('pending', 'deposit_reported', 'confirmed', 'checked_in', 'checked_out', 'cancelled', 'expired') NOT NULL DEFAULT 'pending'"
    )


def apply_schema(conn, db_name: str = "songhan_hotel") -> None:
    if not DB_NAME_RE.match(db_name):
        raise RuntimeError(f"Tên cơ sở dữ liệu DB_NAME không hợp lệ: {db_name!r}")

    schema_path = Path(__file__).resolve().parent / "schema.sql"
    sql_text = schema_path.read_text(encoding="utf-8")
    with conn.cursor() as cur:
        cur.execute(
            f"CREATE DATABASE IF NOT EXISTS `{db_name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        )
        cur.execute(f"USE `{db_name}`")
        for statement in [stmt.strip() for stmt in sql_text.split(";") if stmt.strip()]:
            lower = statement.lower()
            if lower.startswith("create database") or lower.startswith("use "):
                continue
            cur.execute(statement)
        _migrate_existing_tables(cur, db_name)
    conn.commit()


def seed_database() -> None:
    admin_password = os.environ.get("SEED_ADMIN_PASSWORD", "").strip()
    staff_password = os.environ.get("SEED_STAFF_PASSWORD", "").strip()
    if len(admin_password) < 5 or len(staff_password) < 5:
        raise RuntimeError(
            "Vui lòng đặt SEED_ADMIN_PASSWORD và SEED_STAFF_PASSWORD (tối thiểu 5 ký tự) trong file .env trước khi chạy seed."
        )

    app = create_app()
    with app.app_context():
        root_conn = create_connection(database="")
        try:
            apply_schema(root_conn, app.config["DB_NAME"])
        finally:
            root_conn.close()

        conn = create_connection()
        try:
            with conn.cursor() as cur:
                # Reset revenue, bookings, payments, customers, rooms, and extra users for a clean state
                cur.execute("DELETE FROM booking_status_history")
                cur.execute("DELETE FROM payments")
                cur.execute("DELETE FROM bookings")
                cur.execute("DELETE FROM customers")
                cur.execute("DELETE FROM rooms")
                cur.execute("DELETE FROM users")

                admin_hash = generate_password_hash(admin_password)
                staff_hash = generate_password_hash(staff_password)

                for user_id, name, username, role, active in STAFF_USERS:
                    pwd_hash = admin_hash if role == "admin" else staff_hash
                    cur.execute(
                        """
                        INSERT INTO users (id, name, username, password_hash, role, active)
                        VALUES (%s, %s, %s, %s, %s, %s)
                        """,
                        (user_id, name, username, pwd_hash, role, active),
                    )

                for number, rtype, capacity, price, status, amenities, description, image_url in ROOM_ROWS:
                    room_id = f"room-{number}"
                    cur.execute(
                        """
                        INSERT INTO rooms (
                          id, number, floor, type, capacity, price_per_night,
                          amenities, description, image_url, gallery_urls, status
                        )
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, '', %s)
                        """,
                        (
                            room_id,
                            number,
                            int(number[0]),
                            rtype,
                            capacity,
                            price,
                            amenities,
                            description,
                            image_url,
                            status,
                        ),
                    )

            conn.commit()
            print("Seed dữ liệu MySQL thành công (8 phòng / 3 loại, 1 admin + 1 lễ tân, doanh thu = 0).")
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()


if __name__ == "__main__":
    seed_database()
