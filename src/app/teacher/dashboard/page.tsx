'use client';

import React, { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Card, Button, Table, Modal, Input, StarRating, Calendar, StatCard } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';

interface TeachingSchedule {
  id: number;
  course_name: string;
  student_count: number;
  schedule_date: string;
  start_time: string;
  end_time: string;
  room: string;
  status: 'scheduled' | 'completed' | 'cancelled';
}

interface Student {
  id: number;
  full_name: string;
  email: string;
  course_name: string;
  attendance_rate: number;
  average_score: number;
  last_attendance: string;
}

interface TeacherRating {
  id: number;
  student_name: string;
  course_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

interface Assignment {
  id: number;
  title: string;
  course_name: string;
  due_date: string;
  submitted_count: number;
  total_students: number;
}

/**
 * Helper function để lấy ngày tiếp theo cho ngày trong tuần
 */
const getNextDateForDay = (dayOfWeek: string): string => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const today = new Date();
  const targetDay = days.indexOf(dayOfWeek);

  if (targetDay === -1) return today.toISOString().split('T')[0];

  const daysUntilTarget = (targetDay - today.getDay() + 7) % 7;
  const targetDate = new Date(today);
  targetDate.setDate(today.getDate() + (daysUntilTarget === 0 ? 7 : daysUntilTarget));

  return targetDate.toISOString().split('T')[0];
};

/**
 * Dashboard Giáo viên
 */
const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState<TeachingSchedule[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [ratings, setRatings] = useState<TeacherRating[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'schedule' | 'students' | 'ratings'>('overview');
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<TeachingSchedule | null>(null);

  useEffect(() => {
    fetchTeacherData();
  }, []);

  const fetchTeacherData = async () => {
    try {
      setLoading(true);

      // Lấy danh sách lớp học của giáo viên từ API
      const classesResponse = await fetch('/api/teacher/classes', {
        method: 'GET',
        credentials: 'include',
      });

      let teacherClasses = [];
      let teacherSchedules = [];

      if (classesResponse.ok) {
        const classesData = await classesResponse.json();
        teacherClasses = classesData.classes || [];

        // Chuyển đổi dữ liệu classes thành schedules format
        const scheduleItems: TeachingSchedule[] = [];
        teacherClasses.forEach((cls: any) => {
          cls.schedules?.forEach((schedule: any) => {
            scheduleItems.push({
              id: schedule.id,
              course_name: cls.name,
              student_count: cls.current_enrollments,
              schedule_date: getNextDateForDay(schedule.day_of_week),
              start_time: schedule.start_time,
              end_time: schedule.end_time,
              room: schedule.room,
              status: (schedule.status === 'scheduled' ? 'scheduled' : 'completed') as 'scheduled' | 'completed' | 'cancelled',
            });
          });
        });
        teacherSchedules = scheduleItems;

        // Lấy danh sách học viên từ tất cả các lớp
        const allStudents: Student[] = [];
        teacherClasses.forEach((cls: any) => {
          cls.students?.forEach((student: any) => {
            allStudents.push({
              id: student.id,
              full_name: student.full_name,
              email: student.email,
              course_name: cls.name,
              attendance_rate: student.attendance_rate || 0,
              average_score: 8.5, // Mock score
              last_attendance: student.enrollment_date,
            });
          });
        });
        setStudents(allStudents);
      } else {
        // Fallback to mock data
        teacherSchedules = [
          {
            id: 1,
            course_name: 'English for Beginners',
            student_count: 15,
            schedule_date: '2024-01-15',
            start_time: '19:00',
            end_time: '20:30',
            room: 'A101',
            status: 'scheduled' as const
          },
          {
            id: 2,
            course_name: 'Business English',
            student_count: 12,
            schedule_date: '2024-01-16',
            start_time: '18:30',
            end_time: '20:00',
            room: 'B205',
            status: 'scheduled' as const
          },
          {
            id: 3,
            course_name: 'IELTS Preparation',
            student_count: 8,
            schedule_date: '2024-01-14',
            start_time: '17:00',
            end_time: '18:30',
            room: 'C301',
            status: 'completed' as const
          }
        ];
      }

      setSchedules(teacherSchedules);

      setStudents([
        {
          id: 1,
          full_name: 'Nguyễn Văn An',
          email: 'an.nguyen@email.com',
          course_name: 'English for Beginners',
          attendance_rate: 95,
          average_score: 8.5,
          last_attendance: '2024-01-12'
        },
        {
          id: 2,
          full_name: 'Trần Thị Bình',
          email: 'binh.tran@email.com',
          course_name: 'Business English',
          attendance_rate: 88,
          average_score: 7.8,
          last_attendance: '2024-01-11'
        },
        {
          id: 3,
          full_name: 'Lê Minh Cường',
          email: 'cuong.le@email.com',
          course_name: 'IELTS Preparation',
          attendance_rate: 92,
          average_score: 9.2,
          last_attendance: '2024-01-14'
        }
      ]);

      setRatings([
        {
          id: 1,
          student_name: 'Nguyễn Văn An',
          course_name: 'English for Beginners',
          rating: 5,
          comment: 'Giáo viên dạy rất hay và dễ hiểu. Cảm ơn cô!',
          created_at: '2024-01-10'
        },
        {
          id: 2,
          student_name: 'Trần Thị Bình',
          course_name: 'Business English',
          rating: 4,
          comment: 'Bài giảng thực tế, áp dụng được vào công việc.',
          created_at: '2024-01-09'
        }
      ]);

      setAssignments([
        {
          id: 1,
          title: 'Grammar Exercise - Present Tense',
          course_name: 'English for Beginners',
          due_date: '2024-01-18',
          submitted_count: 12,
          total_students: 15
        },
        {
          id: 2,
          title: 'Business Email Writing',
          course_name: 'Business English',
          due_date: '2024-01-20',
          submitted_count: 8,
          total_students: 12
        }
      ]);

    } catch (error) {
      console.error('Error fetching teacher data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGradeStudent = (student: Student) => {
    setSelectedStudent(student);
    setShowGradeModal(true);
  };

  // Handler để xem chi tiết học viên
  const handleViewStudentDetail = (studentId: number) => {
    const student = students.find(s => s.id === studentId);
    if (student) {
      setSelectedStudent(student);
      setShowGradeModal(true);
    }
  };

  // Handler để điểm danh
  const handleMarkAttendance = (studentId: number, courseId: number) => {
    console.log('Mark attendance for student:', studentId, 'in course:', courseId);
    // TODO: Implement attendance marking
    alert('Tính năng điểm danh sẽ được triển khai trong phiên bản tiếp theo');
  };

  // Handler để cập nhật trạng thái lịch học
  const handleUpdateScheduleStatus = async (scheduleId: number, newStatus: 'scheduled' | 'completed' | 'cancelled') => {
    try {
      const response = await fetch('/api/teacher/schedule', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          schedule_id: scheduleId,
          updates: { status: newStatus },
        }),
      });

      if (response.ok) {
        // Refresh data
        fetchTeacherData();
        alert('Cập nhật trạng thái lịch học thành công');
      } else {
        const error = await response.json();
        alert(error.error || 'Lỗi khi cập nhật trạng thái');
      }
    } catch (error) {
      console.error('Error updating schedule status:', error);
      alert('Lỗi hệ thống khi cập nhật trạng thái');
    }
  };

  // Handler cho calendar events
  const handleCalendarEventClick = (event: any) => {
    const schedule = schedules.find(s => s.id === event.id);
    if (schedule) {
      setSelectedSchedule(schedule);
      setShowAttendanceModal(true);
    }
  };

  // Handler cho calendar date click
  const handleCalendarDateClick = (date: string) => {
    console.log('Date clicked:', date);
    // TODO: Implement create new schedule
    alert('Tính năng tạo lịch học mới sẽ được triển khai trong phiên bản tiếp theo');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'scheduled': return 'Đã lên lịch';
      case 'completed': return 'Hoàn thành';
      case 'cancelled': return 'Đã hủy';
      default: return status;
    }
  };

  const averageRating = ratings.length > 0 
    ? (ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length).toFixed(1)
    : '0.0';

  if (loading) {
    return (
      <Layout title="Dashboard Giáo viên">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Dashboard Giáo viên">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Chào mừng, {user?.full_name}
            </h1>
            <p className="text-gray-600">
              Quản lý lớp học và theo dõi tiến độ học viên
            </p>
          </div>
          <div className="flex space-x-3">
            <Button variant="secondary">
              Tạo bài tập mới
            </Button>
            <Button variant="primary">
              Yêu cầu nghỉ phép
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { key: 'overview', label: 'Tổng quan', icon: '📊' },
              { key: 'schedule', label: 'Lịch dạy', icon: '📅' },
              { key: 'students', label: 'Học viên', icon: '👥' },
              { key: 'ratings', label: 'Đánh giá', icon: '⭐' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <StatCard
                title="Lớp học tuần này"
                value={schedules.filter(s => s.status === 'scheduled').length}
                icon="📅"
                color="blue"
              />

              <StatCard
                title="Tổng học viên"
                value={students.length}
                icon="👥"
                color="green"
              />

              <StatCard
                title="Đánh giá trung bình"
                value={`${averageRating}⭐`}
                icon="⭐"
                color="yellow"
              />

              <StatCard
                title="Bài tập chờ chấm"
                value={assignments.reduce((sum, a) => sum + (a.total_students - a.submitted_count), 0)}
                icon="📝"
                color="red"
              />
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Upcoming Classes */}
              <Card title="Lịch dạy sắp tới" padding="lg">
                <div className="space-y-4">
                  {schedules.filter(s => s.status === 'scheduled').slice(0, 3).map((schedule) => (
                    <div key={schedule.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <h4 className="font-medium text-gray-900">{schedule.course_name}</h4>
                        <p className="text-sm text-gray-600">
                          {formatDate(schedule.schedule_date)} • {schedule.start_time} - {schedule.end_time}
                        </p>
                        <p className="text-sm text-gray-600">
                          {schedule.student_count} học viên • Phòng: {schedule.room}
                        </p>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(schedule.status)}`}>
                        {getStatusText(schedule.status)}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Recent Ratings */}
              <Card title="Đánh giá gần đây" padding="lg">
                <div className="space-y-4">
                  {ratings.slice(0, 3).map((rating) => (
                    <div key={rating.id} className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900">{rating.student_name}</h4>
                        <StarRating rating={rating.rating} size="sm" />
                      </div>
                      <p className="text-sm text-gray-600 mb-1">{rating.course_name}</p>
                      <p className="text-sm text-gray-700 italic">"{rating.comment}"</p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* Schedule Tab */}
        {activeTab === 'schedule' && (
          <div className="space-y-6">
            {/* Calendar View */}
            <Calendar
              events={schedules.map(schedule => ({
                id: schedule.id,
                title: schedule.course_name,
                date: schedule.schedule_date,
                startTime: schedule.start_time,
                endTime: schedule.end_time,
                status: schedule.status,
                type: 'class' as const,
                students_count: schedule.student_count,
                room: schedule.room,
                course_name: schedule.course_name,
              }))}
              onEventClick={handleCalendarEventClick}
              onDateClick={handleCalendarDateClick}
            />

            {/* Schedule Table */}
            <Card title="Lịch dạy chi tiết" padding="lg">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Khóa học
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Ngày
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Thời gian
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Phòng
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Số học viên
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Trạng thái
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {schedules.map((schedule) => (
                      <tr key={schedule.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {schedule.course_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(schedule.schedule_date)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {schedule.start_time} - {schedule.end_time}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {schedule.room}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {schedule.student_count}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(schedule.status)}`}>
                            {getStatusText(schedule.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* Students Tab */}
        {activeTab === 'students' && (
          <div className="space-y-6">
            <Card title="Danh sách học viên" padding="lg">
              <Table
                columns={[
                  { key: 'full_name', title: 'Họ tên' },
                  { key: 'course_name', title: 'Khóa học' },
                  { key: 'attendance_rate', title: 'Tỷ lệ tham gia' },
                  { key: 'average_score', title: 'Điểm TB' },
                  { key: 'last_attendance', title: 'Lần cuối tham gia' },
                  { key: 'actions', title: 'Thao tác' },
                ]}
                data={students.map(student => ({
                  ...student,
                  attendance_rate: `${student.attendance_rate}%`,
                  average_score: student.average_score.toFixed(1),
                  last_attendance: formatDate(student.last_attendance),
                  actions: (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleGradeStudent(student)}
                    >
                      Chấm điểm
                    </Button>
                  )
                }))}
              />
            </Card>
          </div>
        )}

        {/* Ratings Tab */}
        {activeTab === 'ratings' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="p-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-gray-900">{averageRating}</p>
                  <StarRating rating={parseFloat(averageRating)} />
                  <p className="text-sm text-gray-600 mt-2">
                    Từ {ratings.length} đánh giá
                  </p>
                </div>
              </Card>
            </div>

            <Card title="Tất cả đánh giá" padding="lg">
              <div className="space-y-4">
                {ratings.map((rating) => (
                  <div key={rating.id} className="border-b border-gray-200 pb-4 last:border-b-0">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h4 className="font-medium text-gray-900">{rating.student_name}</h4>
                        <p className="text-sm text-gray-600">{rating.course_name}</p>
                      </div>
                      <div className="text-right">
                        <StarRating rating={rating.rating} size="sm" />
                        <p className="text-sm text-gray-600">{formatDate(rating.created_at)}</p>
                      </div>
                    </div>
                    <p className="text-gray-700 italic">"{rating.comment}"</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Grade Student Modal */}
      <Modal
        isOpen={showGradeModal}
        onClose={() => setShowGradeModal(false)}
        title="Chấm điểm học viên"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            Chức năng chấm điểm đang được phát triển...
          </p>
        </div>
      </Modal>
    </Layout>
  );
};

export default TeacherDashboard;
