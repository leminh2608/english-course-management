import { NextRequest, NextResponse } from 'next/server';
import { getCourses } from '@/lib/dataService';

export async function GET(request: NextRequest) {
  try {
    // Sử dụng mock data cho courses (theo yêu cầu)
    const courses = await getCourses();

    return NextResponse.json(
      { courses },
      { status: 200 }
    );

  } catch (error) {
    console.error('Get courses error:', error);
    return NextResponse.json(
      { error: 'Lỗi server, vui lòng thử lại sau' },
      { status: 500 }
    );
  }
}
