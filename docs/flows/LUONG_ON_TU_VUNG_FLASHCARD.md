# Luồng ôn từ vựng bằng flashcard

## Chọn bộ ôn

- Theo chủ đề: ưu tiên thẻ chưa thuộc đã đến hạn, theo ID tăng dần; khi không còn thẻ phù hợp thì tạo thẻ từ các từ chưa sở hữu.
- Ngẫu nhiên: chọn một chủ đề có thẻ đến hạn; nếu không có thì chọn chủ đề còn từ chưa tạo thẻ.
- Số thẻ theo mục tiêu ôn trong cấu hình, mặc định tối đa 10 thẻ/lượt.
- Mỗi tài khoản/từ chỉ có một flashcard.

## Ôn và đánh giá

1. Xem từ, phiên âm và nghe bằng nút loa.
2. Lật thẻ để xem nghĩa.
3. Chọn Cần ôn thêm hoặc Nhớ được.
4. Backend lưu kết quả và tính lịch ôn tiếp theo; web thông báo rồi chuyển thẻ.

Phím tắt: Space/Enter lật thẻ, A nghe, phím 1/2 đánh giá sau khi lật.

## Lịch ôn và ghi nhớ

- Web gửi `remembered`: `false` tương ứng chất lượng 2, `true` tương ứng chất lượng 4.
- SM-2 tính số lần nhớ liên tiếp và khoảng cách ôn.
- Mỗi đơn vị SM-2 quy đổi thành 1 giờ, giới hạn hẹn tối đa 6 giờ.
- Nhớ 4 lần liên tiếp → `MASTERED`, kết thúc lịch ôn của thẻ.
- Cần ôn thêm → đặt lại chuỗi nhớ, được ôn lại ngay trong bộ cũ; không cộng EXP.
- Thẻ mới luôn trả lời nhớ: lần 1 hẹn 1 giờ, lần 2 hẹn 6 giờ, lần 3 hẹn 6 giờ, lần 4 đạt `MASTERED`.
- Thời điểm ôn thực tế đọc từ `next_review_at`.
- Policy quản lý tại `shared/flashcard-policy.json`.

## EXP và tiến độ

- Mỗi từ lần đầu đạt `MASTERED` được cộng 15 EXP cho tài khoản, đồng thời tăng điểm xếp hạng.
- Gửi lại yêu cầu hoặc học lại từ đã được thưởng không cộng thêm EXP.
- Phần thưởng lưu trong database; khi đồng bộ thất bại sẽ thử lại lúc mở flashcard hoặc tải thống kê.
- Các từ đã `MASTERED` trước khi áp dụng quy tắc được đánh dấu đã xử lý, không cộng bù.
- Số từ `MASTERED` dùng tính tiến độ từ vựng của chủ đề.
- Đạt mục tiêu số thẻ ôn trong ngày ghi nhận chuỗi ngày học.

## Lưu và tiếp tục

- Mỗi đánh giá lưu ngay vào database; thiết bị khác tải lại sẽ nhận trạng thái và lịch mới.
- Thẻ chưa đánh giá vẫn được giữ nguyên trạng thái.
- Kết thúc lượt hiển thị số thẻ đã ôn và số thẻ bỏ qua riêng biệt.
- Bấm “Ôn lại bộ này” xem lại đúng bộ thẻ đã nhận, không tải bộ mới.
- Nút “Bỏ qua” chuyển sang thẻ tiếp theo mà không gửi đánh giá hoặc thay đổi lịch ôn, EXP, streak.
- Bộ cũ giữ cả thẻ đã bấm “Cần ôn thêm” và “Nhớ được”; trong phiên hiện tại web hiển thị lựa chọn gần nhất của từng thẻ.
- Trạng thái và lịch thẻ cập nhật từ phản hồi backend. Thẻ chưa đến hạn hoặc đã thành thạo vẫn xem được nhưng không đánh giá tiếp; người học chủ động bấm “Bỏ qua”. Lỗi mạng giữ nguyên thẻ để thử lại.

Xem thêm: [Lộ trình](LUONG_LO_TRINH_HOC.md), [Theo dõi tiến độ](LUONG_THEO_DOI_TIEN_DO.md).

- Thẻ đang học có chuỗi nhớ bằng 0 được đánh giá lại ngay, kể cả lịch cũ được tạo trước khi đổi chính sách. Sau khi bấm Nhớ được, chuỗi tăng lên 1 và áp dụng lại khóa theo lịch.
