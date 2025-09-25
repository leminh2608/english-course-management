import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';
import { verifyToken } from '@/lib/auth';

interface ScheduleItem {
  id: number;
  course_id: number;
  course_name: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  room: string;
  status: string;
  students_count: number;
  students: StudentInfo[];
}

interface StudentInfo {
  id: number;
  full_name: string;
  email: string;
  phone: string;
}

interface TimeSlot {
  day: string;
  start_time: string;
  end_time: string;
  available: boolean;
  conflict_reason?: string;
}

/**
 * API endpoint để lấy lịch dạy của giáo viên
 */
export async function GET(request: NextRequest) {
  try {
    // Xác thực token
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Không có quyền truy cập' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Token không hợp lệ' },
        { status: 401 }
      );
    }

    // Chỉ giáo viên và admin mới có thể truy cập
    if (payload.role !== 'teacher' && payload.role !== 'admin') {
      return NextResponse.json(
        { error: 'Không có quyền truy cập' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const week = searchParams.get('week'); // YYYY-MM-DD format for start of week
    const month = searchParams.get('month'); // YYYY-MM format
    
    const teacher_id = payload.role === 'admin' ? 
      searchParams.get('teacher_id') || payload.userId : 
      payload.userId;

    // Lấy lịch dạy cơ bản
    const scheduleQuery = `
      SELECT 
        s.*,
        c.name as course_name,
        c.level as course_level,
        r.name as room_name,
        COUNT(e.id) as students_count
      FROM schedules s
      JOIN courses c ON s.course_id = c.id
      LEFT JOIN rooms r ON s.room_id = r.id
      LEFT JOIN enrollments e ON c.id = e.course_id AND e.status = 'active'
      WHERE c.teacher_id = ?
      GROUP BY s.id
      ORDER BY 
        FIELD(s.day_of_week, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'),
        s.start_time
    `;

    const schedules = await executeQuery(scheduleQuery, [teacher_id]);

    // Lấy danh sách học viên cho từng lịch học
    const schedulesWithStudents: ScheduleItem[] = [];

    for (const schedule of schedules) {
      const studentsQuery = `
        SELECT 
          u.id,
          u.full_name,
          u.email,
          u.phone
        FROM enrollments e
        JOIN users u ON e.student_id = u.id
        WHERE e.course_id = ? AND e.status = 'active'
        ORDER BY u.full_name
      `;

      const students = await executeQuery(studentsQuery, [schedule.course_id]).catch(() => []);

      schedulesWithStudents.push({
        ...schedule,
        room: schedule.room_name || 'Chưa xác định',
        students,
      });
    }

    // Tạo calendar view theo tuần hoặc tháng
    let calendarView = null;
    if (week || month) {
      calendarView = generateCalendarView(schedulesWithStudents, week, month);
    }

    return NextResponse.json({
      schedules: schedulesWithStudents,
      calendar: calendarView,
      teacher_id: parseInt(teacher_id),
    });

  } catch (error) {
    console.error('Get teacher schedule error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống khi lấy lịch dạy' },
      { status: 500 }
    );
  }
}

/**
 * API endpoint để tạo lịch học mới hoặc cập nhật lịch học
 */
export async function POST(request: NextRequest) {
  try {
    // Xác thực token
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Không có quyền truy cập' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Token không hợp lệ' },
        { status: 401 }
      );
    }

    // Chỉ admin và giáo viên mới có thể tạo/cập nhật lịch
    if (payload.role !== 'teacher' && payload.role !== 'admin') {
      return NextResponse.json(
        { error: 'Không có quyền truy cập' },
        { status: 403 }
      );
    }

    const {
      course_id,
      day_of_week,
      start_time,
      end_time,
      room_id,
      auto_schedule = false,
    } = await request.json();

    // Validation
    if (!course_id || !day_of_week || !start_time || !end_time) {
      return NextResponse.json(
        { error: 'Thiếu thông tin bắt buộc' },
        { status: 400 }
      );
    }

    // Kiểm tra quyền sở hữu khóa học (nếu là giáo viên)
    if (payload.role === 'teacher') {
      const ownershipQuery = `
        SELECT id FROM courses WHERE id = ? AND teacher_id = ?
      `;
      const ownershipResult = await executeQuery(ownershipQuery, [course_id, payload.userId]);
      
      if (ownershipResult.length === 0) {
        return NextResponse.json(
          { error: 'Không có quyền tạo lịch cho khóa học này' },
          { status: 403 }
        );
      }
    }

    // Kiểm tra xung đột lịch học
    const conflictCheck = await checkScheduleConflicts(
      course_id, day_of_week, start_time, end_time, room_id
    );

    if (conflictCheck.hasConflict) {
      if (auto_schedule) {
        // Tự động tìm slot khác
        const alternativeSlot = await findAlternativeTimeSlot(
          course_id, day_of_week, start_time, end_time
        );
        
        if (alternativeSlot) {
          return NextResponse.json({
            message: 'Tìm thấy thời gian thay thế',
            alternative: alternativeSlot,
            original_conflict: conflictCheck.conflicts,
          });
        } else {
          return NextResponse.json(
            { 
              error: 'Không tìm thấy thời gian phù hợp',
              conflicts: conflictCheck.conflicts,
            },
            { status: 409 }
          );
        }
      } else {
        return NextResponse.json(
          { 
            error: 'Xung đột lịch học',
            conflicts: conflictCheck.conflicts,
          },
          { status: 409 }
        );
      }
    }

    // Tạo lịch học mới
    const insertQuery = `
      INSERT INTO schedules (
        course_id, name, day_of_week, start_time, end_time, 
        room_id, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'scheduled', NOW(), NOW())
    `;

    const scheduleName = `${day_of_week} ${start_time}-${end_time}`;
    const result = await executeQuery(insertQuery, [
      course_id, scheduleName, day_of_week, start_time, end_time, room_id
    ]);

    return NextResponse.json({
      message: 'Tạo lịch học thành công',
      schedule_id: result.insertId,
    });

  } catch (error) {
    console.error('Create schedule error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống khi tạo lịch học' },
      { status: 500 }
    );
  }
}

/**
 * API endpoint để cập nhật trạng thái lịch học
 */
export async function PUT(request: NextRequest) {
  try {
    // Xác thực token
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Không có quyền truy cập' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Token không hợp lệ' },
        { status: 401 }
      );
    }

    const { schedule_id, status, reason } = await request.json();

    if (!schedule_id || !status) {
      return NextResponse.json(
        { error: 'Thiếu thông tin bắt buộc' },
        { status: 400 }
      );
    }

    // Kiểm tra quyền cập nhật
    let whereClause = 'WHERE s.id = ?';
    let params = [status, schedule_id];

    if (payload.role === 'teacher') {
      whereClause += ' AND c.teacher_id = ?';
      params.push(payload.userId);
    }

    const updateQuery = `
      UPDATE schedules s
      JOIN courses c ON s.course_id = c.id
      SET s.status = ?, s.updated_at = NOW()
      ${whereClause}
    `;

    const result = await executeQuery(updateQuery, params);

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: 'Không tìm thấy lịch học hoặc không có quyền cập nhật' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'Cập nhật trạng thái lịch học thành công',
    });

  } catch (error) {
    console.error('Update schedule error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống khi cập nhật lịch học' },
      { status: 500 }
    );
  }
}

/**
 * Kiểm tra xung đột lịch học
 */
async function checkScheduleConflicts(
  course_id: number,
  day_of_week: string,
  start_time: string,
  end_time: string,
  room_id?: number
) {
  const conflicts = [];

  // Kiểm tra xung đột giáo viên
  const teacherConflictQuery = `
    SELECT s.*, c.name as course_name
    FROM schedules s
    JOIN courses c ON s.course_id = c.id
    JOIN courses c2 ON c2.id = ?
    WHERE c.teacher_id = c2.teacher_id
      AND s.day_of_week = ?
      AND s.status = 'scheduled'
      AND (
        (s.start_time <= ? AND s.end_time > ?) OR
        (s.start_time < ? AND s.end_time >= ?) OR
        (s.start_time >= ? AND s.end_time <= ?)
      )
  `;

  const teacherConflicts = await executeQuery(teacherConflictQuery, [
    course_id, day_of_week, start_time, start_time, end_time, end_time, start_time, end_time
  ]).catch(() => []);

  if (teacherConflicts.length > 0) {
    conflicts.push({
      type: 'teacher',
      message: 'Giáo viên đã có lịch dạy trong thời gian này',
      details: teacherConflicts,
    });
  }

  // Kiểm tra xung đột phòng học (nếu có)
  if (room_id) {
    const roomConflictQuery = `
      SELECT s.*, c.name as course_name
      FROM schedules s
      JOIN courses c ON s.course_id = c.id
      WHERE s.room_id = ?
        AND s.day_of_week = ?
        AND s.status = 'scheduled'
        AND (
          (s.start_time <= ? AND s.end_time > ?) OR
          (s.start_time < ? AND s.end_time >= ?) OR
          (s.start_time >= ? AND s.end_time <= ?)
        )
    `;

    const roomConflicts = await executeQuery(roomConflictQuery, [
      room_id, day_of_week, start_time, start_time, end_time, end_time, start_time, end_time
    ]).catch(() => []);

    if (roomConflicts.length > 0) {
      conflicts.push({
        type: 'room',
        message: 'Phòng học đã được sử dụng trong thời gian này',
        details: roomConflicts,
      });
    }
  }

  return {
    hasConflict: conflicts.length > 0,
    conflicts,
  };
}

/**
 * Tìm thời gian thay thế
 */
async function findAlternativeTimeSlot(
  course_id: number,
  preferred_day: string,
  preferred_start: string,
  preferred_end: string
) {
  // Mock implementation - trong thực tế sẽ có thuật toán phức tạp hơn
  const alternatives = [
    { day_of_week: preferred_day, start_time: '08:00', end_time: '10:00' },
    { day_of_week: preferred_day, start_time: '10:00', end_time: '12:00' },
    { day_of_week: preferred_day, start_time: '14:00', end_time: '16:00' },
    { day_of_week: preferred_day, start_time: '16:00', end_time: '18:00' },
  ];

  for (const alt of alternatives) {
    const conflictCheck = await checkScheduleConflicts(
      course_id, alt.day_of_week, alt.start_time, alt.end_time
    );
    
    if (!conflictCheck.hasConflict) {
      return alt;
    }
  }

  return null;
}

/**
 * Tạo calendar view
 */
function generateCalendarView(schedules: ScheduleItem[], week?: string, month?: string) {
  // Mock implementation - tạo cấu trúc calendar
  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const calendar: any = {};

  daysOfWeek.forEach(day => {
    calendar[day] = schedules.filter(s => s.day_of_week === day);
  });

  return calendar;
}
