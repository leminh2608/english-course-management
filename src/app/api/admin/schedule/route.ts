import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';
import { verifyToken } from '@/lib/auth';

interface ScheduleData {
  course_id: number;
  teacher_id: number;
  day_of_week: string;
  start_time: string;
  end_time: string;
  room_id?: number;
  status: 'scheduled' | 'completed' | 'cancelled';
}

interface ConflictInfo {
  type: 'teacher' | 'room';
  message: string;
  conflicting_schedule: any;
}

/**
 * API endpoint để admin quản lý lịch học toàn hệ thống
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
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json(
        { error: 'Chỉ admin mới có quyền truy cập' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const teacher_id = searchParams.get('teacher_id');
    const start_date = searchParams.get('start_date');
    const end_date = searchParams.get('end_date');
    const view = searchParams.get('view') || 'all'; // all, conflicts, upcoming

    // Base query để lấy tất cả lịch học
    let query = `
      SELECT 
        s.*,
        c.name as course_name,
        c.level as course_level,
        c.max_students,
        u.full_name as teacher_name,
        u.email as teacher_email,
        r.name as room_name,
        COUNT(e.id) as enrolled_students
      FROM schedules s
      JOIN courses c ON s.course_id = c.id
      JOIN users u ON c.teacher_id = u.id
      LEFT JOIN rooms r ON s.room_id = r.id
      LEFT JOIN enrollments e ON c.id = e.course_id AND e.status = 'active'
    `;

    const params: any[] = [];
    const conditions: string[] = [];

    // Filter theo teacher
    if (teacher_id) {
      conditions.push('c.teacher_id = ?');
      params.push(teacher_id);
    }

    // Filter theo date range
    if (start_date && end_date) {
      // Note: Cần logic phức tạp hơn để handle recurring schedules
      conditions.push('s.created_at BETWEEN ? AND ?');
      params.push(start_date, end_date);
    }

    // Filter theo view type
    if (view === 'upcoming') {
      conditions.push('s.status = ?');
      params.push('scheduled');
    } else if (view === 'completed') {
      conditions.push('s.status = ?');
      params.push('completed');
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' GROUP BY s.id ORDER BY s.day_of_week, s.start_time';

    const schedules = await executeQuery(query, params);

    // Detect conflicts nếu cần
    let conflicts = [];
    if (view === 'conflicts' || view === 'all') {
      conflicts = await detectScheduleConflicts();
    }

    // Lấy thống kê
    const statsQuery = `
      SELECT 
        COUNT(DISTINCT s.id) as total_schedules,
        COUNT(DISTINCT c.teacher_id) as active_teachers,
        COUNT(DISTINCT s.room_id) as rooms_used,
        SUM(CASE WHEN s.status = 'scheduled' THEN 1 ELSE 0 END) as upcoming_classes,
        SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) as completed_classes,
        SUM(CASE WHEN s.status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_classes
      FROM schedules s
      JOIN courses c ON s.course_id = c.id
    `;

    const stats = await executeQuery(statsQuery, []);

    return NextResponse.json({
      schedules,
      conflicts,
      statistics: stats[0] || {},
      view,
      filters: {
        teacher_id,
        start_date,
        end_date,
      },
    });

  } catch (error) {
    console.error('Get admin schedules error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống khi lấy lịch học' },
      { status: 500 }
    );
  }
}

/**
 * API endpoint để admin tạo lịch học mới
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
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json(
        { error: 'Chỉ admin mới có quyền tạo lịch học' },
        { status: 403 }
      );
    }

    const scheduleData: ScheduleData = await request.json();

    // Validation
    const { course_id, teacher_id, day_of_week, start_time, end_time, room_id, status } = scheduleData;

    if (!course_id || !teacher_id || !day_of_week || !start_time || !end_time) {
      return NextResponse.json(
        { error: 'Thiếu thông tin bắt buộc' },
        { status: 400 }
      );
    }

    // Kiểm tra course tồn tại và lấy teacher_id
    const courseQuery = `
      SELECT id, name, teacher_id FROM courses WHERE id = ?
    `;
    const courseResult = await executeQuery(courseQuery, [course_id]);

    if (courseResult.length === 0) {
      return NextResponse.json(
        { error: 'Khóa học không tồn tại' },
        { status: 404 }
      );
    }

    const actualTeacherId = courseResult[0].teacher_id;

    // Kiểm tra conflicts
    const conflicts = await checkScheduleConflicts({
      teacher_id: actualTeacherId,
      day_of_week,
      start_time,
      end_time,
      room_id,
    });

    if (conflicts.length > 0) {
      return NextResponse.json(
        { 
          error: 'Có xung đột lịch học',
          conflicts,
        },
        { status: 409 }
      );
    }

    // Tạo lịch học mới
    const insertQuery = `
      INSERT INTO schedules (
        course_id, teacher_id, day_of_week, start_time, end_time,
        room_id, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `;

    const result = await executeQuery(insertQuery, [
      course_id, actualTeacherId, day_of_week, start_time, end_time, room_id, status || 'scheduled'
    ]);

    return NextResponse.json({
      message: 'Tạo lịch học thành công',
      schedule_id: result.insertId,
    });

  } catch (error) {
    console.error('Create admin schedule error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống khi tạo lịch học' },
      { status: 500 }
    );
  }
}

/**
 * API endpoint để admin cập nhật lịch học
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
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json(
        { error: 'Chỉ admin mới có quyền cập nhật lịch học' },
        { status: 403 }
      );
    }

    const { schedule_id, updates } = await request.json();

    if (!schedule_id) {
      return NextResponse.json(
        { error: 'Thiếu ID lịch học' },
        { status: 400 }
      );
    }

    // Kiểm tra lịch học tồn tại
    const existingSchedule = await executeQuery(
      'SELECT * FROM schedules WHERE id = ?',
      [schedule_id]
    );

    if (existingSchedule.length === 0) {
      return NextResponse.json(
        { error: 'Lịch học không tồn tại' },
        { status: 404 }
      );
    }

    // Chuẩn bị update query
    const allowedFields = ['day_of_week', 'start_time', 'end_time', 'room_id', 'status'];
    const updateFields = [];
    const updateValues = [];

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key) && value !== undefined) {
        updateFields.push(`${key} = ?`);
        updateValues.push(value);
      }
    }

    if (updateFields.length === 0) {
      return NextResponse.json(
        { error: 'Không có trường nào được cập nhật' },
        { status: 400 }
      );
    }

    // Kiểm tra conflicts nếu cập nhật thời gian
    if (updates.day_of_week || updates.start_time || updates.end_time || updates.room_id) {
      const schedule = existingSchedule[0];
      const courseQuery = 'SELECT teacher_id FROM courses WHERE id = ?';
      const courseResult = await executeQuery(courseQuery, [schedule.course_id]);
      
      if (courseResult.length > 0) {
        const conflicts = await checkScheduleConflicts({
          teacher_id: courseResult[0].teacher_id,
          day_of_week: updates.day_of_week || schedule.day_of_week,
          start_time: updates.start_time || schedule.start_time,
          end_time: updates.end_time || schedule.end_time,
          room_id: updates.room_id || schedule.room_id,
          exclude_schedule_id: schedule_id,
        });

        if (conflicts.length > 0) {
          return NextResponse.json(
            { 
              error: 'Có xung đột lịch học',
              conflicts,
            },
            { status: 409 }
          );
        }
      }
    }

    updateValues.push(schedule_id);

    const updateQuery = `
      UPDATE schedules 
      SET ${updateFields.join(', ')}, updated_at = NOW()
      WHERE id = ?
    `;

    await executeQuery(updateQuery, updateValues);

    return NextResponse.json({
      message: 'Cập nhật lịch học thành công',
    });

  } catch (error) {
    console.error('Update admin schedule error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống khi cập nhật lịch học' },
      { status: 500 }
    );
  }
}

/**
 * Detect schedule conflicts
 */
async function detectScheduleConflicts(): Promise<ConflictInfo[]> {
  const conflicts: ConflictInfo[] = [];

  // Teacher conflicts
  const teacherConflictQuery = `
    SELECT 
      s1.id as schedule1_id,
      s1.day_of_week,
      s1.start_time,
      s1.end_time,
      c1.name as course1_name,
      s2.id as schedule2_id,
      c2.name as course2_name,
      u.full_name as teacher_name
    FROM schedules s1
    JOIN courses c1 ON s1.course_id = c1.id
    JOIN schedules s2 ON s1.id < s2.id
    JOIN courses c2 ON s2.course_id = c2.id
    JOIN users u ON c1.teacher_id = u.id
    WHERE c1.teacher_id = c2.teacher_id
      AND s1.day_of_week = s2.day_of_week
      AND s1.status = 'scheduled'
      AND s2.status = 'scheduled'
      AND (
        (s1.start_time <= s2.start_time AND s1.end_time > s2.start_time) OR
        (s1.start_time < s2.end_time AND s1.end_time >= s2.end_time) OR
        (s1.start_time >= s2.start_time AND s1.end_time <= s2.end_time)
      )
  `;

  const teacherConflicts = await executeQuery(teacherConflictQuery, []);
  
  teacherConflicts.forEach((conflict: any) => {
    conflicts.push({
      type: 'teacher',
      message: `Giáo viên ${conflict.teacher_name} có xung đột lịch dạy`,
      conflicting_schedule: conflict,
    });
  });

  return conflicts;
}

/**
 * Check schedule conflicts for specific schedule
 */
async function checkScheduleConflicts(params: {
  teacher_id: number;
  day_of_week: string;
  start_time: string;
  end_time: string;
  room_id?: number;
  exclude_schedule_id?: number;
}): Promise<ConflictInfo[]> {
  const conflicts: ConflictInfo[] = [];
  const { teacher_id, day_of_week, start_time, end_time, room_id, exclude_schedule_id } = params;

  // Check teacher conflicts
  let teacherQuery = `
    SELECT s.*, c.name as course_name
    FROM schedules s
    JOIN courses c ON s.course_id = c.id
    WHERE c.teacher_id = ?
      AND s.day_of_week = ?
      AND s.status = 'scheduled'
      AND (
        (s.start_time <= ? AND s.end_time > ?) OR
        (s.start_time < ? AND s.end_time >= ?) OR
        (s.start_time >= ? AND s.end_time <= ?)
      )
  `;

  const teacherParams = [teacher_id, day_of_week, start_time, start_time, end_time, end_time, start_time, end_time];

  if (exclude_schedule_id) {
    teacherQuery += ' AND s.id != ?';
    teacherParams.push(exclude_schedule_id);
  }

  const teacherConflicts = await executeQuery(teacherQuery, teacherParams);

  if (teacherConflicts.length > 0) {
    conflicts.push({
      type: 'teacher',
      message: 'Giáo viên đã có lịch dạy trong thời gian này',
      conflicting_schedule: teacherConflicts[0],
    });
  }

  // Check room conflicts if room_id provided
  if (room_id) {
    let roomQuery = `
      SELECT s.*, c.name as course_name, u.full_name as teacher_name
      FROM schedules s
      JOIN courses c ON s.course_id = c.id
      JOIN users u ON c.teacher_id = u.id
      WHERE s.room_id = ?
        AND s.day_of_week = ?
        AND s.status = 'scheduled'
        AND (
          (s.start_time <= ? AND s.end_time > ?) OR
          (s.start_time < ? AND s.end_time >= ?) OR
          (s.start_time >= ? AND s.end_time <= ?)
        )
    `;

    const roomParams = [room_id, day_of_week, start_time, start_time, end_time, end_time, start_time, end_time];

    if (exclude_schedule_id) {
      roomQuery += ' AND s.id != ?';
      roomParams.push(exclude_schedule_id);
    }

    const roomConflicts = await executeQuery(roomQuery, roomParams);

    if (roomConflicts.length > 0) {
      conflicts.push({
        type: 'room',
        message: 'Phòng học đã được sử dụng trong thời gian này',
        conflicting_schedule: roomConflicts[0],
      });
    }
  }

  return conflicts;
}
