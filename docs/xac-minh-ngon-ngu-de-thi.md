# Ngôn ngữ câu hỏi luyện đề — 11/12/2026

Nguồn lỗi là fallback database trong exam.service.js và gen_exam.js: ba mẫu chèn meaning_vi vào câu hỏi tiếng Anh; các mẫu còn lại dùng câu chung chung, không đủ ngữ cảnh để chọn đáp án. Prompt AI vốn đã yêu cầu tiếng Anh nhưng validator cũ chỉ kiểm tra trường rỗng/lựa chọn trùng, không kiểm tra ngôn ngữ.

Đã bỏ các template này. Chế độ DATABASE giờ lấy câu hỏi sẵn có cùng chủ đề qua repository, lọc tiếng Việt/mẫu mơ hồ và yêu cầu đủ số câu. Không đủ thì báo lỗi; cần cấu hình AI để sinh mới. Đã đổi nhãn giao diện và hướng dẫn README tương ứng.

Thêm validator chung cho API và CLI: định dạng, lựa chọn riêng biệt, đáp án A-D, phát hiện chữ mang dấu tiếng Việt, loại mẫu mơ hồ đã biết và kiểm tra số câu yêu cầu. Đây là bộ lọc heuristic, không chứng minh mọi câu tiếng Anh đúng ngữ pháp/ngữ nghĩa hoặc loại được mọi câu tiếng Việt không dấu.

Rà dữ liệu local: 505 câu, 407 câu bị bộ lọc đánh dấu, thuộc 36 chủ đề. Chỉ đọc dữ liệu, không sửa/xóa câu hay lịch sử đã làm. Đề cũ không tự đổi; quản trị viên cần tạo đề mới bằng AI. Không dùng --force để sửa lịch sử đã lưu.

Kiểm tra: node --check các file backend đạt; validator chấp nhận câu tiếng Anh, từ chối câu chèn tiếng Việt và mẫu điền từ mơ hồ, từ chối sinh thiếu số câu. Gọi AI thật chủ đề Family & Relationships: một lượt bị validator từ chối; lượt tiếp theo trả đủ 10 câu và qua validator. Không lưu hai lượt này vào DB. ESLint AdminExamGeneratePage.jsx --max-warnings 0 đạt sau dọn import và sửa callback tải topic.
