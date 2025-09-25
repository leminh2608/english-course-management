import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';
import { comparePassword } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Test 1: Kiểm tra kết nối database
    console.log('Testing database connection...');
    const testQuery = await executeQuery('SELECT 1 as test');
    console.log('Database connection test result:', testQuery);

    // Test 2: Kiểm tra bảng users
    console.log('Testing users table...');
    const usersCount = await executeQuery('SELECT COUNT(*) as count FROM users');
    console.log('Users count:', usersCount);

    // Test 3: Lấy thông tin user admin
    console.log('Testing admin user...');
    const adminUser = await executeQuery(
      'SELECT id, email, password, full_name, role FROM users WHERE email = ?',
      ['admin@example.com']
    );
    console.log('Admin user found:', adminUser);

    // Test 4: Kiểm tra password hashing
    if (Array.isArray(adminUser) && adminUser.length > 0) {
      const user = adminUser[0] as any;
      console.log('Testing password comparison...');
      const passwordMatch = await comparePassword('password123', user.password);
      console.log('Password match result:', passwordMatch);
      
      return NextResponse.json({
        success: true,
        tests: {
          databaseConnection: 'OK',
          usersTable: `Found ${(usersCount as any)[0]?.count || 0} users`,
          adminUser: user ? {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            role: user.role,
            hasPassword: !!user.password
          } : 'Not found',
          passwordTest: passwordMatch ? 'Password matches' : 'Password does not match'
        }
      });
    } else {
      return NextResponse.json({
        success: false,
        error: 'Admin user not found in database',
        tests: {
          databaseConnection: 'OK',
          usersTable: `Found ${(usersCount as any)[0]?.count || 0} users`,
          adminUser: 'Not found'
        }
      });
    }

  } catch (error) {
    console.error('Database test error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      details: error
    }, { status: 500 });
  }
}
