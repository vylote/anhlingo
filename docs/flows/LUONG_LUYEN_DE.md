# Luồng luyện đề

## Các bước

1. Chọn chủ đề, đề có sẵn và xem số câu, thời gian làm bài.
2. Bắt đầu phiên; nhận câu hỏi và thời điểm bắt đầu.
3. Trả lời, chuyển câu và sửa đáp án trong thời gian cho phép.
4. Nộp chủ động hoặc tự nộp khi hết giờ hay đạt ngưỡng rời màn hình.
5. Backend kiểm tra phiên, chấm điểm và lưu kết quả.
6. Xem điểm, thời gian, số câu đúng/sai và giải thích đáp án.

## Dạng câu hỏi

Nội dung đề và hướng dẫn trả lời bằng tiếng Anh:

- Chọn một đáp án.
- Chọn nhiều bằng checkbox, ghi rõ số đáp án cần chọn.
- Điền từ.
- True/False.

## Phiên và nộp bài

- Phiên và đáp án lưu trong `sessionStorage` theo tài khoản/đề để tiếp tục trong tab hiện tại.
- Đồng hồ dựa trên thời điểm bắt đầu; backend kiểm tra thời hạn khi nộp.
- Mỗi đợt rời tab/cửa sổ được đếm một lần; web tự nộp sau 3 lần, theo policy dùng chung.
- Cảnh báo rời màn hình hiển thị dưới bảng số câu.
- Backend khóa phiên trong transaction để mỗi phiên chỉ có một kết quả.
- Lỗi mạng khi nộp giữ đáp án để thử lại hoặc tìm kết quả đã lưu.

## Chấm và cập nhật

- Chọn một/True–False: khớp đáp án gốc.
- Chọn nhiều: đúng toàn bộ tập đáp án.
- Điền từ: chuẩn hóa văn bản, đối chiếu đáp án và các phương án được chấp nhận.
- Điểm = tỉ lệ câu đúng × 10; câu sai/bỏ trống không có điểm.
- AI giải thích từng câu sai/bỏ trống; điểm do backend chấm độc lập.
- Kết quả được lưu vào lịch sử; điểm cao nhất của chủ đề dùng tính tiến độ lộ trình.
- Sự kiện hoàn thành cập nhật EXP và hoạt động học.

Xem thêm: [Xem lại bài](LUONG_XEM_LAI_BAI.md).
