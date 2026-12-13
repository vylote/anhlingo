# Checklist hoàn thiện báo cáo Project 1

Chốt ngày 12/12/2026. `[x]` là đã thực hiện; `[ ]` là còn cần làm. Tạo mã sơ đồ hoặc bản thuyết minh không đồng nghĩa đã cập nhật file Word.

## 1. Chương 1 — Thu thập yêu cầu

- [ ] Kiểm chứng số liệu 250 phản hồi, các tỉ lệ và nguồn khảo sát; bỏ số liệu không có bằng chứng hoặc ghi rõ là minh họa.
- [ ] Thống nhất số phiên phỏng vấn với số người và biên bản thực tế.
- [ ] Cập nhật nhu cầu học tập, tra từ, đánh giá đầu vào, lộ trình và quản trị theo phạm vi đã chốt.
- [ ] Phân biệt yêu cầu Android/offline với chức năng đã có bằng chứng nghiệm thu; xác nhận với người phụ trách mobile.
- [ ] Bổ sung nguồn tham khảo cho quy tắc nghiệp vụ và phương pháp ôn tập.

## 2. Chương 2 — User Story và tiêu chí chấp nhận

- [ ] Cập nhật US tài khoản: username tối thiểu 6 ký tự, bắt đầu bằng chữ cái, chỉ gồm chữ cái/số; mật khẩu tối thiểu 8 ký tự đủ chữ hoa, chữ thường, số và ký tự đặc biệt; xác nhận mật khẩu; JWT mặc định 7 ngày.
- [ ] Cập nhật US từ điển: tra Anh–Việt/Việt–Anh, có dấu/không dấu; cache, database và nguồn ngoài theo điều kiện.
- [ ] Cập nhật US flashcard: nhớ 4 lần liên tiếp đạt MASTERED; lịch theo giờ, tối đa 6 giờ; 15 EXP một lần cho mỗi tài khoản/từ lần đầu thành thạo.
- [ ] Cập nhật US streak theo hoạt động hợp lệ và mục tiêu ôn trong ngày; không tính chỉ mở trang hoặc ôn một thẻ là đủ.
- [ ] Cập nhật US luyện đề: bốn dạng câu, lưu đáp án trong tab, retry, chống nộp trùng, thời hạn theo cấu hình và tự nộp khi đủ 3 lần rời màn hình.
- [ ] Bổ sung US cho đầu vào, lộ trình, bài học và tiếp tục phiên, lịch sử/giải thích, EXP/cấp độ/xếp hạng.
- [ ] Cập nhật US quản trị đúng các chức năng đang có; bỏ import Excel.
- [ ] Chỉ ghi đạt các tiêu chí hiệu năng và chức năng mobile khi có bằng chứng kiểm thử.

## 3. Chương 3 — Phân tích và sơ đồ

### Sơ đồ đã chuẩn bị

- [x] Chốt dùng một use case tổng quát tại [sodo/usecase.drawio](sodo/usecase.drawio); giữ nguyên file chuẩn theo yêu cầu.
- [x] Tạo và kiểm tra cú pháp 7 biểu đồ hoạt động: [đăng nhập](sodo/hoat-dong-dang-nhap.puml), [từ điển](sodo/hoat-dong-tu-dien.puml), [flashcard](sodo/hoat-dong-flashcard.puml), [lộ trình](sodo/hoat-dong-lo-trinh.puml), [streak](sodo/hoat-dong-streak.puml), [làm đề](sodo/hoat-dong-lam-de.puml), [nộp đề](sodo/hoat-dong-nop-de.puml).
- [x] Tạo và kiểm tra cú pháp 7 biểu đồ tuần tự: [đăng nhập](sodo/tuan-tu-dang-nhap.puml), [từ điển](sodo/tuan-tu-tu-dien.puml), [flashcard](sodo/tuan-tu-flashcard.puml), [bài học](sodo/tuan-tu-bai-hoc.puml), [lộ trình](sodo/tuan-tu-lo-trinh.puml), [streak](sodo/tuan-tu-streak.puml), [luyện đề/nộp bài](sodo/tuan-tu-luyen-de.puml).
- [x] Tạo [phân cấp chức năng](sodo/phan-cap-chuc-nang.puml) theo chức năng web/backend hiện có.

### Nội dung thuyết minh đã viết

- [x] [3.3.1 — Biểu đồ use case](docs/reports/3.3.1-bieu-do-use-case.md).
- [x] [3.3.2 — Biểu đồ hoạt động](docs/reports/3.3.2-bieu-do-hoat-dong.md).
- [x] [3.3.3 — Biểu đồ tuần tự](docs/reports/3.3.3-bieu-do-tuan-tu.md).
- [x] [3.3.4 — ERD](docs/reports/3.3.4-erd.md), mô tả đủ 22 bảng theo schema.

### Việc còn lại trong báo cáo

- [ ] Cập nhật bảng FR theo US hiện tại; thêm liên kết US → FR → use case → ca kiểm thử.
- [ ] Phân biệt chỉ tiêu phi chức năng đặt ra với kết quả đã đo; số liệu tải và tốc độ phải có bằng chứng.
- [ ] Duyệt nội dung và bố cục sơ đồ ở công cụ đang dùng, nhất là nhánh lỗi, đường nối, kích thước chữ.
- [ ] Xuất hình ERD từ database đã cập nhật, đối chiếu [schema.sql](dbchangelog/schema.sql): 22 bảng, PK/FK, khóa ghép, liên kết tùy chọn và các ràng buộc duy nhất.
- [ ] Đưa thuyết minh và hình vào Word theo thứ tự 3.3.1 Use case, 3.3.2 Hoạt động, 3.3.3 Tuần tự, 3.3.4 ERD; bỏ phần sơ đồ lớp cũ.
- [ ] Bố trí phân cấp chức năng ở mục phù hợp, bổ sung diễn giải và dẫn chiếu US/FR.

## 4. Chương 4 — Thiết kế, cài đặt và minh chứng

- [ ] Cập nhật sơ đồ kiến trúc/component và deployment theo hạ tầng thực tế: Web, API, PostgreSQL, Redis, Kafka, worker và dịch vụ ngoài.
- [ ] Nêu rõ xử lý request và xử lý nền; phân biệt phiên đăng nhập Redis với phiên bài học PostgreSQL.
- [ ] Sửa đường dẫn SQL, tên bảng, cổng, container, dependency và thứ tự setup theo [hướng dẫn hiện tại](docs/SETUP.md).
- [ ] Phân biệt database mới dùng baseline schema và database đã có dùng migration.
- [ ] Đồng bộ diễn giải với các luồng mới: mục tiêu/trình độ, trọng số thành thạo theo cấu hình, bài học ba bước, lịch ôn và các dạng câu hỏi.
- [ ] Tách xử lý embedding/phân loại khi chuẩn bị dữ liệu khỏi luồng tra từ chạy thực tế; số lượng và độ chính xác cần nguồn kiểm chứng.
- [ ] Thay ảnh giao diện cũ: tài khoản, onboarding, lộ trình, bài học, từ điển, flashcard, luyện đề/kết quả/lịch sử, hồ sơ responsive và quản trị.
- [ ] Phân biệt ảnh web responsive với ứng dụng Android; ảnh và kết quả Android do người phụ trách xác nhận.

## 5. Chương 5 — Kết quả và kết luận

- [ ] Kết luận đúng phạm vi đã triển khai/nghiệm thu; bỏ chức năng chỉ dự kiến hoặc mới có giao diện.
- [ ] Bỏ các khẳng định tuyệt đối như độ trễ bằng 0, triệt tiêu XSS/CSRF và chống gian lận hoàn toàn.
- [ ] Nêu đúng giới hạn luyện nói, phụ thuộc trình duyệt, AI và xử lý nền.
- [ ] Bổ sung bằng chứng kiểm thử: phiên bài học/đồng bộ, chống nộp trùng, rời màn hình, lịch ôn, EXP và phân quyền; ghi môi trường, commit, bước làm và kết quả.
- [ ] Bổ sung tài liệu tham khảo thực sự sử dụng và sửa URL sai.

### Số liệu có thể lấy từ Tổng quan → Vận hành

- [x] Hiển thị trạng thái PostgreSQL, Redis, Kafka và worker. Ba dịch vụ đầu có thêm thời gian phản hồi của lần kiểm tra.
- [x] Ghi từng lượt gọi ở mục Nhật ký API, gồm thời điểm, tuyến, người gọi, trạng thái và thời gian phản hồi. Endpoint health trả thêm thời gian chạy, RSS, số phản hồi, tỷ lệ 5xx và p95 của tiến trình API.
- [x] Hiển thị tồn đọng Kafka theo nhóm, lượt xử lý lỗi, sự kiện outbox chờ gửi/thử lại, tuổi sự kiện cũ nhất và XP chờ gửi. Số lượt AI thành công/thất bại và thời gian trung bình tính theo kỳ UTC đã chọn.
- [ ] Khi đưa vào chương 4–5, chụp số liệu thực tế và ghi thời điểm, môi trường, phiên bản, số mẫu. Dùng kết quả để mô tả lần quan sát vận hành.
- [ ] Nếu chưa đo tải, uptime dài hạn hoặc độ chính xác AI, ghi những nội dung đó là giới hạn đánh giá. Để trống các kết quả chưa có bằng chứng, gồm cả khôi phục đồng bộ trên hai thiết bị.

## 6. Kiểm tra bản Word cuối

- [ ] Thống nhất thuật ngữ, quy tắc, mã US/FR và tên bảng giữa các chương.
- [ ] Cập nhật mục lục, danh mục hình/bảng, số hình và dẫn chiếu sau khi thay nội dung.
- [ ] Kiểm tra hình rõ chữ, bảng không tràn lề, ngắt trang và số trang trên bản xuất cuối.
- [ ] Chỉ đưa biểu đồ khảo sát/hiệu năng khi có dữ liệu thật, kèm đơn vị và nguồn.

## Tài liệu làm việc

- [Báo cáo Word](docs/reports/BaoCaoPJ1.docx).
- [Danh mục tài liệu và sơ đồ hiện hành](README.md).

Ưu tiên: sửa US/FR → duyệt và chèn phần 3.3 → cập nhật chương 4 → bổ sung kiểm thử và kết luận → kiểm tra hình thức.
