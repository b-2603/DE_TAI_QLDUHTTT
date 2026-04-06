# LMS React + Node.js + MongoDB

Hướng dẫn chạy dự án nhanh gọn (client tự bật server khi chạy dev).

## 1. Yêu cầu hệ thống
- Node.js (kèm npm)
- MongoDB Atlas (khuyến nghị) hoặc MongoDB Local
- (Tùy chọn) MySQL Server nếu cần migrate dữ liệu cũ

## 2. Cấu trúc thư mục
- `client/`: React (Vite)
- `server/`: Node.js (Express) + MongoDB

## 3. Thiết lập cơ sở dữ liệu (MongoDB)

### Bước 1: Lấy connection string MongoDB
1. Tạo cluster MongoDB Atlas (hoặc dùng local)
2. Lấy URI kết nối (ví dụ: `mongodb+srv://...`)

## 4. Cấu hình backend

### Bước 2: Tạo và chỉnh file môi trường
1. Mở `server/.env`
2. Cập nhật thông tin kết nối MongoDB:
```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db>?retryWrites=true&w=majority
```

Nếu dự án đã có sẵn file `.env`, chỉ cần cập nhật `MONGODB_URI`.

## 5. Cài đặt dependencies

### Bước 3: Cài packages cho server và client
```bash
cd server
npm install
cd ../client
npm install
```

## 6. Migrate dữ liệu từ MySQL (giữ nguyên dữ liệu cũ)

### Bước 4: Chuyển dữ liệu MySQL → MongoDB
```bash
cd server
npm run migrate:mongodb
```

Lưu ý: Script dùng `DB_HOST/DB_USER/DB_PASSWORD/DB_NAME` trong `server/.env` để đọc MySQL.

## 7. Seed dữ liệu mẫu (tùy chọn)

### Bước 5: Nạp dữ liệu ban đầu
```bash
cd server
npm run seed
```

Nếu chạy seed bị lỗi kết nối, kiểm tra lại `MONGODB_URI`.

## 8. Chạy ứng dụng (chỉ 1 lệnh)

### Bước 6: Chạy frontend + backend cùng lúc
Chạy trong thư mục `client/`:
```bash
cd client
npm run dev
```

Lệnh này sẽ:
- Dọn port 5173 (nếu có)
- Tự chạy backend từ `server/`
- Chạy Vite frontend

Mở `http://localhost:5173/login` để đăng nhập.

### Lưu ý về PowerShell
Nếu PowerShell báo lỗi chặn `npm.ps1`, làm 1 trong 2 cách:
- Dùng `cmd`:
```bat
cd client
npm run dev
```
- Hoặc gỡ chặn PowerShell (Run as Administrator):
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

## 9. Tài khoản mẫu
- `student@gmail.com` / `123456`
- `instructor@gmail.com` / `123456`
- `training@gmail.com` / `123456`
- `admin@gmail.com` / `123456`

## 10. Lỗi thường gặp
- Không đăng nhập được: kiểm tra MongoDB đang chạy (hoặc Atlas URI đúng).
- “Failed to fetch”: backend chưa chạy hoặc lỗi kết nối MongoDB; xem log server trong terminal.
- Lỗi font tiếng Việt: hard reload (Ctrl+F5) và xóa cache trình duyệt.
