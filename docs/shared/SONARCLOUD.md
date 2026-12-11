# Phạm vi quét SonarCloud

## Quy định

Loại tất cả file `.sql` khỏi phân tích SonarCloud bằng `sonar.exclusions=**/*.sql`. Các file không phải SQL tiếp tục nằm trong phạm vi phân tích và kiểm tra trùng lặp hiện có; không loại seed JavaScript hoặc thư mục scripts khỏi CPD.

- `.sonarcloud.properties`: cấu hình cho Automatic Analysis.
- `sonar-project.properties`: cấu hình cho SonarScanner CLI chạy tại root; project key, organization và token vẫn phải do môi trường chạy cung cấp như trước.

Không bật thêm workflow CI hoặc thay đổi quality gate trong lần sửa này.

## Áp dụng và xác minh remote

Commit/push cấu hình rồi chờ lượt phân tích mới. Kết quả cũ không tự cập nhật ngay khi sửa file local.

Nếu môi trường quét không đọc file cấu hình tương ứng hoặc có tham số CLI ghi đè, vào project → Administration → General Settings → Analysis Scope → Source File Exclusions, thêm `**/*.sql` vào danh sách hiện có. Không xóa các exclusion khác đang cần dùng.

Xem Background Tasks / SonarScanner Context hoặc log của lượt quét để xác nhận pattern đã được đọc. Kiểm tra SQL không còn trong danh sách nguồn phân tích và JS/JSX vẫn có thống kê duplication.

Nếu sau này chỉ muốn bỏ đo trùng lặp SQL nhưng vẫn phân tích lỗi SQL, thay bằng `sonar.cpd.exclusions=**/*.sql` tại vị trí cấu hình được chế độ phân tích hỗ trợ.

Chưa chạy hoặc xác minh lượt quét SonarCloud remote trong lần chỉnh này.

Nguồn: [SonarSource — Excluding based on path-matching patterns](https://docs.sonarsource.com/sonarqube-cloud/managing-your-projects/project-analysis/setting-analysis-scope/excluding-files-based-on-patterns), [Excluding from duplication](https://docs.sonarsource.com/sonarqube-cloud/managing-your-projects/project-analysis/setting-analysis-scope/exclude-from-coverage-duplication).
