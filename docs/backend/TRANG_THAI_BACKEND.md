# Backend hiện tại và phạm vi bàn giao mobile

Cập nhật 11/12/2026 theo code và các biên bản trước đây. Có triển khai không đồng nghĩa mọi nhánh đã được kiểm tra runtime. Lần lập tài liệu này không chạy lại test/build hoặc kiểm thử Android.

## 1. Đã triển khai và sửa gì

### Tài khoản và quyền

- Đăng ký, đăng nhập, khôi phục tài khoản qua /auth/me, đăng xuất; JWT mặc định 7 ngày đi kèm session Redis có thể thu hồi.
- Validation username tối thiểu 6 ký tự, bắt đầu bằng chữ ASCII, chỉ chữ và số; mật khẩu tối thiểu 8 ký tự có hoa/thường/số/ký tự đặc biệt. Policy trong shared/auth-policy.json.
- Kiểm tra vai trò/quyền ở backend; không dựa vào ẩn nút phía client.
- Chuẩn hóa envelope {code,message,result}, ApplicationCode và thông điệp tập trung, phân nhóm; kiểm tra ID, pagination, payload và múi giờ, che dữ liệu nhạy cảm trong log.

### Đầu vào và lộ trình

- Lưu kinh nghiệm/mục tiêu; chuẩn hóa DAILY_COMMUNICATION, nhận alias COMMUNICATION cũ.
- Người mới có thể vào mức Cơ bản; người đã học làm đề đầu vào, backend xếp tier theo ngưỡng cấu hình.
- Lọc chủ đề theo tier, ưu tiên mục tiêu, tính thành thạo từ từ vựng/điểm thi/điểm bài học.
- Sửa lệch cấu hình: mặc định trọng số 0.30/0.45/0.25 và ngưỡng 60; chấp nhận override hợp lệ, kể cả ngưỡng 0.

### Bài học — thay đổi mới nhất

- Lấy bộ từ theo chủ đề, dùng câu hỏi có sẵn; thiếu thì thử AI hoặc câu dự phòng.
- Phiên và snapshot tiến độ lưu PostgreSQL trong lesson_sessions, không chỉ nằm trong state web/Redis.
- Giữ nguyên bộ bài đến khi hoàn thành; GET trả sessionId, revision và progress để thiết bị khác tiếp tục.
- PUT progress kiểm tra câu/từ thuộc phiên, dùng revision để tránh ghi đè khi hai thiết bị sửa cùng lúc.
- Nộp kiểm tra quyền sở hữu và bộ câu/từ; lưu kết quả và đóng phiên trong transaction. Nộp lại cùng phiên trả kết quả đã lưu, không thêm lượt học.
- Lấy đáp án từ repository theo chủ đề; không lấy nhầm kho đề thi.
- Migration local đã áp dụng, cú pháp backend đã kiểm tra. Chưa xác minh runtime đồng bộ hai thiết bị và retry/concurrency cho phần mới này.

### Luyện đề và lịch sử

- Có bốn dạng: chọn một, chọn nhiều, điền từ, True/False; API không gửi answer key khi đang làm.
- Backend chấm theo từng loại, chọn nhiều phải khớp cả tập; điền từ chuẩn hóa và nhận alternatives được khai báo.
- Sửa nộp trùng: transaction khóa phiên, kiểm tra chủ sở hữu/trạng thái/deadline, một kết quả mỗi phiên.
- API tạo phiên, tải câu hỏi, hủy, nộp, danh sách lịch sử và chi tiết cá nhân.
- Sinh đề dùng policy chung: 10–50 câu, tỉ lệ 40/20/20/20, thời gian theo cơ cấu; số đáp án cần chọn được trả bằng selection_count.
- Không mặc định đồng bộ bản nháp đáp án đề thi giữa thiết bị. Cơ chế sessionStorage của web không phải tính năng backend dùng được ngay trên mobile.

### Giải thích AI

- Chấm điểm xong trước, Kafka xử lý giải thích riêng; AI không quyết định điểm thi.
- Chia lô câu sai/bỏ trống, kiểm tra đủ mục, có FAILED/retry và khôi phục tác vụ thiếu từ dữ liệu kết quả.
- Sửa lỗi chỉ giải thích vài câu; xử lý lỗi JSON từ nhà cung cấp, không giả lời giải khi AI lỗi.
- Đã có xác minh trước đây bằng Kafka/Redis/Groq thật; phụ thuộc worker và API key. Xem biên bản chung.

### Từ điển

- Tra chính xác Anh–Việt; tra ngược nghĩa Việt–Anh có/không dấu theo dict_senses, trả nhiều mục nghĩa.
- Cache, timeout HTTP/cache, nguồn Merriam-Webster và dịch nghĩa nếu phù hợp; không lưu bản dịch lỗi.
- Không dùng embeddings hoặc RAG cho luồng này theo phạm vi đã chốt.

### Ôn tập, streak và thống kê

- Flashcard cá nhân, bộ ôn ngày/theo chủ đề; SM-2 với lịch đến hạn và trạng thái MASTERED.
- Streak tính theo ngày địa phương, chống ghi nhiều ngày học cho cùng tài khoản/ngày; API camelCase.
- Kinh nghiệm, cấp độ, bảng xếp hạng và từ yếu lấy từ backend/Redis; dữ liệu tài khoản tách biệt.
- Consumer xử lý sự kiện học; lỗi hạ tầng được retry theo cơ chế worker, worker có xử lý khởi động/dừng kết nối.

### Quản trị và cấu trúc dữ liệu

- API danh sách người dùng, đổi vai trò, cấu hình quyền, quản lý/sinh/xóa đề, xem/sửa/reset cấu hình.
- Schema hoàn chỉnh cho máy mới; thay đổi sau baseline dùng migration có ngày giờ. SQL nằm ở docs/backend/database; truy vấn code đặt trong repository.
- Dùng chung registry mã/thông điệp và policy thay vì hardcode riêng cho từng client. Chưa kết luận toàn bộ mã nguồn đã hết mọi vi phạm quy ước.

## 2. Những gì mobile phải tự tích hợp

Backend không tự làm thay UI, lưu cookie native, quyền micro, timer, lưu bản nháp, hủy request cũ hoặc xử lý lifecycle Android. Dev mobile cần triển khai theo [checklist](../mobile/checklist-mobile.md), dùng web responsive làm mẫu giao diện.

## 3. Vấn đề còn mở

- Đồng bộ phiên bài học mới chưa có bằng chứng runtime hai thiết bị; hiện yêu cầu online, không có merge offline hoặc push cập nhật tức thời.
- Backend chưa tự chấm bản ghi âm; điểm luyện nói vẫn nhận boolean từ client.
- Câu hỏi dự phòng bài học còn có thể trộn nghĩa Việt vào câu Anh; không áp dụng tuyên bố đề thi thuần Anh cho mọi câu dự phòng bài học.
- Redis lỗi có thể trả thống kê 0/danh sách rỗng, chưa luôn phân biệt được sự cố với chưa có dữ liệu.
- Sinh đề Groq trong exam.service.js chưa có timeout fetch; seed/reset trên cấu hình cũ và production proxy/cookie cần kiểm tra thêm.
- Timeout truy vấn từ điển phía client chưa bảo đảm hủy SQL trên server hoặc giới hạn chờ pool.
- Cảnh báo rời màn hình hiện là UI web, không phải hệ thống chống gian lận server.
- Chưa có transactional outbox: sự cố sau commit nhưng trước publish có thể làm thiếu sự kiện. Chống trùng kết quả không đồng nghĩa mọi side effect đều exactly-once.
- Tên bảng xếp hạng tuần chưa đủ chứng minh đã có cơ chế reset tuần được xác minh.

## 4. Nguồn đối chiếu

- Code: backend/src/routes, controllers, services, repositories; shared/auth-policy.json và shared/exam-question-policy.json.
- [Biên bản xác minh lịch sử](../review/XAC_MINH_CODE.md).
- [Luồng chức năng](../README.md#luồng-chức-năng--flows).
- [Hướng dẫn API đồng bộ bài học](../mobile/DONG_BO_BAI_HOC_MOBILE.md).
