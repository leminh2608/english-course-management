import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';
import { verifyToken } from '@/lib/auth';

export const runtime = 'nodejs';

/**
 * API endpoint để setup database schema - chỉ admin mới có quyền
 * Tạo bảng rooms và cập nhật bảng schedules với các cột mới
 */
export async function POST(request: NextRequest) {
  try {
    // Xác thực token
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Không có quyền truy cập. Vui lòng đăng nhập.' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json(
        { error: 'Chỉ admin mới có quyền setup database' },
        { status: 403 }
      );
    }

    const results = [];

    // 1. Tạo bảng rooms nếu chưa tồn tại
    try {
      await executeQuery(`
        CREATE TABLE IF NOT EXISTS rooms (
          id INT PRIMARY KEY AUTO_INCREMENT,
          name VARCHAR(100) NOT NULL UNIQUE,
          location VARCHAR(255),
          capacity INT DEFAULT 30,
          equipment TEXT,
          status ENUM('active', 'maintenance', 'inactive') DEFAULT 'active',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);
      results.push('✅ Tạo bảng rooms thành công');
    } catch (error) {
      results.push(`⚠️ Bảng rooms: ${error}`);
    }

    // 2. Thêm cột teacher_id vào bảng courses nếu chưa tồn tại
    try {
      const teacherIdColumnExists = await executeQuery(`
        SELECT COUNT(*) as count
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = 'english_course_management'
        AND TABLE_NAME = 'courses'
        AND COLUMN_NAME = 'teacher_id'
      `);

      if (teacherIdColumnExists[0].count === 0) {
        await executeQuery(`ALTER TABLE courses ADD COLUMN teacher_id INT AFTER max_students`);
        results.push('✅ Thêm cột teacher_id vào courses thành công');
      } else {
        results.push('ℹ️ Cột teacher_id đã tồn tại trong courses');
      }
    } catch (error) {
      results.push(`⚠️ Cột teacher_id courses: ${error}`);
    }

    // 3. Thêm các cột mới vào bảng schedules
    try {
      // Kiểm tra xem cột name đã tồn tại chưa
      const nameColumnExists = await executeQuery(`
        SELECT COUNT(*) as count
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = 'english_course_management'
        AND TABLE_NAME = 'schedules'
        AND COLUMN_NAME = 'name'
      `);

      if (nameColumnExists[0].count === 0) {
        await executeQuery(`ALTER TABLE schedules ADD COLUMN name VARCHAR(255) AFTER student_id`);
        results.push('✅ Thêm cột name vào schedules thành công');
      } else {
        results.push('ℹ️ Cột name đã tồn tại trong schedules');
      }
    } catch (error) {
      results.push(`⚠️ Cột name: ${error}`);
    }

    try {
      // Kiểm tra xem cột day_of_week đã tồn tại chưa
      const dayColumnExists = await executeQuery(`
        SELECT COUNT(*) as count
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = 'english_course_management'
        AND TABLE_NAME = 'schedules'
        AND COLUMN_NAME = 'day_of_week'
      `);

      if (dayColumnExists[0].count === 0) {
        await executeQuery(`
          ALTER TABLE schedules
          ADD COLUMN day_of_week ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')
          AFTER name
        `);
        results.push('✅ Thêm cột day_of_week vào schedules thành công');
      } else {
        results.push('ℹ️ Cột day_of_week đã tồn tại trong schedules');
      }
    } catch (error) {
      results.push(`⚠️ Cột day_of_week: ${error}`);
    }

    try {
      // Kiểm tra xem cột room_id đã tồn tại chưa
      const roomColumnExists = await executeQuery(`
        SELECT COUNT(*) as count
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = 'english_course_management'
        AND TABLE_NAME = 'schedules'
        AND COLUMN_NAME = 'room_id'
      `);

      if (roomColumnExists[0].count === 0) {
        await executeQuery(`ALTER TABLE schedules ADD COLUMN room_id INT AFTER end_time`);
        results.push('✅ Thêm cột room_id vào schedules thành công');
      } else {
        results.push('ℹ️ Cột room_id đã tồn tại trong schedules');
      }
    } catch (error) {
      results.push(`⚠️ Cột room_id: ${error}`);
    }

    // 4. Thêm foreign key constraints
    try {
      await executeQuery(`
        ALTER TABLE schedules
        ADD CONSTRAINT fk_schedules_room
        FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE SET NULL
      `);
      results.push('✅ Thêm foreign key constraint schedules-rooms thành công');
    } catch (error) {
      if (error.toString().includes('Duplicate key name')) {
        results.push('ℹ️ Foreign key constraint schedules-rooms đã tồn tại');
      } else {
        results.push(`⚠️ Foreign key constraint schedules-rooms: ${error}`);
      }
    }

    try {
      await executeQuery(`
        ALTER TABLE courses
        ADD CONSTRAINT fk_courses_teacher
        FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL
      `);
      results.push('✅ Thêm foreign key constraint courses-users thành công');
    } catch (error) {
      if (error.toString().includes('Duplicate key name')) {
        results.push('ℹ️ Foreign key constraint courses-users đã tồn tại');
      } else {
        results.push(`⚠️ Foreign key constraint courses-users: ${error}`);
      }
    }

    // 5. Thêm dữ liệu mẫu cho rooms
    try {
      const roomsData = [
        ['A101', 'Tầng 1, Tòa A', 25, 'Máy chiếu, Bảng thông minh, Hệ thống âm thanh', 'active'],
        ['A102', 'Tầng 1, Tòa A', 20, 'Máy chiếu, Bảng trắng', 'active'],
        ['B205', 'Tầng 2, Tòa B', 30, 'Máy chiếu, Bảng thông minh, Hệ thống âm thanh, Máy lạnh', 'active'],
        ['B206', 'Tầng 2, Tòa B', 25, 'Máy chiếu, Bảng trắng, Máy lạnh', 'active'],
        ['C301', 'Tầng 3, Tòa C', 15, 'Máy chiếu, Bảng thông minh, Hệ thống âm thanh cao cấp', 'active'],
        ['C302', 'Tầng 3, Tòa C', 20, 'Máy chiếu, Bảng trắng, Máy lạnh', 'active'],
        ['D401', 'Tầng 4, Tòa D', 35, 'Máy chiếu, Bảng thông minh, Hệ thống âm thanh, Máy lạnh, Micro không dây', 'active'],
        ['LAB01', 'Tầng 1, Tòa Lab', 20, 'Máy tính, Tai nghe, Phần mềm học tiếng Anh', 'active']
      ];

      for (const room of roomsData) {
        try {
          await executeQuery(`
            INSERT IGNORE INTO rooms (name, location, capacity, equipment, status)
            VALUES (?, ?, ?, ?, ?)
          `, room);
        } catch (error) {
          // Ignore duplicate entries
        }
      }
      results.push('✅ Thêm dữ liệu mẫu cho rooms thành công');
    } catch (error) {
      results.push(`⚠️ Dữ liệu rooms: ${error}`);
    }

    // 6. Cập nhật courses với teacher_id
    try {
      await executeQuery(`
        UPDATE courses SET teacher_id = CASE
          WHEN id % 3 = 1 THEN 2  -- teacher1@example.com
          WHEN id % 3 = 2 THEN 3  -- teacher2@example.com
          WHEN id % 3 = 0 THEN 2  -- teacher1@example.com
        END
        WHERE teacher_id IS NULL
      `);
      results.push('✅ Cập nhật teacher_id cho courses thành công');
    } catch (error) {
      results.push(`⚠️ Cập nhật teacher_id courses: ${error}`);
    }

    // 7. Cập nhật dữ liệu schedules hiện tại
    try {
      await executeQuery(`
        UPDATE schedules SET
          name = CONCAT(
            (SELECT name FROM courses WHERE courses.id = schedules.course_id),
            ' - ',
            CASE
              WHEN DAYOFWEEK(schedule_date) = 1 THEN 'Sunday'
              WHEN DAYOFWEEK(schedule_date) = 2 THEN 'Monday'
              WHEN DAYOFWEEK(schedule_date) = 3 THEN 'Tuesday'
              WHEN DAYOFWEEK(schedule_date) = 4 THEN 'Wednesday'
              WHEN DAYOFWEEK(schedule_date) = 5 THEN 'Thursday'
              WHEN DAYOFWEEK(schedule_date) = 6 THEN 'Friday'
              WHEN DAYOFWEEK(schedule_date) = 7 THEN 'Saturday'
            END,
            ' ',
            TIME_FORMAT(start_time, '%H:%i'),
            '-',
            TIME_FORMAT(end_time, '%H:%i')
          ),
          day_of_week = CASE
            WHEN DAYOFWEEK(schedule_date) = 1 THEN 'Sunday'
            WHEN DAYOFWEEK(schedule_date) = 2 THEN 'Monday'
            WHEN DAYOFWEEK(schedule_date) = 3 THEN 'Tuesday'
            WHEN DAYOFWEEK(schedule_date) = 4 THEN 'Wednesday'
            WHEN DAYOFWEEK(schedule_date) = 5 THEN 'Thursday'
            WHEN DAYOFWEEK(schedule_date) = 6 THEN 'Friday'
            WHEN DAYOFWEEK(schedule_date) = 7 THEN 'Saturday'
          END,
          room_id = CASE
            WHEN id % 8 = 1 THEN 1
            WHEN id % 8 = 2 THEN 2
            WHEN id % 8 = 3 THEN 3
            WHEN id % 8 = 4 THEN 4
            WHEN id % 8 = 5 THEN 5
            WHEN id % 8 = 6 THEN 6
            WHEN id % 8 = 7 THEN 7
            WHEN id % 8 = 0 THEN 8
          END
        WHERE (name IS NULL OR day_of_week IS NULL OR room_id IS NULL) AND schedule_date IS NOT NULL
      `);
      results.push('✅ Cập nhật dữ liệu schedules hiện tại thành công');
    } catch (error) {
      results.push(`⚠️ Cập nhật schedules: ${error}`);
    }

    // 8. Thêm indexes
    try {
      const indexes = [
        'CREATE INDEX IF NOT EXISTS idx_schedules_day_time ON schedules(day_of_week, start_time)',
        'CREATE INDEX IF NOT EXISTS idx_schedules_room ON schedules(room_id)',
        'CREATE INDEX IF NOT EXISTS idx_schedules_course ON schedules(course_id)',
        'CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status)',
        'CREATE INDEX IF NOT EXISTS idx_courses_teacher ON courses(teacher_id)'
      ];

      for (const indexQuery of indexes) {
        try {
          await executeQuery(indexQuery);
        } catch (error) {
          // Ignore if index already exists
        }
      }
      results.push('✅ Tạo indexes thành công');
    } catch (error) {
      results.push(`⚠️ Indexes: ${error}`);
    }

    // 9. Lấy thống kê cuối cùng
    const roomCount = await executeQuery('SELECT COUNT(*) as count FROM rooms');
    const scheduleCount = await executeQuery('SELECT COUNT(*) as count FROM schedules');
    const schedulesWithRooms = await executeQuery('SELECT COUNT(*) as count FROM schedules WHERE room_id IS NOT NULL');

    return NextResponse.json({
      message: 'Database setup hoàn thành',
      results,
      statistics: {
        total_rooms: roomCount[0].count,
        total_schedules: scheduleCount[0].count,
        schedules_with_rooms: schedulesWithRooms[0].count,
      },
    });

  } catch (error) {
    console.error('Database setup error:', error);
    return NextResponse.json(
      { error: 'Lỗi khi setup database', details: error.toString() },
      { status: 500 }
    );
  }
}
