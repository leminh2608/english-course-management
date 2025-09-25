import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';
import { verifyToken } from '@/lib/auth';

interface ClassInfo {
  id: number;
  name: string;
  description: string;
  level: string;
  duration_weeks: number;
  price: number;
  max_students: number;
  current_enrollments: number;
  enrollment_percentage: number;
  students: StudentInfo[];
  schedules: ScheduleInfo[];
}

interface StudentInfo {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  enrollment_date: string;
  status: string;
  attendance_rate?: number;
  grade?: string;
}

interface ScheduleInfo {
  id: number;
  name: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  room: string;
  status: string;
}

/**
 * API endpoint để lấy danh sách lớp học của giáo viên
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

    const teacher_id = payload.role === 'admin' ? 
      request.nextUrl.searchParams.get('teacher_id') || payload.userId : 
      payload.userId;

    // Lấy danh sách khóa học của giáo viên
    const coursesQuery = `
      SELECT 
        c.*,
        COUNT(e.id) as current_enrollments,
        ROUND((COUNT(e.id) / c.max_students) * 100, 1) as enrollment_percentage
      FROM courses c
      LEFT JOIN enrollments e ON c.id = e.course_id AND e.status = 'active'
      WHERE c.teacher_id = ?
      GROUP BY c.id
      ORDER BY c.name
    `;

    const courses = await executeQuery(coursesQuery, [teacher_id]);

    // Lấy thông tin chi tiết cho từng khóa học
    const classesWithDetails: ClassInfo[] = [];

    for (const course of courses) {
      // Lấy danh sách học viên
      const studentsQuery = `
        SELECT 
          u.id,
          u.full_name,
          u.email,
          u.phone,
          e.enrollment_date,
          e.status,
          COALESCE(AVG(a.present), 0) * 100 as attendance_rate,
          g.grade
        FROM enrollments e
        JOIN users u ON e.student_id = u.id
        LEFT JOIN attendance a ON e.id = a.enrollment_id
        LEFT JOIN grades g ON e.id = g.enrollment_id
        WHERE e.course_id = ? AND e.status = 'active'
        GROUP BY u.id, e.id
        ORDER BY u.full_name
      `;

      const students = await executeQuery(studentsQuery, [course.id]).catch(() => []);

      // Lấy lịch học
      const schedulesQuery = `
        SELECT 
          s.*,
          r.name as room_name
        FROM schedules s
        LEFT JOIN rooms r ON s.room_id = r.id
        WHERE s.course_id = ?
        ORDER BY 
          FIELD(s.day_of_week, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'),
          s.start_time
      `;

      const schedules = await executeQuery(schedulesQuery, [course.id]).catch(() => []);

      classesWithDetails.push({
        ...course,
        students: students.map((student: any) => ({
          ...student,
          attendance_rate: Math.round(student.attendance_rate || 0),
        })),
        schedules: schedules.map((schedule: any) => ({
          ...schedule,
          room: schedule.room_name || 'Chưa xác định',
        })),
      });
    }

    // Tính toán thống kê tổng quan
    const totalStudents = classesWithDetails.reduce((sum, cls) => sum + cls.current_enrollments, 0);
    const totalClasses = classesWithDetails.length;
    const averageEnrollment = totalClasses > 0 ? 
      Math.round(classesWithDetails.reduce((sum, cls) => sum + cls.enrollment_percentage, 0) / totalClasses) : 0;

    return NextResponse.json({
      classes: classesWithDetails,
      statistics: {
        total_classes: totalClasses,
        total_students: totalStudents,
        average_enrollment_percentage: averageEnrollment,
      },
    });

  } catch (error) {
    console.error('Get teacher classes error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống khi lấy danh sách lớp học' },
      { status: 500 }
    );
  }
}

/**
 * API endpoint để cập nhật thông tin lớp học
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

    // Chỉ giáo viên và admin mới có thể cập nhật
    if (payload.role !== 'teacher' && payload.role !== 'admin') {
      return NextResponse.json(
        { error: 'Không có quyền truy cập' },
        { status: 403 }
      );
    }

    const { course_id, updates } = await request.json();

    if (!course_id) {
      return NextResponse.json(
        { error: 'Thiếu ID khóa học' },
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
          { error: 'Không có quyền chỉnh sửa khóa học này' },
          { status: 403 }
        );
      }
    }

    // Cập nhật thông tin khóa học
    const allowedFields = ['name', 'description', 'level', 'max_students'];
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

    updateValues.push(course_id);

    const updateQuery = `
      UPDATE courses 
      SET ${updateFields.join(', ')}, updated_at = NOW()
      WHERE id = ?
    `;

    await executeQuery(updateQuery, updateValues);

    return NextResponse.json({
      message: 'Cập nhật thông tin lớp học thành công',
    });

  } catch (error) {
    console.error('Update class error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống khi cập nhật lớp học' },
      { status: 500 }
    );
  }
}

/**
 * API endpoint để tạo lớp học mới (chỉ admin)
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

    // Chỉ admin mới có thể tạo lớp học mới
    if (payload.role !== 'admin') {
      return NextResponse.json(
        { error: 'Chỉ admin mới có thể tạo lớp học mới' },
        { status: 403 }
      );
    }

    const {
      name,
      description,
      level,
      duration_weeks,
      price,
      max_students,
      teacher_id,
    } = await request.json();

    // Validation
    if (!name || !teacher_id || !level || !duration_weeks || !price || !max_students) {
      return NextResponse.json(
        { error: 'Thiếu thông tin bắt buộc' },
        { status: 400 }
      );
    }

    // Kiểm tra giáo viên có tồn tại không
    const teacherQuery = `
      SELECT id FROM users WHERE id = ? AND role = 'teacher'
    `;
    const teacherResult = await executeQuery(teacherQuery, [teacher_id]);

    if (teacherResult.length === 0) {
      return NextResponse.json(
        { error: 'Giáo viên không tồn tại' },
        { status: 404 }
      );
    }

    // Tạo khóa học mới
    const insertQuery = `
      INSERT INTO courses (
        name, description, level, duration_weeks, price, 
        max_students, teacher_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `;

    const result = await executeQuery(insertQuery, [
      name, description, level, duration_weeks, price, max_students, teacher_id
    ]);

    return NextResponse.json({
      message: 'Tạo lớp học mới thành công',
      course_id: result.insertId,
    });

  } catch (error) {
    console.error('Create class error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống khi tạo lớp học' },
      { status: 500 }
    );
  }
}
