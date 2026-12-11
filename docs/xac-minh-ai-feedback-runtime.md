# Sửa phản hồi AI sau nộp bài — 11/12/2026

Tại thời điểm kiểm tra, Kafka/Redis/PostgreSQL container đang chạy nhưng chưa có tiến trình Kafka worker. Sau khi khởi động npm run kafka:worker, các consumer đã sẵn sàng.

Lỗ hổng trong code: GET ai-feedback chỉ đọc Redis rồi trả PROCESSING, không khôi phục khi sự kiện submit đã bị bỏ lỡ hoặc cache hết hạn. Worker dùng OpenAI SDK không cấu hình timeout/retry riêng, có thể chờ lâu hơn vòng polling 30 giây.

Đã sửa:

- Khi phiên SUBMITTED của đúng người dùng thiếu feedback, tìm kết quả và đáp án đã lưu qua repository, dựng lại payload và gửi Kafka. Không nộp lại bài, không tạo result hay cộng EXP lần nữa.
- Redis NX + TTL 60 giây giới hạn gửi tác vụ khôi phục; lỗi publish giải phóng khóa để lần sau thử lại. Worker bỏ qua tác vụ nếu feedback đã tồn tại. Đây không phải đảm bảo exactly-once giữa nhiều worker/partition; payload dùng khóa userId như luồng cũ.
- Producer chia sẻ promise connect, chờ kết nối xong trước khi send; reset sau connect lỗi để có thể kết nối lại.
- Groq timeout 15 giây, maxRetries 0; lỗi dùng nhận xét theo quy tắc như trước. Constants cache/TTL/timeout dùng chung.
- README nhấn mạnh phải chạy worker cùng backend và cách lấy lại nhận xét cho bài cũ.

Runtime thật:

- Tạo tài khoản/đề tạm gồm hai câu, không dùng dữ liệu cá nhân của tài khoản hiện có.
- Bài cũ SUBMITTED có kết quả/đáp án nhưng chưa phát event: gọi endpoint đồng thời, worker nhận sự kiện khôi phục và lưu PERFECT vào Redis; API trả kết quả đúng.
- Bắt đầu và nộp bài mới qua HTTP thật, một câu đúng/một câu sai: worker gọi Groq thật, trả provider Groq AI, có summary và commonMistakes, lưu vào Redis và API đọc được.
- Chromium mở trang kết quả, hiển thị đúng summary từ phản hồi thật; không có pageerror.
- Đã xóa tài khoản, đề, câu hỏi, phiên, đáp án, result và feedback/recovery/EXP/leaderboard của fixture. Kafka giữ event theo retention thông thường, không xóa topic.
- node --check các file backend thay đổi đạt. Không tạo thư mục test; script tạm /tmp/feedback-e2e.cjs.

API, worker và Kafka phải cùng hoạt động. Nếu worker dừng, endpoint có thể gửi lại tác vụ nhưng vẫn cần worker chạy để xử lý; không thay Kafka bằng xử lý đồng bộ trong request nộp bài.
