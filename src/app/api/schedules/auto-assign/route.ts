import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';
import { verifyToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // Lấy token từ cookie
    const token = request.cookies.get('token')?.value;

    if (!token) {
      return NextResponse.json(
        { error: 'Chưa đăng nhập' },
        { status: 401 }
      );
    }

    // Xác thực token
    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Token không hợp lệ' },
        { status: 401 }
      );
    }

    // Chỉ admin mới được sử dụng tính năng này
    if (payload.role !== 'admin') {
      return NextResponse.json(
        { error: 'Chỉ admin mới có thể sử dụng tính năng này' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { originalScheduleId, reason } = body;

    if (!originalScheduleId) {
      return NextResponse.json(
        { error: 'Thiếu thông tin lịch học gốc' },
        { status: 400 }
      );
    }

    // Lấy thông tin lịch học gốc
    const originalSchedules = await executeQuery(`
      SELECT s.*, c.name as course_name
      FROM schedules s
      JOIN courses c ON s.course_id = c.id
      WHERE s.id = ?
    `, [originalScheduleId]);

    if (!Array.isArray(originalSchedules) || originalSchedules.length === 0) {
      return NextResponse.json(
        { error: 'Lịch học không tồn tại' },
        { status: 404 }
      );
    }

    const originalSchedule = originalSchedules[0] as any;

    // Tìm giáo viên thay thế có thể dạy trong khung giờ này
    const availableTeachers = await executeQuery(`
      SELECT u.id, u.full_name
      FROM users u
      WHERE u.role = 'teacher' 
        AND u.id != ?
        AND u.id NOT IN (
          -- Loại trừ giáo viên đã có lịch dạy
          SELECT DISTINCT s.teacher_id
          FROM schedules s
          WHERE s.schedule_date = ?
            AND s.status != 'cancelled'
            AND (
              (s.start_time <= ? AND s.end_time > ?) OR
              (s.start_time < ? AND s.end_time >= ?) OR
              (s.start_time >= ? AND s.end_time <= ?)
            )
        )
        AND u.id NOT IN (
          -- Loại trừ giáo viên có lịch nghỉ
          SELECT DISTINCT ta.teacher_id
          FROM teacher_availability ta
          WHERE ta.unavailable_date = ?
            AND (
              (ta.start_time IS NULL AND ta.end_time IS NULL) OR
              (ta.start_time <= ? AND ta.end_time > ?) OR
              (ta.start_time < ? AND ta.end_time >= ?) OR
              (ta.start_time >= ? AND ta.end_time <= ?)
            )
        )
      ORDER BY RAND()
      LIMIT 1
    `, [
      originalSchedule.teacher_id,
      originalSchedule.schedule_date,
      originalSchedule.start_time, originalSchedule.start_time,
      originalSchedule.end_time, originalSchedule.end_time,
      originalSchedule.start_time, originalSchedule.end_time,
      originalSchedule.schedule_date,
      originalSchedule.start_time, originalSchedule.start_time,
      originalSchedule.end_time, originalSchedule.end_time,
      originalSchedule.start_time, originalSchedule.end_time
    ]);

    if (!Array.isArray(availableTeachers) || availableTeachers.length === 0) {
      return NextResponse.json(
        { error: 'Không tìm thấy giáo viên thay thế phù hợp' },
        { status: 404 }
      );
    }

    const replacementTeacher = availableTeachers[0] as any;

    // Cập nhật lịch học gốc thành cancelled
    await executeQuery(
      'UPDATE schedules SET status = "cancelled", notes = ? WHERE id = ?',
      [`Đã hủy: ${reason || 'Giáo viên không có mặt'}`, originalScheduleId]
    );

    // Tạo lịch học mới với giáo viên thay thế
    const result = await executeQuery(`
      INSERT INTO schedules (course_id, teacher_id, student_id, schedule_date, start_time, end_time, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled')
    `, [
      originalSchedule.course_id,
      replacementTeacher.id,
      originalSchedule.student_id,
      originalSchedule.schedule_date,
      originalSchedule.start_time,
      originalSchedule.end_time,
      `Thay thế cho giáo viên ${originalSchedule.teacher_name}. Lý do: ${reason || 'Giáo viên không có mặt'}`
    ]);

    return NextResponse.json(
      {
        message: 'Đã tự động phân công giáo viên thay thế thành công',
        originalScheduleId,
        newScheduleId: (result as any).insertId,
        replacementTeacher: {
          id: replacementTeacher.id,
          name: replacementTeacher.full_name
        }
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('Auto assign teacher error:', error);
    return NextResponse.json(
      { error: 'Lỗi server, vui lòng thử lại sau' },
      { status: 500 }
    );
  }
}
