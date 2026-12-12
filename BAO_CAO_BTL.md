# BÁO CÁO BÀI TẬP LỚN HỌC PHẦN PYTHON
**Đề tài:** Hệ thống quản lý đặt phòng Khách sạn Sông Hàn (`SongHanHotel`)

---

## 1. Giới thiệu & Mô tả chức năng

Hệ thống quản lý đặt phòng **Khách sạn Sông Hàn** hỗ trợ lễ tân và quản trị viên quản lý phòng, khách hàng, đơn đặt phòng, tài khoản nhân viên và theo dõi doanh thu/tình trạng phòng theo thời gian thực.

### Các chức năng chính
1. **Xác thực & Phân quyền (`admin` / `staff`):**
   - Đăng nhập bằng tên đăng nhập và mật khẩu (`/login`), mật khẩu được băm bằng Werkzeug (`generate_password_hash` / `check_password_hash`), cấp token ký bằng `itsdangerous`.
   - Kiểm tra trạng thái hoạt động (`active`) của tài khoản từ MySQL trên mỗi request.
   - Phân quyền tại cả giao diện (ẩn menu không có quyền) và backend (trả về mã `403 Forbidden` khi `staff` gọi `/api/dashboard`, `/api/users` hoặc thêm/sửa phòng).
2. **Quản lý phòng (`/rooms`):**
   - Xem danh sách phòng, tìm kiếm và lọc theo loại phòng (`standard`, `superior`, `deluxe`, `suite`, `family`), trạng thái (`available`, `occupied`, `maintenance`).
   - Thêm mới và chỉnh sửa thông tin phòng (chỉ `admin`), kiểm tra trùng số phòng.
3. **Quản lý khách hàng (`/customers`):**
   - Xem danh sách, tìm kiếm theo tên, số điện thoại, CCCD/hộ chiếu, email.
   - Thêm mới, chỉnh sửa thông tin khách hàng và xem chi tiết lịch sử đặt phòng.
4. **Quản lý đặt phòng (`/bookings`):**
   - Tạo đơn đặt phòng mới: kiểm tra ngày trả phòng `check_out > check_in`, tự động tính `total_price = số đêm × price_per_night`.
   - Chống trùng lịch đặt phòng trong transaction với khóa dòng (`SELECT ... FOR UPDATE`) theo khoảng `[check_in, check_out)` đối với các đơn `pending`, `confirmed`, `checked_in`.
   - Chuyển trạng thái đơn đặt phòng đúng luồng nghiệp vụ (`pending` → `confirmed` → `checked_in` → `checked_out`, hoặc `cancelled`) và tự động cập nhật trạng thái phòng (`occupied` / `available`).
5. **Thống kê Dashboard (`/dashboard` — chỉ `admin`):**
   - Thống kê chỉ số KPI tổng quan, biểu đồ doanh thu theo khoảng ngày (`7d`, `30d`, tháng), tỷ lệ trạng thái booking và danh sách đặt phòng gần đây.
6. **Quản lý tài khoản nhân viên (`/users` — chỉ `admin`):**
   - Tạo tài khoản nhân viên mới, cập nhật thông tin, khóa/mở khóa tài khoản (`active`).

---

## 2. Công nghệ sử dụng

- **Frontend:** Next.js `16.4.6` (App Router), React `19`, TypeScript `5.7.3`, Tailwind CSS `^4.3.3`, SWR `^2.5.1`, Recharts `3.8.0`, Lucide Icons.
- **Backend:** Python (`3.14.4` trong `.venv`), Flask (`>=3.1,<4.0`), `flask-cors`, `PyMySQL`, `python-dotenv`, `cryptography`, `Werkzeug`, `itsdangerous`.
- **Cơ sở dữ liệu:** MySQL (InnoDB, bảng mã `utf8mb4_unicode_ci`).

---

## 3. Thiết kế Cơ sở dữ liệu (`backend/schema.sql`)

CSDL `songhan_hotel` gồm 4 bảng chính:

1. **`users`** (Tài khoản nhân viên):
   - `id` (`VARCHAR(36)`, PK), `name`, `username` (`UNIQUE`), `password_hash`, `role` (`ENUM('admin', 'staff')`), `active` (`TINYINT(1)`), `created_at`.
2. **`rooms`** (Danh sách phòng):
   - `id` (`VARCHAR(36)`, PK), `number` (`UNIQUE`), `floor`, `type` (`ENUM('standard','superior','deluxe','suite','family')`), `capacity`, `price_per_night`, `status` (`ENUM('available','occupied','maintenance')`).
3. **`customers`** (Khách hàng):
   - `id` (`VARCHAR(36)`, PK), `name`, `phone` (`UNIQUE`), `id_number`, `email`, `created_at`.
4. **`bookings`** (Đơn đặt phòng):
   - `id` (`VARCHAR(36)`, PK), `code` (`UNIQUE`), `customer_id` (FK → `customers.id`), `room_id` (FK → `rooms.id`), `check_in` (`DATE`), `check_out` (`DATE`), `price_per_night`, `total_price`, `status` (`ENUM('pending','confirmed','checked_in','checked_out','cancelled')`), `created_at`.
   - Ràng buộc: `CHECK (check_out > check_in)`, `ON DELETE RESTRICT` cho cả `customer_id` và `room_id`.

---

## 4. Hướng dẫn cài đặt & khởi chạy từng bước

### Bước 1: Chuẩn bị môi trường & MySQL
- Cài đặt **Python 3.11+**, **Node.js 20+**, **pnpm**, và **MySQL Server 8.0+** (đang chạy trên cổng `3306`).
- Tạo database `songhan_hotel` và tài khoản MySQL có quyền trên database đó.

### Bước 2: Cấu hình biến môi trường (`.env`)
Sao chép tệp mẫu `.env.example` thành `.env` tại thư mục gốc dự án:
```powershell
Copy-Item .env.example .env
```
Điền các giá trị phù hợp vào `.env` (không chia sẻ hoặc commit `.env` lên Git):
- `NEXT_PUBLIC_API_URL=http://localhost:5000`
- `FLASK_SECRET_KEY=<chuoi-bi-mat-ngau-nhien>`
- `CORS_ORIGINS=http://localhost:3000`
- `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_USER=<user-mysql>`, `DB_PASSWORD=<mat-khau-mysql>`, `DB_NAME=songhan_hotel`
- `SEED_ADMIN_PASSWORD=<mat-khau-mau-admin>`, `SEED_STAFF_PASSWORD=<mat-khau-mau-staff>`

### Bước 3: Cài thư viện Backend & nạp dữ liệu mẫu
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe seed.py
```

### Bước 4: Khởi chạy Backend (Flask)
```powershell
cd backend
.\.venv\Scripts\python.exe app.py
```
Kiểm tra endpoint sức khỏe: `GET http://localhost:5000/api/health`.

### Bước 5: Khởi chạy Frontend (Next.js)
Mở terminal khác tại thư mục gốc `SongHanHotel`:
```powershell
corepack pnpm install
corepack pnpm dev
```
Truy cập ứng dụng tại `http://localhost:3000` (`/login` để đăng nhập).

---

## 5. Minh họa giao diện Demo (Chỗ trống chèn ảnh)

> *Hướng dẫn: Chụp ảnh màn hình khi chạy thực tế với MySQL và chèn vào các vị trí dưới đây trước khi xuất file nộp.*

1. **Trang chủ & Đăng nhập (`/`, `/login`):**
   - `[Chèn ảnh 01: Giao diện trang chủ / đăng nhập hệ thống]`
2. **Tổng quan Dashboard (`/dashboard`):**
   - `[Chèn ảnh 02: Giao diện Dashboard thống kê KPI & biểu đồ doanh thu]`
3. **Quản lý đặt phòng (`/bookings`):**
   - `[Chèn ảnh 03: Danh sách đặt phòng & form tạo booking mới]`
   - `[Chèn ảnh 04: Thông báo chặn trùng lịch hoặc chuyển trạng thái booking]`
4. **Quản lý phòng (`/rooms`) & Khách hàng (`/customers`):**
   - `[Chèn ảnh 05: Giao diện danh sách phòng / thêm mới phòng]`
   - `[Chèn ảnh 06: Giao diện danh sách khách hàng & lịch sử đặt phòng]`
5. **Phân quyền & Quản lý nhân viên (`/users`):**
   - `[Chèn ảnh 07: Giao diện quản lý tài khoản nhân viên (admin) & màn hình từ chối truy cập (staff)]`

---

## 6. Kết quả kiểm thử

### Kiểm thử cập nhật ngày `2026-12-12`
- **MySQL + seed:** MySQL kết nối được; chạy `backend/seed.py` thành công.
- **Backend API tests:** `python -m unittest discover -s tests -v` — `Ran 4 tests`, tất cả **OK** (4/4 pass, không skip). Bao gồm xác thực, RBAC, CRUD/tìm kiếm và quy tắc booking/trạng thái.
- **Flask health:** `GET http://127.0.0.1:5000/api/health` trả `200` và `{"status":"ok"}`.
- **Frontend:** `tsc --noEmit` thành công; `pnpm build` thành công, Next.js tạo 8 route.
- **Kiểm tra trình duyệt:** Trang chủ tại `http://localhost:3000/` tải thành công; tiêu đề và nội dung trang hiển thị. Đây chưa phải kiểm thử E2E nghiệp vụ qua đăng nhập và các thao tác CRUD/booking.
- **Giới hạn:** Chưa chụp ảnh các luồng quản trị/booking. PDF rubric gốc không có sẵn tại đường dẫn được README tham chiếu, vì vậy đối chiếu nền tảng vẫn cần xác nhận với giảng viên.

---

## 7. Đối chiếu Rubric đề bài & Các mục chưa hoàn tất

- **Ghi chú nguồn đối chiếu:** Tệp PDF đề bài được tham chiếu trong `README.md` tại `C:\Users\A\Downloads\Danh sach BTL hoc phan Python - TLU 2026.pdf` hiện **không còn tồn tại** tại đường dẫn này vào ngày `2026-12-12`, nên phần đối chiếu dưới đây dựa trên bảng tổng hợp rubric đã ghi nhận trong `README.md` (mục 8):

| Tiêu chí | Trạng thái hiện tại | Ghi chú |
| --- | --- | --- |
| Nền tảng ứng dụng (Đề tài 4 trong PDF ghi *Python Desktop* kết nối MySQL) | **Lệch đề – cần GV xác nhận** | Dự án hiện triển khai dạng Web (Next.js + Flask REST API). Cần xác nhận với giảng viên hoặc bổ sung client Desktop nếu bắt buộc. |
| Backend Flask API, CSDL MySQL, xác thực, phân quyền, CRUD, đặt phòng | **Đã kiểm chứng qua 4 test API** | Seed MySQL thành công; 4/4 test backend pass. |
| Nạp dữ liệu mẫu (`seed.py`) & bộ test API (`test_api.py`) | **Đạt kiểm thử** | Seed thành công; 4/4 test DB pass. |
| Kiểm thử E2E trên trình duyệt (đăng nhập, CRUD, đặt phòng, dashboard) | **Chưa hoàn tất** | Trang chủ tải được; chưa thao tác các luồng đăng nhập/CRUD/booking/dashboard trên UI. |
| Tài liệu báo cáo BTL | **Có bản nháp** | Kết quả kiểm thử đã cập nhật; còn thiếu ảnh demo và xác nhận rubric gốc. |

---

## 8. Hạn chế đã biết

1. **Token đăng nhập dạng stateless (`itsdangerous`):** Khi đăng xuất, frontend xóa token ở trình duyệt nhưng token cũ vẫn có hiệu lực cho đến khi hết thời hạn (`TOKEN_MAX_AGE_DEFAULT` / `TOKEN_MAX_AGE_REMEMBER`).
2. **Ràng buộc ngày `check-in`:** Thao tác chuyển sang `checked_in` hiện kiểm tra luồng trạng thái hợp lệ và phòng không ở trạng thái `maintenance`/`occupied`, chưa ràng buộc bắt buộc phải đúng ngày `check_in` trên đơn.
3. **Dữ liệu mẫu động theo ngày chạy:** `backend/seed.py` tính ngày nhận/trả tương đối theo `date.today()`.
4. **Xuất báo cáo ra tệp (Excel/PDF):** Hệ thống mới hiển thị thống kê trực tiếp trên Dashboard, chưa có chức năng xuất file báo cáo.
