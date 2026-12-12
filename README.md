# Khách sạn Sông Hàn — Hệ thống quản lý đặt phòng

Ứng dụng quản lý đặt phòng khách sạn gồm:
- **Frontend**: Next.js / React (`app/`, `components/`, `lib/`)
- **Backend**: Python Flask REST API (`backend/`)
- **Cơ sở dữ liệu**: MySQL (`backend/schema.sql`)

---

## 1. Cấu trúc chính

```text
SongHanHotel/
├── app/                   # Next.js App Router (trang chủ, /login, /dashboard, /bookings, /rooms, /customers, /users)
├── components/            # Giao diện React giữ nguyên thiết kế hiện có
├── lib/hotel/             # Kiểu dữ liệu, API client, AuthContext, SWR store
├── backend/
│   ├── app.py             # Entry point Flask
│   ├── config.py          # Đọc cấu hình từ biến môi trường (.env)
│   ├── db.py              # Kết nối MySQL qua PyMySQL
│   ├── auth.py            # Hash mật khẩu, tạo/xác thực token, phân quyền admin/staff
│   ├── schema.sql         # DDL tạo database và 4 bảng MySQL
│   ├── seed.py            # Script khởi tạo schema và dữ liệu mẫu vào MySQL
│   ├── requirements.txt   # Thư viện Python cần thiết
│   ├── routes/            # Blueprint REST API (auth, rooms, customers, bookings, users, dashboard)
│   └── tests/test_api.py  # Bộ kiểm thử API với MySQL
├── .env.example           # Mẫu biến môi trường cho frontend & backend (được Git track)
└── .gitignore             # Bỏ qua .env, backend/.env, node_modules, .venv, .next
```

---

## 2. Yêu cầu môi trường & Cài MySQL

- **Python** 3.11+
- **Node.js** 20+ và **pnpm** (hoặc `corepack pnpm`)
- **MySQL** 8.0+ (hoặc MariaDB tương thích MySQL)

### Cài đặt MySQL nhanh (Windows)
1. Cài **MySQL Community Server 8.x** (Windows Installer) hoặc dùng **XAMPP / MariaDB** và khởi động dịch vụ MySQL trên cổng `3306`.
2. Tạo database và user riêng cho ứng dụng (thay `<mat_khau_cua_ban>` bằng mật khẩu tự chọn):

```sql
CREATE DATABASE IF NOT EXISTS songhan_hotel
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'songhan_user'@'localhost' IDENTIFIED BY '<mat_khau_cua_ban>';
GRANT ALL PRIVILEGES ON songhan_hotel.* TO 'songhan_user'@'localhost';
FLUSH PRIVILEGES;
```

---

## 3. Cấu hình biến môi trường

Sao chép `.env.example` thành `.env` ở thư mục gốc dự án (hoặc `backend/.env`):

```powershell
Copy-Item .env.example .env
```

Chỉnh các giá trị trong `.env` (tuyệt đối không đưa mật khẩu/secret thật lên Git):
- `NEXT_PUBLIC_API_URL`: URL backend Flask (mặc định `http://localhost:5000`).
- `FLASK_SECRET_KEY`: Chuỗi bí mật ngẫu nhiên dùng ký token đăng nhập.
- `CORS_ORIGINS`: Nguồn frontend được phép gọi API (mặc định `http://localhost:3000`; nếu mở bằng `http://127.0.0.1:3000` cần thêm vào danh sách, phân cách bằng dấu phẩy).
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`: Thông tin kết nối MySQL.
- `SEED_ADMIN_PASSWORD`, `SEED_STAFF_PASSWORD`: Mật khẩu dùng khi chạy `seed.py` để tạo tài khoản mẫu.

---

## 4. Khởi tạo Database & Seed dữ liệu mẫu

### Bước 1: Tạo môi trường ảo và cài thư viện Python

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

### Bước 2: Tạo schema và nạp dữ liệu mẫu

`seed.py` đọc tên database từ `DB_NAME` và mật khẩu mẫu từ `SEED_ADMIN_PASSWORD` / `SEED_STAFF_PASSWORD` trong `.env`.

```powershell
.\.venv\Scripts\python.exe seed.py
```

Hoặc có thể import `backend/schema.sql` thủ công qua MySQL CLI (với tên DB mặc định `songhan_hotel`) rồi mới chạy `seed.py`:

```sql
SOURCE backend/schema.sql;
```

> **Lưu ý về `seed.py`**: Script dùng `INSERT ... ON DUPLICATE KEY UPDATE`, vì vậy chạy lại sẽ cập nhật lại các bản ghi mẫu cùng `id` (không xóa dữ liệu khác). Chỉ dùng cho khởi tạo hoặc demo.

Tài khoản mẫu sau khi seed:
- Quản trị viên (`admin`): `thuha`, `linh.do` — mật khẩu lấy từ `SEED_ADMIN_PASSWORD`
- Lễ tân (`staff`): `khang.tran`, `thao.le` — mật khẩu lấy từ `SEED_STAFF_PASSWORD`
- Tài khoản bị khóa (`active = 0`): `hai.vu`

---

## 5. Chạy dự án

### Chạy Backend (Flask)

```powershell
cd backend
.\.venv\Scripts\python.exe app.py
```

Backend chạy tại `http://localhost:5000` (kiểm tra nhanh bằng `GET http://localhost:5000/api/health`).

### Chạy Frontend (Next.js)

Mở terminal khác tại thư mục gốc `SongHanHotel`:

```powershell
corepack pnpm install
corepack pnpm dev
```

Mở trình duyệt tại **`http://localhost:3000`** (khớp `CORS_ORIGINS`):
- Trang chủ giới thiệu: `http://localhost:3000/`
- Đăng nhập nhân viên: `http://localhost:3000/login`
- Các màn nghiệp vụ: `/dashboard`, `/bookings`, `/rooms`, `/customers`, `/users`

---

## 6. Kiểm thử & Tóm tắt nghiệp vụ

### Lệnh kiểm thử

```powershell
# Kiểm tra TypeScript & build Frontend
.\node_modules\.bin\tsc.cmd --noEmit
corepack pnpm build

# Kiểm tra cú pháp & chạy test API Backend với MySQL (cần MySQL đang chạy)
cd backend
.\.venv\Scripts\python.exe -m compileall -q app.py config.py db.py auth.py seed.py routes tests
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

### Nghiệp vụ chính
- **Xác thực (`/api/auth/login`, `/api/auth/logout`, `/api/auth/me`)**: Hash mật khẩu bằng Werkzeug, token ký bằng `itsdangerous`, kiểm tra trạng thái `active` từ MySQL trên mỗi request.
- **Phân quyền**: `admin` có toàn quyền; `staff` thao tác đặt phòng, khách hàng, xem phòng và bị backend chặn `403` khi gọi `/api/dashboard`, `/api/users` hoặc thêm/sửa/xóa phòng.
- **Đặt phòng (`/api/bookings`, `/api/bookings/<id>/status`)**:
  - `check_out > check_in`, tổng tiền = `số đêm × price_per_night` tại thời điểm đặt.
  - Khoảng lưu trú `[check_in, check_out)` (khách mới có thể nhận phòng vào ngày khách trước trả), khóa dòng phòng (`SELECT ... FOR UPDATE`) chặn trùng lịch với `pending`, `confirmed`, `checked_in`.
  - Chặn chuyển trạng thái sai luồng; tự động đồng bộ trạng thái phòng khi `checked_in` (`occupied`) và `checked_out` (`available`).

---

## 7. Checklist thao tác Demo (sau khi có MySQL)

- [ ] Đăng nhập bằng tài khoản `admin` (`thuha`), kiểm tra `/dashboard` chuyển đổi bộ lọc `7 ngày gần nhất` / `30 ngày gần nhất` / `Tháng`.
- [ ] Vào `/rooms`: thử thêm mới và chỉnh sửa phòng; kiểm tra số phòng trùng bị báo lỗi.
- [ ] Vào `/customers`: thử thêm, sửa, tìm kiếm theo tên/SĐT/CCCD/email và mở chi tiết lịch sử đặt phòng.
- [ ] Vào `/bookings`: tạo booking hợp lệ (kiểm tra tự tính tổng tiền); thử tạo booking trùng phòng và trùng khoảng ngày để xác nhận backend trả lỗi `409`.
- [ ] Thử luồng đổi trạng thái `pending` -> `confirmed` -> `checked_in` (phòng sang `Đang ở`) -> `checked_out` (phòng về `Trống`).
- [ ] Đăng nhập bằng tài khoản `staff` (`khang.tran`): kiểm tra sidebar ẩn `Tổng quan` / `Người dùng`, truy cập `/dashboard` hoặc `/users` hiện thông báo từ chối và gọi API trực tiếp bị `403`.
- [ ] Dùng `admin` khóa 1 tài khoản tại `/users`, sau đó thử đăng nhập bằng tài khoản đó để xác nhận bị chặn (`403`).
- [ ] Đăng xuất khỏi hệ thống và xác nhận chuyển về `/login`.

---

## 8. Đối chiếu Rubric & Trạng thái hiện tại

- **Nguồn rubric đối chiếu**: `C:\Users\A\Downloads\Danh sach BTL hoc phan Python - TLU 2026.pdf` (tệp ngoài repo; trích xuất text bằng script Python stdlib — một số chữ tiếng Việt bị lỗi font khi giải mã PDF nên tóm tắt ý chính). Trong đề mẫu này, **Đề tài 4** là quản lý đặt phòng khách sạn.

| Yêu cầu | Trạng thái | Ghi chú |
| --- | --- | --- |
| Nền tảng: Đề tài 4 ghi *Python Desktop* kết nối MySQL | **Lệch đề – cần GV xác nhận** | Dự án triển khai Web (Next.js + Flask REST API); các đề Web trong PDF cho phép React + Flask và Đề tài 4 khuyến khích gọi API. Nếu GV không đồng ý Web, cần bổ sung client Desktop (chưa làm). |
| Backend Python Flask REST API | Đã cài đặt, chưa kiểm chứng với MySQL | Đã kiểm tra import ứng dụng và 21 route Flask. |
| CSDL MySQL (`users`, `rooms`, `customers`, `bookings`) | Đã cài đặt, chưa kiểm chứng với MySQL | Có khóa chính, khóa ngoại `ON DELETE RESTRICT`, `UNIQUE`, `INDEX`, `CHECK (check_out > check_in)`. |
| Đăng nhập/đăng xuất + hash mật khẩu (bảo mật) | Đã cài đặt, chưa kiểm chứng với MySQL | Dùng Werkzeug hash + token ký `itsdangerous`, kiểm tra `active` trong MySQL. |
| Phân quyền backend `admin` / `staff` | Đã cài đặt, chưa kiểm chứng với MySQL | Chặn `403` ở API, không chỉ ẩn nút trên giao diện. |
| CRUD phòng & CRUD khách hàng | Đã cài đặt, chưa kiểm chứng với MySQL | Kèm validate định dạng và kiểm tra trùng số phòng / SĐT. |
| Quản lý tài khoản nhân viên (`admin`) | Đã cài đặt, chưa kiểm chứng với MySQL | Chỉ `admin` tạo/sửa/khóa; không trả `password_hash`. |
| Đặt phòng (validate ngày, tổng tiền, chống trùng `[nhận, trả)`, luồng trạng thái) | Đã cài đặt, chưa kiểm chứng với MySQL | Dùng transaction + `SELECT ... FOR UPDATE`. |
| Tìm kiếm & lọc theo trường trên UI | Đã cài đặt, chưa kiểm chứng với MySQL | Hỗ trợ query param trên API và lọc tại các màn hình. |
| Thống kê báo cáo / Dashboard từ MySQL | Đã cài đặt, chưa kiểm chứng với MySQL | Trả số liệu tổng quan và doanh thu theo khoảng ngày; chưa có xuất file báo cáo (đề tài 4 không ghi rõ bắt buộc xuất file). |
| Tích hợp Frontend–API thay mock data | Đạt (chưa E2E với MySQL) | Đã thay mock trong `lib/hotel/store.ts` và bỏ tài khoản demo hardcode ở `login-form.tsx`. |
| Bảo vệ cấu hình (`.env.example`, `.gitignore`) | Đạt | `.env` và `backend/.env` bị ignore; `.env.example` được Git track. |
| Kiểm tra TypeScript & Production Build | Đạt | `tsc --noEmit` và `pnpm build` đều thoát mã `0`. |
| Bộ test API với MySQL (`unittest`) | **Chưa kiểm chứng – thiếu MySQL** | Máy hiện chưa chạy MySQL trên `127.0.0.1:3306` nên 4 test DB bị `skip`. |
| Kiểm thử E2E trên trình duyệt | **Chưa kiểm chứng – thiếu MySQL** | Cần khởi động MySQL, Flask và Next.js để thao tác thực tế. |
| Tài liệu báo cáo step-by-step theo yêu cầu BTL | **Thiếu** | README là hướng dẫn cài/chạy, chưa phải báo cáo BTL hoàn chỉnh để nộp. |
| Đóng gói Installer | Đề không yêu cầu | PDF rubric không nhắc đến installer; kiến trúc Web cài theo README. |
| Triển khai web server / công nghệ mở rộng (mức 9–10) | Chưa làm (tùy chọn) | Chưa cấu hình deploy production. |

### Đóng gói Installer
PDF rubric không đặt yêu cầu đóng gói installer. Với kiến trúc ứng dụng Web tách Frontend Next.js + Backend Flask + MySQL, việc đóng gói thành một bộ cài desktop đơn lẻ không phù hợp; cách cài đặt chuẩn là thực hiện theo mục 2–5 của README.

---

## 9. Kết quả kiểm tra gần nhất (`2026-12-05`)

- `.\node_modules\.bin\tsc.cmd --noEmit` → **Exit `0`** (không có lỗi TypeScript; lưu ý `next.config.mjs` có `ignoreBuildErrors: true` nên lệnh `tsc` này là bước kiểm tra type thực tế).
- `corepack pnpm build` → **Exit `0`** (build production Next.js 16.4.6 thành công cho 8 route: `/`, `/_not-found`, `/bookings`, `/customers`, `/dashboard`, `/login`, `/rooms`, `/users`).
- `.\.venv\Scripts\python.exe -m compileall -q app.py config.py db.py auth.py seed.py routes tests` → **Exit `0`**.
- `.\.venv\Scripts\python.exe -c "from app import create_app; a=create_app({'SECRET_KEY':'x'}); print('routes_count:', len(list(a.url_map.iter_rules())))"` → **Exit `0`**, `routes_count: 21`.
- `.\.venv\Scripts\python.exe -m unittest discover -s tests -v` → **Exit `0`**, `Ran 0 tests`, `OK (skipped=1)` — `HotelApiMySQLTestCase` bị bỏ qua (`MySQL không khả dụng (2003): bỏ qua test DB`), 4 test case DB **chưa được chạy**.
- `git check-ignore -v .env backend/.env` → **Exit `0`**, khớp quy tắc `.gitignore` dòng 21 & 24.
- `git check-ignore -v .env.example` → **Exit `0`** theo quy tắc phủ định `.gitignore:25:!.env.example`, và `git add -n .env.example` trả về `add '.env.example'` (exit `0`), xác nhận `.env.example` được Git track.

---

## 10. Hạn chế đã biết

- Token đăng nhập dạng stateless (`itsdangerous`): khi đăng xuất, frontend xóa token ở trình duyệt nhưng token cũ vẫn hợp lệ đến khi hết hạn (`TOKEN_MAX_AGE_DEFAULT` / `TOKEN_MAX_AGE_REMEMBER`).
- Thao tác `check-in` không ràng buộc bắt buộc phải đúng ngày `check_in` ghi trên phiếu đặt phòng (chỉ kiểm tra phòng không ở trạng thái `maintenance`/`occupied` và luồng chuyển trạng thái hợp lệ).
- Dữ liệu mẫu trong `backend/seed.py` tính ngày nhận/trả tương đối theo ngày chạy script (`date.today()`).
