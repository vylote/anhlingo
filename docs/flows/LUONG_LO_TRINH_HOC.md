# Luồng lộ trình học

## Các bước

1. Lấy mục tiêu và trình độ của tài khoản; yêu cầu chọn mục tiêu nếu còn thiếu.
2. Lấy các chủ đề gắn mục tiêu trong `topic_goal_priority`, có độ khó không vượt trình độ học viên.
3. Sắp theo độ khó tăng dần, tiếp đến `order_index`, rồi ID tăng dần.
4. Hiển thị toàn bộ chủ đề trong lộ trình, gồm cả chủ đề đang khóa.
5. Học viên chọn Bài học, Ôn từ vựng hoặc Luyện đề trong chủ đề đã mở.
6. Khi tải lại, hệ thống tính mức thành thạo và trạng thái mở khóa từ kết quả đã lưu.

## Mức thành thạo

Trọng số mặc định:

- Tỉ lệ flashcard `MASTERED`: 30%.
- Điểm thi cao nhất, quy đổi sang phần trăm: 45%.
- Điểm bài học cao nhất: 25%.

Ví dụ: ghi nhớ 50% số từ, điểm thi 8/10, điểm bài học 80% → thành thạo 71%.

## Mở khóa và hiển thị

- Chủ đề đầu tiên mở sẵn.
- Chủ đề tiếp theo mở khi chủ đề ngay trước đạt `learning.unlock_threshold`.
- Trọng số và ngưỡng mở khóa lấy từ cấu hình hệ thống.
- Ba phần trong một chủ đề dùng chung trạng thái mở khóa.
- Mỗi chủ đề hiển thị tên, vòng tròn phần trăm và số liệu từng phần.
- Đạt 100% được tính là chủ đề thành thạo.
- Đổi mục tiêu giữ nguyên trình độ và kết quả đã học.
- Quản trị được truy cập toàn bộ chủ đề.

Xem thêm: [Bài học](LUONG_BAI_HOC.md), [Flashcard](LUONG_ON_TU_VUNG_FLASHCARD.md), [Luyện đề](LUONG_LUYEN_DE.md).
