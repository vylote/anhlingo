# Xác minh ExamAiFeedback — 11/12/2026

Đã sửa polling trong frontend/src/components/ExamAiFeedback.jsx:

- Mỗi lượt chỉ có một request đang chờ; khoảng cách 2 giây sau response PROCESSING.
- Deadline toàn lượt 30 giây, timeout request tối đa 10 giây, giới hạn 16 request mỗi effect. StrictMode có thể khởi tạo request thăm dò rồi hủy ngay; không cam kết chỉ một HTTP request khi mount.
- ANALYZED/PERFECT kết thúc thành công. HTTP error, dữ liệu không hợp lệ hoặc status khác PROCESSING kết thúc lỗi; không tiếp tục polling ngầm.
- Cleanup hủy request và cả hai timer. Đổi session tạo state mới; response của lượt cũ không được cập nhật UI.
- Thử lại tăng revision, tạo lượt chờ mới. Không tự retry vô hạn.
- Bỏ số giây suy đoán từ số lần poll; bảo vệ recommendations khi API trả sai kiểu.

Kiểm tra ESLint ba file ExamAiFeedback.jsx, ExamTakingPage.jsx, PlacementTestPage.jsx với --max-warnings 0: 0 lỗi, 0 cảnh báo.

Runtime Chromium: render component thật từ Vite dưới React StrictMode, dùng response API giả lập và đồng hồ trình duyệt để tái hiện các trạng thái một cách xác định. Đã xác nhận success dừng request, HTTP error dừng request, retry thành công, PROCESSING hết 30 giây dừng và sau thêm 60 giây không phát sinh request, unmount không còn polling. Không có lỗi JavaScript chưa xử lý.

Phạm vi: kiểm chứng vòng đời frontend; không xác minh Kafka worker hoặc chất lượng nội dung AI thật. Script kiểm tra tạm ở /tmp, không thêm thư mục test vào repository.

Đã bổ sung xác minh Kafka/Redis/Groq thật và sửa khôi phục tác vụ thiếu: xem [biên bản runtime](xac-minh-ai-feedback-runtime.md).
