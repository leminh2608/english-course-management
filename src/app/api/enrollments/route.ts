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
      // Admin xem tất cả đăng ký
      query = `
        SELECT 
          e.*,
          u.full_name as student_name,
          u.email as student_email,
          u.phone as student_phone,
          c.name as course_name,
          c.level as course_level,
          c.duration_weeks,
          c.price
        FROM enrollments e
        JOIN users u ON e.student_id = u.id
        JOIN courses c ON e.course_id = c.id
        ORDER BY e.enrollment_date DESC
      `;
    } else if (payload.role === 'student') {
      // Học viên chỉ xem đăng ký của mình
      query = `
        SELECT 
          e.*,
          c.name as course_name,
          c.description as course_description,
          c.level as course_level,
          c.duration_weeks,
          c.price
        FROM enrollments e
        JOIN courses c ON e.course_id = c.id
        WHERE e.student_id = ?
        ORDER BY e.enrollment_date DESC
      `;
      params = [payload.userId];
    } else {
      return NextResponse.json(
        { error: 'Không có quyền truy cập' },
        { status: 403 }
      );
    }

    const enrollments = await executeQuery(query, params);

    return NextResponse.json(
      { enrollments },
      { status: 200 }
    );

  } catch (error) {
    console.error('Get enrollments error:', error);
    return NextResponse.json(
      { error: 'Lỗi server, vui lòng thử lại sau' },
      { status: 500 }
    );
  }
}

/**
 * API endpoint để xử lý đăng ký khóa học với validation đầy đủ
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

    // Chỉ học viên mới có thể đăng ký khóa học
    if (payload.role !== 'student') {
      return NextResponse.json(
        { error: 'Chỉ học viên mới có thể đăng ký khóa học' },
        { status: 403 }
      );
    }

    const { course_id } = await request.json();
    const student_id = payload.userId;

    // Validation: Kiểm tra dữ liệu đầu vào
    if (!course_id || !student_id) {
      return NextResponse.json(
        { error: 'Thiếu thông tin khóa học hoặc học viên' },
        { status: 400 }
      );
    }

    // Kiểm tra khóa học có tồn tại không và lấy thông tin
    const courseQuery = `
      SELECT c.*, u.full_name as teacher_name,
             COUNT(e.id) as current_enrollments
      FROM courses c
      LEFT JOIN users u ON c.teacher_id = u.id
      LEFT JOIN enrollments e ON c.id = e.course_id
      WHERE c.id = ?
      GROUP BY c.id
    `;

    const courseResult = await executeQuery(courseQuery, [course_id]);
    const course = courseResult[0];

    if (!course) {
      return NextResponse.json(
        { error: 'Khóa học không tồn tại' },
        { status: 404 }
      );
    }

    // Validation: Kiểm tra học viên đã đăng ký khóa học này chưa
    const existingEnrollmentQuery = `
      SELECT id FROM enrollments
      WHERE student_id = ? AND course_id = ?
    `;

    const existingEnrollment = await executeQuery(
      existingEnrollmentQuery,
      [student_id, course_id]
    );

    if (existingEnrollment.length > 0) {
      return NextResponse.json(
        { error: 'Bạn đã đăng ký khóa học này rồi' },
        { status: 400 }
      );
    }

    // Validation: Kiểm tra số lượng học viên không vượt quá giới hạn
    if (course.current_enrollments >= course.max_students) {
      return NextResponse.json(
        { error: 'Lớp học đã đầy, không thể đăng ký thêm' },
        { status: 400 }
      );
    }

    // Thực hiện đăng ký
    const enrollmentDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const insertEnrollmentQuery = `
      INSERT INTO enrollments (student_id, course_id, enrollment_date, status)
      VALUES (?, ?, ?, 'active')
    `;

    const result = await executeQuery(
      insertEnrollmentQuery,
      [student_id, course_id, enrollmentDate]
    );

    // Lấy thông tin học viên để thông báo cho giáo viên
    const studentQuery = `
      SELECT full_name, email, phone FROM users WHERE id = ?
    `;
    const studentResult = await executeQuery(studentQuery, [student_id]);
    const student = studentResult[0];

    // Tạo notification cho giáo viên (mock implementation)
    const notificationData = {
      teacher_id: course.teacher_id,
      student_name: student?.full_name || 'Học viên mới',
      course_name: course.name,
      enrollment_date: enrollmentDate,
    };

    // TODO: Implement real-time notification system
    console.log('Notification for teacher:', notificationData);

    return NextResponse.json({
      message: 'Đăng ký khóa học thành công',
      enrollment: {
        id: result.insertId,
        course_id,
        student_id,
        enrollment_date: enrollmentDate,
        status: 'active',
        course_name: course.name,
        teacher_name: course.teacher_name,
      },
    });

  } catch (error) {
    console.error('Enrollment error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống khi đăng ký khóa học' },
      { status: 500 }
    );
  }
}

/**
 * API endpoint để hủy đăng ký khóa học
 */
export async function DELETE(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const enrollment_id = searchParams.get('id');
    const user_id = payload.userId;
    const user_role = payload.role;

    if (!enrollment_id) {
      return NextResponse.json(
        { error: 'Thiếu ID đăng ký' },
        { status: 400 }
      );
    }

    // Kiểm tra quyền hủy đăng ký
    let whereClause = 'WHERE e.id = ?';
    let params = [enrollment_id];

    if (user_role === 'student') {
      whereClause += ' AND e.student_id = ?';
      params.push(user_id);
    } else if (user_role === 'teacher') {
      whereClause += ' AND c.teacher_id = ?';
      params.push(user_id);
    }
    // Admin có thể hủy bất kỳ đăng ký nào

    const deleteQuery = `
      DELETE e FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      ${whereClause}
    `;

    const result = await executeQuery(deleteQuery, params);

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: 'Không tìm thấy đăng ký hoặc không có quyền hủy' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'Hủy đăng ký thành công',
    });

  } catch (error) {
    console.error('Cancel enrollment error:', error);
    return NextResponse.json(
      { error: 'Lỗi hệ thống khi hủy đăng ký' },
      { status: 500 }
    );
  }
}
