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
- [x] **P1 — Dictionary**: Đã giới hạn chờ lookup/cache/Merriam-Webster/dịch máy; lỗi upstream không phát sinh 500 hoặc lưu nghĩa lỗi. Thêm tra nghĩa không dấu + chỉ mục và validation đầu vào. PostgreSQL/Redis/HTTP thật xác minh Anh–Việt, Việt–Anh có/không dấu và nhiều nghĩa; upstream fail/timeout xác minh bằng mô phỏng. Cần chạy lại migrate_dict_senses.sql ở máy khác; xem phạm vi và giới hạn trong [biên bản](xac-minh-dictionary.md).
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
- [x] **P1 — `src/pages/ProfilePage.jsx`**: Đổi/đồng nhất trường streak từ `isCompleted` sang trường API thực tế (`completed`). Kiểm tra 7 ô hiển thị đúng active/inactive.
- [x] **P1 — `src/components/DailyFlashcardReview.jsx`**: Đã dùng `streakInfo.currentStreak`; cần thêm kiểm tra chuỗi 0 và chuỗi > 0 bằng UI/runtime.
- [x] **P1 — API envelope**: Đồng nhất cách đọc `result.user`, `result` và `{code,message,result}` giữa Axios và controller.
- [x] **P1 — `src/pages/ExamTakingPage.jsx`**: Đã sửa và xác minh runtime trên Chromium với StrictMode, backend/PostgreSQL thật và dữ liệu tạm riêng: start/submit chống trùng, giữ đáp án khi reload/back, retry trước/sau server commit, hết giờ (mô phỏng đồng hồ), lỗi hủy phiên. Xem [biên bản xác minh](xac-minh-runtime-exam.md).
- [x] **P1 — `src/components/ExamAiFeedback.jsx`**: Poll tuần tự, deadline 30 giây, timeout từng request và giới hạn số lần; dừng/hủy khi success/error/timeout, đổi session hoặc unmount. Retry tạo lượt mới, không nhận response cũ. ESLint sạch; runtime Chromium + API giả lập xác nhận success/error/deadline/retry/StrictMode/unmount. Xem [biên bản](xac-minh-ai-feedback.md). Đã bổ sung khôi phục tác vụ thiếu và xác minh Kafka/Redis/Groq thật, xem [runtime](xac-minh-ai-feedback-runtime.md).

### 2.2. P1/P2 — Đồng bộ cấu hình và hardcode

- [x] **P1 — `src/pages/LearningPathPage.jsx`**: Đã đổi fallback `UNLOCK_THRESHOLD` từ `70` sang `60`; frontend production build thành công.
- [x] **P1 — `src/pages/AdminSettingsPage.jsx`**: Modal reset đã hiển thị ngưỡng `60%`; nội dung trọng số cần đối chiếu khi mở chức năng thực tế.
- [x] **P2 — Hardcode**: Đã bỏ chuẩn bài học 80%/8 trên 10 câu, ngưỡng đạt/rớt 6.0 và xếp loại điểm tự đặt; bỏ quảng bá 15 phút/10 từ và fallback giả 10 câu. Web hiển thị dữ liệu API hoặc thông báo trung tính. Android Progress dùng unlockThreshold từ API, bỏ mốc 60% trong thông báo Learn và số liệu demo XML. Đã kiểm tra cú pháp JSX/XML và tham chiếu DTO; chưa build hoặc xác minh Android runtime.
- [x] **P2 — Environment**: Đã kiểm tra .env/.env.example, dùng chung API mặc định /api/v1, chặn API localhost/loopback hoặc URL sai khi build và bổ sung hướng dẫn reverse proxy production. Build mặc định/custom URL đạt; 5 cấu hình sai bị chặn; lint sạch. Bundle có literal localhost nội bộ Axios/React Router, không phải API backend của app. Chưa triển khai production thật; xem [biên bản](xac-minh-environment.md).
- [x] **P2 — Responsive và accessibility**: Đã dùng dialog chung cho drawer bài thi và modal quản trị (focus trap, Escape, trả focus); sửa viewport động/safe-area, tên nút icon, skip link, lỗi validation cho trình đọc màn hình, nhãn timer/progress, vùng bảng cuộn bàn phím và loading/error/empty riêng. Đã kiểm tra Chromium ở 320/390/1440px và bàn phím; xem [biên bản](xac-minh-responsive-accessibility.md). Chưa kiểm tra trình đọc màn hình thực tế, Firefox/Safari hoặc Android native.

### 2.3. P2 — Kết nối tính năng backend

- [x] **P2 — `src/components/RightSidebar.jsx`**: Đã nối leaderboard/my-stats, hiển thị EXP/cấp/hạng từ API; bỏ nhiệm vụ, đá quý, tim, VIP và người chơi giả. Có loading/error/empty độc lập, refresh và hủy request cũ khi đổi người dùng/unmount. Đã xác minh runtime với backend/Redis thật và các nhánh lỗi/rỗng; xem [biên bản](xac-minh-right-sidebar.md).
- [x] **P2 — Weak words**: Thêm WeakWords vào hồ sơ, lấy userWeakWords từ GET /words/analytics/weak-words; không dùng globalWeakWords thay dữ liệu cá nhân. Có loading/error/empty, refresh/retry và abort request cũ theo tài khoản. Runtime xác minh với API/Redis thật, lỗi/rỗng và màn 320px; xem [biên bản](xac-minh-weak-words.md).
- [x] **P2 — Exam history**: Hồ sơ liên kết chi tiết qua GET /exams/history/:resultId thật; phân biệt loading/error/empty, retry và không giả thời gian/điểm khi thiếu. Bảo vệ khỏi response cũ khi đổi resultId/người dùng. Runtime xác minh bài 3 câu đúng/sai/bỏ trống, lọc, retry, ID không tồn tại và backend từ chối tài khoản khác (404). Xem [biên bản](xac-minh-exam-history.md). Android theo mục riêng.
- [x] **P2 — Anti-cheat UI**: Backend chưa ghi/đánh giá sự kiện chuyển tab/fullscreen nên không thêm theo dõi vi phạm phía UI. Đã bỏ hủy ngầm bài đầu vào qua pagehide/beforeunload/cleanup; chỉ hủy khi xác nhận, lỗi hủy giữ trang. Dùng lời hướng dẫn chung về thời gian server, bỏ cam kết tự nộp/chấm ngay trong mọi điều kiện và đổi nhãn settings cho đúng phạm vi. Runtime Chromium/backend thật đã xác nhận reload/unmount/sự kiện lifecycle không hủy phiên, xác nhận thoát hủy đúng một lần. Xem [biên bản](xac-minh-anti-cheat-ui.md).
- [x] **P2 — `npm run build`**: Đã chạy `npm --prefix frontend run build`, build thành công; còn cảnh báo bundle lớn hơn 500 KB.
- [x] **P2 — `npm run lint src/routes/AppRoutes.jsx`**: Đã sửa 18 lỗi và chạy ESLint với `--max-warnings 0` trên AppRoutes.jsx cùng 24 file JS/JSX đã sửa hoặc mới thêm: 0 lỗi, 0 cảnh báo. Giữ nguyên rule; xác minh lại runtime luồng làm bài. Script lint có `eslint .` nên dùng lệnh giới hạn phạm vi trong [biên bản](xac-minh-lint.md).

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
