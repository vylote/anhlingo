# Xác minh Environment frontend — 11/12/2026

Đã kiểm tra frontend/.env, frontend/.env.example, frontend/src/api/api.js và frontend/vite.config.js. Không xuất nội dung bí mật. File .env được Git ignore; cấu hình API production hiện dùng /api/v1. Khi thiếu API_PROXY_TARGET, development proxy mặc định tới http://localhost:5000.

Thay đổi:

- Gom đường dẫn API mặc định vào frontend/src/constants/api.js để client và kiểm tra build dùng cùng một giá trị.
- Build từ chối URL API localhost, subdomain .localhost, IPv4 loopback, IPv6 loopback/unspecified, 0.0.0.0, URL protocol-relative hoặc sai định dạng. Không chặn localhost trong cấu hình proxy development.
- Chấp nhận đường dẫn cùng origin hoặc HTTP(S) không có credentials/query/hash. Cấu hình là build-time; đổi biến phải build lại.
- README bổ sung reverse proxy production, backend khác origin cần CORS/cookie và không đưa bí mật vào biến VITE_. Không sửa file .env riêng của người dùng.

Kết quả kiểm tra:

- ESLint vite.config.js, src/api/api.js, src/constants/api.js: 0 lỗi, 0 cảnh báo.
- npm run build: thành công; vẫn có cảnh báo chunk lớn hơn 500 KB.
- Thử build với localhost, 127.0.0.1, [::1], //localhost và not-a-url: cả 5 bị từ chối đúng thông báo.
- Build với VITE_API_URL=https://api.example.com/api/v1 vào thư mục /tmp riêng: thành công và URL được nhúng đúng. Đây là miền minh họa, không gọi mạng tới miền này.
- Kiểm tra bundle mặc định: API của app dùng /api/v1, không có URL backend development localhost:5000. Có ba literal http://localhost trong mã thư viện Axios/React Router phục vụ xử lý URL/fallback; không khẳng định bundle không chứa chữ localhost.

Chưa triển khai production thật, chưa xác minh reverse proxy, TLS, CORS/cookie trên tên miền thật. Vite proxy development không tồn tại trong thư mục dist.
