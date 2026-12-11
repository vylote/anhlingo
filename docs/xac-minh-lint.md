# Xác minh lint frontend — 11/12/2026

Đã kiểm tra AppRoutes.jsx và 24 file JS/JSX frontend đã sửa hoặc mới thêm: 0 lỗi, 0 cảnh báo; không tắt rule hay thay cấu hình ESLint. Kết quả này chỉ áp dụng cho phạm vi bên dưới, không khẳng định toàn repository sạch lint.

Đã sửa 18 lỗi: import/biến/hàm không dùng, catch rỗng, cập nhật state đồng bộ trong effect, sửa biến isPassed chưa khai báo ở kết quả bài học. Việc lưu đáp án và kiểm tra hết giờ được gom vào utility quản lý phiên, giữ nguyên khóa đáp án sau khi nộp.

Script `lint` hiện là `eslint .`: `npm run lint src/routes/AppRoutes.jsx` vẫn quét cả dấu chấm, không giới hạn vào một file. Chạy lại đúng phạm vi từ thư mục gốc:

```bash
cd frontend
npx eslint --max-warnings 0 \
  src/routes/AppRoutes.jsx \
  src/components/FilterBar.jsx \
  src/components/LeftSidebar.jsx \
  src/components/MobileBottomNav.jsx \
  src/components/RightSidebar.jsx \
  src/components/ValidationInput.jsx \
  src/context/DialogProvider.jsx \
  src/layouts/AdminLayout.jsx \
  src/layouts/ExamLayout.jsx \
  src/layouts/MainLayout.jsx \
  src/pages/AdminExamsPage.jsx \
  src/pages/AdminSettingsPage.jsx \
  src/pages/AdminUsersPage.jsx \
  src/pages/ExamDetailPage.jsx \
  src/pages/ExamHistoryDetailPage.jsx \
  src/pages/ExamListPage.jsx \
  src/pages/ExamTakingPage.jsx \
  src/pages/PlacementTestPage.jsx \
  src/pages/ProfilePage.jsx \
  src/pages/TopicLessonPage.jsx \
  src/utils/timezone.js \
  src/components/ExamTimingNotice.jsx \
  src/components/ModalDialog.jsx \
  src/components/WeakWords.jsx \
  src/utils/examAttempt.js
```

Runtime sau chỉnh sửa: luồng làm bài vượt qua các kiểm tra StrictMode, giữ đáp án khi reload/quay lại, double-click nộp một lần, retry mạng trước/sau commit, tự nộp hết giờ và hủy thất bại vẫn giữ bài. Không có lỗi JavaScript chưa xử lý; dữ liệu thử đã xóa.
