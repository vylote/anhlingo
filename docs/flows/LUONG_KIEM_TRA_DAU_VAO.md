# Luồng kiểm tra đánh giá đầu vào

Mô tả theo code web và backend hiện tại.

## 1. Khai báo thông tin

Sau khi đăng ký và đăng nhập, học viên chưa có trình độ được chuyển đến màn hình onboarding để chọn kinh nghiệm và mục tiêu học.

- **Người mới bắt đầu:** được xếp Cơ bản (BEGINNER), vào lộ trình học mà không cần làm bài đầu vào.
- **Đã có kiến thức:** được chuyển đến bài kiểm tra đầu vào.

## 2. Bắt đầu và làm bài

1. Web lấy đề kiểm tra đầu vào có sẵn qua `GET /exams/placement-exam`.
2. Web tạo phiên làm bài qua `POST /exams/:id/start` và nhận câu hỏi.
3. Học viên trả lời các câu hỏi rồi nộp bài.
4. Web gửi phiên và câu trả lời qua `POST /exams/:id/submit`.

Nếu chưa có đề đầu vào, hệ thống báo lỗi; không tự sinh đề ngay khi học viên mở màn hình.

## 3. Chấm điểm và xếp trình độ

Backend chấm theo đáp án của đề, tính điểm trên thang 10 và xếp trình độ theo cấu hình:

- Dưới 5: **Cơ bản — BEGINNER**.
- Từ 5 đến dưới 8: **Trung cấp — INTERMEDIATE**.
- Từ 8 trở lên: **Nâng cao — ADVANCED**.

Đây là ngưỡng mặc định. Giá trị thực tế lấy từ cấu hình `placement.beginner_max` và `placement.intermediate_max`.

## 4. Sau khi hoàn thành

1. Backend lưu kết quả và cập nhật trình độ cho tài khoản.
2. Web hiển thị điểm và trình độ được xếp.
3. Học viên tiếp tục đến lộ trình học theo trình độ và mục tiêu đã chọn.

## Giới hạn hiện tại

Đây là bài kiểm tra từ đề có sẵn, chưa tự tăng hoặc giảm độ khó theo từng câu trả lời. Kết quả là ba mức trình độ nội bộ, không phải chứng nhận CEFR hoặc điểm thi chuẩn hóa.

## Code tham chiếu

- `frontend/src/pages/OnboardingPage.jsx`
- `frontend/src/pages/PlacementTestPage.jsx`
- `frontend/src/routes/AppRoutes.jsx`
- `backend/src/services/exam.service.js`
- `backend/src/utils/tier-classifier.js`
