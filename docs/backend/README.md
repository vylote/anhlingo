# Tài liệu backend

[Trạng thái triển khai và bàn giao mobile](TRANG_THAI_BACKEND.md).

## Database

- Database mới: chạy [schema.sql](database/schema.sql), sau đó [seed_permissions.sql](database/seed_permissions.sql), rồi chạy script theo [hướng dẫn setup](../shared/SETUP.md).
- Database đang dùng: chỉ chạy migration chưa áp dụng theo [quy tắc migration](database/migrations/README.md), không chạy lại baseline.
- Các file seed SQL khác trong database được giữ để tham khảo/nạp riêng; không chạy thêm nếu đã dùng chuỗi script setup tương ứng.

Các lệnh chạy API, Kafka worker và kết nối dịch vụ nằm trong hướng dẫn setup dùng chung. Luồng nghiệp vụ nằm trong [flows](../README.md#luồng-chức-năng--flows).
