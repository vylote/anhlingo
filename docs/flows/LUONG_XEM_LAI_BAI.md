# Luồng xem lại bài làm

Mô tả theo màn lịch sử làm đề hiện tại trên web.

## 1. Mở lịch sử

Học viên vào Hồ sơ → Lịch sử làm đề → chọn một lần làm bài. Mỗi mục là một kết quả cụ thể; cùng đề có thể có nhiều lần làm.

Web chuyển đến `/exams/history/:resultId` và gọi `GET /api/v1/exams/history/:resultId` bằng phiên đăng nhập hiện tại.

## 2. Kiểm tra quyền và lấy dữ liệu

Backend kiểm tra kết quả thuộc tài khoản đang đăng nhập. ID không tồn tại hoặc kết quả thuộc tài khoản khác trả 404.

Web phân biệt đang tải, lỗi và không có dữ liệu; lỗi có nút Thử lại. Request cũ bị hủy/bỏ qua khi đổi kết quả hoặc tài khoản.

## 3. Xem thông tin tổng quan

Màn chi tiết hiển thị:

- Tên đề và thời điểm nộp.
- Điểm trên thang 10.
- Thời gian làm bài.
- Số câu đúng, sai và bỏ trống nếu có chi tiết từng câu.

Thiếu điểm hoặc thời gian thì hiện chưa có dữ liệu, không tự điền số giả.

## 4. Xem từng câu

Có bộ lọc Tất cả / Đúng / Sai / Bỏ trống, kèm số lượng. Lọc vẫn giữ số thứ tự câu ban đầu.

- Chọn một/chọn nhiều: hiển thị lựa chọn, đánh dấu đáp án đúng và đáp án đã chọn; lựa chọn sai được phân biệt bằng màu và nhãn.
- True/False: hiển thị hai lựa chọn.
- Điền từ: hiển thị đáp án đúng và nội dung học viên đã nhập.
- Câu chưa trả lời được ghi Bỏ trống, tách khỏi nhóm Sai trong bộ lọc.

Đây là màn chỉ đọc; không sửa câu trả lời hoặc chấm lại bài.

## 5. Đóng chi tiết

Bấm Đóng để trở về Hồ sơ.

## Giới hạn hiện tại

- Kết quả cũ chưa lưu chi tiết chỉ hiển thị điểm/thời gian và thông báo tương ứng, không dựng lại câu trả lời giả.
- Màn chi tiết lịch sử hiện chưa gắn component phản hồi AI. Giải thích AI ở màn kết quả sau nộp là luồng riêng; không nên mô tả lịch sử đã có giải thích AI nếu chưa bổ sung.
- Luồng này xem lại bài thi, không phải lịch sử từng bước của bài học hoặc flashcard.

## Code tham chiếu

- `frontend/src/pages/ProfilePage.jsx`
- `frontend/src/pages/ExamHistoryDetailPage.jsx`
- `frontend/src/components/ExamAnswerReview.jsx`
- `backend/src/services/exam.service.js`
- `backend/src/repositories/exam.repository.js`

Xem thêm [luồng luyện đề](LUONG_LUYEN_DE.md).
