# Cài đặt và chạy Anhlingo

Hướng dẫn cho máy mới, database trống trên **Windows, Linux và macOS**. Chạy từng lệnh và đợi hoàn tất; nếu có lỗi thì dừng để xử lý trước khi sang bước tiếp theo.

- Windows: dùng PowerShell.
- Linux: dùng Terminal (Bash).
- macOS: dùng Terminal (Zsh hoặc Bash).
- Các khối `shell` dùng chung cho cả ba hệ điều hành. Lệnh khác nhau được ghi riêng theo hệ điều hành.

## 1. Chuẩn bị

Cài sẵn:

- Git.
- Node.js 22.12 trở lên, kèm npm.
- Docker và Docker Compose: Windows/macOS dùng Docker Desktop; Linux dùng Docker Engine kèm Compose plugin hoặc Docker Desktop. Bật Docker trước khi chạy lệnh.
- Python 3.11 hoặc 3.12 bản 64-bit. Windows chọn thêm Python vào PATH khi cài; Linux/macOS kiểm tra `python3 --version` và dùng đúng bản đã cài. Nếu cài bằng tên phiên bản, dùng `python3.12` hoặc `python3.11` ở lệnh tạo môi trường.
- Android Studio nếu cần chạy ứng dụng mobile.

Clone dự án trong terminal của hệ điều hành đang dùng:

```shell
git clone https://github.com/vylote/Multi-platform-English-learning-system.git
cd Multi-platform-English-learning-system
```

Nếu đã có code thì dùng thư mục hiện tại, không cần clone lại.

## 2. Tạo cấu hình và cài thư viện

Trong trình soạn thảo, tạo hai file tại đúng đường dẫn tính từ thư mục gốc dự án:

- `backend/.env`: sao chép toàn bộ nội dung từ `backend/.env.example`.
- `frontend/.env`: sao chép toàn bộ nội dung từ `frontend/.env.example`.

Nếu đã có `.env`, chỉ cập nhật các giá trị cần thiết, không ghi đè toàn bộ file.

Sau đó cài thư viện, dùng chung Windows, Linux và macOS:

```shell
cd backend
npm ci
cd ../frontend
npm ci
cd ..
```

Mở `backend/.env`. Cấu hình mẫu đã khớp với `docker-compose.yml`:

```dotenv
PORT=5000
FRONTEND_URL=http://localhost:5173
DATABASE_URL=postgresql://postgres:3821@localhost:5432/els_db
REDIS_URL=redis://localhost:6379
```

Giữ các biến còn lại từ file mẫu. Thay `JWT_SECRET` bằng chuỗi bí mật của riêng bạn. `GROQ_API_KEY` có thể để trống nếu chưa dùng AI qua API.

`frontend/.env`:

```dotenv
VITE_API_URL=/api/v1
API_PROXY_TARGET=http://localhost:5000
```

Khi phát triển, frontend gọi `/api` qua Vite proxy tới backend, không cần gọi trực tiếp cổng 5000 từ trình duyệt.

Khi triển khai, mặc định vẫn dùng `/api/v1`: cấu hình reverse proxy trên máy chủ chuyển đường dẫn này tới backend. Vite proxy chỉ phục vụ development, không có trong thư mục `dist`. Nếu backend khác tên miền, đặt `VITE_API_URL=https://api.ten-mien-cua-ban/api/v1` trong môi trường build và cấu hình CORS/cookie tương ứng ở backend. Sau khi đổi biến phải build lại. Build từ chối địa chỉ API localhost/loopback.

`API_PROXY_TARGET` chỉ dùng cho Vite development server; không đặt bí mật vào biến có tiền tố `VITE_` vì các biến đó có thể được đưa vào mã trình duyệt. Không commit file `.env`.


## 3. Khởi động PostgreSQL và Redis

Tại thư mục gốc:

```shell
docker compose up
```

Giữ terminal này mở, đợi PostgreSQL và Redis sẵn sàng rồi tiếp tục bằng terminal khác. Docker tạo database `els_db`; bước sau tạo các bảng bên trong. Nếu muốn chạy nền để dùng tiếp terminal, thêm `-d`.

## 4. Nạp SQL bằng client database

Mở client PostgreSQL bạn đang dùng, ví dụ DBeaver, pgAdmin hoặc DataGrip. Tạo kết nối:

- Host: `localhost`.
- Port: `5432`.
- Database: `els_db`.
- Username: `postgres`.
- Password: `3821`.

Đây là thông tin mặc định trong `docker-compose.yml`. Nếu đã đổi cấu hình thì dùng giá trị tương ứng.

Mở SQL Editor của kết nối `els_db`. Với mỗi file bên dưới, mở file trong dự án, sao chép **toàn bộ nội dung**, dán vào SQL Editor và chạy **toàn bộ script** theo đúng thứ tự:

1. `backend/src/docs/schema.sql` — tạo các bảng.
2. `backend/src/docs/seed_permissions.sql` — nạp vai trò và quyền.
3. `backend/src/docs/migrate_dict_senses.sql` — tạo bảng nghĩa từ điển và các chỉ mục, bao gồm chỉ mục tra tiếng Việt không dấu. Nếu đã có dữ liệu từ bản cũ, chạy lại file này trước khi dùng code mới; các lệnh có `IF NOT EXISTS`.

Đợi từng script chạy thành công rồi mới chạy file tiếp theo. Nếu client tắt tự động commit, commit sau mỗi script. Refresh danh sách bảng sau khi hoàn tất.

Không nạp thêm `seed_topics.sql`, `seed_admin.sql`, `seed_category_difficulty.sql` hoặc `seed_topic_goal.sql` khi làm theo các script ở bước 5.

## 5. Chạy script nạp dữ liệu cơ bản

Từ thư mục gốc, vào backend:

```shell
cd backend
```

Chạy lần lượt:

```shell
npm run init:settings
npm run seed:topics
npm run seed:policy
npm run seed:admin
npm run seed:placement
npm run import:dict
```

Thứ tự tương ứng: cấu hình hệ thống → 36 chủ đề và độ khó → chính sách học → tài khoản quản trị → đề đầu vào → từ điển.

File từ điển được đọc từ `backend/src/data/stardict_en_vi.txt`, đã có trong dự án.

Tài khoản do script tạo hiện là `admin` / `admin123`. Đây là tài khoản seed dùng local; script seed đi thẳng vào database nên mật khẩu này chưa theo chính sách mật khẩu đăng ký mới. Chạy lại `seed:admin` sẽ đặt lại mật khẩu tài khoản đó.

## 6. Cài Python và xử lý từ điển

Các lệnh bên dưới vẫn chạy tại `backend`. Không cần kích hoạt môi trường bằng `Activate.ps1`.

### 6.1. Tạo môi trường và cài thư viện

**Windows — PowerShell:**

```powershell
python -m venv .venv
./.venv/Scripts/python.exe -m pip install --upgrade pip
./.venv/Scripts/python.exe -m pip install psycopg2-binary python-dotenv sentence-transformers wordfreq
```

**Linux/macOS — Terminal:**

```bash
python3 -m venv .venv
./.venv/bin/python -m pip install --upgrade pip
./.venv/bin/python -m pip install psycopg2-binary python-dotenv sentence-transformers wordfreq
```

Nếu máy chỉ có Python Launcher, thay lệnh đầu bằng `py -3.12 -m venv .venv` khi đã cài Python 3.12.

Đợi cài thành công rồi mới chạy script. `sentence-transformers` cài thêm `torch`; lần đầu chạy còn cần mạng để tải model.

### 6.2. Phân loại từ vào chủ đề

**Windows:**

```powershell
./.venv/Scripts/python.exe src/scripts/classify_topics.py
```

**Linux/macOS:**

```bash
./.venv/bin/python src/scripts/classify_topics.py
```

Script ghi chủ đề vào `words.topic_id`, được các luồng bài học và sinh đề từ database sử dụng. Đây là phân loại tự động, có thể cần rà soát chất lượng nhãn sau khi chạy.

### 6.3. Tách từng nghĩa của từ

**Windows:**

```powershell
./.venv/Scripts/python.exe src/scripts/split_senses.py --batch 15000
```

**Linux/macOS:**

```bash
./.venv/bin/python src/scripts/split_senses.py --batch 15000
```

Script đọc từ điển và nạp từng nghĩa vào `dict_senses`. `--batch 15000` là kích thước mỗi lô, không phải giới hạn tổng số nghĩa.

### 6.4. Tạo embedding cho từng nghĩa

**Windows:**

```powershell
./.venv/Scripts/python.exe src/scripts/build_sense_embeddings.py
```

**Linux/macOS:**

```bash
./.venv/bin/python src/scripts/build_sense_embeddings.py
```

Script lưu embedding và gán chủ đề theo nghĩa vào `dict_senses`. Nhãn ở bảng này riêng với `words.topic_id` của bước 6.2. Xử lý toàn bộ từ điển có thể lâu; đợi lệnh hoàn tất.

## 7. Tạo đề thi theo chủ đề

Tại `backend`, sau khi đã nạp từ điển và phân loại chủ đề:

```shell
npm run gen:exams
```

Nếu có `GROQ_API_KEY`, script gọi AI để sinh đề. Nếu để trống, script sinh từ các từ đã có chủ đề trong database. Không có đủ từ cho chủ đề thì đề tương ứng có thể không tạo được.

Không dùng `npm run seed:all` thay cho hướng dẫn này: lệnh đó không tạo schema, không nạp quyền hoặc từ điển và không chạy các bước Python.

## 8. Chạy ứng dụng

Mỗi tiến trình chạy trong một terminal riêng.

### Backend

Tại thư mục gốc:

```shell
cd backend
npm run dev
```

Backend: `http://localhost:5000`.

### Frontend

Mở terminal mới tại thư mục gốc:

```shell
cd frontend
npm run dev
```

Mở `http://localhost:5173`. Trang quản trị: `http://localhost:5173/admin/login`.

### Kafka và worker

Để xử lý các tác vụ nền như phản hồi AI và sự kiện học tập, khởi động Kafka tại thư mục gốc:

```shell
docker compose -f docker-compose.kafka.yml up -d
```

Mở terminal riêng tại thư mục gốc:

```shell
cd backend
npm run kafka:worker
```

Đợi Kafka sẵn sàng; nếu worker chưa kết nối được thì chạy lại sau khi các broker khởi động xong. Giữ terminal worker chạy cùng backend; chỉ bật Kafka container là chưa đủ để có phản hồi bài thi. Phản hồi AI qua API cần cấu hình `GROQ_API_KEY` trong `backend/.env`; thiếu key hoặc gọi AI thất bại sẽ dùng nhận xét theo quy tắc. Với bài đã nộp nhưng chưa có nhận xét, mở lại kết quả hoặc nhấn “Thử lại” để hệ thống gửi lại tác vụ còn thiếu.

### Mobile, nếu cần

Mở thư mục `mobile` bằng Android Studio, cài SDK được yêu cầu rồi Gradle Sync và Run trên emulator. Bản debug gọi backend qua `http://10.0.2.2:5000/api/v1/`, vì vậy backend phải đang chạy trên máy host.

Nếu dùng điện thoại thật, sửa `BASE_URL` trong `mobile/app/build.gradle.kts` thành IP LAN của máy chạy backend; điện thoại và máy tính phải cùng mạng.

### Dừng ứng dụng và Docker

Nhấn `Ctrl + C` trong từng terminal đang chạy frontend, backend và Kafka worker. Lệnh này dùng chung cho Windows, Linux và macOS.

Sau đó, tại thư mục gốc dự án, dừng các container:

```shell
docker compose -f docker-compose.kafka.yml stop
docker compose stop
```

Nếu chưa khởi động Kafka thì bỏ qua lệnh đầu. `stop` giữ lại container và dữ liệu để dùng tiếp.

Lần chạy sau, bật lại các dịch vụ rồi mở các terminal ứng dụng như trên:

```shell
docker compose up
```

Nếu dùng Kafka, mở terminal khác tại thư mục gốc:

```shell
docker compose -f docker-compose.kafka.yml up -d
```

Không cần chạy lại seed hoặc sinh đề mỗi lần mở dự án.

## 9. Kết nối Redis và Kafka để xem dữ liệu

### Redis

Sau khi PostgreSQL/Redis đã được bật ở bước 3, mở client Redis bạn đang dùng và thêm kết nối:

- Tên kết nối: `Anhlingo Redis` (tùy đặt).
- Host: `localhost`.
- Port: `6379`.
- Database: `0` hoặc `db0`.
- Username/password: để trống theo cấu hình Docker hiện tại.
- TLS/SSL: tắt cho kết nối local này.

Sau khi kết nối, chọn `db0`, refresh danh sách key và bấm vào key để xem giá trị. Với giá trị JSON, chọn chế độ JSON của client để đọc dễ hơn.

Một số key trong hệ thống:

- `session:<userId>:<sessionId>`: phiên đăng nhập, xuất hiện sau khi đăng nhập thành công. Tiền tố lấy từ `SESSION_KEY_PREFIX` trong `backend/.env`.
- `system:settings:all`: cache cấu hình hệ thống, được tạo khi backend đọc cấu hình.

Nếu chưa thấy key, thực hiện thao tác tương ứng trên web rồi refresh. Key có thời hạn nên có thể tự biến mất. Redis không chứa các bảng PostgreSQL như `users`, `words` hoặc `exams`.

### Kafka UI

Sau khi đã bật Kafka như bước 8, mở trình duyệt tại:

```text
http://localhost:8085
```

Compose đã cấu hình sẵn cluster `anhlingo-cluster`; không cần nhập kết nối lại trong giao diện.

Để xem dữ liệu:

1. Chọn cluster `anhlingo-cluster`.
2. Mở **Topics** và chọn topic cần xem.
3. Mở **Messages**, chọn đọc từ đầu (**Beginning/Earliest**) để xem message còn lưu, hoặc **Latest** để theo dõi message mới; bắt đầu đọc bằng nút của giao diện.
4. Mở message để xem nội dung JSON. Mở **Consumer Groups** để xem worker đang đọc tới đâu và số message còn chờ (lag).

Các topic của dự án:

- `exam.submissions`: sự kiện nộp bài thi.
- `learning.activity.completed`: sự kiện hoàn thành hoạt động học.
- `vocab.learning.events`: sự kiện học và ôn từ vựng.

Chạy `npm run kafka:worker` tại `backend` để worker tạo các topic cần thiết. Sau đó thao tác nộp bài/học/ôn từ trên web để phát sinh message. Kafka mới khởi tạo có thể chưa có dữ liệu để xem.

### Kết nối Kafka bằng client ngoài Docker

Nếu dùng client Kafka trên máy thay vì Kafka UI có sẵn, tạo kết nối với:

- Bootstrap servers: `localhost:9092,localhost:9093,localhost:9094`.
- Security protocol: `PLAINTEXT`.
- SASL và TLS: tắt theo cấu hình local hiện tại.

Kafka UI chạy bên trong Docker nên dùng địa chỉ nội bộ `kafka-1:19092,kafka-2:19092,kafka-3:19092`, đã khai báo trong `docker-compose.kafka.yml`. Không dùng các địa chỉ nội bộ đó cho client trên máy host.

## 10. Lưu ý về terminal và môi trường Python

- Git Bash trên Windows dùng đường dẫn `./.venv/Scripts/python.exe` như Windows.
- WSL dùng các lệnh Linux, bao gồm `./.venv/bin/python`. Nếu dùng Docker Desktop, bật tích hợp WSL cho distro đang chạy.
- Không dùng chung `.venv` giữa Windows, WSL/Linux và macOS. Tạo lại môi trường và cài thư viện trên từng hệ điều hành.
- Không cần chạy `Activate.ps1` hoặc `source .venv/bin/activate` vì hướng dẫn gọi trực tiếp Python trong `.venv`.
