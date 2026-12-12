# Đồng bộ phiên bài học cho Android

## Lưu ý bắt buộc khi bàn giao mobile

**Dev mobile phải tích hợp đồng bộ phiên bài học với backend và xác minh runtime trên hai thiết bị. Backend có API không đồng nghĩa Android đã đồng bộ được. Hiện chưa có bằng chứng nghiệm thu hai thiết bị; không đánh dấu hoàn thành trước khi kiểm tra thực tế.**

Kịch bản nghiệm thu tối thiểu, cùng tài khoản/chủ đề và backend:

1. Thiết bị A (web) học dở, chờ server xác nhận lưu; thiết bị B (Android) mở bài phải có cùng sessionId, bộ từ/câu hỏi, bước học và đáp án.
2. B học tiếp và lưu; A tải lại phải khôi phục tiến độ mới từ B. Kiểm tra cả chiều Android → web và web → Android.
3. Hai thiết bị gửi cùng revision: chỉ một bản được lưu; bên còn lại nhận conflict, báo người dùng và tải lại, không âm thầm ghi đè.
4. Mất mạng khi lưu: báo chưa đồng bộ, giữ bản nháp và retry; không báo thành công trước xác nhận server.
5. Hoàn thành rồi retry nộp cùng sessionId, kể cả response trước bị mất: chỉ có một lượt kết quả. Thiết bị còn lại không được ghi tiếp vào phiên đã hoàn thành.

Ghi lại thiết bị/phiên bản, backend commit, sessionId, revision, ảnh hoặc log request/response và kết quả từng kịch bản. Nếu chưa đạt, giữ trạng thái chưa nghiệm thu và ghi lỗi cụ thể.


Backend đã có cơ chế dùng chung cho web và Android. Tài liệu này hướng dẫn tích hợp; chưa sửa code Android.

## Chuẩn bị backend

Database mới dùng [schema.sql](../backend/database/schema.sql) hiện tại. Database cũ cần người vận hành đối chiếu lịch sử và áp dụng migration phiên bài học còn thiếu: [20261211_150000_lesson_sessions.sql](../backend/database/migrations/20261211_150000_lesson_sessions.sql). Không chạy baseline schema lên database đã có bảng.

Xác nhận backend commit, database và Redis/Kafka đúng môi trường Android truy cập. Trạng thái database local của người phát triển không thay cho việc xác nhận môi trường tích hợp. Các migration flashcard/EXP được liệt kê trong [checklist mobile](checklist-mobile.md).

## Nguyên tắc

- PostgreSQL là nguồn dữ liệu chuẩn; không sinh bộ từ riêng trên thiết bị.
- Mỗi tài khoản/chủ đề có tối đa một phiên đang học. Bộ từ và câu hỏi giữ nguyên đến khi hoàn thành.
- Mọi API dưới đây có tiền tố `/api/v1`, dùng cookie đăng nhập và envelope `{code,message,result}`.
- Android dùng cùng cookie/session của luồng đăng nhập hiện có, không truyền userId để chọn tài khoản khác.

## 1. Mở hoặc tiếp tục bài

`GET /lessons/topics/:topicId`

`result` có vocabulary, questions, pronunciationWords và:

- `sessionId`: UUID phiên.
- `revision`: số phiên bản tiến độ.
- `progress`: dữ liệu đã lưu; phiên mới là `{}`.

Khi chuẩn bị bài có trạng thái đang tải và thử lại khi lỗi; không yêu cầu sinh bộ khác để bỏ qua việc chờ.

Khôi phục UI từ progress, không dùng dữ liệu local của phiên khác. Nếu chưa có progress, mặc định phase=learn, hai index=0, các map rỗng.

## 2. Lưu tiến độ

`PUT /lessons/topics/:topicId/progress`

```json
{
  "sessionId": "UUID nhận từ GET",
  "revision": 0,
  "progress": {
    "phase": "quiz",
    "quizIndex": 0,
    "quizAnswers": {"123": "B"},
    "pronIndex": 0,
    "pronResults": {"bank": true}
  }
}
```

- phase chỉ nhận learn, quiz, pronunciation.
- Index bắt đầu từ 0, phải nằm trong danh sách của phiên.
- quizAnswers dùng ID câu hỏi thuộc phiên, giá trị A/B/C/D; câu chưa trả lời không có key.
- pronResults dùng đúng từ trong pronunciationWords, giá trị boolean.
- Gửi snapshot đầy đủ; đây không phải API merge từng trường.
- Thành công có `result.conflict=false`, bộ bài, progress, sessionId và revision mới. Luôn cập nhật revision trước lần lưu tiếp.
- Xung đột có HTTP 200 với `result.conflict=true` và snapshot server. Không coi success envelope là đã lưu thành công. Dừng autosave, báo phiên đã thay đổi trên thiết bị khác và yêu cầu tải lại qua GET. Không tự ghi đè bằng revision mới.
- Phiên đã hoàn thành không cho lưu tiếp, trả lỗi nghiệp vụ.

Tuần tự hóa request lưu, debounce ngắn khi nhập/chọn. Lưu ngay khi chuyển bước/rời màn hình nếu có thể. Không gửi nhiều snapshot đồng thời với cùng revision.

## 3. Hoàn thành

Lưu tiến độ cuối và chờ thành công, sau đó:

`POST /lessons/topics/:topicId/complete`

```json
{
  "session_id": "UUID nhận từ GET",
  "question_ids": [123],
  "quiz_answers": [{"question_id": 123, "selected_option": "B"}],
  "pronunciation_results": [{"word": "bank", "isCorrect": true}],
  "timezone_offset": 420
}
```

Ví dụ minh họa một từ; gửi đủ ID câu hỏi, một phần tử quiz_answers cho mỗi câu và một kết quả cho mỗi từ luyện nói của phiên thực tế. Câu bỏ trống trong bài học gửi selected_option=null. Quy tắc này khác nộp đề thi: API /exams/:id/submit yêu cầu bỏ câu chưa trả lời khỏi answers, không nhận null/chuỗi rỗng. timezone_offset là số phút phía Đông UTC, Việt Nam +420.

Backend kiểm tra phiên thuộc tài khoản/chủ đề, chấm và lưu kết quả trong transaction. Nộp lại cùng session_id trả kết quả đã lưu, không tạo lượt học mới. Khi nhận kết quả, xóa bản nháp local. GET tiếp theo sau hoàn thành sẽ mở phiên mới.

## Offline và xung đột

- Có thể lưu bản nháp local theo tài khoản/sessionId kèm revision gốc; không tuyên bố đã đồng bộ khi mất mạng.
- Khi có mạng, gửi với revision gốc. Nếu conflict, yêu cầu người dùng tải tiến độ server; không tự chọn Last-Write-Wins.
- Khi app bị hệ điều hành đóng trước khi lưu, chỉ dữ liệu đã được server xác nhận mới khôi phục được trên thiết bị khác.
- Không có push/WebSocket: thiết bị đang mở không tự nhận thay đổi từ thiết bị khác. Tải GET khi mở lại màn hình; nếu còn bản nháp chưa lưu, xử lý nó trước khi thay state.

## Checklist tích hợp

- [ ] Web học dở, Android mở cùng tài khoản/chủ đề thấy đúng bộ và bước đã lưu; kiểm tra chiều ngược lại.
- [ ] Hai thiết bị sửa cùng revision: chỉ một request được lưu, thiết bị còn lại thấy conflict.
- [ ] Request lỗi/mất mạng: giữ bản nháp, báo chưa đồng bộ, cho retry.
- [ ] Nộp lại cùng phiên không tạo lượt học thứ hai.
- [ ] Không lẫn tiến độ khi đổi tài khoản/chủ đề; không nhận response cũ sau navigation.

## Giới hạn

Chưa triển khai Android, chưa xác minh runtime hai thiết bị trong lần sửa này. Điểm luyện nói vẫn dựa trên boolean do client gửi, chưa có chấm âm thanh phía server. Sự kiện Kafka vẫn bất đồng bộ, chưa có transactional outbox bảo đảm phát sự kiện sau sự cố giữa lúc commit và publish.
