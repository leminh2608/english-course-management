import { NextRequest, NextResponse } from 'next/server';
import { getCompletedSchedulesByStudentId } from '@/lib/dataService';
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

    // Chỉ học viên mới có thể xem lịch đã hoàn thành để đánh giá
    if (payload.role !== 'student') {
      return NextResponse.json(
        { error: 'Chỉ học viên mới có thể truy cập' },
        { status: 403 }
      );
    }

    // Lấy danh sách lịch đã hoàn thành chưa được đánh giá
    const completedSchedules = await getCompletedSchedulesByStudentId(payload.userId);

    return NextResponse.json(
      { schedules: completedSchedules },
      { status: 200 }
    );

  } catch (error) {
    console.error('Get completed schedules error:', error);
    return NextResponse.json(
      { error: 'Lỗi server, vui lòng thử lại sau' },
      { status: 500 }
    );
  }
}
