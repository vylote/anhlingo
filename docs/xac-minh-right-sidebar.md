# P2 — RightSidebar

Ngày: 11/12/2026.

## Đã sửa

- GET `/gamification/my-stats`: tổng EXP, EXP tuần, cấp độ, thứ hạng và tiến độ lên cấp lấy từ API.
- GET `/gamification/leaderboard?limit=10`: người học, hạng và EXP lấy từ API, đánh dấu người dùng hiện tại bằng userId.
- Bỏ đá quý/tim cố định, nhiệm vụ và phần thưởng giả, ưu đãi VIP chưa hoạt động, tên người chơi và XP mẫu, thời hạn giải đấu và lời hứa thăng hạng chưa có API hỗ trợ.
- Loading/error/empty độc lập cho EXP và leaderboard. Nút làm mới hoặc quay lại cửa sổ sẽ tải lại, không tuyên bố cập nhật realtime qua WebSocket.
- Key component theo userId, abort request cũ và không ghi dữ liệu từ response đã bị hủy. Streak/lịch học dùng API hiện có qua Redux và phân biệt lỗi tải.
- Lịch học dùng details/summary để thao tác bằng bàn phím; bỏ popup hover che nội dung. Footer dùng component chung.

## Xác minh runtime

Chromium, StrictMode, API/PostgreSQL/Redis thật. Tạo riêng tài khoản kiểm tra và các key EXP/hạng cho user đó; sau lượt chạy xóa key, phần tử leaderboard của user và các bản ghi SQL tạm, không xóa leaderboard của người dùng khác.

- EXP 137 và EXP tuần 23 khớp response backend; leaderboard hiện đúng username kiểm tra và nhãn Bạn.
- Đổi EXP riêng của tài khoản thành 149 rồi bấm làm mới: UI cập nhật thành 149.
- Không còn khối dùng thử VIP, nhiệm vụ và tên người chơi mẫu.
- Chèn response leaderboard rỗng: hiện trạng thái chưa có người học.
- Chặn request leaderboard: hiện lỗi riêng, EXP vẫn hiển thị.
- Chặn request my-stats: hiện lỗi riêng, leaderboard vẫn hiển thị.
- Bỏ chặn, làm mới: dữ liệu tải lại thành công.
- Không ghi nhận pageerror chưa xử lý; đã xem ảnh giao diện 1440px và kiểm tra cú pháp JSX.

## Giới hạn

Không triển khai currency, tim, nhiệm vụ, VIP, luật thăng hạng hoặc cơ chế tính EXP mới. Lỗi/rỗng được chèn vào request trình duyệt cho các trường hợp biên; luồng dữ liệu thành công dùng backend/Redis thật. Backend hiện có fallback rỗng/0 khi đọc Redis lỗi; UI chỉ phân biệt được lỗi mà API thực sự trả về, không xác định được lỗi Redis bị backend che bằng response thành công.
