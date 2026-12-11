# Schema và migration

- `../schema.sql` là schema hoàn chỉnh cho database mới, đã gộp mọi thay đổi hiện có đến ngày 11/12/2026.
- Database mới chạy `schema.sql`, sau đó nạp seed; không chạy lại các migration đã được gộp.
- Các file `../migrate_*.sql` cũ đã được gộp vào baseline và xóa; có thể xem lịch sử trong Git.
- Từ thay đổi tiếp theo: tạo `YYYYMMDD_HHMMSS_mo_ta.sql` tại thư mục này, chạy theo tên file tăng dần.
- Migration mới dùng `BEGIN`/`COMMIT`, chỉ nâng cấp phần thay đổi và không xóa dữ liệu ngoài yêu cầu.
- Đồng thời cập nhật `schema.sql` thành cấu trúc mới nhất và cập nhật mốc gộp trong tài liệu này.
- Không sửa migration đã áp dụng; tạo migration tiếp theo để điều chỉnh.
- Database hiện có không chạy lại `schema.sql`; chỉ áp dụng migration chưa chạy, ghi nhận ngày giờ/tên file sau khi chạy thành công.

Chưa tạo migration có ngày giờ trong lần gom schema này; quy ước áp dụng từ thay đổi kế tiếp.
