# Công việc cần làm cho báo cáo

Checklist chỉnh báo cáo; công việc Android được tách sang [checklist mobile](../mobile/checklist-mobile.md). Import Excel được bỏ khỏi phạm vi. Chi tiết xem [bản rà soát](ra-soat-bao-cao-pj1.md).

## Làm trước

- [ ] Chốt chức năng đã làm, chưa làm và ngoài phạm vi. Phần Android đối chiếu checklist riêng; bỏ yêu cầu import Excel khỏi báo cáo.
- [ ] Thống nhất nội dung giữa yêu cầu, sơ đồ, code và kết luận; không ghi chức năng dự kiến thành đã hoàn thành.

## Chương 1 — Khảo sát

- [ ] Kiểm tra lại số liệu 250 phản hồi và các tỷ lệ chưa khớp.
- [ ] Bổ sung phiên phỏng vấn quản trị viên, thời gian và bằng chứng khảo sát thực tế.
- [ ] Bổ sung nhu cầu cho lộ trình, kiểm tra đầu vào, tra ngược, phát âm và quản trị.
- [ ] Ghi rõ nguồn tài liệu TOEIC, SM-2 và quy ước múi giờ.

## Chương 2 — User Stories

- [ ] Bổ sung US cho các chức năng còn thiếu: kiểm tra đầu vào, lộ trình, bài học, tra ngược, lịch sử/AI và quản trị.
- [ ] Sửa AC cho khớp triển khai: JWT 7 ngày, sai số thời gian thi, Flashcard và cách tra từ.
- [ ] Đánh dấu các AC chưa hoàn thành; chỉ ghi đạt chỉ tiêu tốc độ khi có kết quả đo.

## Chương 3 — Đặc tả và sơ đồ

- [ ] Bổ sung luồng chính, điều kiện, ngoại lệ và liên kết US với yêu cầu chức năng.
- [ ] Use Case: sửa include với API ngoài; tách sinh đề khỏi xem danh sách; bổ sung nghiệp vụ còn thiếu.
- [ ] Hoạt động: cập nhật đăng nhập, tra ngược, Flashcard, Streak và nộp bài qua Kafka.
- [ ] Sơ đồ lớp: sửa quan hệ StreakLog–LessonAttempt, LessonAttempt–Exam và Session–Result; phân biệt entity với service.
- [ ] ERD: sửa hai đầu nối role_permissions bị đảo; thêm dict_senses và ràng buộc; làm rõ bảng word_questions.
- [ ] Chia nhỏ các hình quá lớn để đọc được chữ trong báo cáo.

## Chương 4 — Cài đặt và minh chứng

- [ ] Sửa tên bảng, câu SQL và thứ tự nạp dữ liệu cho đúng repository.
- [ ] Bổ sung .env, dependency, migration, script Python và cách chạy Web/Kafka worker.
- [ ] Giải thích xử lý request và xử lý nền; thống nhất trọng số Mastery.
- [ ] Bổ sung bằng chứng cho số từ được phân loại, chất lượng và hiệu năng đã công bố.

## Chương 5 — Kết luận

- [ ] Kết luận đúng mức hoàn thành, nêu rõ phần còn thiếu.
- [ ] Bỏ khẳng định tuyệt đối như “triệt tiêu XSS/CSRF”, “độ trễ bằng 0”, “chống gian lận hoàn toàn”.
- [ ] Bổ sung hạn chế về phân loại nghĩa, API ngoài và Kafka (Android xem checklist riêng).
- [ ] Bổ sung tài liệu tham khảo và sửa URL sai.

## Kiểm tra cuối

- [ ] Đọc lại từ chương 1 đến 5: cùng một chức năng phải được mô tả thống nhất ở mọi chương.
- [ ] Kiểm tra số trang, mục lục, tên hình và khả năng đọc các sơ đồ.

## Đã cập nhật cấu hình

- [x] Đặt thời hạn JWT thành `7d` trong `backend/.env` và `backend/.env.example`. Chỉ áp dụng token cấp mới; token cũ giữ thời hạn đã ký.
