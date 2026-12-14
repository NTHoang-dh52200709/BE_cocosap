# Backend Dừa Sáp — Node.js + MySQL

Thư mục backend độc lập, ngang hàng với frontend. API tài khoản được kế thừa từ PR #1, dùng Express, mysql2, bcrypt và cookie HttpOnly. Mật khẩu được băm; truy vấn dữ liệu người dùng dùng tham số SQL.

## Chạy trên Windows

Cài Node.js 22 trở lên và MySQL 8, khởi động dịch vụ MySQL. Trong PowerShell tại thư mục dự án:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Sửa `.env`: điền `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` theo MySQL của bạn. MySQL local mặc định dùng cổng 3306 và `DB_SSL=false`; chỉ để mật khẩu trống nếu tài khoản MySQL thực sự không có mật khẩu. `DB_NAME` mặc định là `dua_sap`.

```powershell
npm run db:setup
npm run dev
```

`db:setup` tạo database và bảng nếu chưa có, không xóa dữ liệu. Tài khoản dùng bước này cần quyền tạo database và bảng. Có thể nhập `database.sql` bằng MySQL Workbench thay thế (file SQL dùng tên mặc định `dua_sap`).

Kiểm tra kết nối database và API:

```powershell
Invoke-RestMethod http://localhost:3000/api/health
```

Kết quả thành công: `status: ok`. Dùng `npm start` để chạy không theo dõi thay đổi; `npm run check` để kiểm tra cú pháp.

## API

| Phương thức | Đường dẫn | Nội dung JSON |
| --- | --- | --- |
| GET | /api/health | Kiểm tra API và MySQL |
| POST | /api/register | fullName, email, password |
| POST | /api/login | email, password, remember (boolean tùy chọn) |
| GET | /api/me | Thông tin người dùng theo cookie phiên |
| POST | /api/logout | Thu hồi phiên và xóa cookie |

Mật khẩu đăng ký cần ít nhất 8 ký tự và tối đa 72 byte UTF-8. Email phải duy nhất. Đăng ký xong cần đăng nhập. Phiên ghi nhớ tồn tại tối đa 30 ngày; phiên thường tối đa 12 giờ trên máy chủ.

## Kết nối frontend

Frontend hiện có mặc định gọi API cùng hostname ở cổng 3000. Chạy `npm run dev` trong thư mục `frontend` ở terminal khác và mở http://localhost:5173. Khi đổi địa chỉ API, đặt `VITE_API_URL` trong `frontend/.env.local` rồi khởi động lại Vite. Đặt `FRONTEND_ORIGIN` trong backend theo địa chỉ frontend chính xác.

Không commit `.env`. Khi triển khai thực tế, dùng HTTPS và tài khoản MySQL riêng chỉ có quyền cần thiết. Nếu frontend và backend khác site, cấu hình `COOKIE_SAME_SITE=none` và HTTPS.

Thư mục `frontend/backend` từ PR vẫn được giữ nguyên. Để dùng bản này, chỉ khởi động backend tại thư mục này, tránh chạy hai API cùng cổng 3000. Thư mục này nằm ngoài repository Git hiện tại của frontend; cần đưa vào repository phù hợp nếu muốn chia sẻ qua Git.
