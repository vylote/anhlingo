# CHECKLIST RÀ SOÁT VÀ SỬA LỖI MÃ NGUỒN

Tài liệu rà soát code, cấu hình và hạ tầng của **Backend**, **Frontend Web** và **Mobile Android**. Các mục chỉ được đánh dấu `[x]` sau khi đã sửa và kiểm tra bằng build/test hoặc thao tác runtime tương ứng.

## Quy ước

- **P0**: Chặn build, mất dữ liệu, đăng nhập/phiên, bảo mật hoặc lỗi runtime nghiêm trọng.
- **P1**: Sai nghiệp vụ, sai API, lệch dữ liệu hoặc chức năng người dùng không hoạt động.
- **P2**: Cấu hình, UX, bảo trì code hoặc tính năng chưa kết nối.
- **Xác minh**: ghi build/test, endpoint, màn hình hoặc dữ liệu đã kiểm tra.

---

## 1. BACKEND (`backend/`)

### 1.1. P0 — Chặn build, schema hoặc runtime

- [ ] **P0 — `src/docs/schema.sql`**: Bổ sung đầy đủ DDL cho `word_questions` và tất cả bảng/khóa ngoại đang được repository gọi. Xác minh bằng database mới: chạy schema → seed → một endpoint lesson thực tế.
- [ ] **P0 — `src/config/db.js`, `src/kafka/worker.js`, `src/scripts/**`**: Chuẩn hóa `dotenv.config({ path: ... })` để script và worker chạy được từ repo root hoặc thư mục backend. Xác minh `npm run test:conn`, seed và worker không mất `.env`.
- [ ] **P0 — Kafka worker**: Kiểm tra consumer đã cấu hình topic/consumer group và xử lý được lỗi Redis/DB/Kafka. Chạy producer smoke trong môi trường Docker rồi xác nhận kết quả lưu hoặc cache.
- [ ] **P0 — Nghiệp vụ nộp bài thi**: Kiểm tra session, hạn thời gian, trạng thái, quyền sở hữu và kết quả không trùng khi gửi nhiều lần. Viết test tích hợp cho nộp đúng, hết giờ, session của người khác và retry.

### 1.2. P1 — Logic và dữ liệu

- [ ] **P1 — `src/services/topic-lesson.service.js`**: Sửa nhánh fallback cache bằng repository truy vấn đúng bảng `word_questions`; không dùng câu hỏi thi. Xác minh cache miss/Redis down vẫn trả bài học và không trả đề thi.
- [ ] **P1 — `src/services/learning-path.service.js`**: Đồng bộ trọng số và ngưỡng mặc định với seed/settings: `0.30 / 0.45 / 0.25`, ngưỡng `60`. Xác minh giá trị DB ghi đè fallback và API trả `unlockThreshold`.
- [ ] **P1 — Onboarding và `topic_goal_priority`**: Thống nhất mã mục tiêu. Quyết định dùng `COMMUNICATION` hay `DAILY_COMMUNICATION` cho toàn stack, cập nhật validation/seed/client. Không để hai mã cho cùng một mục tiêu.
- [ ] **P1 — Streak**: Xác nhận API trả camelCase nhất quán (`currentStreak`, `completedToday`) và timezone UTC/local được áp dụng theo quy tắc đã chốt. Thêm test qua hai ngày, timezone và hoạt động trùng ngày.
- [ ] **P1 — Flashcard**: Kiểm tra trạng thái chuyển đổi, ngày ôn và cập nhật `last_reviewed`; không ghi MASTERED nếu code chưa triển khai quy tắc SM-2 đầy đủ.
- [ ] **P1 — Dictionary**: Rà tất cả nhánh tra từ; internal lookup, Merriam-Webster fallback và dịch máy phải có timeout, không ném lỗi 500 khi dịch vụ ngoài fail. Xác minh tra không dấu/tiếng Việt và nhiều nghĩa theo `dict_senses`.
- [ ] **P1 — Authentication**: Xác minh username/mật khẩu theo `shared/auth-policy.json`, cookie HttpOnly, session Redis, đăng xuất và token hết hạn/thu hồi. Không tuyên bố JWT là chống gian lận hoàn toàn.

### 1.3. P1/P2 — API, cấu hình và scripts

- [ ] **P1 — `src/scripts/seed_learning_path_policy.sql`**: Kiểm tra `ON CONFLICT` cập nhật `value` và dùng đúng kiểu số. Chạy seed trên DB trống và DB đã có cấu hình cũ.
- [ ] **P1 — `src/scripts/init-settings.js`**: Xóa giá trị mặc định trùng nhau hoặc không đồng nhất; đơn nhất hóa nguồn chính và fallback.
- [ ] **P1 — `src/controllers/exam.controller.js`**: Kiểm tra mã trả lỗi, session ownership, deadline và kết quả phần tử. Chứng minh retry không tạo kết quả trùng.
- [ ] **P2 — `.env.example`**: Bổ sung đầy đủ `MW_COLLEGIATE_API_KEY`, `MW_LEARNERS_API_KEY`, Kafka, Redis, DB, JWT và frontend URL với comment bắt buộc/tùy chọn.
- [ ] **P2 — Seed thứ tự**: Dán tài liệu thứ tự roles → permissions → admin → schema → topics → category → goals → từ điển → phân loại → exam bank. Kiểm tra bootstrap database mới end-to-end.
- [ ] **P2 — Logging và validation**: Chuẩn hóa lỗi input, 401/403/404/409/422/400; không log secret, password hoặc JWT. Kiểm tra các route có DTO/schema validation.

---

## 2. FRONTEND WEB (`frontend/`)

### 2.1. P0/P1 — Lỗi runtime và sai hợp đồng API

- [ ] **P0 — `src/components/PronunciationPractice.jsx`**: Thêm import `playAudio` từ `src/utils/audio.js` hoặc đổi sang utility được export thực tế. Bấm nghe phát âm phải không sinh `ReferenceError`.
- [ ] **P1 — `src/pages/ProfilePage.jsx`**: Đổi/đồng nhất trường streak từ `isCompleted` sang trường API thực tế (`completed`). Kiểm tra 7 ô hiển thị đúng active/inactive.
- [ ] **P1 — `src/components/DailyFlashcardReview.jsx`**: Dùng `streakInfo.currentStreak` theo `streak.model.js`. Kiểm tra chuỗi 0 và chuỗi > 0.
- [ ] **P1 — API envelope**: Rà Axios/controller để không giả định nhầm `result.user`/`result` hoặc `{code,message,result}` ở màn hình mới. Đăng nhập và `/auth/me` cần có test shell/browser.
- [ ] **P1 — `src/pages/ExamTakingPage.jsx`**: Kiểm tra submit chỉ một lần, giữ câu trả lời, hết giờ, retry mạng và navigation rời trang. Không nộp lại khi React StrictMode remount hoặc người dùng double-click.
- [ ] **P1 — `src/components/ExamAiFeedback.jsx`**: Xác nhận polling dừng sau success/error/timeout và không gọi liên tục vô hạn.

### 2.2. P1/P2 — Đồng bộ cấu hình và hardcode

- [ ] **P1 — `src/pages/LearningPathPage.jsx`**: Đổi fallback `UNLOCK_THRESHOLD` từ `70` sang `60` hoặc bỏ fallback cứng theo API. Ưu tiên `topic.unlockThreshold` và cấu hình trả về từ backend.
- [ ] **P1 — `src/pages/AdminSettingsPage.jsx`**: Mô tả reset mặc định khớp `0.30 / 0.45 / 0.25` và ngưỡng `60%`.
- [ ] **P2 — Hardcode**: Rà `TopicLessonPage`, `ExamListPage`, `ProfilePage`, `ExamTakingPage` và mobile tương ứng cho `80%`, `15 phút`, `10 từ`, `6.0`. Chuyển sang API/settings hoặc ghi rõ giá trị demo.
- [ ] **P2 — Environment**: Kiểm tra `frontend/.env`, `frontend/.env.example` và `VITE_API_URL` trước production build; xác nhận bundle không chứa localhost trừ development-only.
- [ ] **P2 — Responsive và accessibility**: Kiểm tra mobile/desktop cho modal, sidebar, form, bảng, timer và nút submit. Đảm bảo trạng thái loading/error/empty có phân biệt.

### 2.3. P2 — Kết nối tính năng backend

- [ ] **P2 — `src/components/RightSidebar.jsx`**: Nối leaderboard và EXP thật bằng `GET /api/v1/gamification/leaderboard` và `/gamification/my-stats`; dọn mock.
- [ ] **P2 — Weak words**: Nối `GET /api/v1/words/analytics/weak-words` vào flashcard hoặc trang profile. Thêm loading/error/empty state.
- [ ] **P2 — Exam history**: Thêm xem chi tiết bằng `GET /api/v1/exams/history/:resultId`/endpoint thực tế trong route backend, không dùng dữ liệu giả.
- [ ] **P2 — Anti-cheat UI**: Chỉ bổ sung chuyển tab/pagehide nếu backend có lưu và xử lý sự kiện. Không tuyên bố chống gian lận hoàn toàn nếu chỉ dùng trình duyệt.
- [ ] **P2 — `npm run build`**: Chạy build production sau khi sửa import, route và API field. Rà console, 404 asset và proxy.
- [ ] **P2 — `npm run lint src/routes/AppRoutes.jsx`**: Mở rộng lint cho các file đã sửa, sửa warning thành lỗi thực sự hoặc ghi rõ baseline warning.

---

## 3. MOBILE ANDROID (`mobile/`)

### 3.1. P0 — Build và môi trường

- [ ] **P0 — `gradle.properties`**: Gỡ `org.gradle.java.home` gắn cứng máy Linux nếu project dùng JDK 21 theo toolchain. Xác minh máy khác có thể mở và build.
- [ ] **P0 — `gradle/gradle-daemon-jvm.properties`**: Kiểm tra generated Foojay/toolchain URLs không phá `jlink` hay yêu cầu architecture/vendor không có trên máy dev.
- [ ] **P0 — `app/build.gradle.kts`**: Xóa dependency `constraintlayout:2.1.4` trùng với `libs.constraintlayout 2.2.2`; giữ một khai báo có version catalog.
- [ ] **P0 — Debug/release BASE_URL**: Giữ debug trỏ emulator `10.0.2.2:5000`; cấu hình release an toàn, không để localhost. Xác minh build debug trên emulator và release APK.
- [ ] **P0 — `.gitignore`**: Đảm bảo `mobile/.gradle`, `mobile/.idea`, `mobile/build`, `mobile/app/build`, `mobile/local.properties` không xuất hiện trong git status. Không chỉnh bằng bỏ tracking nếu file đã tracked mà chưa được chấp thuận.
- [ ] **P0 — Build**: Chạy `bash gradlew :app:assembleDebug` và `bash gradlew :app:lintDebug`; ghi kết quả compile/lint sau sửa.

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

---

## 4. KIỂM TRA CUỐI

- [ ] Chạy schema mới rồi bootstrap/seed từ `.env.example`.
- [ ] Chạy backend dev, Kafka worker, frontend dev và mobile debug cùng thời điểm.
- [ ] Kiểm tra một flow end-to-end: đăng ký/đăng nhập → onboarding → lộ trình → bài học/flashcard → thi → streak/gamification.
- [ ] Xác minh API và UI trả cùng trọng số, ngưỡng, timezone, trường camelCase và mã mục tiêu.
- [ ] Chụp bằng chứng màn hình; ghi thiết bị/emulator, SDK, JDK, OS, commit và ngày kiểm tra.
- [ ] Cập nhật README, `.env.example`, báo cáo và sơ đồ khi code thay đổi.
- [ ] Ghi rõ chức năng chưa hoàn thành thay vì thể hiện như đã nghiệm thu.
