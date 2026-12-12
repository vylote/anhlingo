# Luồng theo dõi tiến độ

## Các bước

1. Học viên hoàn thành bài học, nộp đề hoặc đánh giá flashcard.
2. Backend lưu kết quả và cập nhật hoạt động học.
3. Các tác vụ trực tiếp hoặc consumer Kafka cập nhật chỉ số liên quan.
4. Web tải thống kê khi mở trang, nhận lại focus hoặc bấm làm mới.

## Chỉ số hiện có

- Thành thạo chủ đề: tổng hợp tỉ lệ từ ghi nhớ, điểm thi và điểm bài học cao nhất; trọng số lấy từ cấu hình.
- Từ ghi nhớ: số flashcard đang `MASTERED`.
- Chuỗi ngày học: tính theo ngày địa phương, hiển thị chuỗi hiện tại và lịch 7 ngày.
- Lịch sử đề: điểm, thời gian và chi tiết từng lần làm.
- EXP, cấp độ và thứ hạng: lấy từ thống kê gamification.

## EXP và cấp độ

- Hoàn thành bài học: 50 EXP, thêm 20 EXP nếu điểm từ 80 trở lên.
- Nộp đề: điểm thang 10 × 10, tối thiểu 20 EXP.
- Flashcard: 15 EXP cho mỗi từ lần đầu đạt `MASTERED`; mỗi tài khoản/từ chỉ nhận một lần.
- Cấp độ = phần nguyên(tổng EXP / 100) + 1.
- Điểm xếp hạng được cập nhật cùng phần EXP được thưởng.

## Hiển thị

- Desktop: sidebar có chuỗi học, EXP và bảng xếp hạng.
- Web trên điện thoại: Hồ sơ có EXP, cấp độ, hạng và bảng xếp hạng.
- Hồ sơ hiển thị thành tích, lịch học và lịch sử đề.
- Lộ trình hiển thị phần trăm thành thạo và trạng thái mở khóa từng chủ đề.
- Hoạt động xử lý qua Kafka có thể cập nhật số liệu sau màn kết quả.

Xem thêm: [Lộ trình](LUONG_LO_TRINH_HOC.md), [Flashcard](LUONG_ON_TU_VUNG_FLASHCARD.md).
