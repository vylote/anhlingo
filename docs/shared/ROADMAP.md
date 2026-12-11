# Lộ trình nâng cấp

Phạm vi hiện tại: web và backend. Việc sửa/xác minh code theo [checklist](../review/CHECKLIST_CODE.md).

## Feature 1 — Từ điển thông minh

Đã có tách nghĩa riêng, tra Anh–Việt và tra ngược Việt–Anh có/không dấu. Nhãn chủ đề theo nghĩa phục vụ nội dung học cần đi qua luồng duyệt phù hợp; không coi nhãn AI là kết luận cuối cùng.

Còn cần đối chiếu luồng duyệt nhãn và Learning Path theo từng nghĩa. Nếu triển khai tìm theo mô tả tự do, cần nối embeddings vào truy vấn thực tế và đo độ đúng top-1/top-5 trên bộ dữ liệu có đáp án. Tra ngược văn bản/trigram hiện tại chưa thay thế phần này.

## Feature 3 — Chấm viết và hội thoại

Chưa triển khai thành luồng hoàn chỉnh:

- Chấm viết theo rubric, trả lỗi và gợi ý sửa có cấu trúc.
- Hội thoại: nhận giọng nói → mô hình ngôn ngữ → đọc phản hồi.
- Chấm âm, trọng âm và ngữ điệu cần bộ đánh giá riêng; nhận dạng giọng nói hiện tại chưa làm được việc này.
- Dashboard giáo viên chỉ làm sau khi có dữ liệu lớp và phân quyền tương ứng.

Feature 2 đã loại khỏi phạm vi theo quyết định trước đây.
