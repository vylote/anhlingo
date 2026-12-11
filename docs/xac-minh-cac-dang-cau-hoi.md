# Các dạng câu hỏi luyện đề — 11/12/2026

Đã triển khai SINGLE_CHOICE, MULTIPLE_CHOICE và FILL_BLANK.

- Chọn một: đúng một lựa chọn A–D.
- Chọn nhiều: chọn đúng toàn bộ tập đáp án, không thiếu/thừa; thứ tự lựa chọn không ảnh hưởng điểm. Mỗi câu vẫn có cùng trọng số, không chấm điểm từng lựa chọn.
- Điền từ: so khớp NFC, bỏ qua hoa/thường, khoảng trắng đầu/cuối và khoảng trắng lặp. Chỉ chấp nhận đáp án gốc hoặc accepted_answers do đề quy định; không dùng AI đoán khi chấm. Không tự bỏ dấu câu.

API vẫn dùng selected_option dạng chuỗi: A; A,C; hoặc văn bản điền. Backend xác minh theo loại câu và từ chối câu ngoài đề. Các trường đáp án đúng/alternatives không được trả trong API câu hỏi đang làm. Sau khi nộp, review/history mới có đáp án đúng.

Database: migrate_exam_question_types.sql bổ sung question_type, accepted_answers, mở rộng correct_option/selected_option sang TEXT và constraints tương ứng; đã áp dụng vào database local. Dữ liệu cũ mặc định SINGLE_CHOICE. README đã có thứ tự migration cho máy mới/cũ.

Sinh đề: API và CLI dùng prompt chung yêu cầu phối hợp ba dạng khi có ít nhất ba câu; validator yêu cầu đủ dạng/số câu và kiểm tra đáp án theo loại. Chế độ database chỉ dùng lại câu có sẵn, không tạo ngữ cảnh giả từ nghĩa tiếng Việt. Không tự tạo hoặc giữ lại đề thử trong database.

Frontend: component dùng chung cho luyện đề/bài đầu vào, chọn/bỏ chọn nhiều lựa chọn, input điền từ, khóa khi nộp/hết giờ; giữ draft qua reload cho luyện đề. Xem lại bài và preview admin hỗ trợ đáp án dạng mới. Phản hồi AI nhận nội dung đáp án nhiều lựa chọn/điền từ đúng kiểu.

Android: QuestionDto nhận question_type; QuizActivity hiển thị input hoặc lựa chọn phù hợp, lưu chuỗi đáp án nhiều lựa chọn/điền từ. Giới hạn độ dài đọc từ policy chung khi Gradle build. Cần dùng APK mới với các đề dạng mới.

Xác minh:

- Chromium + backend/PostgreSQL thật: đề ba dạng, chọn nhiều giữ hai lựa chọn, reload giữ lựa chọn và văn bản, API không lộ answer key, nộp chấm 10/10 và đúng 3 câu. Lượt khác chọn thiếu tập đáp án/điền sai: đúng 1/3, điểm 3.33. Không pageerror.
- Chấm điểm trực tiếp: hoán đổi thứ tự nhiều đáp án vẫn đúng; chọn thiếu/thừa sai; điền hoa/thường, khoảng trắng và alternative đúng.
- Gọi AI thật: sáu câu, hai câu mỗi dạng; qua validator. Không lưu vào DB.
- Node syntax và ESLint các file frontend thay đổi đạt.
- Android :app:assembleDebug --offline: BUILD SUCCESSFUL. Còn sáu warning Room/annotation processor ở các entity có sẵn. Chưa chạy emulator/thiết bị thật.
- Script runtime chỉ ở /tmp; đã xóa SQL và các key Redis của fixture. Kafka lưu event theo retention thông thường.


## Sửa sinh đề 30 câu ở chế độ AUTO

Tái hiện bằng AI thật: yêu cầu 30 nhưng AI trả 32 câu hợp lệ; lượt khác trả 41. Validator cũ từ chối vì số lượng khác 30, AUTO rơi xuống kho DB rỗng rồi thông báo thiếu câu hỏi che mất lỗi AI.

Đã thêm bước chuẩn hóa kiểu câu và đáp án lựa chọn (chữ hoa, khoảng trắng, thứ tự), lọc câu không hợp lệ, chọn đúng số lượng từ kết quả dư và giữ đủ ba dạng. Nếu vẫn thiếu câu/dạng, không lưu đề thiếu. Dùng chung bước này trong API và CLI. Khi AI thất bại và kho DB không đủ, trả nguyên lỗi AI; thiếu API key có mã riêng trong ApplicationCode/registry chung.

HTTP xác minh bằng tài khoản admin tạm, payload đúng màn hình: TOPIC, topicId 4, count 30, duration 15, method AUTO. Thành công, DB lưu đúng 30 câu: 10 SINGLE_CHOICE, 9 MULTIPLE_CHOICE, 11 FILL_BLANK. Đã xóa đề và tài khoản thử. Không sửa đề/tài khoản hiện có.


## Cơ cấu đề và thời gian

- Policy chung trong shared/exam-question-policy.json: 10–50 câu, chọn một 40%, chọn nhiều 20%, điền từ 20%, đúng/sai 20%. Tính theo phương pháp phần dư lớn nhất khi số câu không chia hết tỉ lệ. Đây là mặc định sản phẩm, không tuyên bố tiêu chuẩn thi chính thức.
- Một nửa câu chọn nhiều chọn 2, phần còn lại chọn 3; nếu lẻ ưu tiên thêm một câu chọn 2. API câu hỏi chỉ trả selection_count để ghi rõ số đáp án cần chọn, không lộ các đáp án đúng.
- Thời gian tối thiểu: 60 giây/chọn một, 90 giây/chọn nhiều hoặc điền từ, 45 giây/đúng-sai; cộng và làm tròn lên phút. 10 câu = 12 phút, 15 = 18 phút, 20 = 23 phút, 30 = 35 phút, 50 = 58 phút. Có thể tăng đến 180 phút.
- Native checkbox cho chọn nhiều, radio cho chọn một/đúng-sai. Màn admin hiển thị số câu từng dạng, số câu chọn 2/chọn 3 và tự đổi thời gian khi chọn số câu. Backend/CLI cũng kiểm tra chính sách; không chỉ kiểm tra frontend.
- Chia sinh AI theo từng dạng và số đáp án thay vì trông chờ một phản hồi dài đúng tỉ lệ; tối đa hai lượt cho mỗi phần còn thiếu, chuẩn hóa và chọn đủ quota. Chỉ lưu khi đạt đủ toàn bộ cơ cấu.
- TRUE_FALSE lưu hai lựa chọn A=True, B=False; migration migrate_exam_true_false.sql đã áp dụng local và thêm vào README. Mô hình đáp án, chấm điểm, xem lại bài và Android hỗ trợ dạng này.
- Android: checkbox thật, hiển thị số đáp án cần chọn, ẩn lựa chọn C/D khi đúng-sai; UI sinh đề dùng cùng policy nhúng từ JSON chung và tính thời gian/cơ cấu tương ứng. Sửa input điền từ rộng match_parent trong LinearLayout.

Xác minh bổ sung: HTTP AUTO 30 câu/35 phút lưu chính xác 12/6/6/6; 5 câu hoặc 30 câu/15 phút trả 400. Chromium admin xác nhận cơ cấu, bỏ lựa chọn 5 câu, tự đổi 30→35 phút, 15→18 phút và chặn thời gian ngắn. Runtime đề bốn dạng xác minh checkbox giữ nhiều lựa chọn/reload, điền từ/reload, đúng-sai, không lộ answer key và chấm 4/4 đúng; chọn thiếu/điền sai bị chấm sai. Bất biến phân bố được kiểm tra cho mọi số câu 10–50. ESLint frontend sạch và Android assembleDebug --offline thành công; chưa chạy Android emulator. Đã xóa fixture, không tạo sẵn đề thật cho người dùng.


Cập nhật baseline: các migration được nhắc ở trên đã gộp vào backend/src/docs/schema.sql và xóa. Database mới theo README hiện tại, không chạy các migration cũ.
