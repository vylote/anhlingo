# Checklist mã nguồn web và backend

Rà soát tĩnh ngày 11/12/2026. `[x]` là đã có triển khai; không có nghĩa mọi tình huống đã được kiểm tra runtime. Bằng chứng trước đây và giới hạn được gom tại [Xác minh code](XAC_MINH_CODE.md). Android theo [checklist riêng](../mobile/checklist-mobile.md), ngoài phạm vi lần này.

## Đã triển khai

### P0 — Dữ liệu và phiên

- [x] Schema baseline đã bổ sung lesson_sessions, tổng 20 bảng, chỉ dùng cho database mới; migration cũ đã gộp và xóa. Quy tắc migration mới có trong thư mục migrations.
- [x] Nộp bài dùng transaction, khóa phiên, kiểm tra chủ sở hữu và chống tạo kết quả trùng.
- [x] Web chống start/submit trùng, giữ đáp án khi tải lại, xử lý hết giờ và retry sau lỗi mạng.
- [x] JWT mặc định 7 ngày, session Redis, thu hồi khi đăng xuất; chính sách tài khoản/mật khẩu dùng chung.
- [x] Nạp backend/.env theo đường dẫn xác định; Kafka worker xử lý lỗi khởi động, retry và đóng kết nối.

### P1 — Nghiệp vụ

- [x] Learning Path dùng cấu hình trọng số, ngưỡng mở khóa hợp lệ; mặc định 0.30/0.45/0.25 và 60, chấp nhận ngưỡng 0.
- [x] Onboarding dùng DAILY_COMMUNICATION và nhận alias COMMUNICATION cũ.
- [x] Bài học fallback kho câu hỏi đúng chủ đề khi cache lỗi hoặc thiếu.
- [x] Streak tính ngày theo múi giờ; flashcard lưu lịch SM-2 và trạng thái ghi nhớ.
- [x] Từ điển tra Anh–Việt, Việt–Anh có/không dấu, nghĩa riêng; có giới hạn đầu vào và thời gian chờ.
- [x] Đề có chọn một, chọn nhiều, điền từ, True/False; tỉ lệ 40/20/20/20 từ policy chung.
- [x] Đề tối thiểu 10, tối đa 50 câu; thời gian tối thiểu theo cơ cấu. Chọn nhiều ghi rõ chọn 2 hoặc 3 đáp án và dùng checkbox.
- [x] Backend chấm theo loại câu, không trả đáp án đúng khi đang làm; lịch sử có chi tiết đúng/sai/bỏ trống và thời gian.
- [x] Validator lọc nội dung đề không hợp lệ; nội dung câu hỏi và hướng dẫn trả lời dùng tiếng Anh.
- [x] Phản hồi AI chia lô, kiểm tra đủ câu sai, hỗ trợ retry và khôi phục tác vụ thiếu; không dùng lời giải giả thay AI lỗi.
- [x] Web chờ AI tối đa 120 giây, timeout từng request 10 giây, poll tuần tự và hủy request cũ.
- [x] API thống nhất envelope; validation, ApplicationCode và thông điệp dùng registry chung; log đã che dữ liệu nhạy cảm.

### P2 — Giao diện và cấu hình

- [x] Sidebar lấy tiến độ/xếp hạng thật; từ yếu lấy theo tài khoản, có loading/error/empty và retry.
- [x] Cảnh báo rời tab/cửa sổ theo phiên, giữ số lần qua reload; không tự trừ điểm hay nộp bài.
- [x] Dialog dùng chung, hỗ trợ bàn phím; bố cục nhỏ, tên nút icon và trạng thái lỗi đã được điều chỉnh.
- [x] Cấu hình API mặc định /api/v1, có guard URL production và hướng dẫn reverse proxy.
- [x] README hướng dẫn setup/nạp dữ liệu; StarDict lớn đã bỏ theo dõi Git, giữ file local và ignore.

## Còn cần xử lý hoặc xác minh

### P1

- [ ] Xác minh runtime phiên bài học mới: tiếp tục giữa hai thiết bị, xung đột revision, retry nộp và mất mạng. Migration local đã áp dụng; chưa có bằng chứng runtime.
- [ ] Thêm timeout cho lời gọi Groq sinh đề trong exam.service.js: fetch hiện chưa có AbortSignal, nên request có thể chờ lâu khi nhà cung cấp treo.
- [ ] Xác minh seed policy/init-settings trên DB có giá trị cũ, gồm hành vi ghi đè và reset cấu hình thực tế.
- [ ] Xác minh DailyFlashcardReview hiển thị streak 0 và lớn hơn 0.
- Không dùng embeddings/RAG cho tra từ điển theo phạm vi đã chốt; tiếp tục dùng DB/văn bản/trigram.

### P2

- [ ] Phân biệt Redis lỗi với dữ liệu rỗng/0 ở thống kê và từ yếu; fallback hiện có thể che sự cố.
- [ ] Giới hạn chờ truy vấn từ điển ở phía PostgreSQL và khi đợi pool; query_timeout phía client chưa bảo đảm hủy SQL trên server.
- [ ] Kiểm tra thủ công chuyển tab/cửa sổ thật, Firefox/Safari và trình đọc màn hình.
- [ ] Xác minh reverse proxy/cookie/CORS trên môi trường production thật.
- [ ] Đánh giá giảm bundle web lớn hơn 500 KB; chưa kết luận lint toàn repository sạch.

Lần rà soát này không chạy lại test, build, lint hoặc thay đổi dữ liệu runtime.
