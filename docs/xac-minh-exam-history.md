# P2 — Exam history (Web)

Ngày: 11/12/2026.

## Đã đối chiếu và sửa

- Hồ sơ lấy danh sách bằng GET `/exams/history`, mỗi dòng liên kết `resultId` đến trang chi tiết.
- Trang chi tiết dùng GET `/exams/history/:resultId`; API lọc theo user đăng nhập, trả điểm, thời gian, ngày nộp và review từng câu.
- Dùng `ExamAnswerReview` có bộ lọc tất cả/đúng/sai/bỏ trống; dữ liệu cũ không có review được thông báo rõ, không sinh đáp án giả.
- Hồ sơ phân biệt đang tải, lỗi, rỗng và có dữ liệu; lỗi có Thử lại. Không hiển thị số 0/Chưa làm bài thay cho trạng thái chưa tải được.
- Chi tiết có retry và trạng thái response không có dữ liệu; thời gian/điểm thiếu hiển thị Chưa có dữ liệu.
- Key theo tài khoản/resultId, abort request cũ và chỉ hiển thị response đúng lần tải. Đổi tiêu đề lịch sử để không gọi danh sách ID tăng dần là các lần thi gần đây.

## Runtime đã quan sát

Chromium headless, StrictMode, backend/PostgreSQL thật. Tạo người dùng và đề tạm có 3 câu: trả lời đúng 1, sai 1, bỏ trống 1; nộp qua API thật. Xóa các bản ghi kiểm tra riêng sau lượt chạy.

- Người dùng chưa thi: trạng thái rỗng rõ ràng.
- Chặn request danh sách: hiện lỗi, không giả danh sách rỗng. Bỏ chặn và Thử lại tải được.
- Hồ sơ có lần làm bài thật; bấm mở đúng URL resultId.
- Chi tiết và bộ lọc hiển thị 1 đúng, 1 sai, 1 bỏ trống theo đáp án đã nộp.
- Chặn request chi tiết, sau đó Thử lại: tải đúng kết quả.
- Tài khoản thứ hai không được đọc kết quả của tài khoản thứ nhất: HTTP 404.
- ID không tồn tại: trang hiển thị lỗi.
- Response result null được chèn ở cấp request: trang hiển thị không có dữ liệu.
- Không ghi nhận lỗi JavaScript uncaught; JSX và diff đã kiểm tra.

## Giới hạn

Không thay đổi contract backend hoặc bổ sung tính năng Android; `ExamHistoryActivity` vẫn thuộc checklist riêng. Lỗi/rỗng API được mô phỏng ở cấp request cho các trường hợp biên; luồng danh sách/chi tiết/kiểm tra quyền dùng backend thật. Chưa kiểm tra mọi trình duyệt hoặc nghiệm thu toàn bộ ứng dụng.
