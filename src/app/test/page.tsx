'use client';

import React, { useState } from 'react';
import { Layout } from '@/components/layout';
import { Card, Button } from '@/components/ui';

/**
 * Trang test để kiểm tra trạng thái hệ thống
 */
const TestPage: React.FC = () => {
  const [testResults, setTestResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const runTests = async () => {
    setLoading(true);
    const results: any[] = [];

    // Test 1: Kiểm tra API courses
    try {
      const coursesResponse = await fetch('/api/courses');
      const coursesData = await coursesResponse.json();
      results.push({
        test: 'API Courses',
        status: coursesResponse.ok ? 'SUCCESS' : 'FAILED',
        data: coursesData,
        message: coursesResponse.ok ? `Lấy được ${coursesData.courses?.length || 0} khóa học` : coursesData.error
      });
    } catch (error) {
      results.push({
        test: 'API Courses',
        status: 'ERROR',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    // Test 2: Kiểm tra đăng nhập với mock data
    try {
      const loginResponse = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'admin@example.com',
          password: 'password123'
        })
      });
      const loginData = await loginResponse.json();
      results.push({
        test: 'Đăng nhập Admin',
        status: loginResponse.ok ? 'SUCCESS' : 'FAILED',
        data: loginData,
        message: loginResponse.ok ? 'Đăng nhập thành công' : loginData.error
      });
    } catch (error) {
      results.push({
        test: 'Đăng nhập Admin',
        status: 'ERROR',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    // Test 3: Kiểm tra API ratings
    try {
      const ratingsResponse = await fetch('/api/ratings');
      const ratingsData = await ratingsResponse.json();
      results.push({
        test: 'API Ratings',
        status: ratingsResponse.ok ? 'SUCCESS' : 'FAILED',
        data: ratingsData,
        message: ratingsResponse.ok ? `Lấy được ${ratingsData.ratings?.length || 0} ratings` : ratingsData.error
      });
    } catch (error) {
      results.push({
        test: 'API Ratings',
        status: 'ERROR',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    setTestResults(results);
    setLoading(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return 'text-green-600 bg-green-100';
      case 'FAILED':
        return 'text-red-600 bg-red-100';
      case 'ERROR':
        return 'text-orange-600 bg-orange-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <Layout title="Test Hệ thống">
      <div className="max-w-4xl mx-auto">
        <Card title="Kiểm tra trạng thái hệ thống" padding="lg">
          <div className="space-y-4">
            <p className="text-gray-600">
              Trang này giúp kiểm tra trạng thái hoạt động của các API và kết nối database.
            </p>
            
            <Button
              variant="primary"
              onClick={runTests}
              loading={loading}
              disabled={loading}
            >
              {loading ? 'Đang kiểm tra...' : 'Chạy kiểm tra'}
            </Button>

            {testResults.length > 0 && (
              <div className="mt-8 space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Kết quả kiểm tra:</h3>
                
                {testResults.map((result, index) => (
                  <Card key={index} padding="md">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h4 className="font-medium text-gray-900">{result.test}</h4>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(result.status)}`}>
                            {result.status}
                          </span>
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-2">
                          {result.message}
                        </p>
                        
                        {result.data && (
                          <details className="mt-2">
                            <summary className="text-sm text-blue-600 cursor-pointer hover:text-blue-800">
                              Xem chi tiết dữ liệu
                            </summary>
                            <pre className="mt-2 p-3 bg-gray-50 rounded text-xs overflow-auto max-h-40">
                              {JSON.stringify(result.data, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </Card>

        <Card title="Thông tin hệ thống" padding="lg" className="mt-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Cấu hình hiện tại:</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• <strong>Khóa học:</strong> Sử dụng mock data (theo yêu cầu)</li>
                <li>• <strong>Đăng nhập:</strong> Database với fallback mock data</li>
                <li>• <strong>Lịch học:</strong> Database với fallback mock data</li>
                <li>• <strong>Đánh giá:</strong> Database với fallback mock data</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Tài khoản demo:</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• <strong>Admin:</strong> admin@example.com / password123</li>
                <li>• <strong>Giáo viên:</strong> teacher1@example.com / password123</li>
                <li>• <strong>Học viên:</strong> student1@example.com / password123</li>
              </ul>
            </div>
          </div>
        </Card>

        <Card title="Hướng dẫn sử dụng" padding="lg" className="mt-8">
          <div className="prose prose-sm max-w-none">
            <h4>Để sử dụng với database thật:</h4>
            <ol>
              <li>Import file <code>database.sql</code> vào MySQL</li>
              <li>Cập nhật file <code>.env.local</code> với thông tin database</li>
              <li>Restart server</li>
            </ol>
            
            <h4 className="mt-4">Để sử dụng với mock data:</h4>
            <p>Hệ thống sẽ tự động fallback về mock data khi không kết nối được database.</p>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default TestPage;
