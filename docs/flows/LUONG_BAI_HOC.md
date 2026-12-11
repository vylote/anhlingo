# Luồng bài học theo chủ đề

Mô tả theo code web và backend hiện tại.

## 1. Mở bài học

Học viên chọn chủ đề trong lộ trình và bắt đầu bài học. Web gọi `GET /lessons/topics/:topicId`.

Backend chọn ngẫu nhiên từ thuộc chủ đề, số lượng theo cấu hình `learning.words_per_lesson`, mặc định 10 từ. Nếu chủ đề chưa có từ vựng thì báo lỗi.

Mỗi bài gồm ba bước: **học từ vựng → trả lời câu hỏi → luyện nói**.

## 2. Chuẩn bị câu hỏi

- Ưu tiên câu hỏi đã lưu cho từng từ trong kho `word_questions`.
- Từ chưa có câu hỏi: thử dùng AI tạo câu chọn một đáp án A–D.
- Nếu AI không khả dụng hoặc thất bại: tạo câu dự phòng từ nghĩa từ điển và các từ làm lựa chọn nhiễu.
- Lưu câu hỏi mới vào kho; lưu bộ bài và tiến độ phiên theo tài khoản/chủ đề trong PostgreSQL.
- Web chỉ nhận câu hỏi và lựa chọn, không nhận đáp án đúng.

## 3. Học từ vựng

Học viên xem từ tiếng Anh, nghĩa tiếng Việt, phiên âm và nghe mẫu. Sau đó chuyển sang phần câu hỏi.

Việc xem từ trong bước này chưa tự đồng nghĩa với ghi nhớ thành thạo trong flashcard.

## 4. Trả lời câu hỏi

Học viên chọn đáp án cho từng câu. Sau câu cuối, web chuyển sang luyện nói.

Đây là câu chọn một đáp án trong bài học, không phải bộ đề thi bốn dạng câu hỏi.

## 5. Luyện nói

Học viên nghe mẫu, cho phép dùng micro và đọc từng từ. Trình duyệt nhận dạng giọng nói, đối chiếu văn bản nghe được với từ mục tiêu rồi ghi nhận kết quả đúng/sai.

Nếu chuyển tiếp khi chưa có kết quả cho từ đó, web ghi nhận là sai. Sau từ cuối, web gửi kết quả hoàn thành bài học.

Đây chưa phải đánh giá chi tiết từng âm, trọng âm hay ngữ điệu; kết quả nhận dạng phụ thuộc trình duyệt và quyền micro.

## 6. Nộp và chấm bài

Web gọi `POST /lessons/topics/:topicId/complete`, gửi danh sách câu hỏi, đáp án đã chọn, kết quả luyện nói và múi giờ.

Backend:

1. Lấy đáp án từ database theo ID và chủ đề.
2. Chấm phần câu hỏi theo đáp án đúng.
3. Tính điểm luyện nói từ số từ được web báo đúng.
4. Lưu lượt học vào `lesson_attempts`.

Công thức trên thang phần trăm:

- **Điểm câu hỏi = số câu đúng / tổng câu × 100.**
- **Điểm luyện nói = số từ đọc đúng / tổng từ luyện nói × 100.**
- **Điểm bài học = (điểm câu hỏi + điểm luyện nói) / 2.**

Ví dụ: câu hỏi 80%, luyện nói 60% → điểm bài học 70%.

## 7. Cập nhật tiến độ

- Ghi nhận hoạt động để cập nhật chuỗi ngày học.
- Phát sự kiện hoàn thành bài học qua Kafka để các consumer xử lý điểm kinh nghiệm và tác vụ liên quan.
- Từ trả lời sai hoặc luyện nói sai được gửi sự kiện từ vựng để hỗ trợ ôn tập và thống kê từ yếu.
- Web hiện điểm từng phần và điểm tổng hợp.
- Lộ trình lấy điểm bài học cao nhất của chủ đề; phần này đóng góp mặc định 25% mức thành thạo.

Xem thêm [luồng lộ trình học](LUONG_LO_TRINH_HOC.md).

## Lưu ý hiện tại

- Bộ từ/câu hỏi và tiến độ đã lưu được giữ trong PostgreSQL đến khi hoàn thành. Web tự lưu và khôi phục khi mở bài trên thiết bị khác; xung đột revision yêu cầu tải lại thay vì ghi đè. Chỉ tiến độ được server xác nhận mới bảo đảm khôi phục; đóng trang quá sớm có thể mất thay đổi chưa gửi. Sau khi hoàn thành, học lại tạo bộ mới.
- Điểm luyện nói dựa trên kết quả đúng/sai do web gửi; backend chưa tự phân tích bản ghi âm.
- Câu hỏi AI được yêu cầu bằng tiếng Anh, nhưng câu dự phòng hiện vẫn có thể chèn nghĩa tiếng Việt vào câu hỏi tiếng Anh.
- Tác vụ Kafka chạy bất đồng bộ, nên điểm kinh nghiệm và dữ liệu ôn tập có thể cập nhật sau kết quả bài học.

## Code tham chiếu

- `frontend/src/pages/TopicLessonPage.jsx`
- `frontend/src/components/PronunciationPractice.jsx`
- `backend/src/services/topic-lesson.service.js`
- `backend/src/repositories/lesson.repository.js`
- `backend/src/routes/lesson.routes.js`

## Đồng bộ phiên

Chi tiết API, migration và hướng dẫn Android: [Đồng bộ bài học](../mobile/DONG_BO_BAI_HOC_MOBILE.md).
