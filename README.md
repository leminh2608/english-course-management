# Hệ thống Quản lý Khóa học Tiếng Anh

Hệ thống quản lý khóa học tiếng Anh được xây dựng với Next.js 15, MySQL và TypeScript. Hệ thống hỗ trợ 3 vai trò: Admin, Giáo viên và Học viên với các chức năng quản lý khóa học, xếp lịch thông minh và đánh giá giáo viên.

## Tính năng chính

### 🔐 Hệ thống xác thực
- Đăng ký/đăng nhập với 3 vai trò: Admin, Giáo viên, Học viên
- JWT authentication với middleware bảo mật
- Phân quyền truy cập theo vai trò

### 📚 Quản lý khóa học
- Hiển thị danh sách khóa học với thông tin chi tiết
- Đăng ký khóa học cho học viên
- Quản lý đăng ký và theo dõi số lượng học viên

### 📅 Hệ thống xếp lịch thông minh
- Xếp lịch học cho học viên và lịch dạy cho giáo viên
- Kiểm tra lịch trùng tự động
- Quản lý lịch nghỉ của giáo viên
- Tự động phân công giáo viên thay thế khi có xung đột

### 📊 Hiển thị lịch
- Calendar component với chế độ xem tháng/tuần/ngày
- Hiển thị lịch theo vai trò (giáo viên/học viên)
- Thông tin chi tiết buổi học

### ⭐ Hệ thống đánh giá giáo viên
- Học viên đánh giá giáo viên sau khi hoàn thành buổi học
- Hiển thị rating trung bình và xếp hạng giáo viên
- Hệ thống comment và feedback

## Công nghệ sử dụng

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: MySQL với mysql2
- **Authentication**: JWT, bcryptjs
- **UI Components**: Tái sử dụng 100% với Tailwind CSS

## Cài đặt và chạy dự án

### 1. Cài đặt dependencies
```bash
npm install
```

### 2. Cấu hình database
Tạo database MySQL và import script từ file `sql.md`:

```sql
-- Tạo database
CREATE DATABASE IF NOT EXISTS english_course_management;
USE english_course_management;

-- Import các bảng và dữ liệu mẫu từ sql.md
```

### 3. Cấu hình environment variables
Tạo file `.env.local` với nội dung:

```env
# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=english_course_management

# JWT Secret Key
JWT_SECRET=your-super-secret-jwt-key

# Next.js Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Chạy development server
```bash
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000) để xem ứng dụng.

## Tài khoản demo

### Admin
- Email: `admin@example.com`
- Password: `password123`

### Giáo viên
- Email: `teacher1@example.com`
- Password: `password123`

### Học viên
- Email: `student1@example.com`
- Password: `password123`

## Cấu trúc dự án

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API Routes
│   │   ├── auth/          # Authentication APIs
│   │   ├── courses/       # Course management APIs
│   │   ├── schedules/     # Schedule management APIs
│   │   └── ratings/       # Rating system APIs
│   ├── auth/              # Authentication pages
│   ├── admin/             # Admin dashboard
│   ├── courses/           # Course listing
│   ├── schedule/          # Calendar view
│   └── ratings/           # Teacher rating system
├── components/            # Reusable components
│   ├── ui/               # UI components (Button, Input, Card, etc.)
│   └── layout/           # Layout components (Navigation, Layout)
├── lib/                  # Utility functions
│   ├── auth.ts           # Authentication utilities
│   └── database.ts       # Database connection
└── middleware.ts         # Next.js middleware for auth
```

## Components tái sử dụng

Hệ thống được xây dựng với các UI components tái sử dụng:

- **Button**: Nhiều variant và size
- **Input**: Hỗ trợ icon, validation, textarea
- **Card**: Layout component linh hoạt
- **Modal**: Dialog với animation
- **Table**: Bảng dữ liệu với sorting
- **Calendar**: Hiển thị lịch với events
- **StarRating**: Component đánh giá sao
- **Layout**: Layout chính với navigation

## API Endpoints

### Authentication
- `POST /api/auth/register` - Đăng ký tài khoản
- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/logout` - Đăng xuất
- `GET /api/auth/me` - Lấy thông tin user

### Courses
- `GET /api/courses` - Lấy danh sách khóa học
- `POST /api/courses/enroll` - Đăng ký khóa học

### Schedules
- `GET /api/schedules` - Lấy lịch học/dạy
- `POST /api/schedules` - Tạo lịch mới (Admin)
- `POST /api/schedules/auto-assign` - Tự động phân công giáo viên thay thế

### Ratings
- `GET /api/ratings` - Lấy đánh giá giáo viên
- `POST /api/ratings` - Tạo đánh giá mới

## Tính năng nổi bật

### 1. Xếp lịch thông minh
- Kiểm tra lịch trùng tự động
- Tự động tìm giáo viên thay thế khi có xung đột
- Quản lý lịch nghỉ của giáo viên

### 2. Components tái sử dụng
- Tất cả UI elements được tái sử dụng
- Thiết kế consistent và maintainable
- TypeScript support đầy đủ

### 3. Responsive Design
- Hoạt động tốt trên mọi thiết bị
- Mobile-first approach
- Tailwind CSS utilities

### 4. Security
- JWT authentication
- Role-based access control
- Input validation và sanitization

## Phát triển tiếp

Các tính năng có thể mở rộng:
- Hệ thống thanh toán online
- Video call integration
- Notification system
- Advanced reporting
- Mobile app với React Native

## Đóng góp

Mọi đóng góp đều được chào đón! Vui lòng tạo issue hoặc pull request.

## License

MIT License
