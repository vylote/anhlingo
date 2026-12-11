# P2 — Anti-cheat UI

Ngày: 11/12/2026.

## Phạm vi thực tế

Backend kiểm tra chủ sở hữu, trạng thái phiên và thời gian server, gồm khoảng đệm cấu hình khi nộp bài. Chưa có luồng lưu và đánh giá vi phạm chuyển tab/fullscreen. Không thêm listener để đếm vi phạm, tự báo gian lận hay tự hủy bài dựa vào tín hiệu trình duyệt.

## Đã sửa

- PlacementTestPage: bỏ sendBeacon hủy khi pagehide/beforeunload và POST cancel trong cleanup của effect. Reload, thay trang hoặc StrictMode không bị coi như yêu cầu hủy.
- Giữ thao tác hủy qua nút Thoát và hộp xác nhận. Nếu cancel lỗi, giữ người dùng tại bài và hiển thị lỗi thay vì điều hướng như đã hủy thành công.
- ExamTimingNotice dùng chung ở hướng dẫn đề, sidebar bài thi và bài kiểm tra đầu vào: thời gian server vẫn chạy khi chuyển tab, không tự quy chuyển tab thành gian lận.
- Hướng dẫn trước thi không còn hứa luôn nộp/chấm ngay lập tức khi hết giờ; nêu trường hợp lỗi mạng cần kiểm tra và thử lại.
- Nhãn cấu hình thi diễn đạt đúng tính năng kiểm tra thời gian/đệm mạng, không mô tả như hệ thống phát hiện mọi gian lận.

## Xác minh runtime

Chromium headless chạy ứng dụng StrictMode và backend/PostgreSQL thật. Tài khoản tạm riêng; các bản ghi tài khoản/đề kiểm tra được xóa sau lượt chạy.

- Phiên đầu vào ở trạng thái IN_PROGRESS.
- Phát sự kiện pagehide, visibilitychange, blur bằng JavaScript: không có request cancel và phiên vẫn IN_PROGRESS.
- Reload: không cancel, tiếp tục cùng session_id.
- Điều hướng sang onboarding (React unmount): không cancel và phiên còn IN_PROGRESS.
- Trở lại rồi xác nhận Thoát: một request cancel, phiên chuyển CANCELLED.
- Không ghi nhận pageerror chưa xử lý. Năm JSX liên quan phân tích cú pháp thành công; diff không có lỗi khoảng trắng.

## Giới hạn

Các sự kiện chuyển trạng thái được phát tổng hợp để kiểm tra handler, chưa chứng minh mọi hành vi đóng tab/khôi phục bfcache trên mọi trình duyệt. Không xác minh phát hiện gian lận vì chưa có tính năng đó. Việc tiếp tục cùng phiên đầu vào không đồng nghĩa đã khôi phục toàn bộ đáp án sau reload; đó là công việc khác. Android native không thuộc thay đổi này.
