# Xác minh runtime — ExamTakingPage

Ngày: 11/12/2026.

## Môi trường

- Chromium headless, ứng dụng Vite local bật React StrictMode.
- Backend Express và PostgreSQL đang chạy thật.
- Tài khoản và đề thi hai câu được tạo riêng cho lượt kiểm tra; các bản ghi người dùng, đề, câu hỏi, phiên, đáp án và kết quả tạm được xóa sau mỗi lượt.
- Kịch bản chạy tạm ngoài repository, không thêm thư mục test hoặc gọi Postman.

## Kết quả

- Đăng nhập tài khoản kiểm tra thành công.
- StrictMode: chỉ một POST start.
- Reload sau chọn đáp án: giữ đủ hai lựa chọn, không start lại.
- Rời trang rồi dùng Back: giữ lựa chọn.
- Gọi click nút nộp hai lần liên tiếp: chỉ một POST submit và một kết quả trong database.
- Reload trang kết quả: không gửi lại submit.
- Chặn request trước khi tới server: nút Thử lại nộp thành công khi bỏ chặn.
- Cho server xử lý rồi chặn phản hồi và tạm chặn lịch sử: giữ nguyên đáp án, khóa chỉnh sửa; bỏ chặn và Thử lại khôi phục kết quả đúng phiên mà không POST submit lần hai.
- Dịch đồng hồ trình duyệt vượt deadline: tự nộp, không cần xác nhận dù còn câu bỏ trống; chạy thêm timer không nộp lần hai.
- Chặn cancel: hiển thị lỗi, giữ người dùng trên bài thi và giữ đáp án.
- Không ghi nhận lỗi JavaScript uncaught trong các lượt chạy.

## Giới hạn

- Hết giờ được xác minh bằng đồng hồ mô phỏng của trình duyệt; không chờ đủ một phút ngoài đời và không đo sai số đồng hồ server.
- Lỗi mạng được chèn ở cấp request, không tắt thiết bị mạng thật.
- Chưa xác minh Firefox/Safari, đóng hẳn trình duyệt, nhiều tab đồng thời hoặc mất quyền truy cập storage.
- Không dùng kết quả này để kết luận toàn bộ hệ thống đã được kiểm thử.
