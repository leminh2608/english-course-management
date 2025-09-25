import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { executeQuery } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    // Kiểm tra authentication và authorization
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Chưa đăng nhập' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json(
        { error: 'Không có quyền truy cập' },
        { status: 403 }
      );
    }

    // Lấy thống kê tổng quan
    const [
      totalUsers,
      totalStudents,
      totalTeachers,
      totalCourses,
      totalEnrollments,
      recentEnrollments,
      monthlyRevenue,
      topCourses
    ] = await Promise.all([
      // Tổng số người dùng
      executeQuery('SELECT COUNT(*) as count FROM users'),
      
      // Tổng số học viên
      executeQuery("SELECT COUNT(*) as count FROM users WHERE role = 'student'"),
      
      // Tổng số giáo viên
      executeQuery("SELECT COUNT(*) as count FROM users WHERE role = 'teacher'"),
      
      // Tổng số khóa học (mock data - sẽ thay bằng database sau)
      Promise.resolve([{ count: 8 }]),
      
      // Tổng số đăng ký
      executeQuery('SELECT COUNT(*) as count FROM enrollments'),
      
      // Đăng ký gần đây (7 ngày qua) - fallback to mock data if column doesn't exist
      executeQuery(`
        SELECT COUNT(*) as count
        FROM enrollments
        WHERE enrollment_date >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      `).catch(() => Promise.resolve([{ count: 5 }])),
      
      // Doanh thu theo tháng (mock data)
      Promise.resolve([
        { month: 'T1', revenue: 15000000 },
        { month: 'T2', revenue: 18000000 },
        { month: 'T3', revenue: 22000000 },
        { month: 'T4', revenue: 25000000 },
        { month: 'T5', revenue: 28000000 },
        { month: 'T6', revenue: 32000000 }
      ]),
      
      // Top khóa học được đăng ký nhiều nhất
      executeQuery(`
        SELECT 
          c.name as course_name,
          COUNT(e.id) as enrollment_count
        FROM courses c
        LEFT JOIN enrollments e ON c.id = e.course_id
        GROUP BY c.id, c.name
        ORDER BY enrollment_count DESC
        LIMIT 5
      `)
    ]);

    // Tính toán thay đổi so với tháng trước (mock data)
    const stats = {
      overview: {
        totalUsers: (totalUsers as any)[0]?.count || 0,
        totalStudents: (totalStudents as any)[0]?.count || 0,
        totalTeachers: (totalTeachers as any)[0]?.count || 0,
        totalCourses: (totalCourses as any)[0]?.count || 0,
        totalEnrollments: (totalEnrollments as any)[0]?.count || 0,
        recentEnrollments: (recentEnrollments as any)[0]?.count || 0,
      },
      changes: {
        users: { value: 12, type: 'increase' as const, period: 'tháng trước' },
        students: { value: 15, type: 'increase' as const, period: 'tháng trước' },
        teachers: { value: 8, type: 'increase' as const, period: 'tháng trước' },
        enrollments: { value: 25, type: 'increase' as const, period: 'tháng trước' },
      },
      revenue: {
        monthly: monthlyRevenue,
        total: 140000000,
        change: { value: 18, type: 'increase' as const, period: 'tháng trước' }
      },
      topCourses: Array.isArray(topCourses) ? topCourses.map((course: any) => ({
        name: course.course_name || 'Khóa học',
        enrollments: course.enrollment_count || 0
      })) : [
        { name: 'English for Beginners', enrollments: 45 },
        { name: 'Business English', enrollments: 38 },
        { name: 'IELTS Preparation', enrollments: 32 },
        { name: 'Conversation Practice', enrollments: 28 },
        { name: 'Grammar Fundamentals', enrollments: 25 }
      ]
    };

    return NextResponse.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('Admin stats error:', error);
    return NextResponse.json(
      { error: 'Lỗi server, vui lòng thử lại sau' },
      { status: 500 }
    );
  }
}
