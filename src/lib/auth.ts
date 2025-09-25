import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Secret key cho JWT (trong production nên lưu trong environment variable)
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-here';

// Interface cho user data
export interface User {
  id: number;
  email: string;
  full_name: string;
  role: 'admin' | 'student' | 'teacher';
  phone?: string;
}

// Interface cho JWT payload
export interface JWTPayload {
  userId: number;
  email: string;
  role: string;
}

/**
 * Mã hóa mật khẩu
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

/**
 * Kiểm tra mật khẩu
 */
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return await bcrypt.compare(password, hashedPassword);
}

/**
 * Alias cho verifyPassword để tương thích với code hiện tại
 */
export async function comparePassword(password: string, hashedPassword: string): Promise<boolean> {
  return await bcrypt.compare(password, hashedPassword);
}

/**
 * Tạo JWT token
 */
export function generateToken(user: User): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: '7d', // Token hết hạn sau 7 ngày
  });
}

/**
 * Xác thực JWT token
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch (error) {
    console.error('Token verification error:', error);
    return null;
  }
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate password strength
 */
export function isValidPassword(password: string): boolean {
  // Mật khẩu phải có ít nhất 6 ký tự
  return password.length >= 6;
}
