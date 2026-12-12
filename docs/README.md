# Tài liệu dự án

Đây là thư mục tài liệu duy nhất của repository. Các đường dẫn trong khối lệnh và code tham chiếu được tính từ root dự án, trừ khi hướng dẫn ghi rõ thư mục khác.

## Dùng chung — shared

- [Setup, nạp dữ liệu và chạy dự án](shared/SETUP.md)
- [Chức năng chính](shared/CHUC_NANG_CHINH.md)
- [Lộ trình nâng cấp](shared/ROADMAP.md)
- [Phạm vi quét SonarCloud](shared/SONARCLOUD.md)

## Backend — backend

- [Dashboard quản trị và health](backend/DASHBOARD_ADMIN.md)

- [Backend đã triển khai, sửa lỗi và giới hạn](backend/TRANG_THAI_BACKEND.md)
- [Database, baseline và seed SQL](backend/README.md)
- [Schema](backend/database/schema.sql)
- [Quy tắc migration](backend/database/migrations/README.md)

## Frontend web — frontend

- [Tham chiếu giao diện và tổ chức code](frontend/README.md)

## Mobile — mobile

- [Checklist bàn giao](mobile/checklist-mobile.md)
- [API đồng bộ phiên bài học](mobile/DONG_BO_BAI_HOC_MOBILE.md)

## Luồng chức năng — flows

- [Kiểm tra đầu vào](flows/LUONG_KIEM_TRA_DAU_VAO.md)
- [Lộ trình học](flows/LUONG_LO_TRINH_HOC.md)
- [Bài học](flows/LUONG_BAI_HOC.md)
- [Ôn từ vựng bằng flashcard](flows/LUONG_ON_TU_VUNG_FLASHCARD.md)
- [Nghe và đọc từ vựng](flows/LUONG_DOC_TU_VUNG.md)
- [Tra từ điển](flows/LUONG_TRA_TU_DIEN.md)
- [Luyện đề](flows/LUONG_LUYEN_DE.md)
- [Xem lại bài](flows/LUONG_XEM_LAI_BAI.md)
- [Theo dõi tiến độ](flows/LUONG_THEO_DOI_TIEN_DO.md)

## Sơ đồ và thiết kế — sodo

Mã sơ đồ đang chỉnh cho báo cáo nằm tại `sodo/` ở root; chỉ xuất hình khi được yêu cầu. Bộ hiện tại gồm use case, hoạt động, tuần tự và phân cấp chức năng; sơ đồ lớp đã bỏ khỏi phạm vi.

- [Use case tổng quát — draw.io](../sodo/usecase.drawio)
- Hoạt động: [đăng nhập](../sodo/hoat-dong-dang-nhap.puml), [từ điển](../sodo/hoat-dong-tu-dien.puml), [flashcard](../sodo/hoat-dong-flashcard.puml), [lộ trình](../sodo/hoat-dong-lo-trinh.puml), [streak](../sodo/hoat-dong-streak.puml), [làm đề](../sodo/hoat-dong-lam-de.puml), [nộp đề](../sodo/hoat-dong-nop-de.puml).
- [Phân cấp chức năng — PlantUML](../sodo/phan-cap-chuc-nang.puml)
- Tuần tự: [đăng nhập](../sodo/tuan-tu-dang-nhap.puml), [từ điển](../sodo/tuan-tu-tu-dien.puml), [flashcard](../sodo/tuan-tu-flashcard.puml), [bài học](../sodo/tuan-tu-bai-hoc.puml), [lộ trình](../sodo/tuan-tu-lo-trinh.puml), [streak](../sodo/tuan-tu-streak.puml), [luyện đề](../sodo/tuan-tu-luyen-de.puml).



## Rà soát code — review

- [Checklist code](review/CHECKLIST_CODE.md)
- [Tổng hợp xác minh](review/XAC_MINH_CODE.md)
- [Kết quả SonarCloud main 11/12/2026](review/SONARCLOUD_MAIN_20261211.md)
- [Thay đổi sửa lỗi SonarCloud](review/SUA_LOI_SONARCLOUD_20261211.md)

## Báo cáo — reports

- [Báo cáo Word](reports/BaoCaoPJ1.docx)
- [Rà soát báo cáo](reports/ra-soat-bao-cao-pj1.md)
- [Công việc cần làm cho báo cáo](reports/cong-viec-can-lam-bao-cao.md)
- Nội dung mục 3.3: [3.3.1 Use case](reports/3.3.1-bieu-do-use-case.md), [3.3.2 Hoạt động](reports/3.3.2-bieu-do-hoat-dong.md), [3.3.3 Tuần tự](reports/3.3.3-bieu-do-tuan-tu.md), [3.3.4 ERD](reports/3.3.4-erd.md).

## Quy ước lưu tài liệu

- Tạo tài liệu mới trong nhóm tương ứng, không tạo thêm thư mục docs trong backend/frontend/mobile.
- Luồng liên quan nhiều thành phần đặt ở flows; hợp đồng tích hợp mobile đặt ở mobile; schema và migration đặt ở backend/database.
- Để hình minh họa cạnh tài liệu sơ đồ hoặc trong thư mục assets của nhóm đó.
- Cập nhật mục lục và liên kết khi di chuyển tài liệu. Giữ đường dẫn code tham chiếu theo root repository.
- README root chỉ làm điểm vào. File hướng dẫn agent/cấu hình công cụ giữ ở vị trí công cụ yêu cầu.
