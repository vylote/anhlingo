# Cài đặt và chạy Anhlingo

Hướng dẫn cho máy mới, database trống. Các khối lệnh chính dùng **PowerShell trên Windows**. Chạy từng lệnh và đợi hoàn tất; nếu có lỗi thì dừng để xử lý trước khi sang bước tiếp theo.

## 1. Chuẩn bị

Cài sẵn:

- Git.
- Node.js 22.12 trở lên, kèm npm.
- Docker Desktop và bật Docker trước khi chạy lệnh.
- Python 3.11 hoặc 3.12 bản 64-bit, chọn thêm Python vào PATH khi cài.
- Android Studio nếu cần chạy ứng dụng mobile.

Clone dự án rồi mở PowerShell tại thư mục vừa tải:

```powershell
git clone https://github.com/vylote/Multi-platform-English-learning-system.git
cd Multi-platform-English-learning-system
```

Nếu đã có code thì dùng thư mục hiện tại, không cần clone lại.

## 2. Tạo cấu hình và cài thư viện

Tại thư mục gốc:

```powershell
Copy-Item ./backend/.env.example ./backend/.env
Copy-Item ./frontend/.env.example ./frontend/.env

cd backend
npm ci
cd ../frontend
npm ci
cd ..
```

Chỉ sao chép `.env` khi chưa có, tránh ghi đè cấu hình của bạn.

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

## 3. Khởi động PostgreSQL và Redis

Tại thư mục gốc:

```powershell
docker compose up -d
docker exec my_postgres pg_isready -U postgres -d els_db
```

Đợi PostgreSQL báo `accepting connections` rồi tiếp tục. Docker tạo database `els_db`; bước sau tạo các bảng bên trong.

## 4. Nạp SQL theo thứ tự

Vẫn ở thư mục gốc. Sao chép file vào container rồi thực thi để giữ nguyên tiếng Việt, không phụ thuộc encoding của PowerShell.

### 4.1. Tạo bảng

```powershell
docker cp ./backend/src/docs/schema.sql my_postgres:/tmp/schema.sql
docker exec my_postgres psql -v ON_ERROR_STOP=1 -U postgres -d els_db -f /tmp/schema.sql
```

### 4.2. Nạp vai trò và quyền

```powershell
docker cp ./backend/src/docs/seed_permissions.sql my_postgres:/tmp/seed_permissions.sql
docker exec my_postgres psql -v ON_ERROR_STOP=1 -U postgres -d els_db -f /tmp/seed_permissions.sql
```

### 4.3. Tạo bảng nghĩa từ điển

```powershell
docker cp ./backend/src/docs/migrate_dict_senses.sql my_postgres:/tmp/migrate_dict_senses.sql
docker exec my_postgres psql -v ON_ERROR_STOP=1 -U postgres -d els_db -f /tmp/migrate_dict_senses.sql
```

Không nạp thêm `seed_topics.sql`, `seed_admin.sql`, `seed_category_difficulty.sql` hoặc `seed_topic_goal.sql` khi làm theo các script ở bước 5.

## 5. Chạy script nạp dữ liệu cơ bản

Từ thư mục gốc, vào backend:

```powershell
cd backend
```

Chạy lần lượt:

```powershell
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

```powershell
python -m venv .venv
./.venv/Scripts/python.exe -m pip install --upgrade pip
./.venv/Scripts/python.exe -m pip install psycopg2-binary python-dotenv sentence-transformers wordfreq
```

Nếu máy chỉ có Python Launcher, thay lệnh đầu bằng `py -3.12 -m venv .venv` khi đã cài Python 3.12.

Đợi cài thành công rồi mới chạy script. `sentence-transformers` cài thêm `torch`; lần đầu chạy còn cần mạng để tải model.

### 6.2. Phân loại từ vào chủ đề

```powershell
./.venv/Scripts/python.exe src/scripts/classify_topics.py
```

Script ghi chủ đề vào `words.topic_id`, được các luồng bài học và sinh đề từ database sử dụng. Đây là phân loại tự động, có thể cần rà soát chất lượng nhãn sau khi chạy.

### 6.3. Tách từng nghĩa của từ

```powershell
./.venv/Scripts/python.exe src/scripts/split_senses.py --batch 15000
```

Script đọc từ điển và nạp từng nghĩa vào `dict_senses`. `--batch 15000` là kích thước mỗi lô, không phải giới hạn tổng số nghĩa.

### 6.4. Tạo embedding cho từng nghĩa

```powershell
./.venv/Scripts/python.exe src/scripts/build_sense_embeddings.py
```

Script lưu embedding và gán chủ đề theo nghĩa vào `dict_senses`. Nhãn ở bảng này riêng với `words.topic_id` của bước 6.2. Xử lý toàn bộ từ điển có thể lâu; đợi lệnh hoàn tất.

## 7. Tạo đề thi theo chủ đề

Tại `backend`, sau khi đã nạp từ điển và phân loại chủ đề:

```powershell
npm run gen:exams
```

Nếu có `GROQ_API_KEY`, script gọi AI để sinh đề. Nếu để trống, script sinh từ các từ đã có chủ đề trong database. Không có đủ từ cho chủ đề thì đề tương ứng có thể không tạo được.

Không dùng `npm run seed:all` thay cho hướng dẫn này: lệnh đó không tạo schema, không nạp quyền hoặc từ điển và không chạy các bước Python.

## 8. Chạy ứng dụng

Mỗi tiến trình chạy trong một terminal riêng.

### Backend

Tại thư mục gốc:

```powershell
cd backend
npm run dev
```

Backend: `http://localhost:5000`.

### Frontend

Mở terminal mới tại thư mục gốc:

```powershell
cd frontend
npm run dev
```

Mở `http://localhost:5173`. Trang quản trị: `http://localhost:5173/admin/login`.

### Kafka và worker

Để xử lý các tác vụ nền như phản hồi AI và sự kiện học tập, khởi động Kafka tại thư mục gốc:

```powershell
docker compose -f docker-compose.kafka.yml up -d
```

Mở terminal riêng tại thư mục gốc:

```powershell
cd backend
npm run kafka:worker
```

Đợi Kafka sẵn sàng; nếu worker chưa kết nối được thì chạy lại sau khi các broker khởi động xong. Phản hồi AI qua API cần cấu hình `GROQ_API_KEY` trong `backend/.env`.

### Mobile, nếu cần

Mở thư mục `mobile` bằng Android Studio, cài SDK được yêu cầu rồi Gradle Sync và Run trên emulator. Bản debug gọi backend qua `http://10.0.2.2:5000/api/v1/`, vì vậy backend phải đang chạy trên máy host.

Nếu dùng điện thoại thật, sửa `BASE_URL` trong `mobile/app/build.gradle.kts` thành IP LAN của máy chạy backend; điện thoại và máy tính phải cùng mạng.

## 9. Linux, WSL hoặc Git Bash

Các lệnh Docker, npm và đường dẫn `./backend/...` ở trên dùng được trên Bash. Thay `Copy-Item` bằng `cp`.

Với Linux/WSL, tạo môi trường Python và chạy bằng đường dẫn `bin`:

```bash
cd backend
python3 -m venv .venv
./.venv/bin/python -m pip install --upgrade pip
./.venv/bin/python -m pip install psycopg2-binary python-dotenv sentence-transformers wordfreq
./.venv/bin/python src/scripts/classify_topics.py
./.venv/bin/python src/scripts/split_senses.py --batch 15000
./.venv/bin/python src/scripts/build_sense_embeddings.py
```

Git Bash trên Windows vẫn dùng `./.venv/Scripts/python.exe`. Không dùng chung `.venv` giữa Windows và WSL/Linux.

## 10. Lỗi thường gặp khi cài

- **`py: command not found`**: dùng `python` trên Windows hoặc `python3` trên Linux/WSL. Cài Python nếu cả hai đều không có.
- **`WinError 32` khi pip cài thư viện**: đóng Python, pip và notebook đang dùng `.venv`, rồi chạy lại lệnh cài. Nếu vẫn bị khóa file, khởi động lại Windows rồi cài lại trước khi chạy script.
- **`No module named psycopg2` hoặc `torch`**: cài dependency chưa thành công hoặc đang dùng sai Python. Dùng đúng Python bên trong `.venv` như bước 6.
- **Linux báo thiếu `venv`**: cài gói `python3-venv` của hệ điều hành rồi tạo lại môi trường.
- **Thiếu bảng hoặc vai trò ADMIN**: kiểm tra đã chạy đủ bước 4 trước bước 5.
- **Cổng 5432, 6379 hoặc 5000 đang được dùng**: dừng dịch vụ đang chiếm cổng hoặc sửa cấu hình tương ứng trong Docker và `.env`.
- **Không đăng nhập được vì lỗi mạng**: kiểm tra backend đang chạy, `API_PROXY_TARGET` đúng địa chỉ và khởi động lại Vite sau khi sửa `.env`.

Lần chạy sau chỉ cần bật Docker và các terminal ở bước 8. Không chạy lại toàn bộ seed hoặc sinh đề mỗi lần mở dự án.
