import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';
import { verifyToken } from '@/lib/auth';

export const runtime = 'nodejs';

interface ScheduleItem {
  id: number;
  course_name: string;
  teacher_name?: string;
  student_name?: string;
  schedule_date: string;
  start_time: string;
  end_time: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  room_name?: string;
  day_of_week: string;
}

export async function GET(request: NextRequest) {
  try {
    // Lấy token từ cookie
    const token = request.cookies.get('token')?.value;

    if (!token) {
      return NextResponse.json(
        { error: 'Không có quyền truy cập. Vui lòng đăng nhập.' },
        { status: 401 }
      );
    }

    // Xác thực token
    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Token không hợp lệ. Vui lòng đăng nhập lại.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const view = searchParams.get('view') || 'all';

    let schedules: ScheduleItem[] = [];
    let statistics = {};

    // Lấy dữ liệu dựa trên role
    if (payload.role === 'admin') {
      const result = await getAdminSchedules(view);
      schedules = result.schedules;
      statistics = result.statistics;
    } else if (payload.role === 'teacher') {
      const result = await getTeacherSchedules(payload.userId, view);
      schedules = result.schedules;
      statistics = result.statistics;
    } else if (payload.role === 'student') {
      const result = await getStudentSchedules(payload.userId, view);
      schedules = result.schedules;
      statistics = result.statistics;
    } else {
      return NextResponse.json(
        { error: 'Role không hợp lệ' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      schedules,
      statistics,
      user_role: payload.role,
      view,
      message: 'Lấy dữ liệu lịch học thành công',
    });

  } catch (error) {
    console.error('Get schedules error:', error);

    // Fallback to mock data khi có lỗi
    const mockSchedules: ScheduleItem[] = [
      {
        id: 1,
        course_name: 'English for Beginners',
        teacher_name: 'Nguyễn Văn Giáo',
        schedule_date: new Date().toISOString().split('T')[0],
        start_time: '19:00',
        end_time: '20:30',
        status: 'scheduled',
        notes: 'Lớp học cơ bản cho người mới bắt đầu',
        room_name: 'A101',
        day_of_week: 'Monday',
      },
      {
        id: 2,
        course_name: 'Business English',
        teacher_name: 'Trần Thị Lan',
        schedule_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
        start_time: '18:30',
        end_time: '20:00',
        status: 'scheduled',
        notes: 'Tiếng Anh thương mại cho doanh nhân',
        room_name: 'B205',
        day_of_week: 'Wednesday',
      },
      {
        id: 3,
        course_name: 'IELTS Preparation',
        teacher_name: 'Lê Văn Minh',
        schedule_date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
        start_time: '17:00',
        end_time: '18:30',
        status: 'completed',
        notes: 'Luyện thi IELTS chuyên sâu',
        room_name: 'C301',
        day_of_week: 'Friday',
      },
    ];

    return NextResponse.json({
      schedules: mockSchedules,
      statistics: {
        total: mockSchedules.length,
        scheduled: mockSchedules.filter(s => s.status === 'scheduled').length,
        completed: mockSchedules.filter(s => s.status === 'completed').length,
        cancelled: mockSchedules.filter(s => s.status === 'cancelled').length,
      },
      user_role: 'guest',
      view: 'all',
      message: 'Sử dụng dữ liệu mẫu do lỗi hệ thống',
      error: 'Lỗi kết nối cơ sở dữ liệu. Hiển thị dữ liệu mẫu.',
    });
  }
}

/**
 * Lấy lịch học cho Admin (tất cả lịch học)
 */
async function getAdminSchedules(view: string) {
  try {
    let query = `
      SELECT
        s.id,
        c.name as course_name,
        u.full_name as teacher_name,
        s.day_of_week,
        s.start_time,
        s.end_time,
        s.status,
        r.name as room_name,
        s.created_at,
        COUNT(e.id) as enrolled_students
      FROM schedules s
      JOIN courses c ON s.course_id = c.id
      JOIN users u ON c.teacher_id = u.id
      LEFT JOIN rooms r ON s.room_id = r.id
      LEFT JOIN enrollments e ON c.id = e.course_id AND e.status = 'active'
    `;

    const params: any[] = [];

    // Filter theo view
    if (view === 'upcoming') {
      query += ' WHERE s.status = ?';
      params.push('scheduled');
    } else if (view === 'completed') {
      query += ' WHERE s.status = ?';
      params.push('completed');
    }

    query += ' GROUP BY s.id ORDER BY s.day_of_week, s.start_time';

    const schedules = await executeQuery(query, params);

    // Convert to ScheduleItem format
    const formattedSchedules: ScheduleItem[] = schedules.map((schedule: any) => ({
      id: schedule.id,
      course_name: schedule.course_name,
      teacher_name: schedule.teacher_name,
      schedule_date: getNextDateForDay(schedule.day_of_week),
      start_time: schedule.start_time,
      end_time: schedule.end_time,
      status: schedule.status,
      notes: `${schedule.enrolled_students} học viên đã đăng ký`,
      room_name: schedule.room_name,
      day_of_week: schedule.day_of_week,
    }));

    // Statistics
    const statsQuery = `
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) as scheduled,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
      FROM schedules
    `;

    const stats = await executeQuery(statsQuery, []);

    return {
      schedules: formattedSchedules,
      statistics: stats[0] || { total: 0, scheduled: 0, completed: 0, cancelled: 0 },
    };

  } catch (error) {
    console.error('Error getting admin schedules:', error);
    throw error;
  }
}

/**
 * Lấy lịch học cho Teacher (chỉ lịch dạy của mình)
 */
async function getTeacherSchedules(teacherId: number, view: string) {
  try {
    let query = `
      SELECT
        s.id,
        c.name as course_name,
        s.day_of_week,
        s.start_time,
        s.end_time,
        s.status,
        r.name as room_name,
        COUNT(e.id) as enrolled_students
      FROM schedules s
      JOIN courses c ON s.course_id = c.id
      LEFT JOIN rooms r ON s.room_id = r.id
      LEFT JOIN enrollments e ON c.id = e.course_id AND e.status = 'active'
      WHERE c.teacher_id = ?
    `;

    const params = [teacherId];

    // Filter theo view
    if (view === 'upcoming') {
      query += ' AND s.status = ?';
      params.push('scheduled');
    } else if (view === 'completed') {
      query += ' AND s.status = ?';
      params.push('completed');
    }

    query += ' GROUP BY s.id ORDER BY s.day_of_week, s.start_time';

    const schedules = await executeQuery(query, params);

    // Convert to ScheduleItem format
    const formattedSchedules: ScheduleItem[] = schedules.map((schedule: any) => ({
      id: schedule.id,
      course_name: schedule.course_name,
      schedule_date: getNextDateForDay(schedule.day_of_week),
      start_time: schedule.start_time,
      end_time: schedule.end_time,
      status: schedule.status,
      notes: `${schedule.enrolled_students} học viên`,
      room_name: schedule.room_name,
      day_of_week: schedule.day_of_week,
    }));

    // Statistics
    const statsQuery = `
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN s.status = 'scheduled' THEN 1 ELSE 0 END) as scheduled,
        SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN s.status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
      FROM schedules s
      JOIN courses c ON s.course_id = c.id
      WHERE c.teacher_id = ?
    `;

    const stats = await executeQuery(statsQuery, [teacherId]);

    return {
      schedules: formattedSchedules,
      statistics: stats[0] || { total: 0, scheduled: 0, completed: 0, cancelled: 0 },
    };

  } catch (error) {
    console.error('Error getting teacher schedules:', error);
    throw error;
  }
}

/**
 * Lấy lịch học cho Student (chỉ lịch học của các khóa đã đăng ký)
 */
async function getStudentSchedules(studentId: number, view: string) {
  try {
    let query = `
      SELECT
        s.id,
        c.name as course_name,
        u.full_name as teacher_name,
        s.day_of_week,
        s.start_time,
        s.end_time,
        s.status,
        r.name as room_name
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      JOIN schedules s ON c.id = s.course_id
      JOIN users u ON c.teacher_id = u.id
      LEFT JOIN rooms r ON s.room_id = r.id
      WHERE e.student_id = ? AND e.status = 'active'
    `;

    const params = [studentId];

    // Filter theo view
    if (view === 'upcoming') {
      query += ' AND s.status = ?';
      params.push('scheduled');
    } else if (view === 'completed') {
      query += ' AND s.status = ?';
      params.push('completed');
    }

    query += ' ORDER BY s.day_of_week, s.start_time';

    const schedules = await executeQuery(query, params);

    // Convert to ScheduleItem format
    const formattedSchedules: ScheduleItem[] = schedules.map((schedule: any) => ({
      id: schedule.id,
      course_name: schedule.course_name,
      teacher_name: schedule.teacher_name,
      schedule_date: getNextDateForDay(schedule.day_of_week),
      start_time: schedule.start_time,
      end_time: schedule.end_time,
      status: schedule.status,
      notes: `Giáo viên: ${schedule.teacher_name}`,
      room_name: schedule.room_name,
      day_of_week: schedule.day_of_week,
    }));

    // Statistics
    const statsQuery = `
      SELECT
        COUNT(DISTINCT c.id) as total_courses,
        COUNT(*) as total,
        SUM(CASE WHEN s.status = 'scheduled' THEN 1 ELSE 0 END) as scheduled,
        SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN s.status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      JOIN schedules s ON c.id = s.course_id
      WHERE e.student_id = ? AND e.status = 'active'
    `;

    const stats = await executeQuery(statsQuery, [studentId]);

    return {
      schedules: formattedSchedules,
      statistics: stats[0] || { total: 0, scheduled: 0, completed: 0, cancelled: 0 },
    };

  } catch (error) {
    console.error('Error getting student schedules:', error);
    throw error;
  }
}

/**
 * Helper function để tính ngày tiếp theo cho day of week
 */
function getNextDateForDay(dayOfWeek: string): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = new Date();
  const targetDay = days.indexOf(dayOfWeek);

  if (targetDay === -1) {
    return today.toISOString().split('T')[0];
  }

  const todayDay = today.getDay();
  let daysUntilTarget = targetDay - todayDay;

  if (daysUntilTarget <= 0) {
    daysUntilTarget += 7;
  }

  const targetDate = new Date(today);
  targetDate.setDate(today.getDate() + daysUntilTarget);

  return targetDate.toISOString().split('T')[0];
}

export async function POST(request: NextRequest) {
  return NextResponse.json(
    { error: 'Tính năng tạo lịch học mới đang được phát triển' },
    { status: 501 }
  );
}
