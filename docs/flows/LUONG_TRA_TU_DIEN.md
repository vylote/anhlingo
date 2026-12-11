# Luồng tra từ điển

Mô tả theo code web và backend hiện tại. Cùng một ô nhập hỗ trợ tra Anh–Việt và Việt–Anh.

## 1. Nhập từ hoặc nghĩa

Học viên mở Tra cứu, nhập từ tiếng Anh hoặc nghĩa tiếng Việt, ví dụ bank hoặc ngân hàng.

Web chờ ngừng nhập 350 ms rồi gọi `GET /api/v1/words/search?q=...`. Khi truy vấn thay đổi, request cũ được hủy hoặc bỏ qua để không hiển thị nhầm kết quả.

## 2. Chuẩn hóa và kiểm tra

Backend kiểm tra dữ liệu, chuẩn hóa Unicode NFC, bỏ khoảng trắng đầu/cuối và gộp khoảng trắng lặp. Giới hạn hiện tại: tối đa 50 ký tự, 4 từ.

## 3. Tìm kết quả theo thứ tự

1. **Redis cache:** nếu có kết quả cho truy vấn, trả ngay. Cache có thời hạn một giờ; lỗi cache thì tiếp tục tra trực tiếp.
2. **Từ tiếng Anh trong database:** tìm headword khớp chính xác, không phân biệt hoa/thường; lấy thêm các nghĩa riêng từ dict_senses.
3. **Tra ngược theo nghĩa:** nếu chưa có headword, tìm nghĩa tiếng Việt trong dict_senses bằng văn bản và trigram. Chuẩn hóa dấu để hỗ trợ cả ngân hàng và ngan hang. Trả tối đa 5 mục nghĩa phù hợp, có thể thuộc cùng một từ hoặc các từ khác nhau.
4. **Nguồn ngoài:** nếu vẫn không thấy và truy vấn đáp ứng điều kiện một từ tiếng Anh, thử Merriam-Webster; dịch định nghĩa sang tiếng Việt. Có kết quả hợp lệ thì lưu vào database và cache.
5. **Không có kết quả:** trả WORD_NOT_FOUND; web hiển thị không tìm thấy. Lỗi kết nối/API khác được hiển thị riêng.

Hệ thống không yêu cầu người học chọn hướng dịch; thứ tự tìm kiếm quyết định nhánh xử lý.

## 4. Hiển thị và nghe

Web hiển thị từ tiếng Anh, nghĩa, từ loại, phiên âm và từng nghĩa riêng nếu có dữ liệu. Người học có thể nghe phát âm và sao chép từ.

Nghe phát âm dùng tiện ích audio chung: thử âm thanh Youdao, nếu phát lỗi thì thử speechSynthesis của trình duyệt.

## Ví dụ

- bank → mục từ bank và các nghĩa đã có.
- ngân hàng / ngan hang → tìm nghĩa tiếng Việt liên quan, có thể trả bank.
- bờ sông / bo song → tìm các mục nghĩa phù hợp trong dữ liệu hiện có; thứ hạng phụ thuộc nội dung kho từ điển.

## Giới hạn

- Đây là tra cứu văn bản/trigram, chưa phải tìm kiếm vector bằng embeddings hoặc RAG.
- Chưa bảo đảm hiểu mọi mô tả tự do; truy vấn dài hơn 4 từ bị giới hạn.
- Một số lỗi nguồn ngoài cuối cùng có thể trở thành không tìm thấy; chưa phân biệt hoàn toàn từ không có với nhà cung cấp tạm lỗi.
- Có giới hạn chờ cache và HTTP; timeout client PostgreSQL chưa bảo đảm hủy SQL đang chạy ở server.

## Code tham chiếu

- `frontend/src/pages/DictionaryPage.jsx`
- `backend/src/services/word.service.js`
- `backend/src/repositories/word.repository.js`
- `backend/src/constants/dictionary.constants.js`
- `frontend/src/utils/audio.js`
