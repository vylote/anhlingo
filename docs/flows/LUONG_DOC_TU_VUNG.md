# Luồng nghe và đọc từ vựng

Mô tả theo code web hiện tại, ở bước luyện nói của bài học.

## 1. Hiển thị từ

Web hiển thị từ mục tiêu và phiên âm nếu có. Học viên có thể nghe mẫu trước khi đọc.

## 2. Nghe phát âm mẫu

1. Học viên bấm Nghe phát âm.
2. Web dừng âm thanh đang phát và gọi âm thanh từ dịch vụ Youdao.
3. Nếu phát âm thanh online thất bại, web thử đọc bằng speechSynthesis của trình duyệt, ngôn ngữ en-US, tốc độ 0.85.

Đây là phát âm mẫu, không phải bước chấm giọng nói.

## 3. Đọc qua micro

1. Học viên bấm Bấm để đọc từ và cấp quyền micro khi trình duyệt yêu cầu.
2. Web khởi động SpeechRecognition hoặc webkitSpeechRecognition với ngôn ngữ en-US.
3. Trình duyệt nhận dạng giọng nói và trả văn bản nghe được.
4. Web hiển thị văn bản đó để người học đối chiếu.

Nếu micro bị chặn, web hướng dẫn cấp quyền lại.

## 4. Đánh giá kết quả

Web chuẩn hóa văn bản nhận dạng và từ mục tiêu: bỏ khoảng trắng đầu/cuối, chuyển chữ thường và loại ký tự không thuộc nhóm chữ/số ASCII, dấu gạch dưới hoặc khoảng trắng.

- Hai chuỗi giống nhau: ghi nhận đúng.
- Khác nhau: ghi nhận sai, có thể nghe lại và đọc lại.
- Kết quả lần đọc sau thay thế kết quả trước cho từ đó trong bài học.

Đây là đối chiếu văn bản nhận dạng, không phải chấm từng âm, trọng âm hay ngữ điệu. Không nên hiểu kết quả đúng là chứng minh phát âm chuẩn tuyệt đối.

## 5. Trình duyệt không hỗ trợ

Web cho phép nghe mẫu và bấm Tôi đã luyện đọc từ này. Code hiện ghi nhận thao tác tự xác nhận này là đúng, dù không có đánh giá bằng micro.

Cần phân biệt kết quả tự xác nhận với kết quả nhận dạng giọng nói khi mô tả hoặc đánh giá chất lượng học tập.

## 6. Chuyển từ và lưu tiến độ

- Học viên chuyển sang từ tiếp theo; nếu chưa có kết quả cho từ hiện tại thì ghi nhận sai.
- Tiến độ bài học lưu map pronResults theo từ, với giá trị true/false; đồng bộ cùng phiên bài học.
- Sau từ cuối, web gửi toàn bộ kết quả luyện nói khi hoàn thành bài.
- Backend tính điểm luyện nói = số từ được báo đúng / tổng số từ × 100.
- Điểm này chiếm một nửa điểm tổng hợp của bài học. Backend hiện nhận boolean từ web, chưa tự phân tích bản ghi âm.

## Code tham chiếu

- `frontend/src/components/PronunciationPractice.jsx`
- `frontend/src/utils/audio.js`
- `frontend/src/pages/TopicLessonPage.jsx`
- `backend/src/services/topic-lesson.service.js`

Xem thêm [luồng bài học](LUONG_BAI_HOC.md) và [đồng bộ phiên](../mobile/DONG_BO_BAI_HOC_MOBILE.md).
