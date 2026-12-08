# Checklist Android

Mục tiêu: xác minh phần đã có, xác định phần chưa có và cập nhật báo cáo đúng thực tế. Không mặc định phải triển khai toàn bộ các mục chưa hoàn thành.

## Chốt phạm vi

- [ ] Liệt kê màn hình/chức năng Android đã chạy được.
- [ ] Chốt có giữ offline và đồng bộ trong phạm vi dự án không. Nếu bỏ, cập nhật US-06, US-08, FR và kết luận tương ứng.

## Đăng nhập và phiên

- [ ] Kiểm tra đăng nhập, lưu cookie, khôi phục phiên và đăng xuất.
- [ ] Kiểm tra phiên hết hạn/thu hồi, thông báo và chuyển về đăng nhập.
- [ ] Xác nhận token mới có hạn 7 ngày như backend; không tự tính thời hạn riêng.

## Offline — nếu giữ trong phạm vi

- [ ] Xác minh từ điển có dữ liệu Room và tra được khi mất mạng.
- [ ] Xác minh có tải đề và câu hỏi xuống thiết bị.
- [ ] Xác minh chấm bài offline và lưu kết quả chờ đồng bộ.
- [ ] Kiểm tra tiến độ ôn từ còn sau khi đóng/mở ứng dụng.

## Đồng bộ — nếu giữ trong phạm vi

- [ ] Xác minh tiến trình nền chạy khi có mạng trở lại; chỉ có Room chưa đủ chứng minh đồng bộ.
- [ ] Xác minh dữ liệu cần đồng bộ: Flashcard, kết quả thi, ngày học và múi giờ.
- [ ] Xác minh gửi lại không tạo trùng; lỗi giữa chừng không mất dữ liệu.
- [ ] Làm rõ quy tắc xung đột khi học trên nhiều thiết bị; chỉ ghi Latest-Write-Wins nếu thực sự có.
- [ ] Đối chiếu kết quả trên điện thoại với server/web.

## Minh chứng và báo cáo

- [ ] Bổ sung cách mở mobile bằng Android Studio, SDK, địa chỉ API cho emulator/điện thoại thật.
- [ ] Chụp giao diện thực tế và ghi môi trường thiết bị đã kiểm tra.
- [ ] Đối chiếu Room entity/quan hệ với sơ đồ; không mặc định Room giống hệt PostgreSQL.
- [ ] Ghi rõ các chức năng chưa hoàn thành và giới hạn hoạt động ngoại tuyến.
