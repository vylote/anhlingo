# Anhlingo — Cài đặt và chạy

Windows dùng PowerShell; Linux/macOS dùng Terminal. Các đường dẫn tính từ thư mục gốc dự án.

## Web và backend

### 1. Requirements

- Git.
- Node.js ≥ 22.12 và npm.
- Python 3.11/3.12 64-bit, pip và venv.
- Docker + Docker Compose.
- Client PostgreSQL: DBeaver, pgAdmin hoặc DataGrip.

```shell
git clone https://github.com/vylote/Multi-platform-English-learning-system.git
cd Multi-platform-English-learning-system
```

### 2. Môi trường

Tạo file bằng cách sao chép file mẫu:

- `backend/.env.example` → `backend/.env`.
- `frontend/.env.example` → `frontend/.env`.

`backend/.env`:

```dotenv
PORT=5000
FRONTEND_URL=http://localhost:5173
DATABASE_URL=postgresql://postgres:3821@localhost:5432/els_db
REDIS_URL=redis://localhost:6379
KAFKA_BROKERS=localhost:9092,localhost:9093,localhost:9094
```

Giữ các biến còn lại từ file mẫu; đặt `JWT_SECRET` riêng. Điền `GROQ_API_KEY` nếu dùng AI; để trống sẽ dùng nhận xét theo quy tắc.

`frontend/.env`:

```dotenv
VITE_API_URL=/api/v1
API_PROXY_TARGET=http://localhost:5000
```

Cài thư viện:

```shell
cd backend
npm ci
cd ../frontend
npm ci
cd ..
```

Tạo môi trường Python tại `backend`:

**Windows:**

```powershell
cd backend
python -m venv .venv
./.venv/Scripts/python.exe -m pip install --upgrade pip
./.venv/Scripts/python.exe -m pip install psycopg2-binary python-dotenv sentence-transformers wordfreq
```

**Linux/macOS:**

```bash
cd backend
python3 -m venv .venv
./.venv/bin/python -m pip install --upgrade pip
./.venv/bin/python -m pip install psycopg2-binary python-dotenv sentence-transformers wordfreq
```

### 3. Chạy Docker và dự án

Lần đầu: bật Docker → nạp dữ liệu ở mục 4 → chạy backend, worker và frontend. Mỗi tiến trình dùng một terminal riêng, bắt đầu tại thư mục gốc.

**PostgreSQL và Redis:**

```shell
docker compose up
```

**Kafka:**

```shell
docker compose -f docker-compose.kafka.yml up -d
```

**Backend:**

```shell
cd backend
npm run dev
```

**Kafka worker — mở terminal riêng tại thư mục gốc, sau khi Kafka đã sẵn sàng:**

```shell
npm --prefix backend run kafka:worker
```

Worker xử lý giải thích bài thi bằng AI, streak, XP, flashcard, từ yếu và chuẩn bị câu hỏi bài học. Chạy Docker Kafka không tự khởi động worker. Giữ terminal này chạy khi sử dụng dự án; sau khi sửa code worker, dừng bằng `Ctrl + C` rồi chạy lại lệnh trên.

**Frontend:**

```shell
cd frontend
npm run dev
```

**Dừng:** `Ctrl + C` tại các terminal ứng dụng, sau đó chạy tại thư mục gốc:

```shell
docker compose -f docker-compose.kafka.yml stop
docker compose stop
```

### 4. Nạp dữ liệu

Chạy lần đầu trên database trống, theo thứ tự bên dưới.

#### SQL

Mở kết nối `els_db` trong client PostgreSQL. Sao chép toàn bộ nội dung từng file vào SQL Editor và chạy lần lượt:

1. `dbchangelog/schema.sql` — toàn bộ bảng, ràng buộc, chỉ mục và extension hiện tại.
2. `dbchangelog/seeds/seed_permissions.sql` — vai trò và quyền.

**Database mới:** `schema.sql` đã tạo bảng `event_outbox`. Sau hai file SQL, tiếp tục nạp dữ liệu bằng script Node.js ở dưới.

**Database đã có:** áp dụng [các migration còn thiếu](#nâng-cấp-database-đã-có) trước khi chạy backend và worker phiên bản mới.

#### Script Node.js

Tại `backend`, chạy lần lượt để nạp cấu hình → chủ đề → chính sách học → admin → đề đầu vào → từ điển:

```shell
npm run init:settings
npm run seed:topics
npm run seed:policy
npm run seed:admin
npm run seed:placement
npm run import:dict
```

- Tự chuẩn bị file từ điển tại `backend/src/data/stardict_en_vi.txt` trước khi chạy `import:dict`; file này không được lưu trong Git.
- Admin local: `admin` / `admin123`; chạy lại `seed:admin` sẽ đặt lại mật khẩu.
- Không nạp thêm các file `seed_*.sql` trong `dbchangelog` khi dùng chuỗi script trên.

#### Script Python

Tại `backend`, chạy lần lượt: phân chủ đề từ → tách nghĩa → tạo embedding và chủ đề theo nghĩa.

**Windows:**

```powershell
./.venv/Scripts/python.exe src/scripts/classify_topics.py
./.venv/Scripts/python.exe src/scripts/split_senses.py --batch 15000
./.venv/Scripts/python.exe src/scripts/build_sense_embeddings.py
```

**Linux/macOS:**

```bash
./.venv/bin/python src/scripts/classify_topics.py
./.venv/bin/python src/scripts/split_senses.py --batch 15000
./.venv/bin/python src/scripts/build_sense_embeddings.py
```

Lần đầu cần mạng để tải model. Không dùng chung `.venv` giữa các hệ điều hành.

#### Sinh đề theo chủ đề

Tại `backend`, cấu hình `GROQ_API_KEY` để sinh đề tiếng Anh mới. Không có key: chỉ dùng câu hỏi tiếng Anh hợp lệ đã có trong database.

```shell
npm run gen:exams
```

Không cần chạy lại các bước nạp dữ liệu mỗi lần khởi động.

### 5. Địa chỉ và kết nối

- Web: <http://localhost:5173>.
- Admin: <http://localhost:5173/admin/login>.
- Backend: <http://localhost:5000>.
- PostgreSQL: `localhost:5432`, database `els_db`, user `postgres`, password `3821`.
- Redis: `localhost:6379`, database `0`, không user/password, tắt TLS.
- Kafka client: `localhost:9092,localhost:9093,localhost:9094`, `PLAINTEXT`, không SASL/TLS.
- Kafka UI: <http://localhost:8085>, cluster `anhlingo-cluster`.

**Xem Redis:** chọn `db0` → refresh keys → mở key. Một số key: `session:*`, `system:settings:all`, `exam:ai_feedback:*`.

**Xem Kafka:** Topics → chọn topic → Messages → Beginning/Latest. Consumer Groups hiển thị worker và lag.

- `exam.submissions` — nộp bài.
- `learning.activity.completed` — hoàn thành hoạt động học.
- `vocab.learning.events` — học và ôn từ.

## Mobile Android

### 1. Requirements

- Android Studio và Gradle JDK đi kèm.
- Android SDK 36.1.
- Emulator hoặc thiết bị Android ≥ 8.0 (API 26).
- Backend, PostgreSQL, Redis, Kafka và worker theo phần trên.

### 2. Môi trường

Mở thư mục `mobile` bằng Android Studio → cài SDK được yêu cầu → Gradle Sync.

Android Studio tạo `mobile/local.properties` với đường dẫn SDK của từng máy. Khi build bằng terminal, có thể đặt biến môi trường `ANDROID_HOME` trỏ tới SDK trên máy đang dùng. Git bỏ qua `mobile/local.properties` để Windows và Linux giữ cấu hình riêng.

Đặt `BASE_URL` của bản debug tại `mobile/app/build.gradle.kts`:

- Emulator: `http://10.0.2.2:5000/api/v1/`.
- Điện thoại thật: `http://<IP-LAN-máy-chạy-backend>:5000/api/v1/`; cùng mạng với máy tính.

### 3. Chạy Docker và dự án

Bật Docker, backend và worker theo mục Web/backend 3. Trong Android Studio: chọn cấu hình `app` → chọn thiết bị → Run.

Build APK tại thư mục `mobile`:

**Windows:**

```powershell
./gradlew.bat assembleDebug
```

**Linux/macOS:**

```bash
sh ./gradlew assembleDebug
```

APK: `mobile/app/build/outputs/apk/debug/app-debug.apk`.

### 4. Nạp dữ liệu

Dùng chung SQL và script ở mục Web/backend 4; không nạp lại nếu đã chạy cho web. Room/SQLite được tạo khi ứng dụng sử dụng database local.

### 5. Địa chỉ và kết nối

- Backend trên emulator: `http://10.0.2.2:5000/api/v1/`.
- PostgreSQL, Redis và Kafka: dùng địa chỉ ở mục Web/backend 5 trên máy tính.
- SQLite: Android Studio → App Inspection → Database Inspector → chọn tiến trình ứng dụng.

## Nâng cấp database đã có

SQL được quản lý tại dbchangelog: schema.sql cho DB mới, seeds/ cho dữ liệu khởi tạo, migrations/ cho nâng cấp DB cũ. Không chạy baseline lên DB đã có dữ liệu.

Chỉ áp dụng migration chưa chạy, theo tên YYYYMMDD_HHMMSS_mo_ta.sql tăng dần và ghi nhận tên/ngày áp dụng. Không sửa migration đã áp dụng; tạo file mới và cập nhật baseline khi thay đổi cấu trúc. Hiện chưa có công cụ tự theo dõi migration đã chạy.

Nếu database chưa có bảng `event_outbox`, mở [migration tạo event_outbox](../dbchangelog/migrations/20261213_160000_event_outbox.sql) và chạy trong SQL Editor theo thứ tự migration. Sau khi áp dụng, khởi động lại backend và chạy Kafka worker cùng phiên bản theo mục Web/backend 3. Worker chuyển các sự kiện đang chờ trong `event_outbox` sang Kafka.

### Nhật ký API local

`docker compose up -d api_log_mongo` chạy MongoDB trên `127.0.0.1:27018`. Đặt `API_LOG_MONGO_URL=mongodb://127.0.0.1:27018/anhlingo_logs` trong `backend/.env` và khởi động lại API. Xem các lượt gọi theo thứ tự mới nhất trong mục **Nhật ký API** của menu quản trị. Nhật ký hết hạn sau 30 ngày.
