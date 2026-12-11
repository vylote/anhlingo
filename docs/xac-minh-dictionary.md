# Xác minh Dictionary — 11/12/2026

Giữ nguyên endpoint GET /words/search?q=... và envelope code/message/result. Ưu tiên từ nội bộ, rồi tra nghĩa dict_senses, cuối cùng Merriam-Webster collegiate → learners và dịch Việt. Không đổi sang RAG.

Đã sửa:

- Kiểm tra kiểu dữ liệu, từ khóa rỗng, tối đa 50 ký tự/4 từ trước khi tra hoặc đọc cache; chuẩn hóa NFC và khoảng trắng.
- Đọc PostgreSQL của dictionary có query_timeout 5 giây. Đây là giới hạn chờ phía pg client, không phải statement_timeout và không cam kết hủy SQL đang chạy trên server hoặc giới hạn thời gian chờ lấy kết nối pool.
- Merriam-Webster timeout 5 giây bao gồm đọc JSON; timer chỉ xóa ở finally. Lỗi mạng, HTTP lỗi, dữ liệu sai/suggestions được bỏ qua an toàn.
- Dịch máy dùng AbortSignal timeout 5 giây; lỗi trả về giá trị fallback, không lưu nghĩa dịch thất bại. Không tạo lỗi 500 chỉ vì dịch vụ ngoài lỗi; nếu không còn kết quả trả WORD_NOT_FOUND (404) theo contract hiện tại.
- Redis cache có AbortSignal timeout 1 giây, lỗi cache không chặn tra trực tiếp; đổi prefix word_search:v2: tránh kết quả cache cũ.
- Tra nghĩa gấp dấu tiếng Việt và đ/Đ để truy vấn không dấu; kết quả vẫn giữ nguyên nghĩa gốc có dấu. Thêm GIN expression index tương ứng trong migrate_dict_senses.sql; đã chạy tại PostgreSQL máy hiện tại. Nội dung này nay đã nằm trong schema.sql hoàn chỉnh.
- Constants dùng chung đặt ở backend/src/constants/dictionary.constants.js. SQL tiếp tục nằm trong repository.
- Frontend giới hạn request 35 giây; hiển thị riêng lỗi mạng/validation/server, không biến mọi lỗi thành thông báo không tìm thấy từ.

Bằng chứng thực thi:

1. PostgreSQL thật: bank trả nhiều nghĩa riêng từ dict_senses, gồm ngân hàng và bờ sông. ngân hàng/ngan hang trả Bank trong top 5; bờ sông/bo song trả brink, riverside, waterside, river bank, waterfront cùng các nghĩa liên quan. Không ép Bank vào kết quả khi các từ khác khớp chính xác hơn. Exact lookup khoảng 29–48 ms, reverse lookup khoảng 2–4 giây trên dữ liệu/máy hiện tại; không phải benchmark tải.
2. HTTP: Express route/controller/error middleware thật trong tiến trình kiểm tra riêng, kết nối PostgreSQL/Redis thật. bank/ngan hang/bo song trả 200 có envelope và danh sách; rỗng, quá 50 ký tự, quá 4 từ trả 400.
3. Mô phỏng upstream trên service thật: lỗi mạng, HTTP 503, JSON sai, timeout đọc body Merriam-Webster, timeout dịch máy → AppException 404, không persist từ lỗi. Trường hợp collegiate chỉ trả suggestions → learners có kết quả + bản dịch thành công → persist một từ. Kiểm tra timeout dùng timer rút ngắn 5 giây xuống 40 ms, xác nhận AbortSignal; không phải phép đo latency dịch vụ thật.
4. Truy vấn sai kiểu (array/object/number), rỗng hoặc quá giới hạn đều bị chặn trước lookup.
5. node --check các file backend thay đổi và ESLint DictionaryPage.jsx --max-warnings 0 đều đạt.

Script xác minh nằm tạm trong /tmp, không tạo thư mục test. Không gọi Merriam-Webster/Google thật và chưa xác minh chất lượng phát âm/dịch upstream. Không triển khai máy chủ production. Chỉ mục đã thêm vào database local; không xóa dữ liệu từ điển.


Cập nhật baseline: các migration được nhắc ở trên đã gộp vào backend/src/docs/schema.sql và xóa. Database mới theo README hiện tại, không chạy các migration cũ.
