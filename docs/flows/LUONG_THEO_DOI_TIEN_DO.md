# Luồng theo dõi tiến độ

Mô tả theo code web và backend hiện tại.

## 1. Phát sinh hoạt động học

Học viên hoàn thành bài học, nộp bài thi hoặc ôn flashcard. Backend lưu dữ liệu tương ứng và ghi nhận hoạt động; các tác vụ liên quan được xử lý trực tiếp hoặc qua Kafka.

Chỉ mở trang hoặc nghe một từ không đồng nghĩa đã hoàn thành hoạt động học.

## 2. Cập nhật các nhóm tiến độ

### Thành thạo chủ đề

Lộ trình tổng hợp tỉ lệ từ ghi nhớ, điểm thi cao nhất và điểm bài học cao nhất. Mặc định trọng số là 30% / 45% / 25%; chủ đề đạt 100% được tính thành thạo, đạt ngưỡng 60% đủ mở chủ đề kế tiếp. Các giá trị lấy từ cấu hình.

### Từ vựng ghi nhớ

Đếm các từ có flashcard ở trạng thái MASTERED; xem từ hoặc hoàn thành một bài chưa tự đồng nghĩa đã thuộc từ.

### Chuỗi ngày học

Hoạt động được ghi nhận theo ngày địa phương dựa trên múi giờ gửi lên. Một tài khoản/ngày chỉ ghi nhận một ngày học, dù làm nhiều hoạt động. Web hiển thị chuỗi hiện tại, đã học hôm nay hay chưa và lịch 7 ngày.

### Điểm kinh nghiệm và cấp độ

Consumer xử lý hoạt động để cập nhật điểm trong Redis. API thống kê trả tổng điểm, điểm tuần, cấp độ và số điểm còn thiếu để lên cấp.

Công thức hiện tại: cấp độ = phần nguyên(tổng điểm / 100) + 1. Mỗi 100 điểm tăng một cấp.

Cấp độ kinh nghiệm khác với trình độ Cơ bản/Trung cấp/Nâng cao; không phải mức CEFR.

### Xếp hạng tuần

Backend đọc bảng xếp hạng Redis theo điểm giảm dần, lấy thông tin người học và trả danh sách. API thống kê cá nhân cũng trả hạng của tài khoản; chưa có hạng thì hiển thị Chưa xếp hạng. Web lấy tối đa 10 người cho bảng hiển thị.

Tên Xếp hạng tuần là nhãn hiện tại; không suy ra đã có lịch reset theo tuần nếu chưa đối chiếu tác vụ vận hành tương ứng.

## 3. Mở màn hình theo dõi

- Desktop: sidebar hiển thị chuỗi ngày học, kinh nghiệm và bảng xếp hạng.
- Web trên điện thoại: Hồ sơ hiển thị kinh nghiệm/cấp độ/hạng cạnh thông tin tài khoản và bảng xếp hạng trong nội dung trang.
- Hồ sơ có thống kê ngày liên tiếp, chủ đề thành thạo, từ ghi nhớ, bài thi hoàn tất, lịch học và lịch sử đề.
- Lộ trình hiển thị mức thành thạo và trạng thái mở khóa theo chủ đề.

Các nguồn chính:

- `GET /api/v1/learning-path`: chủ đề và mức thành thạo.
- `GET /api/v1/exams/history`: các lần làm đề.
- `GET /api/v1/gamification/my-stats`: kinh nghiệm, cấp độ, hạng.
- `GET /api/v1/gamification/leaderboard`: bảng xếp hạng.
- API streak: chuỗi ngày và lịch học qua Redux streakSlice.

## 4. Làm mới và xử lý trạng thái

Các component thống kê kinh nghiệm/xếp hạng tải khi mở và làm mới khi cửa sổ nhận focus. Sidebar có nút làm mới. Giao diện có các trạng thái đang tải, rỗng, lỗi và thử lại tùy component.

Không có push/WebSocket đồng bộ tức thời toàn bộ màn hình. Tác vụ Kafka chạy bất đồng bộ nên số liệu có thể thay đổi sau khi kết quả học đã hiện.

## Giới hạn hiện tại

- Redis lỗi có thể bị backend chuyển thành điểm 0 hoặc danh sách rỗng; UI chưa luôn phân biệt được sự cố với chưa có dữ liệu.
- Một số thống kê phụ thuộc dữ liệu được API trả và các consumer đang chạy; không coi thành tích hiển thị là bằng chứng toàn bộ pipeline đã được xác minh.
- Không có tiến độ giả cho tim, đá quý, VIP hoặc nhiệm vụ chưa triển khai.

## Code tham chiếu

- `frontend/src/pages/ProfilePage.jsx`
- `frontend/src/components/RightSidebar.jsx`
- `frontend/src/components/ExperiencePanel.jsx`
- `frontend/src/components/WeeklyLeaderboard.jsx`
- `backend/src/services/learning-path.service.js`
- `backend/src/services/streak.service.js`
- `backend/src/services/gamification.service.js`

Xem thêm [lộ trình học](LUONG_LO_TRINH_HOC.md), [bài học](LUONG_BAI_HOC.md) và [luyện đề](LUONG_LUYEN_DE.md).
