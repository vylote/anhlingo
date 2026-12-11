# P2 — Weak words (Web)

Ngày: 11/12/2026.

## Đã sửa

- Thêm component `WeakWords` tại hồ sơ, gọi GET `/words/analytics/weak-words?limit=5`.
- Chỉ hiển thị `userWeakWords`, gồm từ và số lần sai đã ghi nhận. Không lấy `globalWeakWords` làm dữ liệu cá nhân khi chưa có lỗi.
- Ghi rõ thống kê không phải riêng hôm nay; dữ liệu do xử lý nền có thể cập nhật chậm.
- Có trạng thái loading/error/empty riêng, nút làm mới/thử lại và tải lại khi cửa sổ được focus.
- Tách state theo userId, hủy request khi đổi tài khoản/unmount và không hiển thị response của lần tải trước.
- Không thêm nút giả “ôn ngay từ này” khi chưa có luồng hỗ trợ; không thay đổi thuật toán Flashcard hoặc hợp đồng API.

## Runtime

Chromium, ứng dụng StrictMode và backend/PostgreSQL/Redis thật. Dùng tài khoản, từ và metadata/key Redis riêng; xóa dữ liệu kiểm tra sau lượt chạy.

- Cá nhân chưa có lỗi: hiện thông báo rỗng.
- Ghi điểm Redis riêng 3: API trả đúng wordId/từ/số lần sai và giao diện hiển thị 3 lần sai.
- Đổi thành 5 rồi làm mới: hiển thị 5 lần sai.
- Chặn request: hiện lỗi, không hiện như chưa có dữ liệu. Bỏ chặn và Thử lại khôi phục dữ liệu cá nhân thật.
- Response mô phỏng userWeakWords rỗng nhưng globalWeakWords có từ: mục cá nhân không lấy từ cộng đồng để thay thế.
- Hồ sơ 320px không tràn ngang; không ghi nhận pageerror chưa xử lý.
- JSX phân tích cú pháp thành công, diff không lỗi khoảng trắng.

## Giới hạn

Lượt kiểm tra seed Redis riêng để xác minh API → UI; chưa xác minh đầu cuối từ thao tác học qua Kafka consumer tới thống kê. Backend hiện bỏ qua một số lỗi đọc Redis và có thể trả danh sách rỗng; frontend không thể phân biệt trường hợp đó với dữ liệu thực sự rỗng nếu API vẫn trả thành công. Android theo checklist riêng.
