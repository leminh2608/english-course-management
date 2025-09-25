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

    // Lấy parameters từ URL
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role'); // 'student', 'teacher', hoặc null (tất cả)
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';

    // Xây dựng query
    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (role && ['student', 'teacher'].includes(role)) {
      whereClause += ' AND role = ?';
      queryParams.push(role);
    }

    if (search) {
      whereClause += ' AND (full_name LIKE ? OR email LIKE ?)';
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    // Lấy tổng số records
    const countQuery = `SELECT COUNT(*) as total FROM users ${whereClause}`;
    const totalResult = await executeQuery(countQuery, queryParams);
    const total = (totalResult as any)[0]?.total || 0;

    // Lấy dữ liệu với pagination
    const offset = (page - 1) * limit;
    const dataQuery = `
      SELECT 
        id,
        email,
        full_name,
        role,
        phone,
        created_at,
        updated_at
      FROM users 
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;
    
    const users = await executeQuery(dataQuery, [...queryParams, limit, offset]);

    // Lấy thống kê bổ sung cho mỗi user
    const usersWithStats = await Promise.all(
      (users as any[]).map(async (user) => {
        let additionalStats = {};

        if (user.role === 'student') {
          // Lấy số khóa học đã đăng ký
          const enrollmentCount = await executeQuery(
            'SELECT COUNT(*) as count FROM enrollments WHERE student_id = ?',
            [user.id]
          );
          additionalStats = {
            enrolledCourses: (enrollmentCount as any)[0]?.count || 0
          };
        } else if (user.role === 'teacher') {
          // Lấy số lớp đang dạy và rating trung bình
          const [classCount, avgRating] = await Promise.all([
            executeQuery(
              'SELECT COUNT(DISTINCT course_id) as count FROM schedules WHERE teacher_id = ?',
              [user.id]
            ),
            executeQuery(
              'SELECT AVG(rating) as avg_rating FROM ratings WHERE teacher_id = ?',
              [user.id]
            )
          ]);
          
          additionalStats = {
            teachingClasses: (classCount as any)[0]?.count || 0,
            averageRating: parseFloat((avgRating as any)[0]?.avg_rating || '0')
          };
        }

        return {
          ...user,
          ...additionalStats
        };
      })
    );

    return NextResponse.json({
      success: true,
      users: usersWithStats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Admin users error:', error);
    return NextResponse.json(
      { error: 'Lỗi server, vui lòng thử lại sau' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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

    const body = await request.json();
    const { userId, updates } = body;

    if (!userId || !updates) {
      return NextResponse.json(
        { error: 'Thiếu thông tin cần thiết' },
        { status: 400 }
      );
    }

    // Cập nhật thông tin user
    const allowedFields = ['full_name', 'email', 'phone', 'role'];
    const updateFields = Object.keys(updates)
      .filter(key => allowedFields.includes(key))
      .map(key => `${key} = ?`);

    if (updateFields.length === 0) {
      return NextResponse.json(
        { error: 'Không có trường nào được phép cập nhật' },
        { status: 400 }
      );
    }

    const updateValues = Object.keys(updates)
      .filter(key => allowedFields.includes(key))
      .map(key => updates[key]);

    const updateQuery = `
      UPDATE users 
      SET ${updateFields.join(', ')}, updated_at = NOW()
      WHERE id = ?
    `;

    await executeQuery(updateQuery, [...updateValues, userId]);

    return NextResponse.json({
      success: true,
      message: 'Cập nhật thông tin thành công'
    });

  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { error: 'Lỗi server, vui lòng thử lại sau' },
      { status: 500 }
    );
  }
}
