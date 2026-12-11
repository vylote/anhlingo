# Tổng hợp xác minh code

Gộp các biên bản xác minh trước đây ngày 11/12/2026. Đây là kết quả lịch sử tại thời điểm kiểm tra, không thay thế kiểm tra lại sau mỗi thay đổi. Lần dọn tài liệu hiện tại chỉ đối chiếu tĩnh; việc còn lại xem [checklist](CHECKLIST_CODE.md).

## Nộp bài và lịch sử

- Chromium/React StrictMode với backend và PostgreSQL thật: start/submit không tạo trùng; giữ đáp án qua reload/back; retry trước và sau server commit; hết giờ bằng đồng hồ mô phỏng; xử lý hủy phiên lỗi.
- Lịch sử: đúng/sai/bỏ trống, lọc và retry; ID không tồn tại và tài khoản khác nhận 404. Không giả điểm hoặc thời gian thiếu.
- Dữ liệu kiểm tra tạm đã dọn; kết quả không chứng minh mọi trình duyệt hoặc mọi lỗi mạng đều được bao phủ.

## Các dạng câu hỏi

- Runtime bốn dạng xác nhận checkbox giữ nhiều lựa chọn, điền từ giữ qua reload, True/False và không lộ answer key. Bài mẫu chấm đúng 4/4; chọn thiếu hoặc điền sai bị chấm sai.
- Chọn nhiều so khớp toàn bộ tập, không phụ thuộc thứ tự. Điền từ chuẩn hóa NFC, hoa/thường và khoảng trắng; nhận accepted_answers, không tự bỏ dấu câu.
- HTTP AUTO 30 câu/35 phút lưu đúng 12/6/6/6; 5 câu hoặc 30 câu/15 phút bị từ chối. UI tự điều chỉnh thời gian tối thiểu.
- Chính sách hiện tại: 10–50 câu, 40/20/20/20; 10 câu tối thiểu 12 phút, 15 câu 18 phút, 20 câu 23 phút, 30 câu 35 phút, 50 câu 58 phút.
- Kiểm tra ngôn ngữ bằng heuristic và validator chưa bảo đảm nhận diện mọi đoạn tiếng Việt không dấu hoặc mọi lỗi chất lượng nội dung AI.

## Phản hồi AI

- Đã xác minh Kafka/Redis/Groq thật, giải thích đủ các câu sai; có lượt sáu câu số 2,3,4,6,9,10 và lượt tám câu sai.
- Đã tái hiện lỗi JSON 400 từ nhà cung cấp và kiểm tra retry không ép JSON; kiểm tra phản hồi thiếu, thiếu API key và lỗi kéo dài.
- Tác vụ thiếu/feedback cũ được khôi phục mà không nộp lại bài hoặc cộng lại điểm. FAILED cho phép thử lại, không hiển thị lời giải placeholder như lời giải thật.
- Cấu hình hiện tại: poll tối đa 120 giây, request 10 giây; worker chia lô 5, đồng thời 3, timeout AI 15 giây. Các biên bản cũ ghi 30 giây đã lỗi thời.

## Từ điển

- PostgreSQL/Redis/HTTP thật: Anh–Việt, Việt–Anh có dấu/không dấu và từ nhiều nghĩa; ví dụ ngân hàng/ngan hang tìm bank, bờ sông/bo song tìm nghĩa liên quan.
- Lỗi/timeout upstream kiểm tra bằng mô phỏng; không lưu bản dịch lỗi. Upstream lỗi có thể trả WORD_NOT_FOUND, chưa phân biệt hoàn toàn với từ không tồn tại.
- Runtime dùng tìm văn bản/trigram trên nghĩa. Chưa có bằng chứng truy vấn vector hoặc đạt chỉ tiêu top-1/top-5 cho mô tả tự do.
- Timeout đọc ở pg client chưa chứng minh SQL được hủy trên server hoặc pool wait được giới hạn.

## Sidebar và từ yếu

- Backend/Redis thật và các nhánh lỗi/rỗng đã kiểm tra; request cũ bị hủy/bỏ qua khi đổi tài khoản.
- Sidebar lấy tiến độ/xếp hạng thật, không có dữ liệu tim/đá quý/VIP giả. Từ yếu chỉ dùng dữ liệu cá nhân.
- Redis fallback 0 hoặc danh sách rỗng còn có thể che sự cố backend.

## Cảnh báo rời màn hình và accessibility

- Sự kiện blur/visibility có kiểm soát xác nhận cảnh báo khi quay lại, đếm không trùng, giữ đáp án/đồng hồ và số lần qua reload.
- Chưa xác minh đầy đủ chuyển cửa sổ hệ điều hành thật; bringToFront trong môi trường headless không luôn phát sự kiện mong đợi. Đây là cảnh báo UI, chưa phải bằng chứng chống gian lận phía server.
- Chromium 320/390/1440px và bàn phím: dialog, focus trap/Escape/trả focus, bảng cuộn và trạng thái loading/error/empty.
- Chưa kiểm tra screen reader thật, Firefox/Safari.

## Cấu hình, schema và công cụ

- Build web trước đây thành công, còn cảnh báo bundle trên 500 KB. ESLint phạm vi 25 file đã đạt 0 lỗi/cảnh báo; không đồng nghĩa toàn repository sạch. Script npm run lint chứa eslint . nên thêm tên file không làm nó thành kiểm tra riêng file đó.
- Guard build đã từ chối URL localhost/loopback/sai cấu hình; reverse proxy production chưa triển khai xác minh thật.
- Baseline schema đã đối chiếu pg_dump trên hai DB tạm với schema+migration cũ: tương đương, 19 bảng; chạy lại trên DB không trống bị từ chối. DB tạm đã xóa, DB ứng dụng không bị thay đổi.
- Migration cũ đã gộp vào schema.sql. DB mới theo README hiện tại; migration tương lai dùng tên có ngày giờ.
- StarDict local được giữ và ignore; Git history cũ vẫn có thể chứa dữ liệu lớn.

## Phạm vi

Các biên bản cũ từng ghi nhận build Android; kết quả đó không được dùng để xác nhận Android hiện tại. Công việc hiện tại chỉ gồm web và backend phục vụ web.
