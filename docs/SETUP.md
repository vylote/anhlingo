# Cài đặt và chạy Anhlingo

Dùng PowerShell trên Windows hoặc Terminal trên Linux/macOS. Chạy lệnh từ thư mục gốc repo, trừ khi có ghi chú khác.

## Web và backend

### 1. Yêu cầu

- Git, Node.js ≥ 22.12 và npm
- Docker và Docker Compose
- Client PostgreSQL như DBeaver, pgAdmin hoặc DataGrip
- Python 3.11 hoặc 3.12 nếu chạy script xử lý từ điển

### 2. Môi trường

Sao chép `backend/.env.example` thành `backend/.env` và `frontend/.env.example` thành `frontend/.env`. Đặt `JWT_SECRET` riêng và điền `GROQ_API_KEY` nếu dùng tính năng AI.

```shell
npm --prefix backend ci
npm --prefix frontend ci
```

### 3. Chạy Docker và ứng dụng

```shell
docker compose up -d
docker compose -f docker-compose.kafka.yml up -d
```

Ở lần chạy đầu, [nạp dữ liệu](#4-nạp-dữ-liệu) trước khi khởi động ứng dụng. Nếu đang nâng cấp database, [chạy các migration còn thiếu](#nâng-cấp-database-đã-có).

Sau khi Kafka sẵn sàng, mỗi lệnh chạy trong một terminal riêng:

```shell
npm --prefix backend run dev
npm --prefix backend run kafka:worker
npm --prefix frontend run dev
```

Để dừng tạm và giữ nguyên container, nhấn `Ctrl+C` ở các terminal ứng dụng rồi chạy:

```shell
docker compose -f docker-compose.kafka.yml stop
docker compose stop
```

`docker compose down` gỡ container. PostgreSQL, Redis và MongoDB dùng volume riêng để giữ dữ liệu khi tạo lại container. Tránh thêm `-v` nếu muốn giữ dữ liệu. Volume Redis chỉ lưu dữ liệu sau khi được gắn vào container.

### 4. Nạp dữ liệu

Trên database trống, mở SQL Editor của `els_db` và chạy nội dung từng file theo thứ tự:

1. [schema.sql](../dbchangelog/schema.sql) tạo bảng và chỉ mục.
2. [seed_permissions.sql](../dbchangelog/seeds/seed_permissions.sql) nạp vai trò và quyền.

Tại `backend/`, chạy lần lượt để nạp cấu hình, chủ đề, chính sách học, tài khoản quản trị và đề đầu vào:

```shell
npm run init:settings
npm run seed:topics
npm run seed:policy
npm run seed:admin
npm run seed:placement
```

Tài khoản admin local là `admin` / `admin123`. Chạy lại `seed:admin` sẽ đặt lại mật khẩu.

Để nạp từ điển, đặt file nguồn tại `backend/src/data/stardict_en_vi.txt` rồi chạy `npm run import:dict` trong `backend/`. File nguồn được chuẩn bị riêng. Sau đó, chạy các script Python trong cùng thư mục để phân chủ đề và tách nghĩa. Lần đầu cần mạng để tải model phân chủ đề.

**Windows**

```powershell
python -m venv .venv
./.venv/Scripts/python.exe -m pip install psycopg2-binary python-dotenv sentence-transformers wordfreq
./.venv/Scripts/python.exe src/scripts/classify_topics.py
./.venv/Scripts/python.exe src/scripts/split_senses.py --batch 15000
```

**Linux/macOS**

```bash
python3 -m venv .venv
./.venv/bin/python -m pip install psycopg2-binary python-dotenv sentence-transformers wordfreq
./.venv/bin/python src/scripts/classify_topics.py
./.venv/bin/python src/scripts/split_senses.py --batch 15000
```

Để sinh thêm đề theo chủ đề, cấu hình `GROQ_API_KEY` rồi chạy `npm run gen:exams` trong `backend/`.

### 5. Địa chỉ và kết nối

| Dịch vụ | Kết nối local |
| --- | --- |
| Web | <http://localhost:5173> |
| Quản trị | <http://localhost:5173/admin/login> |
| Backend | <http://localhost:5000> |
| PostgreSQL | `localhost:5432`, DB `els_db`, user `postgres`, password `3821` |
| Redis | `localhost:6379`, DB `0`, không xác thực, tắt TLS |
| Kafka | `localhost:9092,localhost:9093,localhost:9094`, `PLAINTEXT` |
| Kafka UI | <http://localhost:8085> |
| MongoDB | `mongodb://127.0.0.1:27018/anhlingo_logs` |

Trong client Redis, chọn `db0` để xem key. Trong Kafka UI, mở **Topics → Messages** để xem thông điệp hoặc **Consumer Groups** để xem lag. Trong MongoDB, collection `api_requests` chứa dữ liệu của mục **Nhật ký API**.

## Android

Mở `mobile/` trong Android Studio với SDK 36.1 và Gradle JDK đi kèm. Dùng emulator hoặc thiết bị Android API 26 trở lên.

1. Chạy backend, Docker và worker theo phần Web và backend. Dùng chung dữ liệu PostgreSQL đã nạp.
2. Cấu hình `BASE_URL` trong `mobile/app/build.gradle.kts`. Emulator dùng `http://10.0.2.2:5000/api/v1/`. Điện thoại thật dùng IP LAN của máy chạy backend, cùng mạng với điện thoại.
3. Gradle Sync, chọn cấu hình `app` và thiết bị rồi bấm **Run**.

### Mở máy ảo từ terminal

Dùng một AVD đã tạo và chạy các lệnh sau với đường dẫn SDK trên máy. Lấy tên AVD từ kết quả `-list-avds` để thay cho `Pixel_7` nếu cần.

Linux

```bash
"$HOME/Android/Sdk/emulator/emulator" -list-avds
"$HOME/Android/Sdk/emulator/emulator" -avd Pixel_7
```

Windows PowerShell

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -list-avds
& "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -avd Pixel_7
```

Các lệnh trên chỉ mở máy ảo. Để cài bản debug của Anhlingo, đợi máy ảo khởi động rồi chạy `sh ./gradlew installDebug` trên Linux hoặc `.\gradlew.bat installDebug` trên Windows từ thư mục `mobile/`. Sau đó mở Anhlingo trên máy ảo.

Để build APK trong `mobile/`, chạy `./gradlew.bat assembleDebug` trên Windows hoặc `sh ./gradlew assembleDebug` trên Linux/macOS. APK nằm ở `mobile/app/build/outputs/apk/debug/app-debug.apk`.

## Nâng cấp database đã có

Chạy các file chưa áp dụng trong [dbchangelog/migrations](../dbchangelog/migrations/) theo thứ tự tên file. Nếu thiếu `event_outbox`, áp dụng [migration tạo bảng](../dbchangelog/migrations/20261213_160000_event_outbox.sql) rồi khởi động lại backend và Kafka worker cùng phiên bản. `schema.sql` dành cho database trống.
