# Nhiệm vụ Anti — hoàn thiện và kiểm chứng BTL Sông Hàn

Làm trực tiếp trong `C:\Users\A\lamviec\SongHanHotel`. Trước tiên đọc README, backend, schema, tests và rubric/đề gốc nếu có trong thư mục. Giữ nguyên giao diện và cấu trúc hiện tại; không dựng lại frontend, không thêm framework/dependency nếu không thật sự cần. Không ghi đè hoặc xóa dữ liệu người dùng. Không commit/push GitHub nếu chưa được chủ dự án yêu cầu.

## Mục tiêu
Hoàn thiện phần bàn giao còn thiếu và kiểm chứng trung thực dự án quản lý đặt phòng khách sạn (Next.js/React + Python Flask + MySQL).

## Việc cần làm
1. **Đối chiếu rubric gốc** nếu tìm thấy trong thư mục/repo. Lập checklist ngắn cho từng yêu cầu: đạt, thiếu, chưa kiểm chứng. Không tự suy diễn tiêu chí nếu không có rubric.
2. **Chạy xác minh hiện trạng**: TypeScript, production build, Python compile, và test API. Ghi chính xác lệnh, exit code, số test chạy/qua/thất bại, nguyên nhân nếu bị chặn. Không báo test pass nếu MySQL chưa chạy hoặc test chưa thực thi.
3. **Khắc phục lỗi thực tế tìm được** trong phạm vi tối thiểu; ưu tiên lỗi backend/nghiệp vụ và kết nối FE–API. Không thay đổi UI ngoài yêu cầu.
4. **Tạo tài liệu bàn giao trong repo** nếu còn thiếu: hướng dẫn cài MySQL, cấu hình `.env` (chỉ placeholder, tuyệt đối không ghi password/secret thật), seed dữ liệu, chạy test, khởi động backend/frontend, tài khoản mẫu theo biến môi trường, và checklist thao tác/demo. Cập nhật README hiện có thay vì nhân đôi nội dung.
5. **Kiểm tra yêu cầu installer** trong đề. Chỉ làm installer nếu rubric bắt buộc và có thể đóng gói phù hợp kiến trúc web + MySQL; nếu không khả thi/hợp lý, ghi rõ cách cài đặt thay thế và lý do trong checklist, không tạo installer giả.
6. **Bảo vệ cấu hình**: `.env` và `backend/.env` phải bị Git ignore; `.env.example` phải được Git track. Không in hoặc đưa thông tin xác thực vào báo cáo.
7. Không cài/chạy dịch vụ hệ thống MySQL, không thay đổi máy ngoài repo, và không push/commit nếu chưa được chủ dự án cho phép. Nếu MySQL chưa có, dừng phần cần DB và báo blocker cụ thể; không giả lập kết quả MySQL.

## Điều kiện hoàn thành
- Các lệnh frontend và Python được chạy thật, kết quả ghi trong phần bàn giao.
- Kết quả test DB phân biệt rõ: pass / fail / không chạy do thiếu MySQL.
- Checklist đề bài và mục chưa hoàn tất được ghi rõ trong `README.md` hoặc tài liệu báo cáo ngắn trong repo.
- Liệt kê chính xác file đã sửa/tạo và các bước người dùng cần làm tiếp.

Khi xong, trả lời ngắn gọn bằng tiếng Việt: file đã thay đổi, lệnh và kết quả kiểm tra thực tế, blocker còn lại, và có đủ điều kiện nộp hay chưa. Không tuyên bố hoàn tất nếu còn tiêu chí bắt buộc chưa xác minh.