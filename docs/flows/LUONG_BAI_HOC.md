# Luồng bài học

## Các bước

1. Chọn Bài học trong một chủ đề đã mở khóa.
2. Backend lấy phiên đang học hoặc chuẩn bị bộ từ và câu hỏi mới; web hiển thị trạng thái chuẩn bị.
3. Học từ: xem nghĩa, phiên âm và nghe phát âm.
4. Trả lời câu hỏi chọn một đáp án.
5. Luyện nói từng từ qua micro.
6. Nộp bài, xem điểm và cập nhật tiến độ.

## Đặc điểm

- Bộ từ và câu hỏi được giữ cố định đến khi hoàn thành phiên.
- Tiến độ được lưu trên máy chủ theo tài khoản/chủ đề; mở thiết bị khác có thể tiếp tục phần đã lưu.
- Mỗi lần lưu có revision để kiểm soát xung đột giữa thiết bị.
- Câu hỏi lấy từ kho; phần thiếu được tạo bằng AI hoặc dữ liệu từ điển.
- Backend chấm câu hỏi; kết quả luyện nói được web gửi lên.
- Điểm bài học = trung bình điểm câu hỏi và điểm luyện nói, trên thang 100.
- Hoàn thành bài ghi nhận hoạt động học, EXP và các từ cần ôn qua sự kiện Kafka.
- Lộ trình sử dụng điểm bài học cao nhất của chủ đề.
- Học lại sau khi hoàn thành tạo một phiên mới.

Xem thêm: [Luyện nói](LUONG_DOC_TU_VUNG.md), [Lộ trình](LUONG_LO_TRINH_HOC.md).

## Vị trí đáp án trắc nghiệm

- Phương án được xáo ngẫu nhiên độc lập bằng Fisher–Yates với crypto.randomInt khi lưu ngân hàng và tạo phiên. Không ép tỷ lệ A/B/C/D; mỗi vị trí có xác suất bằng nhau, bộ nhỏ vẫn có thể trùng chữ cái.
- Thứ tự và khóa đáp án lưu cùng phiên trong database, tải lại hoặc đổi thiết bị không xáo lại. Khóa đáp án không trả về web.
- Chấm điểm và nhận diện từ trả lời sai dùng khóa đáp án của phiên; phiên cũ chưa có khóa vẫn dùng đáp án ngân hàng.
- Phiên cũ chưa bắt đầu trắc nghiệm và chưa có câu trả lời được cập nhật thứ tự một lần, có kiểm tra revision. Phiên đã làm giữ nguyên để bảo toàn đáp án.

- Ngân hàng cũ: chạy `node backend/src/scripts/randomize-lesson-options.js` tại root để xáo lại phương án, giữ nội dung đáp án đúng. Script bảo toàn khóa đáp án các phiên cũ trước khi cập nhật ngân hàng và chạy trong một transaction. Không cần chạy lại mỗi lần mở dự án.
