# Luồng tra từ điển

## Các bước

1. Nhập từ tiếng Anh hoặc nghĩa tiếng Việt trong cùng ô tra cứu.
2. Web chờ ngừng nhập 350 ms rồi gửi truy vấn; bỏ qua kết quả của truy vấn cũ.
3. Backend chuẩn hóa Unicode và khoảng trắng; nhận tối đa 50 ký tự, 4 từ.
4. Tìm theo thứ tự bên dưới và trả kết quả.
5. Web hiển thị từ, nghĩa, từ loại, phiên âm và các nghĩa riêng; hỗ trợ nghe và sao chép.

## Thứ tự tìm kiếm

1. Redis cache, thời hạn một giờ.
2. Từ tiếng Anh khớp chính xác trong database, không phân biệt hoa/thường; lấy nghĩa từ `dict_senses`.
3. Nếu chưa có từ khớp: tra theo nghĩa tiếng Việt bằng văn bản/trigram, hỗ trợ có dấu và không dấu, tối đa 5 mục nghĩa.
4. Nếu vẫn chưa có và là truy vấn tiếng Anh một từ phù hợp: tra Merriam-Webster, dịch nghĩa sang tiếng Việt rồi lưu kết quả hợp lệ.
5. Không tìm thấy: hiển thị thông báo tương ứng.

## Ví dụ

- `bank` → mục từ và các nghĩa của bank.
- `ngân hàng` hoặc `ngan hang` → các mục từ có nghĩa phù hợp.

Nghe phát âm dùng âm thanh Youdao; khi phát lỗi dùng giọng đọc trình duyệt.
