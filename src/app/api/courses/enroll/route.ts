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

    // Chỉ học viên mới được đăng ký khóa học
    if (payload.role !== 'student') {
      return NextResponse.json(
        { error: 'Chỉ học viên mới có thể đăng ký khóa học' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { courseId } = body;

    if (!courseId) {
      return NextResponse.json(
        { error: 'Thiếu thông tin khóa học' },
        { status: 400 }
      );
    }

    // Kiểm tra khóa học có tồn tại không
    const courses = await executeQuery(
      'SELECT id, name, max_students FROM courses WHERE id = ?',
      [courseId]
    );

    if (!Array.isArray(courses) || courses.length === 0) {
      return NextResponse.json(
        { error: 'Khóa học không tồn tại' },
        { status: 404 }
      );
    }

    const course = courses[0] as any;

    // Kiểm tra đã đăng ký chưa
    const existingEnrollment = await executeQuery(
      'SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?',
      [payload.userId, courseId]
    );

    if (Array.isArray(existingEnrollment) && existingEnrollment.length > 0) {
      return NextResponse.json(
        { error: 'Bạn đã đăng ký khóa học này rồi' },
        { status: 409 }
      );
    }

    // Kiểm tra số lượng học viên đã đăng ký
    const enrollmentCount = await executeQuery(
      'SELECT COUNT(*) as count FROM enrollments WHERE course_id = ? AND status = "active"',
      [courseId]
    );

    const currentCount = Array.isArray(enrollmentCount) ? (enrollmentCount[0] as any).count : 0;

    if (currentCount >= course.max_students) {
      return NextResponse.json(
        { error: 'Khóa học đã đầy' },
        { status: 409 }
      );
    }

    // Đăng ký khóa học
    await executeQuery(
      'INSERT INTO enrollments (student_id, course_id, status) VALUES (?, ?, "active")',
      [payload.userId, courseId]
    );

    return NextResponse.json(
      { message: 'Đăng ký khóa học thành công' },
      { status: 201 }
    );

  } catch (error) {
    console.error('Course enrollment error:', error);
    return NextResponse.json(
      { error: 'Lỗi server, vui lòng thử lại sau' },
      { status: 500 }
    );
  }
}
