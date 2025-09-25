import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';
import { hashPassword } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    console.log('Starting password fix process...');
    
    // Generate correct hash for password123
    const correctHash = await hashPassword('password123');
    console.log('Generated correct hash:', correctHash);
    
    // Update all users with the correct password hash
    const updateResult = await executeQuery(
      'UPDATE users SET password = ? WHERE email IN (?, ?, ?, ?, ?)',
      [
        correctHash,
        'admin@example.com',
        'teacher1@example.com', 
        'teacher2@example.com',
        'student1@example.com',
        'student2@example.com'
      ]
    );
    
    console.log('Update result:', updateResult);
    
    // Verify the update worked
    const verifyUsers = await executeQuery(
      'SELECT email, password FROM users WHERE email IN (?, ?, ?, ?, ?)',
      [
        'admin@example.com',
        'teacher1@example.com', 
        'teacher2@example.com',
        'student1@example.com',
        'student2@example.com'
      ]
    );
    
    console.log('Verification result:', verifyUsers);
    
    return NextResponse.json({
      success: true,
      message: 'Passwords updated successfully',
      correctHash: correctHash,
      affectedRows: (updateResult as any).affectedRows,
      users: (verifyUsers as any[]).map((user: any) => ({
        email: user.email,
        passwordUpdated: user.password === correctHash
      }))
    });

  } catch (error) {
    console.error('Password fix error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
