'use client';

import React, { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Button, Card, Modal } from '@/components/ui';

interface Course {
  id: number;
  name: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  duration_weeks: number;
  price: number;
  max_students: number;
  enrolled_count: number;
}

/**
 * Trang danh sách khóa học
 */
const CoursesPage: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState<number | null>(null);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  // Lấy danh sách khóa học
  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      const response = await fetch('/api/courses');
      const data = await response.json();
      
      if (response.ok) {
        setCourses(data.courses);
      } else {
        console.error('Error fetching courses:', data.error);
      }
    } catch (error) {
      console.error('Error fetching courses:', error);
    } finally {
      setLoading(false);
    }
  };

  // Xử lý đăng ký khóa học
  const handleEnroll = async (courseId: number) => {
    setEnrolling(courseId);
    
    try {
      const response = await fetch('/api/courses/enroll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ courseId }),
      });

      const data = await response.json();

      if (response.ok) {
        alert('Đăng ký khóa học thành công!');
        fetchCourses(); // Refresh danh sách
        setShowEnrollModal(false);
      } else {
        alert(data.error || 'Đăng ký thất bại');
      }
    } catch (error) {
      console.error('Enrollment error:', error);
      alert('Lỗi kết nối, vui lòng thử lại');
    } finally {
      setEnrolling(null);
    }
  };

  // Mở modal xác nhận đăng ký
  const openEnrollModal = (course: Course) => {
    setSelectedCourse(course);
    setShowEnrollModal(true);
  };

  // Định dạng giá tiền
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  // Định dạng level
  const formatLevel = (level: string) => {
    const levelMap = {
      beginner: 'Cơ bản',
      intermediate: 'Trung cấp',
      advanced: 'Nâng cao',
    };
    return levelMap[level as keyof typeof levelMap] || level;
  };

  // Màu sắc cho level
  const getLevelColor = (level: string) => {
    const colorMap = {
      beginner: 'bg-green-100 text-green-800',
      intermediate: 'bg-yellow-100 text-yellow-800',
      advanced: 'bg-red-100 text-red-800',
    };
    return colorMap[level as keyof typeof colorMap] || 'bg-gray-100 text-gray-800';
  };

  return (
    <Layout title="Danh sách khóa học">
      {/* Filter và search (có thể thêm sau) */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <p className="text-gray-600">
            Tìm thấy {courses.length} khóa học
          </p>
        </div>
      </div>

      {/* Danh sách khóa học */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 rounded-lg h-80"></div>
            </div>
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-12">
          <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Chưa có khóa học nào</h3>
          <p className="text-gray-500">Vui lòng quay lại sau để xem các khóa học mới.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <Card key={course.id} className="h-full flex flex-col hover:shadow-lg transition-shadow duration-200">
              <div className="flex-1">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-xl font-semibold text-gray-900 line-clamp-2">
                    {course.name}
                  </h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getLevelColor(course.level)} ml-2 flex-shrink-0`}>
                    {formatLevel(course.level)}
                  </span>
                </div>
                
                <p className="text-gray-600 mb-6 line-clamp-4">
                  {course.description}
                </p>

                <div className="space-y-3 text-sm text-gray-500">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 mr-3 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Thời gian: {course.duration_weeks} tuần</span>
                  </div>
                  
                  <div className="flex items-center">
                    <svg className="w-5 h-5 mr-3 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <span>Học viên: {course.enrolled_count}/{course.max_students}</span>
                  </div>

                  {/* Progress bar cho số lượng học viên */}
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ 
                        width: `${Math.min((course.enrolled_count / course.max_students) * 100, 100)}%` 
                      }}
                    ></div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-3xl font-bold text-blue-600">
                      {formatPrice(course.price)}
                    </span>
                  </div>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => openEnrollModal(course)}
                    disabled={course.enrolled_count >= course.max_students}
                    className="min-w-[120px]"
                  >
                    {course.enrolled_count >= course.max_students ? 'Đã đầy' : 'Đăng ký ngay'}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal xác nhận đăng ký */}
      <Modal
        isOpen={showEnrollModal}
        onClose={() => setShowEnrollModal(false)}
        title="Xác nhận đăng ký khóa học"
        size="md"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setShowEnrollModal(false)}
            >
              Hủy bỏ
            </Button>
            <Button
              variant="primary"
              loading={enrolling === selectedCourse?.id}
              onClick={() => selectedCourse && handleEnroll(selectedCourse.id)}
            >
              Xác nhận đăng ký
            </Button>
          </>
        }
      >
        {selectedCourse && (
          <div className="space-y-6">
            <p className="text-gray-700">
              Bạn có chắc chắn muốn đăng ký khóa học sau không?
            </p>
            
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200">
              <h4 className="font-bold text-xl text-gray-900 mb-2">
                {selectedCourse.name}
              </h4>
              <p className="text-gray-600 mb-4">
                {selectedCourse.description}
              </p>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Cấp độ:</span>
                  <div className="font-medium">{formatLevel(selectedCourse.level)}</div>
                </div>
                <div>
                  <span className="text-gray-500">Thời gian:</span>
                  <div className="font-medium">{selectedCourse.duration_weeks} tuần</div>
                </div>
                <div className="col-span-2">
                  <span className="text-gray-500">Học phí:</span>
                  <div className="text-2xl font-bold text-blue-600">
                    {formatPrice(selectedCourse.price)}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="text-sm text-gray-500">
              <p>• Sau khi đăng ký thành công, bạn sẽ nhận được thông tin chi tiết qua email</p>
              <p>• Vui lòng chuẩn bị đầy đủ tài liệu học tập theo hướng dẫn</p>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default CoursesPage;
