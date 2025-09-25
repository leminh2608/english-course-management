-- Cơ sở dữ liệu hệ thống quản lý khóa học tiếng Anh
-- Tạo database
CREATE DATABASE IF NOT EXISTS english_course_management;
USE english_course_management;

-- Bảng người dùng
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role ENUM('admin', 'student', 'teacher') NOT NULL,
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Bảng khóa học
CREATE TABLE courses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    level ENUM('beginner', 'intermediate', 'advanced') NOT NULL,
    duration_weeks INT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    max_students INT DEFAULT 20,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Bảng đăng ký khóa học
CREATE TABLE enrollments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    course_id INT NOT NULL,
    enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('active', 'completed', 'cancelled') DEFAULT 'active',
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    UNIQUE KEY unique_enrollment (student_id, course_id)
);

-- Bảng phòng học
CREATE TABLE rooms (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    location VARCHAR(255),
    capacity INT DEFAULT 30,
    equipment TEXT,
    status ENUM('active', 'maintenance', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Bảng lịch học/dạy (cập nhật với room_id và day_of_week)
CREATE TABLE schedules (
    id INT PRIMARY KEY AUTO_INCREMENT,
    course_id INT NOT NULL,
    teacher_id INT,
    student_id INT,
    name VARCHAR(255),
    day_of_week ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday') NOT NULL,
    schedule_date DATE,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    room_id INT,
    status ENUM('scheduled', 'completed', 'cancelled') DEFAULT 'scheduled',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE SET NULL
);

-- Bảng lịch nghỉ của giáo viên
CREATE TABLE teacher_availability (
    id INT PRIMARY KEY AUTO_INCREMENT,
    teacher_id INT NOT NULL,
    unavailable_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    reason VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Bảng đánh giá giáo viên
CREATE TABLE ratings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    teacher_id INT NOT NULL,
    schedule_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (schedule_id) REFERENCES schedules(id) ON DELETE CASCADE,
    UNIQUE KEY unique_rating (student_id, schedule_id)
);

-- Add sample data for users
-- Password for all accounts: password123
INSERT INTO users (email, password, full_name, role, phone) VALUES
('admin@example.com', '$2b$10$eP1zaQO02drgp1e.Gduyd.pwrWJhopFLMha3orbdyZS2Ve5FLOVSq', 'System Administrator', 'admin', '0123456789'),
('teacher1@example.com', '$2b$10$eP1zaQO02drgp1e.Gduyd.pwrWJhopFLMha3orbdyZS2Ve5FLOVSq', 'John Smith', 'teacher', '0987654321'),
('teacher2@example.com', '$2b$10$eP1zaQO02drgp1e.Gduyd.pwrWJhopFLMha3orbdyZS2Ve5FLOVSq', 'Sarah Johnson', 'teacher', '0987654322'),
('student1@example.com', '$2b$10$eP1zaQO02drgp1e.Gduyd.pwrWJhopFLMha3orbdyZS2Ve5FLOVSq', 'Michael Brown', 'student', '0987654323'),
('student2@example.com', '$2b$10$eP1zaQO02drgp1e.Gduyd.pwrWJhopFLMha3orbdyZS2Ve5FLOVSq', 'Emily Davis', 'student', '0987654324');

-- Add sample data for courses
INSERT INTO courses (name, description, level, duration_weeks, price, max_students, status) VALUES
('Basic English A1', 'Basic English course for beginners. Learn vocabulary, grammar and basic communication.', 'beginner', 12, 80, 20, 'active'),
('Conversational English A2', 'Course focused on English communication skills in real-life situations.', 'intermediate', 16, 100, 15, 'active'),
('Business English B1', 'Specialized business English course, suitable for working professionals.', 'advanced', 20, 120, 12, 'active'),
('Basic IELTS Preparation', 'IELTS preparation course, targeting scores of 5.5-6.0.', 'intermediate', 24, 160, 10, 'active');

-- Add sample data for rooms
INSERT INTO rooms (name, location, capacity, equipment, status) VALUES
('A101', 'Floor 1, Building A', 25, 'Projector, Smart Board, Audio System', 'active'),
('A102', 'Floor 1, Building A', 20, 'Projector, Whiteboard', 'active'),
('B205', 'Floor 2, Building B', 30, 'Projector, Smart Board, Audio System, Air Conditioning', 'active'),
('B206', 'Floor 2, Building B', 25, 'Projector, Whiteboard, Air Conditioning', 'active'),
('C301', 'Floor 3, Building C', 15, 'Projector, Smart Board, Premium Audio System', 'active'),
('C302', 'Floor 3, Building C', 20, 'Projector, Whiteboard, Air Conditioning', 'active'),
('D401', 'Floor 4, Building D', 35, 'Projector, Smart Board, Audio System, Air Conditioning, Wireless Microphone', 'active'),
('LAB01', 'Floor 1, Lab Building', 20, 'Computers, Headphones, English Learning Software', 'active');

-- Thêm dữ liệu mẫu cho enrollments
INSERT INTO enrollments (student_id, course_id, status) VALUES
(4, 1, 'active'),
(4, 2, 'active'),
(5, 1, 'active'),
(5, 3, 'active');

-- Thêm dữ liệu mẫu cho schedules
INSERT INTO schedules (course_id, teacher_id, name, day_of_week, schedule_date, start_time, end_time, room_id, status, notes) VALUES
(1, 2, 'Tiếng Anh Cơ Bản A1 - Monday 09:00-10:30', 'Monday', '2024-01-22', '09:00:00', '10:30:00', 1, 'scheduled', 'Lớp học cơ bản cho người mới bắt đầu'),
(1, 2, 'Tiếng Anh Cơ Bản A1 - Monday 10:45-12:15', 'Monday', '2024-01-22', '10:45:00', '12:15:00', 1, 'scheduled', 'Lớp học cơ bản cho người mới bắt đầu'),
(2, 3, 'Tiếng Anh Giao Tiếp A2 - Wednesday 14:00-15:30', 'Wednesday', '2024-01-24', '14:00:00', '15:30:00', 3, 'scheduled', 'Lớp học giao tiếp thực tế'),
(3, 2, 'Tiếng Anh Thương Mại B1 - Tuesday 18:30-20:00', 'Tuesday', '2024-01-23', '18:30:00', '20:00:00', 3, 'scheduled', 'Tiếng Anh thương mại cho doanh nhân'),
(4, 3, 'IELTS Cơ Bản - Friday 17:00-18:30', 'Friday', '2024-01-19', '17:00:00', '18:30:00', 5, 'completed', 'Luyện thi IELTS chuyên sâu'),
(1, 2, 'Tiếng Anh Cơ Bản A1 - Wednesday 19:00-20:30', 'Wednesday', '2024-01-24', '19:00:00', '20:30:00', 2, 'scheduled', 'Lớp học buổi tối'),
(2, 3, 'Tiếng Anh Giao Tiếp A2 - Thursday 16:00-17:30', 'Thursday', '2024-01-25', '16:00:00', '17:30:00', 4, 'scheduled', 'Lớp học giao tiếp nâng cao');

-- Thêm dữ liệu mẫu cho ratings
INSERT INTO ratings (student_id, teacher_id, schedule_id, rating, comment) VALUES
(4, 3, 3, 5, 'Giáo viên dạy rất hay và nhiệt tình!');

-- Tạo các chỉ mục để tối ưu truy vấn
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_enrollments_student ON enrollments(student_id);
CREATE INDEX idx_enrollments_course ON enrollments(course_id);
CREATE INDEX idx_schedules_date ON schedules(schedule_date);
CREATE INDEX idx_schedules_teacher ON schedules(teacher_id);
CREATE INDEX idx_schedules_student ON schedules(student_id);
CREATE INDEX idx_schedules_day_time ON schedules(day_of_week, start_time);
CREATE INDEX idx_schedules_room ON schedules(room_id);
CREATE INDEX idx_schedules_course ON schedules(course_id);
CREATE INDEX idx_rooms_status ON rooms(status);
CREATE INDEX idx_teacher_availability_date ON teacher_availability(teacher_id, unavailable_date);
CREATE INDEX idx_ratings_teacher ON ratings(teacher_id);
