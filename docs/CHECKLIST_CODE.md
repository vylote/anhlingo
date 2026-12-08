# CHECKLIST RÀ SOÁT VÀ SỬA LỖI MÃ NGUỒN

Tài liệu rà soát code, cấu hình và hạ tầng của **Backend**, **Frontend Web** và **Mobile Android**.

## Quy ước

- **P0**: Chặn build, mất dữ liệu, đăng nhập/phiên, bảo mật hoặc lỗi runtime nghiêm trọng.
- **P1**: Sai nghiệp vụ, sai API, lệch dữ liệu hoặc chức năng người dùng không hoạt động.
- **P2**: Cấu hình, UX, bảo trì code hoặc tính năng chưa kết nối.
- **Trạng thái**: đánh dấu `[x]` chỉ khi mã nguồn đã được sửa trong phạm vi yêu cầu.

---

## 1. BACKEND (`backend/`)

### 1.1. P0 — Chặn build, schema hoặc runtime

- [x] **P0 — `src/docs/schema.sql`**: Đã bổ sung DDL `word_questions` và live database xác nhận bảng tồn tại. Cần tiếp tục xác minh bootstrap trên database mới hoàn toàn.
- [x] **P0 — `src/config/db.js`, `src/kafka/worker.js`, `src/scripts/**`**: Đã chuẩn hóa dotenv qua `backend/src/config/env.js`, nạp `backend/.env` bằng đường dẫn tuyệt đối.
- [x] **P0 — Kafka worker**: Lỗi tạo topic làm startup fail rõ ràng; lỗi DB/Redis trong consumer được trả lại KafkaJS để retry; SIGINT/SIGTERM disconnect consumer và đóng Redis/DB. Đã khởi động đủ sáu consumer group và dừng worker sạch.
- [x] **P0 — Nghiệp vụ nộp bài thi**: Khóa session trong transaction, kiểm tra lại user/exam/status/deadline trước khi ghi, hủy session quá hạn và chỉ cho phép một result mỗi session. Submit đồng thời đã xác nhận chỉ tạo một result.

### 1.2. P1 — Logic và dữ liệu

- [x] **P1 — `src/services/topic-lesson.service.js`**: Cache miss/Redis read error fallback qua `wordQuestionRepository.findByIdsAndTopic`, lọc đúng topic từ `word_questions`; probe xác nhận chấm được câu hỏi fallback mà không dùng exam repository.
- [x] **P1 — `src/services/learning-path.service.js`**: Dùng fallback `0.30 / 0.45 / 0.25` và `60`, giữ override hợp lệ từ DB, từ chối tổng weight sai hoặc threshold ngoài `0..100`; API trả `unlockThreshold` kể cả giá trị `0`.
- [x] **P1 — Onboarding và `topic_goal_priority`**: Dùng `DAILY_COMMUNICATION` làm mã chuẩn; backend nhận alias `COMMUNICATION` cũ, validate enum, ghi đồng bộ `learning_purpose`/`learning_goal`, và migration dữ liệu cũ. Web gửi mã chuẩn mới; learning path ánh xạ alias cũ.
- [x] **P1 — Streak**: API trả camelCase; ngày học được tính theo local date bằng offset phút Đông/Tây UTC (`-720..840`), thiếu offset nội bộ mặc định UTC; offset sai bị từ chối, cùng user/local date chỉ ghi một lần.
- [x] **P1 — Flashcard**: Tích hợp SM-2; lưu repetition/ease factor/interval/due date, từ chối ôn trước hạn và chỉ chuyển MASTERED sau các lần nhớ lặp lại đủ ngưỡng. Daily target tính thẻ đã review trong ngày.
- [ ] **P1 — Dictionary**: Rà tất cả nhánh tra từ; internal lookup, Merriam-Webster fallback và dịch máy phải có timeout, không ném lỗi 500 khi dịch vụ ngoài fail. Xác minh tra không dấu/tiếng Việt và nhiều nghĩa theo `dict_senses`.
- [x] **P1 — Authentication**: Backend dùng policy chung; cookie name/session prefix dùng config chung; JWT expiration mặc định 7 ngày đồng bộ TTL Redis; middleware kiểm tra token và session Redis; logout xác minh chữ ký trước khi thu hồi và không báo thành công nếu Redis revoke lỗi.

### 1.3. P1/P2 — API, cấu hình và scripts

- [x] **P1 — `src/scripts/seed_learning_path_policy.sql`**: Đã bổ sung `SET value = EXCLUDED.value` trong `ON CONFLICT`; cần tiếp tục chạy seed trên DB trống và DB đã có cấu hình cũ.
- [x] **P1 — `src/scripts/init-settings.js`**: Đã đồng bộ ngưỡng `60` và trọng số `0.30 / 0.45 / 0.25`. Cần seed và kiểm tra giá trị ghi đè trên DB.
- [x] **P1 — `src/controllers/exam.controller.js`**: Controller strict-parse exam/session IDs và pagination, validate answers/timezone; service/repository enforce ownership/deadline và chống ghi result trùng khi retry.
- [x] **P2 — `.env.example`**: Đã bổ sung `MW_COLLEGIATE_API_KEY` và `MW_LEARNERS_API_KEY`; có thể bổ sung comment bắt buộc/tùy chọn cho toàn bộ biến.
- [x] **P2 — Seed thứ tự**: Đã ghi thứ tự `schema.sql` → `seed_permissions.sql` → `migrate_dict_senses.sql` → settings → topics/difficulty/order/goal priorities → policy → admin → placement → dictionary import → topic classification → exam generation; đã làm rõ `seed:all` không phải bootstrap database mới.
- [x] **P2 — Logging và validation**: Error logs dùng summary đã redacted; bỏ password admin khỏi seed output; thêm strict type/range validation cho auth, IDs, pagination, timezone, settings, permissions, lesson và flashcard payloads.

---

## 2. FRONTEND WEB (`frontend/`)

### 2.1. P0/P1 — Lỗi runtime và sai hợp đồng API

- [x] **P0 — `src/components/PronunciationPractice.jsx`**: Đã import `playAudio` từ `src/utils/audio.js`; frontend production build thành công.
- [ ] **P1 — `src/pages/ProfilePage.jsx`**: Đổi/đồng nhất trường streak từ `isCompleted` sang trường API thực tế (`completed`). Kiểm tra 7 ô hiển thị đúng active/inactive.
- [x] **P1 — `src/components/DailyFlashcardReview.jsx`**: Đã dùng `streakInfo.currentStreak`; cần thêm kiểm tra chuỗi 0 và chuỗi > 0 bằng UI/runtime.
- [ ] **P1 — API envelope**: Đồng nhất cách đọc `result.user`, `result` và `{code,message,result}` giữa Axios và controller.
- [ ] **P1 — `src/pages/ExamTakingPage.jsx`**: Kiểm tra submit chỉ một lần, giữ câu trả lời, hết giờ, retry mạng và navigation rời trang. Không nộp lại khi React StrictMode remount hoặc người dùng double-click.
- [ ] **P1 — `src/components/ExamAiFeedback.jsx`**: Xác nhận polling dừng sau success/error/timeout và không gọi liên tục vô hạn.

### 2.2. P1/P2 — Đồng bộ cấu hình và hardcode

- [x] **P1 — `src/pages/LearningPathPage.jsx`**: Đã đổi fallback `UNLOCK_THRESHOLD` từ `70` sang `60`; frontend production build thành công.
- [x] **P1 — `src/pages/AdminSettingsPage.jsx`**: Modal reset đã hiển thị ngưỡng `60%`; nội dung trọng số cần đối chiếu khi mở chức năng thực tế.
- [ ] **P2 — Hardcode**: Rà `TopicLessonPage`, `ExamListPage`, `ProfilePage`, `ExamTakingPage` và mobile tương ứng cho `80%`, `15 phút`, `10 từ`, `6.0`. Chuyển sang API/settings hoặc ghi rõ giá trị demo.
- [ ] **P2 — Environment**: Kiểm tra `frontend/.env`, `frontend/.env.example` và `VITE_API_URL` trước production build; xác nhận bundle không chứa localhost trừ development-only.
- [ ] **P2 — Responsive và accessibility**: Kiểm tra mobile/desktop cho modal, sidebar, form, bảng, timer và nút submit. Đảm bảo trạng thái loading/error/empty có phân biệt.

### 2.3. P2 — Kết nối tính năng backend

- [ ] **P2 — `src/components/RightSidebar.jsx`**: Nối leaderboard và EXP thật bằng `GET /api/v1/gamification/leaderboard` và `/gamification/my-stats`; dọn mock.
- [ ] **P2 — Weak words**: Nối `GET /api/v1/words/analytics/weak-words` vào flashcard hoặc trang profile. Thêm loading/error/empty state.
- [ ] **P2 — Exam history**: Thêm xem chi tiết bằng `GET /api/v1/exams/history/:resultId`/endpoint thực tế trong route backend, không dùng dữ liệu giả.
- [ ] **P2 — Anti-cheat UI**: Chỉ bổ sung chuyển tab/pagehide nếu backend có lưu và xử lý sự kiện. Không tuyên bố chống gian lận hoàn toàn nếu chỉ dùng trình duyệt.
- [x] **P2 — `npm run build`**: Đã chạy `npm --prefix frontend run build`, build thành công; còn cảnh báo bundle lớn hơn 500 KB.
- [ ] **P2 — `npm run lint src/routes/AppRoutes.jsx`**: Mở rộng lint cho các file đã sửa, sửa warning thành lỗi thực sự hoặc ghi rõ baseline warning.

---

## 3. MOBILE ANDROID (`mobile/`)

### 3.1. P0 — Build và môi trường

- [ ] **P0 — `gradle.properties`**: Ngoài phạm vi sửa Mobile; file hiện giữ `org.gradle.java.home=/usr/lib/jvm/java-21-openjdk` và chưa được thay đổi.
- [ ] **P0 — `gradle/gradle-daemon-jvm.properties`**: Ngoài phạm vụ sửa Mobile; file hiện giữ `toolchainVendor=JETBRAINS`.
- [ ] **P0 — `app/build.gradle.kts`**: Ngoài phạm vi sửa Mobile; dependency ConstraintLayout trùng chưa được thay đổi.
- [ ] **P0 — Debug/release BASE_URL**: Ngoài phạm vi sửa Mobile; debug/release và APK cần kiểm tra riêng trên Android.
- [x] **P0 — `.gitignore`**: Đã gom cấu hình ignore về root và bỏ build/cache đang tracked khỏi git; workspace không còn artifact trong `git status`.
- [ ] **P0 — Build**: Ngoài phạm vi sửa Mobile; build/lint đã từng chạy thành công trước rollback, nên không dùng kết quả đó làm trạng thái hiện tại.

### 3.2. P1 — API và dữ liệu

- [ ] **P1 — `DictionaryActivity` và `ApiModels.WordDto`**: Parse `dict_senses/senses` theo từng từ và từng nghĩa; không lấy toàn bộ kết quả bằng `results.get(0)` cho tra ngược.
- [ ] **P1 — `RegisterActivity`**: Đồng bộ username/mật khẩu với `shared/auth-policy.json`; kiểm tra thông báo lỗi cho từng rule.
- [ ] **P1 — `LearnActivity`, `ProgressActivity`, `ApiModels`**: Nối `unlockThreshold` và điểm lộ trình từ API thay vì fallback 60% cứng.
- [ ] **P1 — `OnboardingActivity`**: Gửi đúng mã `learning_purpose` mà backend và `topic_goal_priority` dùng chung.
- [ ] **P1 — Retrofit cookie**: Kiểm tra login, `/auth/me`, cookie HttpOnly, restore session và logout trên emulator/điện thoại thật.
- [ ] **P1 — JSON DTO**: Kiểm tra camelCase/snake_case cho streak, learning path, weak words, gamification và exam history.

### 3.3. P2 — Chức năng còn placeholder/chưa nối

- [ ] **P2 — `QuizActivity`**: Nối submit, kết quả và AI feedback theo endpoint thực tế. Nếu dùng chống gian lận, thêm lifecycle event có nghĩa và lưu server; không chỉ hiển thị Toast.
- [ ] **P2 — `ExamHistoryActivity`**: Thêm xem chi tiết kết quả theo `resultId` và xử lý loading/error/empty.
- [ ] **P2 — `GrammarActivity`**: Hoàn thiện API/nội dung hoặc loại khỏi navigation nếu chưa thuộc phạm vi.
- [ ] **P2 — `ProfileActivity`**: Tránh Toast placeholder cho chức năng lưu setting; chỉ đặt switch khi backend hỗ trợ và persistence đã có.
- [ ] **P2 — `DictionaryActivity`**: Thêm lưu từ và flashcard có endpoint/Room flow thực tế; tránh nút luôn báo thành công.
- [ ] **P2 — Gamification**: Nối leaderboard, my-stats và weak words cho màn hình phù hợp nếu nằm trong phạm vi nghiệm thu.
- [ ] **P2 — Room**: Chỉ giữ offline/sync nếu triển khai WorkManager và đồng bộ hai chiều có quy tắc conflict. Nếu không, ghi rõ scope Android không hỗ trợ offline và không tuyên bố Room đã đồng bộ server.
