import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, comparePassword } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const password = 'password123';
    const existingHash = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
    
    // Test 1: Generate new hash
    console.log('Generating new hash for password123...');
    const newHash = await hashPassword(password);
    console.log('New hash:', newHash);
    
    // Test 2: Compare with existing hash
    console.log('Testing existing hash...');
    const existingHashMatch = await comparePassword(password, existingHash);
    console.log('Existing hash match:', existingHashMatch);
    
    // Test 3: Compare with new hash
    console.log('Testing new hash...');
    const newHashMatch = await comparePassword(password, newHash);
    console.log('New hash match:', newHashMatch);
    
    // Test 4: Try different variations
    const variations = ['password123', 'Password123', 'PASSWORD123'];
    const testResults = [];
    
    for (const testPassword of variations) {
      const match = await comparePassword(testPassword, existingHash);
      testResults.push({
        password: testPassword,
        match: match
      });
      console.log(`Testing "${testPassword}":`, match);
    }
    
    return NextResponse.json({
      success: true,
      tests: {
        originalPassword: password,
        existingHash: existingHash,
        newHash: newHash,
        existingHashMatch: existingHashMatch,
        newHashMatch: newHashMatch,
        variations: testResults
      }
    });

  } catch (error) {
    console.error('Hash test error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
