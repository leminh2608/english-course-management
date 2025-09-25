import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';
import { verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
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

    let query = '';
    let params: any[] = [];

    if (payload.role === 'admin') {
      // Admin xem tất cả lịch nghỉ
      query = `
        SELECT 
          ta.*,
          u.full_name as teacher_name
        FROM teacher_availability ta
        JOIN users u ON ta.teacher_id = u.id
        ORDER BY ta.unavailable_date DESC
      `;
    } else if (payload.role === 'teacher') {
      // Giáo viên chỉ xem lịch nghỉ của mình
      query = `
        SELECT ta.*
        FROM teacher_availability ta
        WHERE ta.teacher_id = ?
        ORDER BY ta.unavailable_date DESC
      `;
      params = [payload.userId];
    } else {
      return NextResponse.json(
        { error: 'Không có quyền truy cập' },
        { status: 403 }
      );
    }

    const availability = await executeQuery(query, params);

    return NextResponse.json(
      { availability },
      { status: 200 }
    );

  } catch (error) {
    console.error('Get teacher availability error:', error);
    return NextResponse.json(
      { error: 'Lỗi server, vui lòng thử lại sau' },
      { status: 500 }
    );
  }
}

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

    const body = await request.json();
    const { teacherId, unavailableDate, startTime, endTime, reason } = body;

    // Validate input
    if (!unavailableDate) {
      return NextResponse.json(
        { error: 'Thiếu ngày nghỉ' },
        { status: 400 }
      );
    }

    let finalTeacherId = teacherId;

    // Nếu không phải admin, chỉ được tạo lịch nghỉ cho chính mình
    if (payload.role !== 'admin') {
      if (payload.role !== 'teacher') {
        return NextResponse.json(
          { error: 'Chỉ giáo viên mới có thể tạo lịch nghỉ' },
          { status: 403 }
        );
      }
      finalTeacherId = payload.userId;
    }

    // Nếu là admin và có teacherId, kiểm tra giáo viên có tồn tại
    if (payload.role === 'admin' && teacherId) {
      const teachers = await executeQuery(
        'SELECT id FROM users WHERE id = ? AND role = "teacher"',
        [teacherId]
      );

      if (!Array.isArray(teachers) || teachers.length === 0) {
        return NextResponse.json(
          { error: 'Giáo viên không tồn tại' },
          { status: 404 }
        );
      }
    }

    // Kiểm tra đã có lịch nghỉ trong thời gian này chưa
    let conflictQuery = `
      SELECT id FROM teacher_availability 
      WHERE teacher_id = ? AND unavailable_date = ?
    `;
    let conflictParams = [finalTeacherId, unavailableDate];

    if (startTime && endTime) {
      conflictQuery += ` AND (
        (start_time IS NULL AND end_time IS NULL) OR
        (start_time <= ? AND end_time > ?) OR
        (start_time < ? AND end_time >= ?) OR
        (start_time >= ? AND end_time <= ?)
      )`;
      conflictParams.push(startTime, startTime, endTime, endTime, startTime, endTime);
    }

    const conflicts = await executeQuery(conflictQuery, conflictParams);

    if (Array.isArray(conflicts) && conflicts.length > 0) {
      return NextResponse.json(
        { error: 'Đã có lịch nghỉ trong thời gian này' },
        { status: 409 }
      );
    }

    // Tạo lịch nghỉ mới
    const result = await executeQuery(
      'INSERT INTO teacher_availability (teacher_id, unavailable_date, start_time, end_time, reason) VALUES (?, ?, ?, ?, ?)',
      [finalTeacherId, unavailableDate, startTime || null, endTime || null, reason || null]
    );

    // Tìm các lịch dạy bị ảnh hưởng và tự động phân công giáo viên thay thế
    let affectedSchedulesQuery = `
      SELECT s.id, s.course_id, s.student_id, s.schedule_date, s.start_time, s.end_time,
             c.name as course_name, u.full_name as student_name
      FROM schedules s
      JOIN courses c ON s.course_id = c.id
      LEFT JOIN users u ON s.student_id = u.id
      WHERE s.teacher_id = ? 
        AND s.schedule_date = ?
        AND s.status = 'scheduled'
    `;
    let affectedParams = [finalTeacherId, unavailableDate];

    if (startTime && endTime) {
      affectedSchedulesQuery += ` AND (
        (s.start_time <= ? AND s.end_time > ?) OR
        (s.start_time < ? AND s.end_time >= ?) OR
        (s.start_time >= ? AND s.end_time <= ?)
      )`;
      affectedParams.push(startTime, startTime, endTime, endTime, startTime, endTime);
    }

    const affectedSchedules = await executeQuery(affectedSchedulesQuery, affectedParams);

    const reassignments = [];

    if (Array.isArray(affectedSchedules)) {
      for (const schedule of affectedSchedules) {
        try {
          // Tự động tìm giáo viên thay thế
          const autoAssignResponse = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/schedules/auto-assign`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Cookie': `token=${token}`
            },
            body: JSON.stringify({
              originalScheduleId: (schedule as any).id,
              reason: `Giáo viên nghỉ: ${reason || 'Không có lý do'}`
            })
          });

          if (autoAssignResponse.ok) {
            const autoAssignData = await autoAssignResponse.json();
            reassignments.push({
              originalScheduleId: (schedule as any).id,
              newScheduleId: autoAssignData.newScheduleId,
              replacementTeacher: autoAssignData.replacementTeacher
            });
          }
        } catch (error) {
          console.error('Auto assign error for schedule:', (schedule as any).id, error);
        }
      }
    }

    return NextResponse.json(
      {
        message: 'Tạo lịch nghỉ thành công',
        availabilityId: (result as any).insertId,
        affectedSchedules: Array.isArray(affectedSchedules) ? affectedSchedules.length : 0,
        reassignments
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('Create teacher availability error:', error);
    return NextResponse.json(
      { error: 'Lỗi server, vui lòng thử lại sau' },
      { status: 500 }
    );
  }
}
