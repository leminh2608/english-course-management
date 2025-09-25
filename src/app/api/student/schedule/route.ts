import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';
import { verifyToken } from '@/lib/auth';

interface StudentScheduleItem {
  id: number;
  course_id: number;
  course_name: string;
  course_level: string;
  teacher_name: string;
  teacher_email: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  room_name: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  enrollment_date: string;
  attendance_count?: number;
  total_sessions?: number;
  attendance_rate?: number;
}

interface AttendanceRecord {
  id: number;
  schedule_id: number;
  date: string;
  present: boolean;
  note?: string;
}

/**
 * API endpoint để học viên xem lịch học cá nhân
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
    if (!payload || payload.role !== 'student') {
      return NextResponse.json(
        { error: 'Chỉ học viên mới có quyền truy cập' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const view = searchParams.get('view') || 'upcoming'; // upcoming, completed, all
    const start_date = searchParams.get('start_date');
    const end_date = searchParams.get('end_date');

    const student_id = payload.userId;

    // Lấy lịch học của học viên từ các khóa học đã đăng ký
    let query = `
      SELECT 
        s.id,
        s.course_id,
        c.name as course_name,
        c.level as course_level,
        c.description as course_description,
        u.full_name as teacher_name,
        u.email as teacher_email,
        u.phone as teacher_phone,
        s.day_of_week,
        s.start_time,
        s.end_time,
        r.name as room_name,
        r.location as room_location,
        s.status,
        e.enrollment_date,
        e.status as enrollment_status,
        COUNT(a.id) as attendance_count,
        COUNT(CASE WHEN a.present = 1 THEN 1 END) as present_count
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      JOIN schedules s ON c.id = s.course_id
      JOIN users u ON c.teacher_id = u.id
      LEFT JOIN rooms r ON s.room_id = r.id
      LEFT JOIN attendance a ON s.id = a.schedule_id AND a.student_id = e.student_id
      WHERE e.student_id = ? AND e.status = 'active'
    `;

    const params = [student_id];

    // Filter theo view type
    if (view === 'upcoming') {
      query += ' AND s.status = ?';
      params.push('scheduled');
    } else if (view === 'completed') {
      query += ' AND s.status = ?';
      params.push('completed');
    }

    // Filter theo date range (nếu có)
    if (start_date && end_date) {
      // Note: Cần logic phức tạp hơn để handle recurring schedules
      query += ' AND s.created_at BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    query += ' GROUP BY s.id, e.id ORDER BY s.day_of_week, s.start_time';

    const schedules = await executeQuery(query, params);

    // Tính toán attendance rate cho mỗi schedule
    const schedulesWithStats: StudentScheduleItem[] = schedules.map((schedule: any) => ({
      ...schedule,
      attendance_rate: schedule.attendance_count > 0 
        ? Math.round((schedule.present_count / schedule.attendance_count) * 100)
        : 0,
      total_sessions: schedule.attendance_count,
    }));

    // Lấy thống kê tổng quan
    const statsQuery = `
      SELECT 
        COUNT(DISTINCT c.id) as total_courses,
        COUNT(DISTINCT s.id) as total_schedules,
        SUM(CASE WHEN s.status = 'scheduled' THEN 1 ELSE 0 END) as upcoming_classes,
        SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) as completed_classes,
        AVG(CASE WHEN a.present IS NOT NULL THEN a.present ELSE 0 END) * 100 as overall_attendance_rate
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      JOIN schedules s ON c.id = s.course_id
      LEFT JOIN attendance a ON s.id = a.schedule_id AND a.student_id = e.student_id
      WHERE e.student_id = ? AND e.status = 'active'
    `;

    const stats = await executeQuery(statsQuery, [student_id]);

    // Lấy lịch học sắp tới (7 ngày tới)
    const upcomingQuery = `
      SELECT 
        s.*,
        c.name as course_name,
        u.full_name as teacher_name,
        r.name as room_name
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      JOIN schedules s ON c.id = s.course_id
      JOIN users u ON c.teacher_id = u.id
      LEFT JOIN rooms r ON s.room_id = r.id
      WHERE e.student_id = ? 
        AND e.status = 'active'
        AND s.status = 'scheduled'
      ORDER BY s.day_of_week, s.start_time
      LIMIT 5
    `;

    const upcomingClasses = await executeQuery(upcomingQuery, [student_id]);

    return NextResponse.json({
      schedules: schedulesWithStats,
      statistics: stats[0] || {
        total_courses: 0,
        total_schedules: 0,
        upcoming_classes: 0,
        completed_classes: 0,
        overall_attendance_rate: 0,
      },
      upcoming_classes: upcomingClasses,
      view,
      filters: {
        start_date,
        end_date,
      },
    });

  } catch (error) {
    console.error('Get student schedule error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống khi lấy lịch học' },
      { status: 500 }
    );
  }
}

/**
 * API endpoint để học viên xem chi tiết attendance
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
    if (!payload || payload.role !== 'student') {
      return NextResponse.json(
        { error: 'Chỉ học viên mới có quyền truy cập' },
        { status: 403 }
      );
    }

    const { action, schedule_id, course_id } = await request.json();
    const student_id = payload.userId;

    if (action === 'get_attendance') {
      // Lấy chi tiết attendance cho một schedule
      if (!schedule_id) {
        return NextResponse.json(
          { error: 'Thiếu schedule_id' },
          { status: 400 }
        );
      }

      // Kiểm tra quyền truy cập schedule
      const accessQuery = `
        SELECT s.id
        FROM schedules s
        JOIN courses c ON s.course_id = c.id
        JOIN enrollments e ON c.id = e.course_id
        WHERE s.id = ? AND e.student_id = ? AND e.status = 'active'
      `;

      const accessResult = await executeQuery(accessQuery, [schedule_id, student_id]);

      if (accessResult.length === 0) {
        return NextResponse.json(
          { error: 'Không có quyền truy cập lịch học này' },
          { status: 403 }
        );
      }

      // Lấy attendance records
      const attendanceQuery = `
        SELECT 
          a.*,
          s.day_of_week,
          s.start_time,
          s.end_time,
          c.name as course_name
        FROM attendance a
        JOIN schedules s ON a.schedule_id = s.id
        JOIN courses c ON s.course_id = c.id
        WHERE a.schedule_id = ? AND a.student_id = ?
        ORDER BY a.date DESC
      `;

      const attendanceRecords = await executeQuery(attendanceQuery, [schedule_id, student_id]);

      return NextResponse.json({
        attendance_records: attendanceRecords,
        schedule_id,
      });

    } else if (action === 'get_course_attendance') {
      // Lấy tổng quan attendance cho một khóa học
      if (!course_id) {
        return NextResponse.json(
          { error: 'Thiếu course_id' },
          { status: 400 }
        );
      }

      // Kiểm tra quyền truy cập course
      const accessQuery = `
        SELECT c.id
        FROM courses c
        JOIN enrollments e ON c.id = e.course_id
        WHERE c.id = ? AND e.student_id = ? AND e.status = 'active'
      `;

      const accessResult = await executeQuery(accessQuery, [course_id, student_id]);

      if (accessResult.length === 0) {
        return NextResponse.json(
          { error: 'Không có quyền truy cập khóa học này' },
          { status: 403 }
        );
      }

      // Lấy attendance summary cho course
      const summaryQuery = `
        SELECT 
          s.id as schedule_id,
          s.day_of_week,
          s.start_time,
          s.end_time,
          COUNT(a.id) as total_sessions,
          SUM(CASE WHEN a.present = 1 THEN 1 ELSE 0 END) as present_sessions,
          AVG(CASE WHEN a.present IS NOT NULL THEN a.present ELSE 0 END) * 100 as attendance_rate
        FROM schedules s
        LEFT JOIN attendance a ON s.id = a.schedule_id AND a.student_id = ?
        WHERE s.course_id = ?
        GROUP BY s.id
        ORDER BY s.day_of_week, s.start_time
      `;

      const attendanceSummary = await executeQuery(summaryQuery, [student_id, course_id]);

      // Lấy recent attendance records
      const recentQuery = `
        SELECT 
          a.*,
          s.day_of_week,
          s.start_time,
          s.end_time
        FROM attendance a
        JOIN schedules s ON a.schedule_id = s.id
        WHERE s.course_id = ? AND a.student_id = ?
        ORDER BY a.date DESC
        LIMIT 10
      `;

      const recentAttendance = await executeQuery(recentQuery, [course_id, student_id]);

      return NextResponse.json({
        attendance_summary: attendanceSummary,
        recent_attendance: recentAttendance,
        course_id,
      });

    } else {
      return NextResponse.json(
        { error: 'Action không hợp lệ' },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('Student schedule action error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống' },
      { status: 500 }
    );
  }
}

/**
 * API endpoint để học viên nhận notifications về thay đổi lịch học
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
    if (!payload || payload.role !== 'student') {
      return NextResponse.json(
        { error: 'Chỉ học viên mới có quyền truy cập' },
        { status: 403 }
      );
    }

    const { action, notification_id } = await request.json();
    const student_id = payload.userId;

    if (action === 'mark_notification_read') {
      // Mark notification as read
      if (!notification_id) {
        return NextResponse.json(
          { error: 'Thiếu notification_id' },
          { status: 400 }
        );
      }

      // Update notification status
      const updateQuery = `
        UPDATE notifications 
        SET read_at = NOW(), updated_at = NOW()
        WHERE id = ? AND user_id = ? AND read_at IS NULL
      `;

      const result = await executeQuery(updateQuery, [notification_id, student_id]);

      if (result.affectedRows === 0) {
        return NextResponse.json(
          { error: 'Notification không tồn tại hoặc đã được đọc' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        message: 'Đã đánh dấu notification là đã đọc',
      });

    } else if (action === 'get_notifications') {
      // Lấy danh sách notifications
      const notificationsQuery = `
        SELECT 
          n.*,
          s.day_of_week,
          s.start_time,
          s.end_time,
          c.name as course_name
        FROM notifications n
        LEFT JOIN schedules s ON n.schedule_id = s.id
        LEFT JOIN courses c ON s.course_id = c.id
        WHERE n.user_id = ? AND n.type IN ('schedule_change', 'class_cancelled', 'class_rescheduled')
        ORDER BY n.created_at DESC
        LIMIT 20
      `;

      const notifications = await executeQuery(notificationsQuery, [student_id]);

      return NextResponse.json({
        notifications,
        unread_count: notifications.filter((n: any) => !n.read_at).length,
      });

    } else {
      return NextResponse.json(
        { error: 'Action không hợp lệ' },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('Student notification error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống' },
      { status: 500 }
    );
  }
}
