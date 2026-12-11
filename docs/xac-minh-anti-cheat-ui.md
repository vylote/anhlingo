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


## Bổ sung cảnh báo rời màn hình — 11/12/2026

- Thêm ExamFocusWarning dùng chung trong ExamLayout cho phiên luyện đề và bài đầu vào đang làm; không bật trên trang kết quả hoặc khi nộp bài.
- Theo dõi visibilitychange và window blur/focus. Khi quay lại, hiện banner cảnh báo có số lần và nút đóng; một lượt blur + hidden + visible + focus chỉ tính một lần. Không bật modal hay chiếm focus đáp án.
- Số lần được giữ trong sessionStorage theo sessionId, kể cả reload. Đây là nhắc nhở trên trình duyệt, không phải số vi phạm đã xác thực trên server; không trừ điểm, tự nộp hoặc hủy bài.
- Cập nhật ExamTimingNotice cho đúng hành vi mới.
- ESLint 5 file thay đổi với --max-warnings 0: không lỗi/cảnh báo.
- Runtime Chromium + backend/DB thật: phát sự kiện focus/visibility có kiểm soát để xác minh gộp sự kiện, cảnh báo lần tiếp theo, đóng cảnh báo, reload giữ số lần, giữ đáp án, đồng hồ chạy, không POST submit và trang kết quả không còn theo dõi. Tất cả đạt, không pageerror.
- Bài đầu vào: cảnh báo xuất hiện; sự kiện không hủy phiên, reload giữ phiên, unmount không hủy ngầm; xác nhận thoát mới gửi một cancel. Tất cả đạt.
- Thử đổi tab bằng bringToFront trong Chromium headless không tạo cảnh báo do không phát được các tín hiệu mong đợi trong môi trường kiểm tra này. Chưa xác minh đổi ứng dụng hệ điều hành/khóa màn hình hoặc chuyển tab thủ công trong browser có giao diện. Các kết quả trên là kiểm tra luồng xử lý sự kiện, không phải chứng minh chống gian lận không thể vượt qua.
