'use client';

import React, { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Calendar, Modal, Button, Card } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';

interface Schedule {
  id: number;
  course_name: string;
  teacher_name?: string;
  student_name?: string;
  schedule_date: string;
  start_time: string;
  end_time: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
}

interface CalendarEvent {
  id: number;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  description?: string;
}

/**
 * Trang hiển thị lịch học/dạy
 */
const SchedulePage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [userRole, setUserRole] = useState<string>('guest');
  const [statistics, setStatistics] = useState<any>({});

  // Lấy danh sách lịch học
  useEffect(() => {
    if (!authLoading) {
      fetchSchedules();
    }
  }, [authLoading]);

  // Hiển thị loading khi đang xác thực
  if (authLoading) {
    return (
      <Layout title="Lịch học">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  // Hiển thị thông báo nếu chưa đăng nhập
  if (!user) {
    return (
      <Layout title="Lịch học">
        <Card padding="lg">
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">Cần đăng nhập</h3>
            <p className="mt-1 text-sm text-gray-500">
              Bạn cần đăng nhập để xem lịch học.
            </p>
            <div className="mt-6">
              <Button
                onClick={() => window.location.href = '/login'}
                variant="primary"
              >
                Đăng nhập
              </Button>
            </div>
          </div>
        </Card>
      </Layout>
    );
  }

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/schedules?view=all', {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok) {
        setSchedules(data.schedules || []);
        setStatistics(data.statistics || {});
        setUserRole(data.user_role || 'guest');

        if (data.error) {
          setError(data.error);
        }
      } else {
        setError(data.error || 'Không thể tải dữ liệu lịch học');
        console.error('Error fetching schedules:', data.error);

        // Fallback to empty data
        setSchedules([]);
        setStatistics({ total: 0, scheduled: 0, completed: 0, cancelled: 0 });
      }
    } catch (error) {
      console.error('Error fetching schedules:', error);
      setError('Lỗi kết nối mạng. Vui lòng kiểm tra kết nối internet và thử lại.');

      // Fallback to empty data
      setSchedules([]);
      setStatistics({ total: 0, scheduled: 0, completed: 0, cancelled: 0 });
    } finally {
      setLoading(false);
    }
  };

  // Chuyển đổi schedules thành calendar events
  const calendarEvents: CalendarEvent[] = schedules.map(schedule => ({
    id: schedule.id,
    title: schedule.course_name,
    date: schedule.schedule_date,
    startTime: schedule.start_time,
    endTime: schedule.end_time,
    status: schedule.status,
    description: `${schedule.teacher_name ? `Giáo viên: ${schedule.teacher_name}` : ''}${schedule.student_name ? `Học viên: ${schedule.student_name}` : ''}${schedule.notes ? `\nGhi chú: ${schedule.notes}` : ''}`.trim(),
  }));

  // Xử lý click vào event
  const handleEventClick = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setShowEventModal(true);
  };

  // Xử lý click vào ngày
  const handleDateClick = (date: string) => {
    console.log('Clicked date:', date);
    // Có thể thêm logic để tạo lịch mới hoặc xem chi tiết ngày
  };

  // Định dạng thời gian
  const formatTime = (time: string) => {
    return time.substring(0, 5); // Lấy HH:MM
  };

  // Định dạng ngày
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Định dạng status
  const formatStatus = (status: string) => {
    const statusMap = {
      scheduled: 'Đã lên lịch',
      completed: 'Hoàn thành',
      cancelled: 'Đã hủy',
    };
    return statusMap[status as keyof typeof statusMap] || status;
  };

  // Màu sắc cho status
  const getStatusColor = (status: string) => {
    const colorMap = {
      scheduled: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return colorMap[status as keyof typeof colorMap] || 'bg-gray-100 text-gray-800';
  };

  // Thống kê lịch - sử dụng data từ API hoặc tính từ schedules
  const stats = statistics.total !== undefined ? statistics : {
    total: schedules.length,
    scheduled: schedules.filter(s => s.status === 'scheduled').length,
    completed: schedules.filter(s => s.status === 'completed').length,
    cancelled: schedules.filter(s => s.status === 'cancelled').length,
  };

  return (
    <Layout title="Lịch học">
      {/* Error Message */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Có lỗi xảy ra khi tải dữ liệu
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{error}</p>
              </div>
              <div className="mt-4">
                <button
                  onClick={fetchSchedules}
                  className="bg-red-100 px-3 py-2 rounded-md text-sm font-medium text-red-800 hover:bg-red-200 transition-colors"
                >
                  Thử lại
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Role Info */}
      {userRole !== 'guest' && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-700">
            <span className="font-medium">Vai trò:</span> {
              userRole === 'admin' ? 'Quản trị viên' :
              userRole === 'teacher' ? 'Giáo viên' :
              userRole === 'student' ? 'Học viên' : userRole
            } - Hiển thị lịch học phù hợp với quyền hạn của bạn.
          </p>
        </div>
      )}

      {/* Thống kê */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card padding="md">
          <div className="text-center">
            {loading ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold text-gray-900">{stats.total || 0}</div>
                <div className="text-sm text-gray-500">Tổng lịch</div>
              </>
            )}
          </div>
        </Card>

        <Card padding="md">
          <div className="text-center">
            {loading ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold text-blue-600">{stats.scheduled || 0}</div>
                <div className="text-sm text-gray-500">Đã lên lịch</div>
              </>
            )}
          </div>
        </Card>

        <Card padding="md">
          <div className="text-center">
            {loading ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold text-green-600">{stats.completed || 0}</div>
                <div className="text-sm text-gray-500">Hoàn thành</div>
              </>
            )}
          </div>
        </Card>

        <Card padding="md">
          <div className="text-center">
            {loading ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold text-red-600">{stats.cancelled || 0}</div>
                <div className="text-sm text-gray-500">Đã hủy</div>
              </>
            )}
          </div>
        </Card>
      </div>

      {/* Calendar */}
      {!loading && schedules.length === 0 && !error ? (
        <Card padding="lg">
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">Chưa có lịch học</h3>
            <p className="mt-1 text-sm text-gray-500">
              {userRole === 'admin'
                ? 'Chưa có lịch học nào được tạo trong hệ thống.'
                : userRole === 'teacher'
                ? 'Bạn chưa có lịch dạy nào được phân công.'
                : userRole === 'student'
                ? 'Bạn chưa đăng ký khóa học nào có lịch học.'
                : 'Không có dữ liệu lịch học để hiển thị.'
              }
            </p>
            <div className="mt-6">
              <button
                onClick={fetchSchedules}
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Tải lại
              </button>
            </div>
          </div>
        </Card>
      ) : (
        <Calendar
          events={calendarEvents}
          onEventClick={handleEventClick}
          onDateClick={handleDateClick}
          loading={loading}
        />
      )}

      {/* Modal chi tiết event */}
      <Modal
        isOpen={showEventModal}
        onClose={() => setShowEventModal(false)}
        title="Chi tiết lịch học"
        size="md"
        footer={
          <Button
            variant="secondary"
            onClick={() => setShowEventModal(false)}
          >
            Đóng
          </Button>
        }
      >
        {selectedEvent && (
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold text-lg text-gray-900 mb-2">
                {selectedEvent.title}
              </h4>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Ngày:</span>
                  <div className="font-medium">
                    {formatDate(selectedEvent.date)}
                  </div>
                </div>
                
                <div>
                  <span className="text-gray-500">Thời gian:</span>
                  <div className="font-medium">
                    {formatTime(selectedEvent.startTime)} - {formatTime(selectedEvent.endTime)}
                  </div>
                </div>
                
                <div className="col-span-2">
                  <span className="text-gray-500">Trạng thái:</span>
                  <div className="mt-1">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedEvent.status)}`}>
                      {formatStatus(selectedEvent.status)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            {selectedEvent.description && (
              <div>
                <h5 className="font-medium text-gray-900 mb-2">Thông tin chi tiết:</h5>
                <div className="text-sm text-gray-600 whitespace-pre-line">
                  {selectedEvent.description}
                </div>
              </div>
            )}
            
            <div className="text-xs text-gray-500">
              <p>• Vui lòng có mặt đúng giờ để đảm bảo chất lượng học tập</p>
              <p>• Liên hệ admin nếu cần thay đổi lịch học</p>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default SchedulePage;
