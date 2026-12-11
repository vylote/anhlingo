# Tổng hợp rà soát báo cáo Project 1

- Tài liệu được rà soát: `BaoCaoPJ1.docx`.
- Ngày rà soát: 08/12/2026.
- Phạm vi: chương 1–5, các hình sơ đồ và đối chiếu mã nguồn trong repository.
- Không chỉnh sửa tài liệu gốc hoặc mã nguồn; không chạy kiểm thử hệ thống.
- Các nhận xét về triển khai phản ánh mã nguồn được kiểm tra, không thay thế kết quả kiểm thử runtime. “Chưa tìm thấy” không đồng nghĩa chắc chắn tính năng chưa từng được làm ở nơi khác.

## Cập nhật phạm vi sau rà soát

- Bỏ tính năng import Excel khỏi phạm vi: các nhận xét Excel bên dưới là ghi nhận của bản báo cáo cũ, cần loại yêu cầu tương ứng khỏi báo cáo, không phải yêu cầu triển khai Excel.
- Việc Android theo dõi riêng tại [checklist mobile](../mobile/checklist-mobile.md).
- Cấu hình JWT đã đổi thành 7 ngày; nhận xét `1d` bên dưới ghi nhận trạng thái trước thay đổi này.

## Nhận định chung

Báo cáo đang trộn chức năng đã triển khai, chức năng dự kiến và mô tả không còn đúng với code. Cần thống nhất phạm vi hoàn thành trước khi điều chỉnh US, đặc tả, sơ đồ và kết luận.

## 1. Chương 1 — Thu thập yêu cầu thực tế

### 1.1. Phỏng vấn chưa đầy đủ

- Nội dung ghi ba phiên phỏng vấn với học viên, giảng viên và quản trị viên, nhưng bảng chỉ có hai người; thiếu phần quản trị viên.
- Chưa xác định rõ vai trò từng người, ngày phỏng vấn, hình thức, thời lượng và biên bản hoặc bằng chứng.
- Tiêu đề “Kế hoạch và biên bản” chưa tương ứng nội dung: hiện chủ yếu là bảng tổng hợp câu trả lời.
- Một số câu hỏi dẫn dắt vào giải pháp như Streak hoặc chống chỉnh giờ; chưa khai thác đủ quy trình học và khó khăn thực tế.

### 1.2. Số liệu khảo sát cần kiểm tra

Nếu mỗi câu đều có 250 phản hồi hợp lệ, tỷ lệ phải tăng theo bước 0,4%:

- 54,8%, 88,4%, 91,6% tương ứng số người nguyên.
- 30,2%, 15,0%, 74,2% không tương ứng số người nguyên trên mẫu 250.

Cần kiểm tra số người trả lời từng câu và cách tính; không tự điều chỉnh tỷ lệ để hợp thức hóa dữ liệu.

Thiếu thời gian khảo sát, cách chọn mẫu, bảng hỏi, tiêu chí loại phản hồi và dữ liệu tổng hợp gốc. Chưa đủ cơ sở coi mẫu đại diện cho toàn bộ người học.

### 1.3. Nhu cầu chưa bao phủ hệ thống

Chưa thu thập rõ nhu cầu cho:

- Khảo sát ban đầu, kiểm tra đầu vào, cá nhân hóa lộ trình và mở khóa bài học.
- Tra ngược tiếng Việt sang tiếng Anh.
- Luyện phát âm và phản hồi AI sau bài thi.
- Quản lý người dùng, phân quyền, cấu hình và Dashboard.

Các chức năng này xuất hiện ở chương sau nhưng còn thiếu nguồn yêu cầu ban đầu.

### 1.4. Tài liệu nghiệp vụ chưa đủ căn cứ

- TOEIC: chưa dẫn nguồn số câu, các Part và thời lượng. Đề từ vựng theo chủ đề hiện tại chưa đủ để gọi là đề TOEIC chuẩn.
- SuperMemo-2: ba trạng thái NEW/LEARNING/MASTERED và `last_reviewed` chưa đủ mô tả SM-2; thiếu quy tắc tính khoảng ôn, mức đánh giá và tham số thuật toán.
- Excel: chưa có phụ lục hoặc tệp mẫu tương ứng tuy nội dung nói đã thu thập.
- ISO 8601: chưa có nguồn cụ thể; cần tách quy ước biểu diễn thời gian/timezone khỏi quy tắc nghiệp vụ tính Streak.

### 1.5. Thiếu kết luận sau khảo sát

Chưa chốt nhu cầu được chọn, ưu tiên, nền tảng Web/Android, phần ngoài phạm vi và US tương ứng ở chương 2.

Nếu phỏng vấn hoặc khảo sát chưa thực hiện thực tế, cần ghi là kế hoạch/giả định, không trình bày thành kết quả đã thu thập.

## 2. Chương 2 — User Stories và tiêu chí chấp nhận

### 2.1. Các nghiệp vụ thiếu US/AC tương ứng

- Khảo sát ban đầu, kiểm tra đầu vào và xếp trình độ.
- Lộ trình cá nhân hóa, tính Mastery và mở khóa chủ đề.
- Bài học kết hợp từ vựng, trắc nghiệm và luyện nói.
- Tra ngược tiếng Việt sang tiếng Anh và phân biệt nghĩa theo ngữ cảnh.
- Xem lịch sử thi, đáp án đúng/sai và phản hồi AI.
- Quản lý người dùng, đổi vai trò, phân quyền và cấu hình hệ thống.

### 2.2. AC chưa khớp hoặc chưa được chứng minh

- US-01: JWT ghi cố định bảy ngày nhưng cấu hình mẫu là `1d`. Thiếu chính sách username/mật khẩu, đăng xuất và khôi phục phiên.
- US-02: ghi Full-Text Search nhưng code hiện tra chính xác từ và tra nghĩa bằng SQL/trigram. Chưa có căn cứ cho tìm tiếng Việt không dấu hoặc các mốc dưới 100ms/20ms.
- US-03: chưa thấy backend thực thi quy tắc đúng ba lần liên tiếp để MASTERED hoặc lịch ôn SRS như AC mô tả.
- US-05: sai số mạng ghi năm giây; code mặc định 15 giây và có thể cấu hình.
- US-06/08: chưa tìm thấy luồng thi offline, WorkManager và đồng bộ Latest-Write-Wins đủ để chứng minh các AC.
- US-07: chưa thấy import Excel và biểu đồ tăng trưởng/tỷ lệ thi theo cam kết; Dashboard hiện chủ yếu là số liệu tổng hợp.

## 3. Chương 3 — Đặc tả và phân tích

### 3.1. Yêu cầu chức năng và phi chức năng

- Bảng FR chưa bao phủ các nghiệp vụ thiếu US nêu trên.
- “Xây dựng database” đang đặt ngang với chức năng của người dùng; cần phân biệt yêu cầu nghiệp vụ và giải pháp kỹ thuật.
- Con số chín bảng không khớp schema hiện tại.
- Thiếu truy vết US → FR → Use Case → triển khai → bằng chứng nghiệm thu.
- Đặc tả Use Case còn ngắn, thiếu tiền điều kiện, hậu điều kiện, luồng chính, luồng thay thế và ngoại lệ.
- NFR về 1.000 người đồng thời, tỷ lệ lỗi dưới 1%, tốc độ phản hồi chưa có bằng chứng đo trong báo cáo.
- Chưa tìm thấy cấu hình PgBouncer tương ứng mô tả.
- “JWT toàn bộ API” không đúng với các endpoint công khai như đăng ký, đăng nhập và tra cứu từ điển.

### 3.2. Biểu đồ Use Case

- Dùng `include` nối tới actor API bên ngoài chưa đúng UML: actor liên kết với use case; include/extend là quan hệ giữa các use case.
- Tra cứu không bắt buộc gọi Merriam-Webster và dịch máy; đây là nhánh dự phòng khi dữ liệu nội bộ không đáp ứng.
- Xem danh sách đề không bắt buộc gọi Groq; sinh đề là nghiệp vụ riêng.
- “Quản lý dữ liệu hệ thống” quá rộng, chưa phân rã người dùng, quyền, đề thi và cấu hình.
- Thiếu kiểm tra đầu vào, luyện phát âm, xem phản hồi AI và tra ngược tiếng Việt.
- Nếu giữ US offline/đồng bộ trong phạm vi, cần thể hiện các use case này.
- Hình quá dài, chữ nhỏ, khó đọc khi đặt trong trang báo cáo.

### 3.3. Biểu đồ hoạt động

#### Xác thực và đăng nhập

- Code hỗ trợ username hoặc email; mô tả chỉ ghi email.
- Bcrypt so khớp mật khẩu, không giải mã mật khẩu.
- Backend đặt HttpOnly cookie qua phản hồi; JavaScript phía client không tự đặt cookie HttpOnly.
- Thiếu nhánh bảo trì, kiểm tra phiên Redis và quyền quản trị ở các bước liên quan.

#### Tra cứu từ điển

- Thiếu nhánh tra ngược nghĩa tiếng Việt.
- Merriam-Webster và dịch máy phụ thuộc nhau theo thứ tự, không gọi đồng thời như mô tả.
- Cần thể hiện các nhánh lỗi/không có dữ liệu và điều kiện gọi dịch vụ ngoài.

#### Flashcard

- Sơ đồ mô tả thuật toán lịch ôn nhưng code backend hiện chủ yếu nhận và cập nhật trạng thái.
- Quy tắc chuyển trạng thái cần thống nhất với AC và phần triển khai.

#### Lộ trình học

- Thiếu điểm bài học trong phép tính Mastery.
- Ngưỡng mở khóa là cấu hình, không nên mô tả như một hằng số duy nhất cho mọi môi trường.

#### Streak

- Code lưu ngày hoạt động rồi tính chuỗi, không lưu trực tiếp biến tổng Streak mới như sơ đồ.
- Điều kiện ghi nhận phải thống nhất giữa AC và các hoạt động học/thi thực sự phát sinh cập nhật.

#### Thi trắc nghiệm

- Chưa tìm thấy luồng gửi/ghi nhật ký gian lận và hủy kết quả theo nhật ký như báo cáo mô tả.
- Nhánh quá giờ hiện trả lỗi 400, không phải 422; không tự cập nhật CANCELLED tại chính nhánh kiểm tra đó.
- Thiếu luồng nộp bài → Kafka → worker → Redis → client lấy phản hồi AI.
- Cần tách kết quả chấm điểm đồng bộ khỏi phản hồi AI xử lý nền.

### 3.4. Sơ đồ lớp

- Liên kết `StreakLog → LessonAttempt` và `LessonAttempt → Exam` không đúng nghiệp vụ/schema hiện tại.
- Cần thể hiện đúng quan hệ của User, Topic với các lượt học và flashcard.
- Nhiều phương thức như `User.verifyPassword()` hoặc `Topic.calculateMastery()` được gán vào entity nhưng code thực hiện trong service.
- Chưa xác định rõ đây là mô hình lớp phân tích hay sơ đồ lớp triển khai; nếu là mô hình phân tích, cần ghi rõ mức trừu tượng, không trình bày như bản sao code.
- Quan hệ ExamSession–ExamResult cần thể hiện mỗi phiên có tối đa một kết quả.

### 3.5. ERD

- Thiếu bảng `dict_senses`, thuộc tính và quan hệ với `words`, `topics`.
- Hình đang nối `role_permissions.role_id` tới `permissions`, và `permission_id` tới `roles`: hai đầu nối bị đảo.
- Chưa thể hiện rõ các ràng buộc quan trọng: khóa ghép, unique theo người/ngày và theo phiên/câu hỏi.
- Code có sử dụng `word_questions`, nhưng chưa thấy định nghĩa bảng trong các SQL đã kiểm tra. Cần thống nhất giữa sơ đồ, code và bộ cài, không tự giả định bảng đã được tạo.

## 4. Chương 4 — Thiết kế và cài đặt

### 4.1. Kiến trúc và mô tả chức năng

- Tổng quan kiến trúc chưa giải thích đầy đủ Kafka/worker dù phần triển khai sử dụng chúng.
- Chưa chứng minh đầy đủ rate-limit, giám sát phiên đăng nhập và đề đầu vào tạo động như mô tả.
- Chưa phân biệt xử lý AI offline theo script với các lời gọi AI trong runtime.

### 4.2. Schema và truy vấn không đồng nhất

Các tên bảng sau không có trong schema đã kiểm tra:

- `user_learning_progress`
- `flashcard_progress`
- `user_streaks`
- `exam_questions`
- `user_exam_attempts`

Câu truy vấn chọn `users.role` không khớp cấu trúc hiện tại; vai trò được liên kết qua `role_id`.

### 4.3. Quy trình cài đặt chưa đầy đủ

- Thiếu nạp vai trò/quyền trước khi seed admin.
- Sinh đề trước khi nhập từ điển và phân loại chủ đề có thể thất bại trên database mới.
- Thiếu migration `dict_senses`, tách nghĩa và tạo embedding.
- Thiếu cấu hình `.env`, cài dependency và hướng dẫn chạy frontend.
- Thiếu hướng dẫn triển khai Android tương ứng phạm vi đa nền tảng.
- Quy trình ghi bốn giai đoạn nhưng thực tế liệt kê đến giai đoạn năm.
- Các giá trị trọng số Mastery cần thống nhất với cấu hình mặc định và script policy thực tế.

### 4.4. Bằng chứng thực hiện còn thiếu

- “8.403 từ được gán chính xác” chưa có bộ đánh giá, phương pháp và kết quả chứng minh độ chính xác; số bản ghi không chứng minh chất lượng nhãn.
- Các nhận định về tốc độ, khả năng chịu tải và chất lượng cần có dữ liệu đo hoặc ghi rõ là mục tiêu.
- Cần phân biệt ảnh giao diện minh họa với chức năng đã được nghiệm thu đầu cuối.

## 5. Chương 5 — Kết luận và hướng phát triển

### 5.1. Kết luận vượt quá bằng chứng

- “Hoàn thành đầy đủ mục tiêu” chưa phù hợp khi AC offline, đồng bộ và import Excel chưa được chứng minh.
- “Triệt tiêu XSS/CSRF”, “độ trễ bằng 0” và “loại trừ hoàn toàn gian lận” là những khẳng định quá tuyệt đối.
- Nhận diện đúng chữ bằng SpeechRecognition chưa đủ chứng minh chấm phát âm chuẩn.
- Các nhận định tốc độ tải và chi phí cần phạm vi, điều kiện và bằng chứng cụ thể.

### 5.2. Hạn chế còn thiếu

- Độ chính xác phân loại chủ đề và sự nhập nhằng giữa các nghĩa của từ.
- Phụ thuộc dịch vụ bên ngoài, giới hạn và lỗi API.
- Khả năng chậm/lỗi của xử lý nền Kafka và việc phản hồi AI chưa sẵn sàng ngay sau nộp bài.
- Mức hoàn thiện Android, offline và đồng bộ so với US đã đề ra.

### 5.3. Tài liệu tham khảo

- Số lượng nguồn còn ít so với công nghệ, thuật toán và tiêu chuẩn được sử dụng.
- Thiếu nguồn trực tiếp cho cấu trúc TOEIC, SM-2, mô hình embedding và các khẳng định kỹ thuật.
- URL Duolingo trong tài liệu sai định dạng.

## 6. Thứ tự ưu tiên xử lý

1. Xác minh dữ liệu khảo sát, số lượng phỏng vấn và bằng chứng chương 1.
2. Chốt phạm vi đã hoàn thành; tách phần dự kiến/chưa hoàn thành.
3. Bổ sung US và AC cho nghiệp vụ thực sự có trong hệ thống.
4. Sửa các quan hệ sai trong Use Case, sơ đồ lớp và ERD.
5. Đồng bộ biểu đồ hoạt động với code, đặc biệt tra cứu và thi/Kafka.
6. Điều chỉnh hướng dẫn cài đặt, tên bảng và thứ tự script trong chương 4.
7. Viết lại mức độ khẳng định của chương 5 theo bằng chứng nghiệm thu.

Đây là danh sách vấn đề cần rà soát, không phải xác nhận rằng các chức năng đã được kiểm thử hoặc các lỗi đã được sửa.
