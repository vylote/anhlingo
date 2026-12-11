# Checklist Android

Mục tiêu: xác minh phần đã có, xác định phần chưa có và cập nhật báo cáo đúng thực tế. Không mặc định phải triển khai toàn bộ các mục chưa hoàn thành.

## Chốt phạm vi

- [ ] Liệt kê màn hình/chức năng Android đã chạy được.
- [ ] Chốt có giữ offline và đồng bộ trong phạm vi dự án không. Nếu bỏ, cập nhật US-06, US-08, FR và kết luận tương ứng.

## Giao diện theo web responsive

Mẫu thiết kế là **web đang chạy ở kích thước điện thoại**, không phải giao diện desktop. Quy ước chi tiết: [mobile-ui-reference.mdc](../../.cursor/rules/mobile-ui-reference.mdc).

- [ ] Mở màn hình web tương ứng ở chiều rộng khoảng 360–430px, đối chiếu cả theme sáng và tối trước khi triển khai.
- [ ] Giữ bố cục, thứ tự nội dung, nhãn, icon và luồng thao tác theo web hiện hành; dùng style/component Android dùng chung.
- [ ] Hồ sơ: avatar gọn, điểm kinh nghiệm/cấp độ/hạng bên cạnh; ô thành tích thấp gọn; có bảng xếp hạng tuần.
- [ ] Kiểm tra màn nhỏ, chữ dài, cỡ chữ hệ thống, bàn phím và trạng thái đang tải/lỗi/rỗng.
- [ ] Chụp Android và web với dữ liệu/theme tương ứng để đối chiếu; ghi lại khác biệt cần thiết cho nền tảng.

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

Phiên bài học: tích hợp theo [hướng dẫn API đồng bộ](DONG_BO_BAI_HOC_MOBILE.md).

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
