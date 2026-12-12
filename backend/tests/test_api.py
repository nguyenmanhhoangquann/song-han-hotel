import os
import re
import sys
import unittest
from datetime import date, datetime, timedelta
from pathlib import Path

import pymysql

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from werkzeug.security import generate_password_hash  # noqa: E402

from anti_spam import rate_limiter  # noqa: E402
from app import create_app  # noqa: E402
from db import create_connection  # noqa: E402
from seed import apply_schema  # noqa: E402

DB_NAME_RE = re.compile(r"^[A-Za-z0-9_]+$")


class HotelApiMySQLTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.test_db = os.environ.get("TEST_DB_NAME", "songhan_hotel_test")
        if not DB_NAME_RE.match(cls.test_db):
            raise RuntimeError(f"Tên TEST_DB_NAME không hợp lệ: {cls.test_db!r}")

        cls.app = create_app(
            {
                "TESTING": True,
                "SECRET_KEY": os.environ.get("FLASK_SECRET_KEY") or "test-only-secret-key",
                "DB_NAME": cls.test_db,
                "BOOKING_HOLD_MINUTES": 30,
            }
        )
        with cls.app.app_context():
            try:
                root_conn = create_connection(database="")
            except pymysql.err.OperationalError as err:
                raise unittest.SkipTest(f"MySQL không khả dụng ({err.args[0]}): bỏ qua test DB")

            try:
                apply_schema(root_conn, cls.test_db)
            finally:
                root_conn.close()

    def setUp(self):
        rate_limiter.reset()
        self.client = self.app.test_client()
        with self.app.app_context():
            conn = create_connection()
            try:
                with conn.cursor() as cur:
                    cur.execute("DELETE FROM site_settings")
                    cur.execute("DELETE FROM payment_settings")
                    cur.execute("DELETE FROM booking_status_history")
                    cur.execute("DELETE FROM payments")
                    cur.execute("DELETE FROM bookings")
                    cur.execute("DELETE FROM customers")
                    cur.execute("DELETE FROM rooms")
                    cur.execute("DELETE FROM users")

                    cur.execute(
                        """
                        INSERT INTO users (id, name, username, password_hash, role, active)
                        VALUES
                          ('usr-admin', 'Admin Test', 'admin.test', %s, 'admin', 1),
                          ('usr-staff', 'Staff Test', 'staff.test', %s, 'staff', 1),
                          ('usr-locked', 'Locked User', 'locked.test', %s, 'staff', 0)
                        """,
                        (
                            generate_password_hash("Admin@123"),
                            generate_password_hash("Staff@123"),
                            generate_password_hash("Locked@123"),
                        ),
                    )
                    cur.execute(
                        """
                        INSERT INTO rooms (id, number, floor, type, capacity, price_per_night, amenities, description, image_url, gallery_urls, status)
                        VALUES
                          ('room-101', '101', 1, 'standard', 2, 650000, 'Wi-Fi, Điều hòa', 'Phòng Standard test', '', '', 'available'),
                          ('room-102', '102', 1, 'deluxe', 2, 1100000, 'Ban công', 'Phòng đang bảo trì', '', '', 'maintenance'),
                          ('room-103', '103', 1, 'suite', 3, 1800000, 'Phòng khách', 'Phòng ngừng kinh doanh', '', '', 'inactive')
                        """
                    )
                    cur.execute(
                        """
                        INSERT INTO customers (id, name, phone, id_number, email)
                        VALUES
                          ('cus-01', 'Nguyễn Văn A', '0912345678', '079190001234', 'a@example.com'),
                          ('cus-02', 'Trần Thị B', '0987654321', '079190005678', 'b@example.com')
                        """
                    )
                conn.commit()
            finally:
                conn.close()

    def _login(self, username: str, password: str):
        return self.client.post(
            "/api/auth/login",
            json={"username": username, "password": password},
        )

    def _auth_headers(self, username: str, password: str) -> dict[str, str]:
        res = self._login(username, password)
        self.assertEqual(res.status_code, 200, res.get_json())
        token = res.get_json()["token"]
        return {"Authorization": f"Bearer {token}"}

    def _register_customer_headers(self, username: str = "khach.demo", phone: str = "0905123456") -> dict[str, str]:
        res = self.client.post(
            "/api/public/register",
            json={
                "name": "Khách Demo",
                "phone": phone,
                "email": f"{username}@example.com",
                "username": username,
                "password": "Password123",
            },
        )
        self.assertEqual(res.status_code, 201, res.get_json())
        return {"Authorization": f"Bearer {res.get_json()['token']}"}

    def test_health_and_auth_flows(self):
        health = self.client.get("/api/health")
        self.assertEqual(health.status_code, 200)

        bad = self._login("admin.test", "wrongpass")
        self.assertEqual(bad.status_code, 401)

        locked = self._login("locked.test", "Locked@123")
        self.assertEqual(locked.status_code, 403)

        headers = self._auth_headers("admin.test", "Admin@123")
        me = self.client.get("/api/auth/me", headers=headers)
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.get_json()["user"]["username"], "admin.test")

    def test_rbac_admin_vs_staff(self):
        staff_headers = self._auth_headers("staff.test", "Staff@123")
        admin_headers = self._auth_headers("admin.test", "Admin@123")

        # Unauthenticated blocked
        self.assertEqual(self.client.get("/api/bookings").status_code, 401)
        self.assertEqual(self.client.get("/api/rooms").status_code, 401)

        # Staff cannot access users, dashboard, or create/edit/deactivate rooms
        self.assertEqual(self.client.get("/api/users", headers=staff_headers).status_code, 403)
        self.assertEqual(self.client.get("/api/dashboard", headers=staff_headers).status_code, 403)
        self.assertEqual(
            self.client.post(
                "/api/rooms",
                headers=staff_headers,
                json={"number": "201", "type": "standard", "capacity": 2, "pricePerNight": 700000, "status": "available"},
            ).status_code,
            403,
        )
        self.assertEqual(self.client.patch("/api/rooms/room-101/deactivate", headers=staff_headers).status_code, 403)

        # Staff can read rooms and manage customers/bookings
        self.assertEqual(self.client.get("/api/rooms", headers=staff_headers).status_code, 200)
        self.assertEqual(self.client.get("/api/customers", headers=staff_headers).status_code, 200)

        # Admin can access users and dashboard
        self.assertEqual(self.client.get("/api/users", headers=admin_headers).status_code, 200)
        self.assertEqual(self.client.get("/api/dashboard?range=7d", headers=admin_headers).status_code, 200)

    def test_rooms_customers_users_crud_and_soft_deactivate(self):
        admin_headers = self._auth_headers("admin.test", "Admin@123")
        staff_headers = self._auth_headers("staff.test", "Staff@123")

        # Create + search + update room with amenities/description/imageUrl
        r_create = self.client.post(
            "/api/rooms",
            headers=admin_headers,
            json={
                "number": "305",
                "type": "suite",
                "capacity": 3,
                "pricePerNight": 1800000,
                "amenities": ["Ban công", "Bồn tắm"],
                "description": "Suite tầng 3 hướng sông",
                "imageUrl": "https://example.com/room-305.jpg",
                "status": "available",
            },
        )
        self.assertEqual(r_create.status_code, 201)
        room_id = r_create.get_json()["id"]
        self.assertEqual(r_create.get_json()["amenities"], ["Ban công", "Bồn tắm"])

        # Create booking on room 305 -> cannot hard delete, must deactivate
        ci = (date.today() + timedelta(days=5)).isoformat()
        co = (date.today() + timedelta(days=7)).isoformat()
        b_res = self.client.post(
            "/api/bookings",
            headers=staff_headers,
            json={"customerId": "cus-01", "roomId": room_id, "guests": 2, "checkIn": ci, "checkOut": co},
        )
        self.assertEqual(b_res.status_code, 201)

        del_blocked = self.client.delete(f"/api/rooms/{room_id}", headers=admin_headers)
        self.assertEqual(del_blocked.status_code, 409)

        deact = self.client.patch(f"/api/rooms/{room_id}/deactivate", headers=admin_headers)
        self.assertEqual(deact.status_code, 200)
        self.assertEqual(deact.get_json()["status"], "inactive")

        # Public catalog hides inactive rooms
        pub_rooms = self.client.get("/api/public/rooms")
        self.assertEqual(pub_rooms.status_code, 200)
        pub_ids = {r["id"] for r in pub_rooms.get_json()}
        self.assertIn("room-101", pub_ids)
        self.assertNotIn("room-103", pub_ids)
        self.assertNotIn(room_id, pub_ids)

    def test_public_guest_booking_deposit_qr_and_anti_tamper(self):
        ci = (date.today() + timedelta(days=3)).isoformat()
        co = (date.today() + timedelta(days=6)).isoformat()  # 3 nights -> 3 * 650,000 = 1,950,000; 50% deposit = 975,000

        # Unauthenticated booking MUST be blocked (401) -> requires registration/login
        unauth = self.client.post(
            "/api/public/bookings",
            json={"roomId": "room-101", "guests": 2, "checkIn": ci, "checkOut": co},
        )
        self.assertEqual(unauth.status_code, 401)

        # Register customer account; customer CANNOT access staff/admin endpoints (403)
        customer_headers = self._register_customer_headers("khach.web", "0905123456")
        self.assertEqual(self.client.get("/api/bookings", headers=customer_headers).status_code, 403)
        self.assertEqual(self.client.get("/api/customers", headers=customer_headers).status_code, 403)
        self.assertEqual(self.client.get("/api/dashboard", headers=customer_headers).status_code, 403)

        # Exceeds room capacity -> 400
        too_many = self.client.post(
            "/api/public/bookings",
            headers=customer_headers,
            json={
                "guestName": "Khách Web",
                "phone": "0905123456",
                "roomId": "room-101",
                "guests": 5,
                "checkIn": ci,
                "checkOut": co,
            },
        )
        self.assertEqual(too_many.status_code, 400)

        # Valid booking with tampered price/status -> server ignores tampered values
        res = self.client.post(
            "/api/public/bookings",
            headers=customer_headers,
            json={
                "guestName": "Khách Website",
                "phone": "0905123456",
                "email": "khach@example.com",
                "roomId": "room-101",
                "guests": 2,
                "checkIn": ci,
                "checkOut": co,
                "pricePerNight": 1,
                "totalPrice": 1,
                "depositAmount": 1,
                "status": "confirmed",
            },
        )
        self.assertEqual(res.status_code, 201, res.get_json())
        payload = res.get_json()
        booking = payload["booking"]
        payment_info = payload["paymentInfo"]

        self.assertTrue(booking["code"].startswith("SH-"))
        self.assertEqual(booking["status"], "pending")
        self.assertEqual(booking["pricePerNight"], 650000)
        self.assertEqual(booking["totalPrice"], 1950000)
        self.assertEqual(booking["depositAmount"], 975000)
        self.assertEqual(booking["paidAmount"], 0)
        self.assertEqual(booking["remainingAmount"], 1950000)
        self.assertIsNotNone(booking["holdExpiresAt"])
        self.assertFalse(payment_info["configured"])
        self.assertEqual(payment_info["qrImageUrl"], "")
        self.assertEqual(payment_info["depositAmount"], 975000)
        self.assertEqual(payment_info["transferContent"], booking["code"])
        self.assertEqual(payment_info["message"], "Vui lòng liên hệ khách sạn để thanh toán")
        self.assertTrue(payment_info["manualVerificationRequired"])

        # Admin configures real payment QR/bank settings; staff is blocked (403)
        staff_headers = self._auth_headers("staff.test", "Staff@123")
        admin_headers = self._auth_headers("admin.test", "Admin@123")
        self.assertEqual(
            self.client.put(
                "/api/settings/payment",
                headers=staff_headers,
                json={"bankName": "Vietcombank", "accountNumber": "123456789"},
            ).status_code,
            403,
        )
        cfg = self.client.put(
            "/api/settings/payment",
            headers=admin_headers,
            json={
                "bankName": "Timo Digital Bank by BVBank",
                "accountNumber": "9021534170140",
                "accountName": "Nguyen Manh Hoang Quan",
                "qrImageUrl": "/images/qr-payment.jpg",
            },
        )
        self.assertEqual(cfg.status_code, 200)
        self.assertTrue(cfg.get_json()["configured"])

        # Accidental pending click does NOT block the room until guest clicks "Tôi đã chuyển khoản"
        rep_first = self.client.post(
            f"/api/public/bookings/{booking['code']}/report-transfer",
            json={"phone": "0905123456"},
        )
        self.assertEqual(rep_first.status_code, 200)

        # Now that guest reported deposit transfer, overlapping booking IS blocked -> 409
        overlap = self.client.post(
            "/api/public/bookings",
            headers=customer_headers,
            json={
                "guestName": "Khách Trùng",
                "phone": "0905999888",
                "roomId": "room-101",
                "guests": 1,
                "checkIn": (date.today() + timedelta(days=4)).isoformat(),
                "checkOut": (date.today() + timedelta(days=7)).isoformat(),
            },
        )
        self.assertEqual(overlap.status_code, 409)

        # Same-day turnover (checkIn == previous checkOut) is allowed
        turnover = self.client.post(
            "/api/public/bookings",
            headers=customer_headers,
            json={
                "guestName": "Khách Tiếp Theo",
                "phone": "0905777666",
                "roomId": "room-101",
                "guests": 2,
                "checkIn": co,
                "checkOut": (date.today() + timedelta(days=8)).isoformat(),
            },
        )
        self.assertEqual(turnover.status_code, 201)

        # Public lookup by code + phone
        lookup = self.client.get(f"/api/public/bookings/{booking['code']}?phone=0905123456")
        self.assertEqual(lookup.status_code, 200)
        self.assertEqual(lookup.get_json()["booking"]["status"], "deposit_reported")

    def test_deposit_confirmation_balance_payment_and_status_history(self):
        staff_headers = self._auth_headers("staff.test", "Staff@123")
        admin_headers = self._auth_headers("admin.test", "Admin@123")
        customer_headers = self._register_customer_headers("khach.coc", "0911223344")
        ci = (date.today() + timedelta(days=1)).isoformat()
        co = (date.today() + timedelta(days=3)).isoformat()  # 2 nights = 1,300,000; deposit = 650,000

        create = self.client.post(
            "/api/public/bookings",
            headers=customer_headers,
            json={
                "guestName": "Nguyễn Cọc",
                "phone": "0911223344",
                "roomId": "room-101",
                "guests": 2,
                "checkIn": ci,
                "checkOut": co,
            },
        )
        self.assertEqual(create.status_code, 201)
        booking_id = create.get_json()["booking"]["id"]

        # Dashboard while only pending (accidental click, not reported deposit yet): totalBookingValue & collectedAmount MUST be 0
        dash_before = self.client.get("/api/dashboard?range=7d", headers=admin_headers).get_json()
        self.assertEqual(dash_before["financials"]["totalBookingValue"], 0)
        self.assertEqual(dash_before["financials"]["collectedAmount"], 0)
        self.assertEqual(dash_before["financials"]["receivableAmount"], 0)

        # Mismatched deposit rejected without allowMismatch + note -> 400
        underpaid = self.client.post(
            f"/api/bookings/{booking_id}/confirm-deposit",
            headers=staff_headers,
            json={"amount": 100000, "method": "bank_transfer"},
        )
        self.assertEqual(underpaid.status_code, 400)

        # Staff confirms exact 50% deposit -> pending -> confirmed, payment recorded with staff id
        confirm = self.client.post(
            f"/api/bookings/{booking_id}/confirm-deposit",
            headers=staff_headers,
            json={"amount": 650000, "method": "bank_transfer", "referenceCode": "FT261212001"},
        )
        self.assertEqual(confirm.status_code, 200, confirm.get_json())
        self.assertEqual(confirm.get_json()["booking"]["status"], "confirmed")
        self.assertEqual(confirm.get_json()["booking"]["paidAmount"], 650000)
        self.assertEqual(confirm.get_json()["booking"]["remainingAmount"], 650000)
        self.assertEqual(confirm.get_json()["payment"]["confirmedBy"], "usr-staff")

        # Dashboard AFTER deposit confirmation: total = 1,300,000, collected = 650,000, receivable = 650,000
        dash_mid = self.client.get("/api/dashboard?range=7d", headers=admin_headers).get_json()
        self.assertEqual(dash_mid["financials"]["totalBookingValue"], 1300000)
        self.assertEqual(dash_mid["financials"]["collectedAmount"], 650000)
        self.assertEqual(dash_mid["financials"]["receivableAmount"], 650000)

        # Overpaying remaining balance rejected -> 400
        overpay = self.client.post(
            f"/api/bookings/{booking_id}/payments",
            headers=staff_headers,
            json={"amount": 900000, "method": "cash"},
        )
        self.assertEqual(overpay.status_code, 400)

        # Check-in -> room becomes occupied
        checkin = self.client.patch(
            f"/api/bookings/{booking_id}/status",
            headers=staff_headers,
            json={"status": "checked_in", "note": "Khách nhận phòng lúc 14:00"},
        )
        self.assertEqual(checkin.status_code, 200)
        self.assertEqual(checkin.get_json()["room"]["status"], "occupied")

        # Check-out with payRemaining=True -> balance payment recorded, room available
        checkout = self.client.patch(
            f"/api/bookings/{booking_id}/status",
            headers=staff_headers,
            json={"status": "checked_out", "payRemaining": True, "paymentMethod": "cash"},
        )
        self.assertEqual(checkout.status_code, 200)
        self.assertEqual(checkout.get_json()["booking"]["paidAmount"], 1300000)
        self.assertEqual(checkout.get_json()["booking"]["remainingAmount"], 0)
        self.assertEqual(checkout.get_json()["room"]["status"], "available")

        # Dashboard AFTER final payment: collected = 1,300,000, receivable = 0
        dash_after = self.client.get("/api/dashboard?range=7d", headers=admin_headers).get_json()
        self.assertEqual(dash_after["financials"]["collectedAmount"], 1300000)
        self.assertEqual(dash_after["financials"]["receivableAmount"], 0)

        # Booking detail returns full payments and status history
        detail = self.client.get(f"/api/bookings/{booking_id}", headers=staff_headers)
        self.assertEqual(detail.status_code, 200)
        data = detail.get_json()
        self.assertEqual(len(data["payments"]), 2)
        self.assertEqual([h["toStatus"] for h in data["statusHistory"]], ["pending", "confirmed", "checked_in", "checked_out"])

    def test_pending_hold_expiry_releases_room(self):
        customer_headers = self._register_customer_headers("khach.hethan", "0933445566")
        ci = (date.today() + timedelta(days=10)).isoformat()
        co = (date.today() + timedelta(days=12)).isoformat()

        first = self.client.post(
            "/api/public/bookings",
            headers=customer_headers,
            json={
                "guestName": "Khách Hết Hạn",
                "phone": "0933445566",
                "roomId": "room-101",
                "guests": 2,
                "checkIn": ci,
                "checkOut": co,
            },
        )
        self.assertEqual(first.status_code, 201)
        first_id = first.get_json()["booking"]["id"]

        # Force hold_expires_at into the past
        with self.app.app_context():
            conn = create_connection()
            try:
                with conn.cursor() as cur:
                    past = (datetime.now() - timedelta(minutes=5)).strftime("%Y-%m-%d %H:%M:%S")
                    cur.execute("UPDATE bookings SET hold_expires_at = %s WHERE id = %s", (past, first_id))
                conn.commit()
            finally:
                conn.close()

        # New guest can now book the exact same dates because the expired hold is auto-released
        second = self.client.post(
            "/api/public/bookings",
            headers=customer_headers,
            json={
                "guestName": "Khách Mới",
                "phone": "0944556677",
                "roomId": "room-101",
                "guests": 2,
                "checkIn": ci,
                "checkOut": co,
            },
        )
        self.assertEqual(second.status_code, 201, second.get_json())

        # Verify first booking was transitioned to expired
        staff_headers = self._auth_headers("staff.test", "Staff@123")
        detail = self.client.get(f"/api/bookings/{first_id}", headers=staff_headers)
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.get_json()["booking"]["status"], "expired")

    def test_guest_report_transfer_does_not_auto_confirm_and_blocks_duplicate_deposit(self):
        staff_headers = self._auth_headers("staff.test", "Staff@123")
        admin_headers = self._auth_headers("admin.test", "Admin@123")
        customer_headers = self._register_customer_headers("khach.baock", "0966778899")
        ci = (date.today() + timedelta(days=15)).isoformat()
        co = (date.today() + timedelta(days=17)).isoformat()  # 2 nights = 1,300,000; deposit = 650,000

        create = self.client.post(
            "/api/public/bookings",
            headers=customer_headers,
            json={
                "guestName": "Khách Báo Chuyển",
                "phone": "0966778899",
                "roomId": "room-101",
                "guests": 2,
                "checkIn": ci,
                "checkOut": co,
            },
        )
        self.assertEqual(create.status_code, 201)
        booking_id = create.get_json()["booking"]["id"]
        booking_code = create.get_json()["booking"]["code"]

        # Guest clicks "Tôi đã chuyển khoản"
        rep = self.client.post(
            f"/api/public/bookings/{booking_code}/report-transfer",
            json={"phone": "0966778899"},
        )
        self.assertEqual(rep.status_code, 200, rep.get_json())
        self.assertEqual(rep.get_json()["booking"]["status"], "deposit_reported")
        self.assertEqual(rep.get_json()["booking"]["paidAmount"], 0)
        self.assertIsNotNone(rep.get_json()["booking"]["depositReportedAt"])

        # MUST NOT record payment or add to Dashboard collectedAmount yet
        dash_before = self.client.get("/api/dashboard?range=7d", headers=admin_headers).get_json()
        self.assertEqual(dash_before["financials"]["collectedAmount"], 0)
        self.assertEqual(dash_before["bookings"]["byStatus"]["deposit_reported"], 1)

        detail_before = self.client.get(f"/api/bookings/{booking_id}", headers=staff_headers).get_json()
        self.assertEqual(len(detail_before["payments"]), 0)

        # Staff manually confirms deposit after checking bank app
        confirm = self.client.post(
            f"/api/bookings/{booking_id}/confirm-deposit",
            headers=staff_headers,
            json={"amount": 650000, "method": "bank_transfer", "referenceCode": booking_code},
        )
        self.assertEqual(confirm.status_code, 200, confirm.get_json())
        self.assertEqual(confirm.get_json()["booking"]["status"], "confirmed")
        self.assertEqual(confirm.get_json()["booking"]["paidAmount"], 650000)

        # Duplicate deposit confirmation MUST be blocked (409)
        dup_confirm = self.client.post(
            f"/api/bookings/{booking_id}/confirm-deposit",
            headers=staff_headers,
            json={"amount": 650000, "method": "bank_transfer"},
        )
        self.assertEqual(dup_confirm.status_code, 409)

    def test_anti_spam_idempotency_pending_quota_and_ip_rate_limit(self):
        customer_headers = self._register_customer_headers("khach.spam", "0919000111")
        # 1. Idempotency: retrying with the same Idempotency-Key returns the same booking (200)
        d1 = (date.today() + timedelta(days=20)).isoformat()
        d2 = (date.today() + timedelta(days=21)).isoformat()
        first = self.client.post(
            "/api/public/bookings",
            headers={**customer_headers, "Idempotency-Key": "req-unique-001"},
            json={
                "guestName": "Khách Idempotent",
                "phone": "0919000111",
                "roomId": "room-101",
                "guests": 2,
                "checkIn": d1,
                "checkOut": d2,
            },
        )
        self.assertEqual(first.status_code, 201, first.get_json())
        retry = self.client.post(
            "/api/public/bookings",
            headers={**customer_headers, "Idempotency-Key": "req-unique-001"},
            json={
                "guestName": "Khách Idempotent",
                "phone": "0919000111",
                "roomId": "room-101",
                "guests": 2,
                "checkIn": d1,
                "checkOut": d2,
            },
        )
        self.assertEqual(retry.status_code, 200)
        self.assertEqual(retry.get_json()["booking"]["id"], first.get_json()["booking"]["id"])

        # 2. Per-phone pending quota (default max = 2): 2nd succeeds, 3rd blocked with 429
        second = self.client.post(
            "/api/public/bookings",
            headers=customer_headers,
            json={
                "guestName": "Khách Idempotent",
                "phone": "0919000111",
                "roomId": "room-101",
                "guests": 2,
                "checkIn": (date.today() + timedelta(days=22)).isoformat(),
                "checkOut": (date.today() + timedelta(days=23)).isoformat(),
            },
        )
        self.assertEqual(second.status_code, 201, second.get_json())

        third_same_phone = self.client.post(
            "/api/public/bookings",
            headers=customer_headers,
            json={
                "guestName": "Khách Idempotent",
                "phone": "0919000111",
                "roomId": "room-101",
                "guests": 2,
                "checkIn": (date.today() + timedelta(days=24)).isoformat(),
                "checkOut": (date.today() + timedelta(days=25)).isoformat(),
            },
        )
        self.assertEqual(third_same_phone.status_code, 429)

        # 3. IP rate limit (default max = 5 per window): requests 4 & 5 hit limit, 6th blocked with 429 + Retry-After
        for offset in (26, 28):
            self.client.post(
                "/api/public/bookings",
                headers=customer_headers,
                json={
                    "guestName": "Khách Khác",
                    "phone": f"09190002{offset}",
                    "roomId": "room-101",
                    "guests": 1,
                    "checkIn": (date.today() + timedelta(days=offset)).isoformat(),
                    "checkOut": (date.today() + timedelta(days=offset + 1)).isoformat(),
                },
            )

        rate_limited = self.client.post(
            "/api/public/bookings",
            headers=customer_headers,
            json={
                "guestName": "Khách Spam IP",
                "phone": "0919000999",
                "roomId": "room-101",
                "guests": 1,
                "checkIn": (date.today() + timedelta(days=30)).isoformat(),
                "checkOut": (date.today() + timedelta(days=31)).isoformat(),
            },
        )
        self.assertEqual(rate_limited.status_code, 429)
        self.assertIn("Retry-After", rate_limited.headers)

    def test_admin_and_staff_can_update_cover_and_room_images(self):
        import io

        admin_headers = self._auth_headers("admin.test", "Admin@123")
        staff_headers = self._auth_headers("staff.test", "Staff@123")
        customer_headers = self._register_customer_headers("khach.media", "0905666777")

        # Customer must be blocked
        self.assertEqual(
            self.client.put(
                "/api/settings/site",
                headers=customer_headers,
                json={"heroImageUrl": "https://example.com/hero.jpg"},
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.patch(
                "/api/rooms/room-101/images",
                headers=customer_headers,
                json={"imageUrl": "https://example.com/r1.jpg", "galleryUrls": ["https://example.com/r1.jpg"]},
            ).status_code,
            403,
        )

        # Admin updates hero cover image
        hero_res = self.client.put(
            "/api/settings/site",
            headers=admin_headers,
            json={"heroImageUrl": "https://example.com/hero-new.jpg"},
        )
        self.assertEqual(hero_res.status_code, 200, hero_res.get_json())
        self.assertEqual(hero_res.get_json()["heroImageUrl"], "https://example.com/hero-new.jpg")

        pub_site = self.client.get("/api/public/site-settings")
        self.assertEqual(pub_site.status_code, 200)
        self.assertEqual(pub_site.get_json()["heroImageUrl"], "https://example.com/hero-new.jpg")

        # Staff uploads a file and updates room-101 photos
        upload_res = self.client.post(
            "/api/settings/upload-image",
            headers=staff_headers,
            data={"file": (io.BytesIO(b"\x89PNG\r\n\x1a\nfake"), "room-demo.png")},
            content_type="multipart/form-data",
        )
        self.assertEqual(upload_res.status_code, 201, upload_res.get_json())
        uploaded_url = upload_res.get_json()["url"]
        self.assertTrue(uploaded_url.startswith("/api/uploads/"))

        try:
            serve_res = self.client.get(uploaded_url)
            self.assertEqual(serve_res.status_code, 200)
            serve_res.close()

            room_img_res = self.client.patch(
                "/api/rooms/room-101/images",
                headers=staff_headers,
                json={
                    "imageUrl": uploaded_url,
                    "galleryUrls": [uploaded_url, "https://example.com/r2.jpg", "https://example.com/r3.jpg"],
                },
            )
            self.assertEqual(room_img_res.status_code, 200, room_img_res.get_json())
            updated = room_img_res.get_json()
            self.assertEqual(updated["imageUrl"], uploaded_url)
            self.assertEqual(len(updated["galleryUrls"]), 3)

            pub_rooms = self.client.get("/api/public/rooms").get_json()
            r101 = next(r for r in pub_rooms if r["id"] == "room-101")
            self.assertEqual(r101["imageUrl"], uploaded_url)
            self.assertEqual(len(r101["galleryUrls"]), 3)
        finally:
            filename = uploaded_url.split("/")[-1]
            uploaded_file = BACKEND_DIR.parent / "public" / "uploads" / filename
            if uploaded_file.exists():
                uploaded_file.unlink()


if __name__ == "__main__":
    unittest.main()
