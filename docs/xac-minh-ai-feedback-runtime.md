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


## Định dạng giải thích ngắn

Đã đổi prompt chỉ yêu cầu giải thích đáp án, bỏ dữ liệu đáp án học viên chọn khỏi input AI. Backend ghép số câu, trạng thái và đáp án đúng từ dữ liệu bài thi; AI chỉ viết phần giải thích ngắn. Mỗi mục hiển thị ba dòng: Câu X: Sai/Bỏ trống; Đáp án đúng; Giải thích. Giữ phạm vi tối đa ba câu sai tiêu biểu như trước. Bỏ khối lời khuyên/lộ trình và nhận xét dài khỏi giao diện.

Cache và khóa recovery dùng namespace v2 để bài cũ được tạo lại theo định dạng mới. Đã khởi động backend/worker mới, xác minh lại bằng Kafka + Groq + Redis thật: phản hồi có ba dòng, frontend render đúng theo từng dòng, không pageerror; fixture SQL/feedback đã xóa. ESLint ExamAiFeedback.jsx và node --check consumer đạt.


## Giải thích đủ câu sai/bỏ trống

Đã bỏ giới hạn slice(0, 3) trong cả AI và fallback; prompt yêu cầu đủ mọi câu. Cache/recovery chuyển namespace v3 để phản hồi cũ được tạo lại. Runtime với đề 10 câu, đúng 2/sai 8: Kafka/Groq/Redis thật trả đủ 8 mục; Chromium hiển thị đủ 8 câu với ba dòng riêng, không pageerror. Dữ liệu thử đã xóa. node --check consumer đạt.


## Không lưu lời nhắc thiếu AI như lời giải hoàn tất

Log thực tế ghi Groq HTTP 400 “Failed to validate JSON”; worker cũ chuyển sang Offline Rule Engine và cache ANALYZED trong 7 ngày với các dòng “Chưa có giải thích AI…”. Đây không phải giải thích đáp án.

Đã tách hàm tạo giải thích, chia nhóm 5 câu, tối đa 3 nhóm đồng thời; thử lại tối đa một lần với phần còn thiếu. Khi JSON mode lỗi, lượt sau yêu cầu JSON thuần không ép response_format. Số câu luôn lấy từ payload gốc, không ghép lời giải theo vị trí hoặc đánh số lại. Hỗ trợ cấu hình Groq/xAI theo key như các luồng AI khác.

Không tạo đủ lời giải thì trả FAILED có thông báo và chỉ cache 60 giây; không có danh sách lời nhắc giả. Frontend dừng polling khi FAILED, hiện thông báo và nút thử lại. Retry gửi tham số retry=true đúng request đầu của lượt mới; backend kiểm tra quyền phiên trước khi hủy cache lỗi/khóa khôi phục và đưa lại Kafka. Cache Offline Rule Engine cũ được nhận diện và khôi phục tự động khi tải kết quả. Xóa cache lỗi bằng so sánh giá trị nguyên tử để không xóa nhầm kết quả mới của request đồng thời.

Polling vẫn có giới hạn, tăng deadline lên 120 giây (tối đa 61 request, tuần tự cách nhau 2 giây) để xử lý bài nhiều câu sai; cleanup vẫn abort request/timer. Worker heartbeat giữa các lượt và session timeout 60 giây, request AI tối đa 15 giây/lượt.

Xác minh: Groq thật trả đủ 6 lời giải cho số câu 2,3,4,6,9,10. Mô phỏng lỗi JSON 400 xác nhận retry không response_format thành công; lỗi upstream liên tục/thiếu key trả FAILED, không sinh placeholder. Kafka/Redis/API/Chromium thật xác nhận cache fallback cũ tự khôi phục, FAILED hiện trạng thái lỗi, retry=true tạo lại kết quả; bài sai 8 câu trả đủ 8 lời giải và hiển thị đúng, không pageerror. Fixture SQL và feedback keys đã xóa. Node syntax và ESLint component đạt. Không kiểm tra Android theo phạm vi web-only.
