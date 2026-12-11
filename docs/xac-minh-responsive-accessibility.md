# P2 — Responsive và accessibility

Ngày: 11/12/2026. Phạm vi: Web trên trình duyệt, không phải Android native.

## Thay đổi

- `ModalDialog` dùng HTML dialog để giữ focus, hỗ trợ Escape và trả focus về phần tử mở. Áp dụng drawer bài thi, đổi vai trò, chi tiết đề và xác nhận xóa.
- Drawer đóng không còn các điều khiển ẩn nhận Tab; tự đóng khi chuyển sang desktop.
- Modal giới hạn chiều cao theo viewport động, có cuộn và xuống dòng với email/nội dung dài.
- Bố cục chính dùng chiều cao viewport động; thanh điều hướng dưới và nội dung có khoảng đệm safe-area.
- Bổ sung skip link, outline focus, reduced-motion và tên điều hướng/nút icon.
- Validation có mô tả lỗi riêng cho trình đọc màn hình; tooltip vẫn nằm ngoài luồng bố cục.
- Bảng quản trị có tên và vùng cuộn nhận bàn phím. Tải, lỗi tải và không có dữ liệu là các trạng thái riêng; lỗi có nút Thử lại.
- Bài thi có timer không tự đọc mỗi giây, nhãn progressbar, aria-busy ở nút nộp và thông báo loading/error.

## Đã quan sát

Chạy Chromium headless với ứng dụng Vite/StrictMode và backend thật, dùng tài khoản/đề kiểm tra riêng. Các bản ghi tạm được xóa sau lượt chạy.

- Form đăng ký ở 320, 390 và 1440px: không tràn ngang; cả bốn ô nhập có tên truy cập.
- Bài thi 320px: không tràn ngang; drawer nằm trong màn hình, giữ Tab bên trong; Escape đóng và đưa focus về Bảng thi.
- Bảng người dùng ở 320 và 1440px: không tràn ngang toàn trang; không thấy nút hiển thị thiếu tên/text/title trong phép kiểm tra DOM này.
- Modal đổi vai trò ở 320 và 1440px: nằm trong màn hình, giữ focus và trả focus đúng nút mở sau Escape.
- Đã xem ảnh trang thi và modal 320px; email dài xuống dòng thay vì bị cắt.
- Chi tiết đề ở 320px nằm trong màn hình; xác nhận xóa đóng bằng Escape mà không gửi xóa.
- Chặn request danh sách đề: hiện thông báo lỗi cố định có role alert và nút Thử lại, không hiện như danh sách rỗng.
- Không ghi nhận pageerror chưa xử lý trong các luồng trên. Các JSX thay đổi phân tích cú pháp thành công; diff không lỗi khoảng trắng.

## Giới hạn

Đây là kiểm tra các luồng và viewport nêu trên, không phải chứng nhận tuân thủ WCAG cho toàn bộ hệ thống. Chưa thử NVDA/VoiceOver, chưa đo toàn bộ tương phản màu, chưa kiểm tra Firefox/Safari, thiết bị di động thật hoặc Android native. Không sửa các chức năng nghiệp vụ ngoài phạm vi.
