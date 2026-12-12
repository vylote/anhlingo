# Checklist mobile theo backend và web hiện tại

## Lưu ý bắt buộc khi bàn giao mobile

**Dev mobile phải tích hợp đồng bộ phiên bài học với backend và xác minh runtime trên hai thiết bị. Backend có API không đồng nghĩa Android đã đồng bộ được. Hiện chưa có bằng chứng nghiệm thu hai thiết bị; không đánh dấu hoàn thành trước khi kiểm tra thực tế.**

Kịch bản nghiệm thu tối thiểu, cùng tài khoản/chủ đề và backend:

1. Thiết bị A (web) học dở, chờ server xác nhận lưu; thiết bị B (Android) mở bài phải có cùng sessionId, bộ từ/câu hỏi, bước học và đáp án.
2. B học tiếp và lưu; A tải lại phải khôi phục tiến độ mới từ B. Kiểm tra cả chiều Android → web và web → Android.
3. Hai thiết bị gửi cùng revision: chỉ một bản được lưu; bên còn lại nhận conflict, báo người dùng và tải lại, không âm thầm ghi đè.
4. Mất mạng khi lưu: báo chưa đồng bộ, giữ bản nháp và retry; không báo thành công trước xác nhận server.
5. Hoàn thành rồi retry nộp cùng sessionId, kể cả response trước bị mất: chỉ có một lượt kết quả. Thiết bị còn lại không được ghi tiếp vào phiên đã hoàn thành.

Ghi lại thiết bị/phiên bản, backend commit, sessionId, revision, ảnh hoặc log request/response và kết quả từng kịch bản. Nếu chưa đạt, giữ trạng thái chưa nghiệm thu và ghi lỗi cụ thể.


Bàn giao ngày 11/12/2026. Tất cả mục dưới đây chưa được nghiệm thu Android trong lần rà soát này; không có nghĩa code Android hoàn toàn chưa tồn tại. Dev mobile kiểm tra phần đã có trước khi sửa. Không cần làm toàn bộ API quản trị nếu phạm vi Android chỉ là học viên.

Backend đã làm/sửa gì: [trạng thái backend](../backend/TRANG_THAI_BACKEND.md). Hợp đồng thực tế đối chiếu backend/src/routes và controllers; tất cả endpoint bên dưới có tiền tố /api/v1.

## P0 — Môi trường và hợp đồng chung

- [ ] Cấu hình BASE_URL theo emulator/điện thoại, không hardcode localhost của máy phát triển vào bản phát hành.
- [ ] Dùng cookie jar lưu cookie HttpOnly từ server, restore qua GET /auth/me; đăng xuất xóa trạng thái local sau khi xử lý response phù hợp.
- [ ] Parse {code,message,result}; login lấy result.user, /auth/me lấy result trực tiếp. Xử lý HTTP lỗi và mã nghiệp vụ, không coi result=null là thành công có dữ liệu.
- [ ] Đổi tài khoản phải xóa/tách cache, hủy request cũ; nhận 401/hết phiên thì về đăng nhập và không lộ dữ liệu tài khoản trước.
- [ ] Không gọi API seed, test-record hoặc quản trị để giả tiến độ học.

## P1 — Tài khoản và đầu vào

- [ ] Đồng bộ validation theo shared/auth-policy.json: username >=6, bắt đầu bằng chữ, chỉ ASCII chữ/số; password >=8 có hoa/thường/số/ký tự đặc biệt. Không chỉ copy regex mà bỏ kiểm tra độ dài.
- [ ] Đăng ký có nhập lại mật khẩu và so khớp trước khi gửi; lỗi không làm bố cục nhảy.
- [ ] Onboarding gửi mục tiêu/kinh nghiệm theo controller hiện tại, dùng DAILY_COMMUNICATION.
- [ ] Người mới vào Cơ bản; nhánh có kiến thức làm placement qua cùng API phiên thi, lấy tier_assigned từ server, không tự xếp trình độ khác.
- [ ] Không ghi hỗ trợ Google/Facebook đăng nhập nếu chưa tích hợp backend tương ứng.

## P1 — Lộ trình

- [ ] GET /learning-path: đọc tier, needsPlacement, path, masteryPercent, isUnlocked và unlockThreshold từ API.
- [ ] Hiển thị đúng tập chủ đề backend trả: chỉ chủ đề gắn mục tiêu và phù hợp trình độ; không tự bổ sung chủ đề ngoài mục tiêu hoặc tự sắp lại.
- [ ] Xử lý needsGoal=true: chọn mục tiêu qua PUT /learning-path/goal, gửi learning_purpose, tải lại path; không đặt lại tier. path rỗng khi chưa cấu hình nội dung phải báo rõ, không fallback toàn bộ chủ đề.
- [ ] Không áp ngưỡng 60/70/80% riêng.
- [ ] Phân biệt đạt ngưỡng mở bài và thành thạo 100%; sau hoạt động tải lại tiến độ.

## P1 — Bài học và đồng bộ giữa thiết bị

Tích hợp đúng [hướng dẫn đồng bộ](DONG_BO_BAI_HOC_MOBILE.md); database server cần migration phiên bài học.

- [ ] GET /lessons/topics/:topicId: khôi phục đúng sessionId, revision, progress và bộ bài server trả; không bốc bộ từ riêng mỗi lần vào.
- [ ] Hiển thị đủ học từ → câu hỏi → luyện nói; giữ quizIndex, quizAnswers, pronIndex, pronResults và phase.
- [ ] PUT /lessons/topics/:topicId/progress theo snapshot, tuần tự request, cập nhật revision sau xác nhận.
- [ ] conflict=true: dừng ghi đè, báo người dùng tải lại; không tự thay revision rồi đẩy bản local lên.
- [ ] Lỗi mạng: giữ bản nháp theo tài khoản/sessionId, báo chưa đồng bộ; retry có kiểm soát. Chỉ báo đã lưu sau server xác nhận.
- [ ] Trước khi rời/nộp, chờ lưu cuối nếu có thể; lifecycle kill không bảo đảm callback chạy nên cần autosave trong lúc học.
- [ ] POST complete có session_id và đủ câu/từ; retry cùng phiên không tạo lượt học mới. Hoàn thành mới mở bộ mới.
- [ ] Đối chiếu web → Android và Android → web cùng tài khoản; kiểm tra hai thiết bị sửa cùng revision, lỗi mạng và response nộp bị mất.
- [ ] Nhận dạng giọng nói native và phát âm mẫu có kiểm tra quyền/lỗi; không gọi kết quả nhận dạng văn bản là chấm âm chuyên sâu.

## P1 — Luyện đề

- [ ] Chọn đề, start, tải câu hỏi theo trang/session_id; giữ deadline server, không reset giờ khi xoay màn hình hoặc mở lại.
- [ ] Chọn một/True–False dùng radio; chọn nhiều dùng checkbox và selection_count; điền từ dùng text input.
- [ ] Nội dung đề/hướng dẫn trả lời bằng tiếng Anh; dùng True/False. Không dịch hoặc thay answer key lưu trữ.
- [ ] Serialize đáp án đúng hợp đồng: A, A,C hoặc văn bản; không tự chấm rồi thay điểm server.
- [ ] Lưu bản nháp native theo tài khoản/đề/phiên; không nhầm đây là API đồng bộ đáp án đề thi giữa thiết bị.
- [ ] Chặn double-click nộp, giữ payload khi retry; xử lý backend đã lưu nhưng response mất. Không tạo phiên mới để retry bài cũ.
- [ ] Hết giờ gửi nộp và khóa sửa; thoát chủ động mới xác nhận hủy, không tự cancel khi pause/rotation/onDestroy.
- [ ] Nếu áp dụng giới hạn rời app, dùng shared/exam-focus-policy.json (hiện 3 lần): gộp lifecycle tránh đếm trùng, giữ số lần theo phiên; đạt ngưỡng nộp đáp án hiện có không hỏi xác nhận, không tự trừ điểm/hủy. Retry mạng phải giữ nguyên payload. Đây là chính sách client, chưa có xác thực số lần rời ở backend.

## P1 — Kết quả, lịch sử và AI

- [ ] GET /exams/history và /exams/history/:resultId: điểm, thời gian, ngày nộp, đúng/sai/bỏ trống; không dựng chi tiết giả khi thiếu review.
- [ ] Review hỗ trợ đủ bốn dạng và bộ lọc; chỉ xem kết quả của tài khoản hiện tại.
- [ ] GET /exams/sessions/:sessionId/ai-feedback: poll tuần tự, dừng theo trạng thái/deadline; retry=true khi người dùng yêu cầu thử lại.
- [ ] Tham chiếu web: deadline 120 giây, từng request tối đa 10 giây; hủy job khi đổi phiên/rời màn hình.
- [ ] Hiển thị đủ lời giải được trả theo từng câu, không cắt còn ba mục, không ghép đoạn dài hoặc giả lời giải khi FAILED.
- [ ] AI lỗi không làm mất điểm; không nộp lại bài chỉ để lấy giải thích.
- [ ] Màn lịch sử web hiện chưa gắn AI; nếu Android bổ sung, dùng API có kiểm tra sở hữu, không coi nó sẵn trong response history.

## P1 — Từ điển và ôn tập

- [ ] GET /words/search?q=...: Anh–Việt, Việt–Anh có/không dấu, nhiều kết quả/từng nghĩa; không lấy mỗi phần tử đầu khi tra ngược.
- [ ] Tuân thủ tối đa 50 ký tự/4 từ; debounce, hủy response cũ, phân biệt không thấy từ với lỗi mạng.
- [ ] Nghe phát âm native có fallback phù hợp. Không triển khai embeddings/RAG cho tra cứu theo phạm vi đã chốt.
- [ ] GET /flashcards/daily và /flashcards/practice/:topicId; PUT /flashcards/:id theo payload/status backend hiện có, đọc lịch và trạng thái SM-2 từ server.
- [ ] Không tự chuyển MASTERED chỉ vì xem thẻ một lần hoặc reset bộ từ dở khi quay lại.
- [ ] Gửi timezone_offset phút Đông UTC (Việt Nam +420), không dùng nhầm dấu getTimezoneOffset của JavaScript.
- [ ] GET /words/analytics/weak-words: dùng dữ liệu cá nhân, không thay bằng thống kê toàn hệ thống.

## P2 — Tiến độ và giao diện

- [ ] Nối /streak/status, /streak/week, /gamification/my-stats và /gamification/leaderboard; hiển thị dữ liệu thật.
- [ ] Chuỗi ngày dùng currentStreak/completedToday và completed trong ngày; kiểm tra 0 ngày, đã học/chưa học và múi giờ.
- [ ] Phân biệt level kinh nghiệm với tier trình độ; không tự hardcode điểm cấp hoặc xếp hạng khác API.
- [ ] Khi quay lại màn hình sau học, refresh tiến độ; hiểu Kafka có thể cập nhật chậm, không giả số liệu để lấp chỗ trống.
- [ ] Lấy giao diện web responsive hiện hành làm mẫu về bố cục, màu sáng/tối, nhãn và luồng thao tác; điều chỉnh theo đặc thù native: Hồ sơ chia avatar/thông tin và kinh nghiệm, ô thành tích gọn, có bảng xếp hạng, đổi theme trong Hồ sơ.
- [ ] Kiểm tra loading/error/empty, dark/light, chữ dài/cỡ chữ lớn, safe area, bàn phím; không để điều hướng che nút nộp.
- [ ] Component dùng chung cho dialog, filter, phân trang, input và nút; hạn chế badge/icon trang trí, ưu tiên dữ liệu dễ đọc.

## Nếu Android có quản trị

- [ ] Chỉ mở cho vai trò được phép; nối người dùng/đổi role, quyền, đề thi và cấu hình theo API admin hiện có.
- [ ] Sinh đề lấy policy shared/exam-question-policy.json hoặc cấu hình đồng bộ, không giữ giới hạn cũ 5 câu/15 phút cho mọi đề.
- [ ] Không triển khai các chức năng quản trị chưa thuộc phạm vi chỉ để giống web.

## Ngoài cam kết hiện tại

- Offline toàn diện, tải đề và chấm offline, merge dữ liệu Room hai chiều chưa được backend bảo đảm. Không tuyên bố đã có chỉ vì dùng Room.
- Không có API chấm phát âm từng âm, push đồng bộ realtime, chống gian lận server hay đảm bảo exactly-once toàn bộ Kafka side effects.

## Nghiệm thu bàn giao

- [ ] Ghi thiết bị/Android version/backend commit và migration đã áp dụng.
- [ ] Minh chứng các luồng P0/P1 trên thiết bị thật hoặc emulator, gồm mất mạng và đổi tài khoản.
- [ ] So sánh ảnh với web mobile cùng dữ liệu/theme; cập nhật checklist theo bằng chứng thực tế.
- [ ] Ghi rõ phần chưa làm, không dùng biên bản web làm bằng chứng Android đã chạy đúng.

## Cập nhật lịch flashcard theo giờ — bản BTL

- [ ] PUT /flashcards/:id gửi remembered=true/false và timezone_offset; ngừng dùng MASTERED làm tên đánh giá ở client mới. API còn hỗ trợ status cũ để chuyển tiếp.
- [ ] Đọc next_review_at từ backend để hiển thị giờ ôn; không quy đổi interval_days thành ngày chờ hoặc tự tính lịch native.
- [ ] Đọc policy shared/flashcard-policy.json khi cần thông tin hiển thị: 4 lần nhớ liên tiếp, quy đổi theo giờ, tối đa 6 giờ; bỏ điều kiện 21 ngày.
- [ ] MASTERED và next_review_at=null nghĩa là kết thúc ôn của bản BTL. Không tự lập lịch lần 5.
- [ ] Kiểm tra thẻ mới: lịch 1h → 6h → 6h → lần 4 MASTERED; Chưa nhớ reset chuỗi; cập nhật trước hạn bị từ chối.
- [ ] Backend môi trường mobile đã chạy docs/backend/database/migrations/20261212_120000_flashcard_hourly_schedule.sql cho thẻ cũ.
