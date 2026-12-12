# Luồng lộ trình học

Mô tả theo code web và backend hiện tại.

## 1. Xác định nội dung học

Hệ thống lấy trình độ và mục tiêu học của tài khoản. Một chủ đề chỉ được đưa vào lộ trình học viên nếu:

- Có liên kết trong topic_goal_priority với goal khớp mục tiêu học viên.
- difficulty không cao hơn trình độ học viên.

Ví dụ: học viên Trung cấp chọn Du lịch chỉ nhận chủ đề thuộc mục tiêu TRAVEL ở mức Cơ bản hoặc Trung cấp. Các chủ đề không gắn TRAVEL không nằm trong lộ trình, dù cùng trình độ.

Trong tập đã lọc, sắp Cơ bản → Trung cấp → Nâng cao, rồi order_index tăng dần; cùng order_index thì theo ID tăng dần. Không còn nhóm chủ đề ngoài mục tiêu xếp ở cuối.

Chưa chọn mục tiêu: trả needsGoal=true và path rỗng; web hiển thị chọn mục tiêu. Mục tiêu chưa có chủ đề phù hợp: báo chưa có nội dung, không fallback toàn bộ chủ đề. Quản trị vẫn được xem toàn bộ theo quyền hiện tại.

Web lưu mục tiêu qua PUT /api/v1/learning-path/goal với body {"learning_purpose":"TRAVEL"}; backend cập nhật mục tiêu, giữ nguyên trình độ và kết quả học cũ. Danh sách mục tiêu dùng chung tại shared/learning-goals.json.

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
