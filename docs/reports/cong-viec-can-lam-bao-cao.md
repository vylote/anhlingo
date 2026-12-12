# Checklist sửa báo cáo Project 1

Ngày rà soát: 12/12/2026. Tài liệu dành cho người chỉnh sửa [BaoCaoPJ1.docx](BaoCaoPJ1.docx), đối chiếu với code và schema tại thời điểm rà soát. Các ô bên dưới là công việc sửa báo cáo, không phải trạng thái hoàn thành chức năng phần mềm.

## 1. Chốt phạm vi trước khi viết

- [ ] Phân biệt chức năng đã triển khai, đã kiểm thử, chưa nghiệm thu và hướng phát triển. Không viết chức năng dự kiến thành đã hoàn thành.
- [ ] Bỏ import Excel khỏi yêu cầu, sơ đồ, hướng dẫn và kết luận.
- [ ] Phần Android/offline/WorkManager cần người phụ trách mobile cung cấp bằng chứng riêng. Không suy từ API backend rằng Android đã tích hợp thành công.
- [ ] Phân biệt đồng bộ phiên bài học qua máy chủ với đồng bộ dữ liệu offline. Phiên bài học dùng revision để kiểm soát xung đột, không mô tả thành Latest-Write-Wins.
- [ ] Không gọi đề hiện tại là TOEIC chuẩn hóa nếu chưa có cấu trúc Part và Listening/Reading tương ứng.

## 2. Chương 1 — Thu thập yêu cầu

- [ ] Kiểm chứng 250 phản hồi và các tỉ lệ khảo sát; bổ sung thời gian, bảng hỏi, cách tổng hợp và nguồn dữ liệu.
- [ ] Số liệu không có bằng chứng: bỏ hoặc ghi rõ là minh họa, không trình bày như khảo sát thực tế.
- [ ] Sửa chỗ ghi 3 phiên phỏng vấn nhưng bảng chỉ có 2 người: bổ sung biên bản còn thiếu hoặc sửa số lượng.
- [ ] Phân biệt nhu cầu offline Android với chức năng đã nghiệm thu.
- [ ] Bổ sung nhu cầu cho kiểm tra đầu vào, lộ trình, bài học, tra ngược từ điển, lịch sử và theo dõi tiến độ.
- [ ] Bổ sung nguồn cho SM-2, cấu trúc bài kiểm tra và cách tính ngày địa phương.
- [ ] Nếu vẽ đồ thị khảo sát, dùng dữ liệu thật; ghi số người trả lời, đơn vị, chú giải và nguồn. Không tự tạo số liệu để hoàn thiện hình.

## 3. Chương 2 — User Story và tiêu chí chấp nhận

### Sửa các US hiện có

- [ ] US-01: thêm quy tắc username, mật khẩu, nhập lại mật khẩu và đăng xuất; JWT mặc định 7 ngày.
- [ ] Username: tối thiểu 6 ký tự, bắt đầu bằng chữ cái A–Z/a–z, chỉ chứa chữ cái và chữ số.
- [ ] Mật khẩu: tối thiểu 8 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt; kiểm tra ở cả web và backend.
- [ ] US-02: thêm tra Việt → Anh, có dấu/không dấu, nghĩa riêng và thứ tự cache → database → nguồn ngoài.
- [ ] Các mốc phản hồi dưới 100 ms/20 ms phải có kết quả đo hoặc ghi là mục tiêu kiểm thử.
- [ ] US-03: đổi 3 lần nhớ thành 4 lần liên tiếp; lịch ôn theo giờ, tối đa 6 giờ; MASTERED kết thúc hẹn ôn.
- [ ] Thêm thưởng 15 EXP khi một từ lần đầu đạt MASTERED; mỗi tài khoản/từ chỉ nhận một lần. Không cộng bù các từ đã MASTERED trước khi áp dụng quy tắc.
- [ ] US-04: bỏ điều kiện ôn một thẻ là tăng streak; ghi đúng điều kiện từng hoạt động và mục tiêu ôn trong ngày.
- [ ] US-05: thêm bốn dạng câu hỏi, lưu đáp án trong tab, retry nộp bài, chống nộp trùng và tự nộp sau 3 lần rời màn hình.
- [ ] Thời hạn và khoảng đệm mạng khi nộp bài lấy từ cấu hình, không cố định 5 giây.
- [ ] US-07: thay import Excel bằng quản lý người dùng, vai trò/quyền, quản lý và sinh đề, cấu hình hệ thống; thống kê chỉ ghi các chỉ số hiện có.
- [ ] US-06/08: xác minh riêng với người làm Android; chưa nghiệm thu thì không ghi hoàn thành.

### Bổ sung US

- [ ] Chọn mục tiêu và đánh giá đầu vào.
- [ ] Lộ trình theo mục tiêu, trình độ và điều kiện mở khóa.
- [ ] Bài học ba bước; lưu và tiếp tục phiên giữa thiết bị.
- [ ] Xem lại chi tiết bài thi và giải thích đáp án.
- [ ] Theo dõi EXP, cấp độ và bảng xếp hạng.

Mỗi US cần có điều kiện đầu vào, kết quả mong đợi và tình huống lỗi đủ để kiểm tra.

## 4. Chương 3 — Đặc tả và mô hình

### Bảng yêu cầu

- [ ] Cập nhật FR theo danh sách US đã sửa; bỏ khẳng định database chỉ có 9 bảng.
- [ ] Thêm bảng liên kết US → FR → Use case → ca kiểm thử.
- [ ] Tách yêu cầu đặt ra khỏi kết quả đã đo. Các số 1.000 người dùng đồng thời, lỗi dưới 1%, phản hồi dưới 100 ms cần biên bản kiểm thử.

### Use case

- [ ] Chia sơ đồ tổng quan thành các nhóm nhỏ, đủ lớn để đọc khi đưa vào Word.
- [ ] Sửa quan hệ include: tra từ không bắt buộc luôn gọi Merriam-Webster và dịch máy; nguồn ngoài chỉ dùng theo điều kiện.
- [ ] Bỏ sinh đề AI khỏi thao tác xem danh sách đề của học viên; sinh đề thuộc quản trị.
- [ ] Bổ sung đầu vào, phiên bài học, lịch sử chi tiết, giải thích AI, EXP và cấu hình.
- [ ] Đổi hủy bài khi vượt ngưỡng rời màn hình thành tự nộp đáp án hiện có.

### Biểu đồ hoạt động

- [ ] Đăng nhập: nhận username hoặc email; so khớp hash, không giải mã mật khẩu; server đặt cookie HttpOnly.
- [ ] Từ điển: thêm tra ngược tiếng Việt và điều kiện dùng nguồn ngoài.
- [ ] Flashcard: kiểm tra đến hạn, lập lịch theo giờ, MASTERED sau 4 lần nhớ và thưởng EXP chống trùng.
- [ ] Lộ trình: lọc mục tiêu/trình độ trước khi sắp; tính đủ ba thành phần; ngưỡng mở khóa lấy từ cấu hình.
- [ ] Streak: chỉ mở ứng dụng không tự được tính là học.
- [ ] Nộp đề: thể hiện kiểm tra thời hạn, khóa phiên chống nộp trùng và lưu kết quả. Phân biệt đếm rời màn hình ở web với kiểm tra thời gian ở backend.
- [ ] Bỏ nhánh backend đọc nhật ký gian lận rồi hủy kết quả nếu chưa có triển khai tương ứng.
- [ ] Bổ sung bài học ba bước và lưu/khôi phục phiên.

### Biểu đồ tuần tự cần bổ sung

- [ ] Đăng nhập: web → API → database/Redis → cookie và phản hồi.
- [ ] Bài học: lấy phiên → lưu tiến độ/revision → tiếp tục → hoàn thành; có nhánh xung đột.
- [ ] Nộp đề: lưu kết quả → Kafka → worker tạo giải thích → web lấy phản hồi.
- [ ] Tra từ: cache, tra Anh–Việt, tra ngược Việt–Anh và nguồn ngoài theo điều kiện.
- [ ] Flashcard: đánh giá → lập lịch → ghi phần thưởng → đồng bộ EXP, chống cộng trùng.

### Sơ đồ lớp

- [ ] Chọn rõ sơ đồ lớp phân tích hay lớp triển khai; không trộn hai cách mô tả.
- [ ] Phân biệt entity/model với Controller–Service–Repository.
- [ ] Đối chiếu lại phương thức như Word.playPronunciation(), User.verifyPassword(); không trình bày thành phương thức code nếu thực tế nằm ở nơi khác.
- [ ] Bổ sung phiên bài học, nghĩa từ điển, kho câu hỏi bài học và phần thưởng từ thành thạo.
- [ ] Cập nhật câu hỏi và đáp án cho bốn dạng câu; kiểm tra các quan hệ và bội số.

### ERD

Nguồn chuẩn: [schema.sql](../backend/database/schema.sql).

- [ ] Bổ sung dict_senses, word_questions, lesson_sessions và flashcard_mastery_rewards.
- [ ] Flashcards: thêm repetition, interval_days, ease_factor và next_review_at.
- [ ] Questions: thể hiện question_type, đáp án và cấu trúc hỗ trợ bốn dạng câu theo schema.
- [ ] Lesson_sessions: thể hiện bộ bài, tiến độ, revision và trạng thái phiên theo schema.
- [ ] Thể hiện đầy đủ PK, FK, kiểu dữ liệu, tính bắt buộc và bội số quan hệ.
- [ ] Thể hiện ràng buộc duy nhất tài khoản/từ, phiên/câu hỏi và tài khoản/từ được thưởng.
- [ ] Đối chiếu lại hai đầu nối của bảng role_permissions.
- [ ] Tách Redis khỏi ERD PostgreSQL; mô tả Redis trong sơ đồ kiến trúc/lưu trữ.

## 5. Chương 4 — Thiết kế, cài đặt và minh chứng

### Kiến trúc và setup

- [ ] Bổ sung sơ đồ Web → API → PostgreSQL/Redis; API → Kafka → Worker → dịch vụ AI.
- [ ] Nêu rõ request đồng bộ và xử lý nền; AI giải thích không quyết định điểm bài thi.
- [ ] Phân biệt phiên đăng nhập/cache/EXP trong Redis với phiên bài học lưu PostgreSQL.
- [ ] Sửa đường dẫn backend/src/docs/... thành đường dẫn hiện tại trong docs/backend/database.
- [ ] Bỏ các tên bảng không khớp schema như user_learning_progress, flashcard_progress, user_exam_attempts.
- [ ] Đồng bộ thứ tự setup với [hướng dẫn hiện tại](../shared/SETUP.md), gồm môi trường, Docker, nạp SQL, script và chạy API/web/worker.
- [ ] Database mới dùng baseline schema; database đã có dùng migration phù hợp.
- [ ] Kiểm tra lại tên container, phiên bản, cổng và câu SQL trước khi đưa vào báo cáo.
- [ ] Tách embedding/phân loại lúc chuẩn bị dữ liệu khỏi cơ chế tra từ chạy thực tế.
- [ ] Số từ nhập/phân loại và độ chính xác phải có nguồn đo; không ghi gán chính xác chỉ dựa vào số lượng bản ghi.

### Quy tắc cần thống nhất

- [ ] Đầu vào lấy đề có sẵn; xếp trình độ theo cấu hình, không mô tả tự sinh đề thích nghi nếu chưa có.
- [ ] Mục tiêu hiện tại theo shared/learning-goals.json; không tự đặt tên mục tiêu khác với hệ thống.
- [ ] Lộ trình chỉ lấy chủ đề gắn mục tiêu và đủ điều kiện trình độ; sắp độ khó → order_index → ID.
- [ ] Trọng số thành thạo mặc định: từ vựng 30%, điểm thi 45%, bài học 25%; giá trị vận hành lấy từ cấu hình.
- [ ] Chủ đề tiếp theo mở theo ngưỡng của chủ đề liền trước; đạt 100% mới tính thành thạo hoàn toàn.
- [ ] Bài học: học từ → câu hỏi → luyện nói; bộ bài giữ cố định đến khi hoàn thành.
- [ ] Luyện nói: nhận dạng và đối chiếu văn bản ở web, backend nhận kết quả; không mô tả là chấm âm vị chuyên sâu.
- [ ] Đề có chọn một, chọn nhiều, điền từ và True/False; nội dung đề bằng tiếng Anh.

### Ảnh giao diện cần thay hoặc bổ sung

- [ ] Đăng ký, đăng nhập, onboarding và cài đặt chung.
- [ ] Lộ trình ba phần riêng cho mỗi chủ đề, vòng tròn tiến độ và trạng thái khóa.
- [ ] Bài học: chuẩn bị nội dung, ba bước và tiếp tục phiên đang học.
- [ ] Flashcard: lật thẻ, hẹn ôn, thành thạo.
- [ ] Tra từ Anh–Việt và Việt–Anh.
- [ ] Đề với đủ bốn dạng câu, cảnh báo rời màn hình và kết quả.
- [ ] Lịch sử chi tiết và giải thích đáp án.
- [ ] Hồ sơ responsive có EXP, cấp độ và bảng xếp hạng.
- [ ] Các trang quản trị hiện tại.
- [ ] Ảnh Android do người phụ trách cung cấp; ghi rõ nền tảng, không nhầm ảnh responsive web với ứng dụng Android.

## 6. Chương 5 — Kết luận và đánh giá

- [ ] Bỏ khẳng định hoàn thành đầy đủ khi còn yêu cầu chưa nghiệm thu.
- [ ] Bỏ thành tích về tim sinh mệnh hoặc chức năng chỉ có giao diện nhưng chưa triển khai.
- [ ] Sửa các câu tuyệt đối: độ trễ bằng 0, triệt tiêu XSS/CSRF, loại trừ hoàn toàn gian lận.
- [ ] Mô tả đúng khả năng luyện nói và phụ thuộc trình duyệt/dịch vụ ngoài.
- [ ] Thêm kết quả kiểm thử có bằng chứng cho lưu phiên, đồng bộ, chống nộp trùng, rời màn hình, lịch ôn, thưởng EXP và phân quyền.
- [ ] Mỗi kết quả ghi môi trường, phiên bản/commit, bước kiểm tra, mong đợi, thực tế và bằng chứng. Chưa chạy thì ghi chưa xác minh.
- [ ] Bổ sung tài liệu tham khảo thực sự sử dụng, sửa URL Duolingo thiếu dấu hai chấm.
- [ ] Tách chức năng đã có khỏi hướng phát triển; không đưa tính năng dự kiến vào kết quả đạt được.

## 7. Hoàn thiện hình thức

- [ ] Thống nhất tên gọi, mã US/FR, tên bảng và quy tắc giữa các chương.
- [ ] Đánh số, đặt tên và dẫn chiếu mọi bảng, hình, biểu đồ.
- [ ] Sơ đồ lớn chia theo nhóm hoặc đặt trang ngang; kiểm tra chữ ở kích thước in thực tế.
- [ ] Đồ thị có tên trục, đơn vị, chú giải, nguồn và thời điểm đo khi cần.
- [ ] Cập nhật mục lục, danh mục hình/bảng và số trang sau khi sửa nội dung.
- [ ] Kiểm tra ngắt trang, chữ bị cắt, hình mờ và bảng tràn lề trên bản xuất cuối.

## Thứ tự thực hiện

1. Chốt phạm vi và sửa US/FR.
2. Thống nhất quy tắc nghiệp vụ với code.
3. Cập nhật ERD và sơ đồ lớp.
4. Sửa use case, hoạt động và tuần tự.
5. Cập nhật setup và chụp lại giao diện.
6. Bổ sung bằng chứng kiểm thử, viết kết luận.
7. Kiểm tra dàn trang và cập nhật mục lục.

## Nguồn đối chiếu

- [Các luồng chức năng](../README.md#luồng-chức-năng--flows)
- [Schema database](../backend/database/schema.sql)
- [Setup](../shared/SETUP.md)
- [Checklist mobile](../mobile/checklist-mobile.md)
- [Đồng bộ phiên bài học](../mobile/DONG_BO_BAI_HOC_MOBILE.md)

Lần rà soát này đọc nội dung và các hình nhúng, đối chiếu code/schema; chưa kiểm tra toàn bộ dàn trang Word và chưa nghiệm thu runtime toàn hệ thống. Khi code thay đổi tiếp, đối chiếu lại trước khi chốt báo cáo.
