import { NextResponse } from 'next/server';

export async function POST() {
  try {
    // Tạo response
    const response = NextResponse.json(
      { message: 'Đăng xuất thành công' },
      { status: 200 }
    );

    // Xóa cookie token
    response.cookies.delete('token');

    return response;

  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { error: 'Lỗi server, vui lòng thử lại sau' },
      { status: 500 }
    );
  }
}
