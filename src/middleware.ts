import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from './lib/auth';

// Các route cần xác thực
const protectedRoutes = ['/admin', '/schedule', '/profile', '/settings', '/student', '/teacher'];

// Các route chỉ dành cho admin
const adminRoutes = ['/admin'];

// Các route chỉ dành cho teacher
const teacherRoutes = ['/teacher'];

// Các route chỉ dành cho student
const studentRoutes = ['/student'];

// Các route chỉ dành cho user đã đăng nhập
const authRoutes = ['/auth/login', '/auth/register'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('token')?.value;

  // Kiểm tra xác thực cho protected routes
  if (protectedRoutes.some(route => pathname.startsWith(route))) {
    if (!token) {
      // Chuyển hướng đến trang đăng nhập nếu chưa đăng nhập
      return NextResponse.redirect(new URL('/auth/login', request.url));
    }

    // Xác thực token
    const payload = verifyToken(token);
    if (!payload) {
      // Token không hợp lệ, xóa cookie và chuyển hướng
      const response = NextResponse.redirect(new URL('/auth/login', request.url));
      response.cookies.delete('token');
      return response;
    }

    // Kiểm tra quyền admin
    if (adminRoutes.some(route => pathname.startsWith(route))) {
      if (payload.role !== 'admin') {
        // Không có quyền truy cập admin
        return NextResponse.redirect(new URL('/', request.url));
      }
    }

    // Kiểm tra quyền teacher
    if (teacherRoutes.some(route => pathname.startsWith(route))) {
      if (payload.role !== 'teacher') {
        // Không có quyền truy cập teacher
        return NextResponse.redirect(new URL('/', request.url));
      }
    }

    // Kiểm tra quyền student
    if (studentRoutes.some(route => pathname.startsWith(route))) {
      if (payload.role !== 'student') {
        // Không có quyền truy cập student
        return NextResponse.redirect(new URL('/', request.url));
      }
    }
  }

  // Chuyển hướng user đã đăng nhập khỏi auth pages
  if (authRoutes.some(route => pathname.startsWith(route))) {
    if (token) {
      const payload = verifyToken(token);
      if (payload) {
        return NextResponse.redirect(new URL('/', request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
  runtime: 'nodejs',
};
