# Luồng lộ trình học

Mô tả theo code web và backend hiện tại.

## 1. Xác định nội dung học

Hệ thống lấy trình độ và mục tiêu học của tài khoản, sau đó lọc chủ đề:

- Cơ bản: các chủ đề cơ bản.
- Trung cấp: các chủ đề cơ bản và trung cấp.
- Nâng cao: các chủ đề thuộc cả ba mức.

Các chủ đề được sắp từ dễ đến khó. Trong cùng mức, chủ đề phù hợp mục tiêu học được ưu tiên, sau đó theo thứ tự đã cấu hình.

## 2. Học theo chủ đề

Chủ đề đầu tiên được mở. Học viên chọn chủ đề để xem tiến độ và thực hiện:

- Học bài: từ vựng, câu hỏi và luyện nói.
- Ôn từ vựng bằng flashcard.
- Luyện đề của chủ đề.

## 3. Tính mức thành thạo

Công thức mặc định:

**Thành thạo = tỉ lệ từ đã ghi nhớ × 30% + điểm thi quy đổi phần trăm × 45% + điểm bài học × 25%.**

- Từ đã ghi nhớ là flashcard có trạng thái MASTERED, không chỉ là từ đã xem.
- Điểm thi lấy kết quả cao nhất của chủ đề, quy đổi từ thang 10 sang phần trăm.
- Điểm bài học lấy kết quả cao nhất của chủ đề trên thang phần trăm.
- Phần chưa có kết quả được tính là 0.

Ví dụ: ghi nhớ 50% số từ, điểm thi 8/10, điểm bài học 80%:

`50 × 0.30 + 80 × 0.45 + 80 × 0.25 = 71%`.

## 4. Mở khóa và cập nhật tiến độ

- Chủ đề tiếp theo được mở khi chủ đề ngay trước trong danh sách đạt ngưỡng thành thạo, mặc định 60%.
- Đạt ngưỡng mở khóa chưa đồng nghĩa thành thạo hoàn toàn; đạt 100% mới được tính là chủ đề thành thạo.
- Khi tải lại lộ trình, hệ thống tính tiến độ và trạng thái mở khóa từ dữ liệu hiện có.
- Trọng số và ngưỡng mở khóa lấy từ cấu hình hệ thống, không cố định theo ví dụ trên.
- Tài khoản quản trị được mở toàn bộ chủ đề để phục vụ quản lý.

## Bản chất hiện tại

Lộ trình được cá nhân hóa bằng quy tắc dựa trên trình độ, mục tiêu và tiến độ học. Chưa phải AI tự xây dựng hoặc tự điều chỉnh toàn bộ lộ trình.

## Code tham chiếu

- `frontend/src/pages/LearningPathPage.jsx`
- `frontend/src/pages/TopicLessonPage.jsx`
- `backend/src/services/learning-path.service.js`
- `backend/src/repositories/topic.repository.js`
