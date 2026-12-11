# Luồng luyện đề

Mô tả theo code web và backend hiện tại. Đây là luồng luyện đề theo chủ đề, tách với kiểm tra đầu vào.

## 1. Chọn đề

Học viên mở Luyện đề → chọn chủ đề → chọn đề có sẵn → xem thông tin đề, số câu, thời gian và hướng dẫn → bắt đầu làm bài.

Đề được chuẩn bị trước từ chức năng quản trị; học viên không gọi AI sinh đề mới mỗi khi bấm làm bài.

## 2. Tạo hoặc tiếp tục phiên

Web gọi `POST /api/v1/exams/:id/start` để tạo/bắt đầu phiên, nhận thời gian bắt đầu, thời lượng và câu hỏi. Khi đã có thông tin phiên trên trình duyệt, web dùng phiên đó để tải lại câu hỏi.

- Đồng hồ tính theo thời gian bắt đầu, không đặt lại khi reload.
- Câu hỏi đang làm không chứa đáp án đúng.
- Web giữ phiên và đáp án trong sessionStorage theo tài khoản/đề, chống start trùng khi component remount.
- Đây chưa phải đồng bộ bản nháp đáp án giữa thiết bị như phiên bài học.

## 3. Làm bài

Nội dung câu hỏi và hướng dẫn trả lời bằng tiếng Anh, gồm:

- Chọn một: chọn một đáp án.
- Chọn nhiều: checkbox, ghi rõ cần chọn 2 hoặc 3 đáp án.
- Điền từ: nhập văn bản.
- True/False: chọn một trong hai lựa chọn.

Học viên có thể chuyển câu và sửa đáp án trước khi nộp/hết giờ. Giao diện hiển thị số câu đã trả lời, danh sách câu và thời gian còn lại.

Rời tab/cửa sổ có cảnh báo khi quay lại; không tự trừ điểm, hủy hoặc nộp bài chỉ vì chuyển tab.

## 4. Nộp hoặc hết giờ

- Nộp chủ động: web xác nhận khi cần rồi gửi bài.
- Hết giờ: web thực hiện nộp tự động; backend vẫn kiểm tra deadline và khoảng đệm mạng theo cấu hình.
- Thoát chủ động và xác nhận hủy: gửi yêu cầu hủy phiên.
- Lỗi mạng khi nộp: giữ payload để thử lại, không tạo phiên mới. Nếu server đã lưu nhưng response bị mất, web có cơ chế tìm kết quả của phiên trong lịch sử.

API nộp: `POST /api/v1/exams/:id/submit`, gồm session_id, answers và múi giờ.

## 5. Backend chấm và lưu

1. Kiểm tra đề, tài khoản sở hữu phiên, trạng thái và thời hạn.
2. Lấy đáp án gốc từ database, chấm theo loại câu.
3. Lưu bài nộp trong transaction, khóa phiên để không tạo hai kết quả cho cùng phiên.
4. Trả điểm, số câu đúng và thông tin xem lại.

Quy tắc chấm:

- Chọn một/True–False: đáp án phải khớp đáp án gốc.
- Chọn nhiều: phải đúng toàn bộ tập đáp án, không thiếu/thừa; không chấm điểm từng lựa chọn.
- Điền từ: chuẩn hóa Unicode, hoa/thường và khoảng trắng; chấp nhận đáp án gốc hoặc alternatives đã khai báo, không nhờ AI đoán đúng/sai.
- Câu bỏ trống hoặc sai không được điểm. Điểm tổng dựa trên tỉ lệ câu đúng, quy đổi thang 10.

## 6. Kết quả và giải thích AI

Web hiển thị điểm, số câu đúng/sai, độ chính xác và thời gian làm bài.

Backend phát sự kiện Kafka sau khi lưu để xử lý giải thích AI và hoạt động học. Worker tạo giải thích cho các câu sai/bỏ trống; web poll kết quả riêng, tối đa 120 giây.

- AI dùng để giải thích, không quyết định điểm bài thi.
- AI lỗi/chưa có kết quả không làm mất kết quả đã chấm; học viên có thể thử lấy giải thích lại.
- Hiển thị giải thích ngắn theo từng câu: trạng thái, đáp án đúng, giải thích.

## 7. Lịch sử và tiến độ

- Học viên mở Hồ sơ → lịch sử làm đề → xem từng câu đúng/sai/bỏ trống và thời gian.
- Backend chỉ cho xem kết quả thuộc tài khoản hiện tại.
- Điểm thi cao nhất của chủ đề đóng góp mặc định 45% mức thành thạo trong lộ trình.
- Hoạt động học hỗ trợ cập nhật chuỗi ngày học, điểm kinh nghiệm và thống kê liên quan qua cơ chế xử lý sự kiện.

## Giới hạn

Bản nháp luyện đề hiện chủ yếu giữ trong tab/trình duyệt qua sessionStorage; chưa có đồng bộ đáp án giữa thiết bị. Cảnh báo chuyển tab chỉ là UI, chưa phải cơ chế chống gian lận đã xác thực phía server. Phản hồi AI phụ thuộc dịch vụ và worker khả dụng.

## Code tham chiếu

- `frontend/src/pages/ExamTopicsPage.jsx`
- `frontend/src/pages/ExamListPage.jsx`
- `frontend/src/pages/ExamDetailPage.jsx`
- `frontend/src/pages/ExamTakingPage.jsx`
- `frontend/src/utils/examAttempt.js`
- `frontend/src/components/ExamAiFeedback.jsx`
- `backend/src/services/exam.service.js`
- `backend/src/repositories/exam.repository.js`

Xem thêm [lộ trình học](LUONG_LO_TRINH_HOC.md) và [kiểm tra đầu vào](LUONG_KIEM_TRA_DAU_VAO.md).
