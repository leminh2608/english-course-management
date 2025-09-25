'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui';

/**
 * Test page để kiểm tra các dashboard
 */
const TestDashboard: React.FC = () => {
  const [loginResult, setLoginResult] = useState<string>('');
  const [statsResult, setStatsResult] = useState<string>('');
  const [usersResult, setUsersResult] = useState<string>('');

  const testLogin = async (email: string, password: string, role: string) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      setLoginResult(`${role} Login: ${response.status} - ${JSON.stringify(data, null, 2)}`);
      
      if (response.ok) {
        // Test dashboard APIs after successful login
        if (role === 'Admin') {
          await testAdminStats();
          await testAdminUsers();
        }
      }
    } catch (error) {
      setLoginResult(`${role} Login Error: ${error}`);
    }
  };

  const testAdminStats = async () => {
    try {
      const response = await fetch('/api/admin/stats');
      const data = await response.json();
      setStatsResult(`Admin Stats: ${response.status} - ${JSON.stringify(data, null, 2)}`);
    } catch (error) {
      setStatsResult(`Admin Stats Error: ${error}`);
    }
  };

  const testAdminUsers = async () => {
    try {
      const response = await fetch('/api/admin/users?limit=5');
      const data = await response.json();
      setUsersResult(`Admin Users: ${response.status} - ${JSON.stringify(data, null, 2)}`);
    } catch (error) {
      setUsersResult(`Admin Users Error: ${error}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          Test Dashboard APIs
        </h1>

        {/* Test Login Buttons */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Test Login</h2>
          <div className="flex space-x-4 mb-4">
            <Button
              variant="primary"
              onClick={() => testLogin('admin@example.com', 'password123', 'Admin')}
            >
              Login as Admin
            </Button>
            <Button
              variant="secondary"
              onClick={() => testLogin('teacher1@example.com', 'password123', 'Teacher')}
            >
              Login as Teacher
            </Button>
            <Button
              variant="secondary"
              onClick={() => testLogin('student1@example.com', 'password123', 'Student')}
            >
              Login as Student
            </Button>
          </div>
          
          {loginResult && (
            <div className="bg-gray-100 p-4 rounded-lg">
              <h3 className="font-medium mb-2">Login Result:</h3>
              <pre className="text-sm overflow-x-auto">{loginResult}</pre>
            </div>
          )}
        </div>

        {/* Test Admin APIs */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Test Admin APIs</h2>
          <div className="flex space-x-4 mb-4">
            <Button
              variant="primary"
              onClick={testAdminStats}
            >
              Test Admin Stats
            </Button>
            <Button
              variant="secondary"
              onClick={testAdminUsers}
            >
              Test Admin Users
            </Button>
          </div>
          
          {statsResult && (
            <div className="bg-gray-100 p-4 rounded-lg mb-4">
              <h3 className="font-medium mb-2">Stats Result:</h3>
              <pre className="text-sm overflow-x-auto">{statsResult}</pre>
            </div>
          )}
          
          {usersResult && (
            <div className="bg-gray-100 p-4 rounded-lg">
              <h3 className="font-medium mb-2">Users Result:</h3>
              <pre className="text-sm overflow-x-auto">{usersResult}</pre>
            </div>
          )}
        </div>

        {/* Dashboard Links */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Dashboard Links</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <a
              href="/admin/dashboard"
              className="block p-4 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <h3 className="font-medium text-blue-900">Admin Dashboard</h3>
              <p className="text-sm text-blue-700">Quản lý hệ thống</p>
            </a>
            
            <a
              href="/teacher/dashboard"
              className="block p-4 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-colors"
            >
              <h3 className="font-medium text-green-900">Teacher Dashboard</h3>
              <p className="text-sm text-green-700">Quản lý lớp học</p>
            </a>
            
            <a
              href="/student/dashboard"
              className="block p-4 bg-purple-50 border border-purple-200 rounded-lg hover:bg-purple-100 transition-colors"
            >
              <h3 className="font-medium text-purple-900">Student Dashboard</h3>
              <p className="text-sm text-purple-700">Theo dõi học tập</p>
            </a>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mt-6">
          <h2 className="text-xl font-semibold text-yellow-900 mb-2">Hướng dẫn test</h2>
          <ol className="list-decimal list-inside space-y-2 text-yellow-800">
            <li>Nhấn "Login as Admin" để đăng nhập với quyền admin</li>
            <li>Sau khi login thành công, API stats và users sẽ tự động được test</li>
            <li>Nhấn vào các dashboard links để truy cập dashboard tương ứng</li>
            <li>Kiểm tra navigation menu để thấy dashboard links theo role</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default TestDashboard;
