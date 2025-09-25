import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { executeQuery } from '@/lib/database';

export const runtime = 'nodejs';

/**
 * API endpoint để cập nhật lịch học cụ thể - chỉ admin
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Verify admin authentication
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const scheduleId = parseInt(params.id);
    if (isNaN(scheduleId)) {
      return NextResponse.json({ error: 'Invalid schedule ID' }, { status: 400 });
    }

    const body = await request.json();
    const {
      course_id,
      teacher_id,
      room_id,
      day_of_week,
      start_time,
      end_time,
      schedule_date,
      notes,
      status
    } = body;

    // Check if schedule exists
    const existingSchedule = await executeQuery(
      'SELECT * FROM schedules WHERE id = ?',
      [scheduleId]
    );

    if (existingSchedule.length === 0) {
      return NextResponse.json({ error: 'Lịch học không tồn tại' }, { status: 404 });
    }

    // Check for conflicts if time/room/teacher changes
    if (day_of_week || start_time || end_time || room_id || teacher_id) {
      const currentSchedule = existingSchedule[0];
      const newDayOfWeek = day_of_week || currentSchedule.day_of_week;
      const newStartTime = start_time || currentSchedule.start_time;
      const newEndTime = end_time || currentSchedule.end_time;
      const newRoomId = room_id || currentSchedule.room_id;
      
      // Get teacher_id from course if not provided
      let newTeacherId = teacher_id;
      if (!newTeacherId) {
        const courseId = course_id || currentSchedule.course_id;
        const courseRows = await executeQuery(
          'SELECT teacher_id FROM courses WHERE id = ?',
          [courseId]
        );
        if (courseRows.length > 0) {
          newTeacherId = courseRows[0].teacher_id;
        }
      }

      // Check room conflicts
      if (newRoomId) {
        const conflictQuery = `
          SELECT s.id, c.name as course_name, r.name as room_name
          FROM schedules s
          JOIN courses c ON s.course_id = c.id
          JOIN rooms r ON s.room_id = r.id
          WHERE s.day_of_week = ? 
          AND s.room_id = ?
          AND s.id != ?
          AND (
            (s.start_time <= ? AND s.end_time > ?) OR
            (s.start_time < ? AND s.end_time >= ?) OR
            (s.start_time >= ? AND s.end_time <= ?)
          )
          AND s.status = 'scheduled'
        `;

        const conflicts = await executeQuery(
          conflictQuery,
          [newDayOfWeek, newRoomId, scheduleId, newStartTime, newStartTime, newEndTime, newEndTime, newStartTime, newEndTime]
        );

        if (conflicts.length > 0) {
          return NextResponse.json({
            error: `Xung đột lịch học! Phòng ${conflicts[0].room_name} đã có lịch học khóa "${conflicts[0].course_name}" vào thời gian này.`
          }, { status: 409 });
        }
      }

      // Check teacher conflicts
      if (newTeacherId) {
        const teacherConflictQuery = `
          SELECT s.id, c.name as course_name
          FROM schedules s
          JOIN courses c ON s.course_id = c.id
          WHERE s.day_of_week = ? 
          AND c.teacher_id = ?
          AND s.id != ?
          AND (
            (s.start_time <= ? AND s.end_time > ?) OR
            (s.start_time < ? AND s.end_time >= ?) OR
            (s.start_time >= ? AND s.end_time <= ?)
          )
          AND s.status = 'scheduled'
        `;

        const teacherConflicts = await executeQuery(
          teacherConflictQuery,
          [newDayOfWeek, newTeacherId, scheduleId, newStartTime, newStartTime, newEndTime, newEndTime, newStartTime, newEndTime]
        );

        if (teacherConflicts.length > 0) {
          return NextResponse.json({
            error: `Giáo viên đã có lịch dạy khóa "${teacherConflicts[0].course_name}" vào thời gian này.`
          }, { status: 409 });
        }
      }
    }

    // Build update query
    const updateFields = [];
    const updateValues = [];

    if (course_id !== undefined) {
      updateFields.push('course_id = ?');
      updateValues.push(course_id);
    }
    if (room_id !== undefined) {
      updateFields.push('room_id = ?');
      updateValues.push(room_id);
    }
    if (day_of_week !== undefined) {
      updateFields.push('day_of_week = ?');
      updateValues.push(day_of_week);
    }
    if (start_time !== undefined) {
      updateFields.push('start_time = ?');
      updateValues.push(start_time);
    }
    if (end_time !== undefined) {
      updateFields.push('end_time = ?');
      updateValues.push(end_time);
    }
    if (schedule_date !== undefined) {
      updateFields.push('schedule_date = ?');
      updateValues.push(schedule_date || null);
    }
    if (notes !== undefined) {
      updateFields.push('notes = ?');
      updateValues.push(notes || null);
    }
    if (status !== undefined) {
      updateFields.push('status = ?');
      updateValues.push(status);
    }

    if (updateFields.length === 0) {
      return NextResponse.json({ error: 'Không có thông tin nào để cập nhật' }, { status: 400 });
    }

    updateFields.push('updated_at = NOW()');
    updateValues.push(scheduleId);

    const updateQuery = `
      UPDATE schedules
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `;

    await executeQuery(updateQuery, updateValues);

    // Get updated schedule with details
    const scheduleQuery = `
      SELECT
        s.*,
        c.name as course_name,
        u.full_name as teacher_name,
        r.name as room_name,
        (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = s.course_id AND e.status = 'enrolled') as enrolled_students
      FROM schedules s
      JOIN courses c ON s.course_id = c.id
      JOIN users u ON c.teacher_id = u.id
      LEFT JOIN rooms r ON s.room_id = r.id
      WHERE s.id = ?
    `;

    const updatedSchedule = await executeQuery(
      scheduleQuery,
      [scheduleId]
    );

    return NextResponse.json({
      message: 'Cập nhật lịch học thành công',
      schedule: updatedSchedule[0]
    });

  } catch (error) {
    console.error('Error updating schedule:', error);
    return NextResponse.json(
      { error: 'Có lỗi xảy ra khi cập nhật lịch học' },
      { status: 500 }
    );
  }
}

/**
 * API endpoint để xóa lịch học cụ thể - chỉ admin
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Verify admin authentication
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const scheduleId = parseInt(params.id);
    if (isNaN(scheduleId)) {
      return NextResponse.json({ error: 'Invalid schedule ID' }, { status: 400 });
    }

    // Check if schedule exists
    const existingSchedule = await executeQuery(
      'SELECT * FROM schedules WHERE id = ?',
      [scheduleId]
    );

    if (existingSchedule.length === 0) {
      return NextResponse.json({ error: 'Lịch học không tồn tại' }, { status: 404 });
    }

    // Delete the schedule
    await executeQuery(
      'DELETE FROM schedules WHERE id = ?',
      [scheduleId]
    );

    return NextResponse.json({
      message: 'Xóa lịch học thành công'
    });

  } catch (error) {
    console.error('Error deleting schedule:', error);
    return NextResponse.json(
      { error: 'Có lỗi xảy ra khi xóa lịch học' },
      { status: 500 }
    );
  }
}
