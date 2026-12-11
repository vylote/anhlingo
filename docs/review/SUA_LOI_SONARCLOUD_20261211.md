# Sửa lỗi theo snapshot SonarCloud 11/12/2026

Nguồn đầu vào: [328 issue của main](SONARCLOUD_MAIN_20261211.md). Phạm vi sửa: web, backend và script hỗ trợ; không sửa Android. Không thay đổi trạng thái issue hoặc quality gate trên SonarCloud.

## Thay đổi đã thực hiện

- Security: log Kafka không còn ghép payload vào chuỗi log; producer dùng chung kết nối và xử lý connect lỗi. Seed SQL dùng allowlist file, không đọc tùy ý đường dẫn CLI. Script Python giới hạn đường dẫn đầu vào theo thư mục dữ liệu, kiểm tra realpath. Placement kiểm tra ID đề là số nguyên dương trước khi ghép URL.
- Bug: xử lý Promise/rejection ở các entry point, polling AI, clipboard và tác vụ nền; bỏ tham số thừa clearCachedResult; sort đáp án có comparator rõ ràng.
- Accessibility: label tài khoản/mật khẩu admin gắn với input, bổ sung thao tác bàn phím cho thẻ ôn tập/dialog, bỏ click thừa trên container, lựa chọn bài học dùng button; SVG trang trí có aria-hidden và loading dùng output.
- Duplication: dùng chung AI JSON client, sinh câu hỏi bài học, Kafka producer, hook đăng nhập và component xem trước câu hỏi quản trị. Policy và câu hỏi seed tách thành dữ liệu JSON, giữ logic seed thật và không loại script JS khỏi CPD.
- Bảo trì: tách các nhánh sinh đề/phản hồi AI và parser phức tạp; refactor ternary lồng; giữ thứ tự ghi DB bằng mapSeries, không đổi sang ghi song song trong transaction. Chuẩn hóa node imports, Number.parseInt/parseFloat, optional chaining, key danh sách và memo provider theme.
- Email validation dùng chung FE/BE và bỏ regex có thể backtrack; regex xử lý phản hồi AI được đơn giản hóa. AI client có timeout và retry rate limit dùng chung.

## Kiểm tra local đã chạy

- Parse 187 file JS/JSX/MJS: không có lỗi cú pháp hoặc biến tham chiếu chưa khai báo theo bộ kiểm tra tĩnh đã dùng.
- Kiểm tra đường dẫn import nội bộ: không thấy đường dẫn thiếu.
- Parse AST các script Python: đạt.
- git diff --check: đạt.
- jscpd 5.4.3, weak mode, tối thiểu 10 dòng/70 token, frontend/src + backend/src + shared; bỏ SQL, dữ liệu từ điển và build/dependency. Trùng khớp giảm từ 250 dòng (1,33%) xuống 91 dòng (0,49%); còn 6 khối trong 175 file mà công cụ nhận diện.

Chưa chạy test/build frontend/backend, chưa chạy script seed hoặc ghi dữ liệu khi xác minh đợt sửa này. Kiểm tra tĩnh không chứng minh runtime đã đúng.

## Cần xác nhận tiếp

- Commit/push rồi chờ SonarCloud phân tích code mới để biết issue nào thực sự đã đóng hoặc còn lại; không tự đánh dấu toàn bộ 328 issue đã sửa chỉ từ kết quả local.
- 11 issue Android giữ ngoài phạm vi, chuyển dev mobile xử lý theo snapshot.
- 6 issue trong docs/SQL chờ cấu hình exclusion được remote đọc; SQL không bị chỉnh chỉ để né duplication.
- Sonar và jscpd dùng thuật toán/phạm vi khác nhau, không dùng 0,49% local để khẳng định new-code duplication remote đã đạt.
- Kiểm tra runtime các luồng đăng nhập, lựa chọn câu hỏi, sinh đề/worker và retry AI sau khi cập nhật. Các script có đường dẫn tùy chọn nay bị giới hạn chủ đích theo allowlist/thư mục dữ liệu.

## Sau lượt quét main 16:33 UTC ngày 11/12/2026

SonarCloud tại commit c35a94a4da441a31a474d66d2a4f0c1ac5cf6c42 trả 0 bug, 2 vulnerability, 32 code smell. Hai vulnerability còn lại là pythonsecurity:S8707 ở eval_polysemy.py và split_senses.py; scanner vẫn theo dấu đường dẫn CLI qua resolve_data_file.

Đã bỏ đường dẫn tùy ý khỏi thao tác đọc: open chỉ nhận DEFAULT_SET hoặc DEFAULT_FILE. CLI --set/--file chỉ chấp nhận default, tên dataset đã biết hoặc đường dẫn mặc định đúng như hằng số. Muốn bổ sung dataset khác phải thêm lựa chọn/path tin cậy trong code; không dùng đường dẫn tùy ý từ CLI. Lệnh setup hiện tại không cần đổi vì mặc định vẫn dùng cùng dataset.

Kiểm tra local: parse hai script đạt; argparse nhận default, từ chối đường dẫn ../, đường dẫn tuyệt đối ngoài allowlist và đường dẫn traversal Windows. Kiểm tra AST xác nhận open chỉ đọc hằng số dataset. Không chạy model/seed hoặc ghi database; chưa có kết quả SonarCloud cho bản sửa bổ sung này.
