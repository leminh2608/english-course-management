import { NextRequest, NextResponse } from 'next/server';
import { getTeacherRatings, getRatingsByTeacherId, createRating } from '@/lib/dataService';
import { verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const teacherId = searchParams.get('teacherId');

    let ratings;

    if (teacherId) {
      // Lấy ratings cho một giáo viên cụ thể
      ratings = await getRatingsByTeacherId(parseInt(teacherId));
    } else {
      // Lấy tất cả ratings với thông tin tổng hợp
      ratings = await getTeacherRatings();
    }

    return NextResponse.json(
      { ratings },
      { status: 200 }
    );

  } catch (error) {
    console.error('Get ratings error:', error);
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

    // Chỉ học viên mới được đánh giá
    if (payload.role !== 'student') {
      return NextResponse.json(
        { error: 'Chỉ học viên mới có thể đánh giá giáo viên' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { scheduleId, teacherId, rating, comment } = body;

    // Validate input
    if (!scheduleId || !teacherId || !rating) {
      return NextResponse.json(
        { error: 'Thiếu thông tin bắt buộc' },
        { status: 400 }
      );
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Điểm đánh giá phải từ 1 đến 5' },
        { status: 400 }
      );
    }

    // Kiểm tra lịch học có tồn tại và đã hoàn thành
    const schedules = await executeQuery(`
      SELECT id, teacher_id, student_id, status
      FROM schedules 
      WHERE id = ? AND student_id = ? AND teacher_id = ?
    `, [scheduleId, payload.userId, teacherId]);

    if (!Array.isArray(schedules) || schedules.length === 0) {
      return NextResponse.json(
        { error: 'Lịch học không tồn tại hoặc bạn không có quyền đánh giá' },
        { status: 404 }
      );
    }

    const schedule = schedules[0] as any;

    if (schedule.status !== 'completed') {
      return NextResponse.json(
        { error: 'Chỉ có thể đánh giá sau khi hoàn thành buổi học' },
        { status: 400 }
      );
    }

    // Kiểm tra đã đánh giá chưa
    const existingRating = await executeQuery(
      'SELECT id FROM ratings WHERE student_id = ? AND schedule_id = ?',
      [payload.userId, scheduleId]
    );

    if (Array.isArray(existingRating) && existingRating.length > 0) {
      return NextResponse.json(
        { error: 'Bạn đã đánh giá buổi học này rồi' },
        { status: 409 }
      );
    }

    // Tạo đánh giá mới
    const result = await createRating({
      student_id: payload.userId,
      teacher_id: teacherId,
      schedule_id: scheduleId,
      rating,
      comment
    });

    return NextResponse.json(
      {
        message: 'Đánh giá thành công',
        ratingId: (result as any).insertId
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('Create rating error:', error);
    return NextResponse.json(
      { error: 'Lỗi server, vui lòng thử lại sau' },
      { status: 500 }
    );
  }
}
