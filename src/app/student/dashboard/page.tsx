'use client';

import React, { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Card, Button, StarRating, Modal, Input, Calendar, StatCard } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';

interface EnrolledCourse {
  id: number;
  name: string;
  description: string;
  level: string;
  progress: number;
  nextClass: {
    date: string;
    time: string;
    teacher: string;
    room: string;
  } | null;
  totalClasses: number;
  completedClasses: number;
}

interface UpcomingSchedule {
  id: number;
  course_name: string;
  teacher_name: string;
  schedule_date: string;
  start_time: string;
  end_time: string;
  room: string;
  status: string;
}

interface Assignment {
  id: number;
  title: string;
  course_name: string;
  due_date: string;
  status: 'pending' | 'submitted' | 'graded';
  score?: number;
}

/**
 * Dashboard Học viên
 */
const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([]);
  const [upcomingSchedules, setUpcomingSchedules] = useState<UpcomingSchedule[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'courses' | 'schedule' | 'assignments'>('overview');
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<UpcomingSchedule | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [studentSchedules, setStudentSchedules] = useState<any[]>([]);
  const [scheduleStats, setScheduleStats] = useState<any>({});

  useEffect(() => {
    fetchStudentData();
  }, []);

  // Fetch student schedule khi tab schedule được chọn
  useEffect(() => {
    if (activeTab === 'schedule') {
      fetchStudentSchedule();
    }
  }, [activeTab]);

  const fetchStudentData = async () => {
    try {
      // Mock data - sẽ thay bằng API calls thực tế
      setEnrolledCourses([
        {
          id: 1,
          name: 'English for Beginners',
          description: 'Khóa học tiếng Anh cơ bản cho người mới bắt đầu',
          level: 'Beginner',
          progress: 65,
          nextClass: {
            date: '2024-01-15',
            time: '19:00',
            teacher: 'Ms. Sarah Johnson',
            room: 'A101'
          },
          totalClasses: 20,
          completedClasses: 13
        },
        {
          id: 2,
          name: 'Business English',
          description: 'Tiếng Anh thương mại cho môi trường công sở',
          level: 'Intermediate',
          progress: 30,
          nextClass: {
            date: '2024-01-16',
            time: '18:30',
            teacher: 'Mr. David Wilson',
            room: 'B205'
          },
          totalClasses: 16,
          completedClasses: 5
        }
      ]);

      setUpcomingSchedules([
        {
          id: 1,
          course_name: 'English for Beginners',
          teacher_name: 'Ms. Sarah Johnson',
          schedule_date: '2024-01-15',
          start_time: '19:00',
          end_time: '20:30',
          room: 'A101',
          status: 'scheduled'
        },
        {
          id: 2,
          course_name: 'Business English',
          teacher_name: 'Mr. David Wilson',
          schedule_date: '2024-01-16',
          start_time: '18:30',
          end_time: '20:00',
          room: 'B205',
          status: 'scheduled'
        }
      ]);

      setAssignments([
        {
          id: 1,
          title: 'Grammar Exercise - Present Tense',
          course_name: 'English for Beginners',
          due_date: '2024-01-18',
          status: 'pending'
        },
        {
          id: 2,
          title: 'Business Email Writing',
          course_name: 'Business English',
          due_date: '2024-01-20',
          status: 'submitted',
          score: 85
        }
      ]);

    } catch (error) {
      console.error('Error fetching student data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRateTeacher = (schedule: UpcomingSchedule) => {
    setSelectedSchedule(schedule);
    setShowRatingModal(true);
  };

  const submitRating = async () => {
    if (!selectedSchedule || rating === 0) return;

    try {
      // API call để submit rating
      console.log('Submitting rating:', {
        scheduleId: selectedSchedule.id,
        rating,
        comment
      });

      setShowRatingModal(false);
      setRating(0);
      setComment('');
      setSelectedSchedule(null);
    } catch (error) {
      console.error('Error submitting rating:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Fetch student schedule data
  const fetchStudentSchedule = async () => {
    try {
      const response = await fetch('/api/student/schedule?view=all', {
        method: 'GET',
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setStudentSchedules(data.schedules || []);
        setScheduleStats(data.statistics || {});
      } else {
        console.error('Failed to fetch student schedule');
        // Fallback to mock data
        setStudentSchedules([
          {
            id: 1,
            course_name: 'English for Beginners',
            teacher_name: 'Nguyễn Văn Giáo',
            day_of_week: 'Monday',
            start_time: '19:00',
            end_time: '20:30',
            room_name: 'A101',
            status: 'scheduled',
            attendance_rate: 95,
          },
          {
            id: 2,
            course_name: 'Business English',
            teacher_name: 'Trần Thị Lan',
            day_of_week: 'Wednesday',
            start_time: '18:30',
            end_time: '20:00',
            room_name: 'B205',
            status: 'scheduled',
            attendance_rate: 88,
          },
        ]);
        setScheduleStats({
          total_courses: 2,
          upcoming_classes: 8,
          completed_classes: 12,
          overall_attendance_rate: 92,
        });
      }
    } catch (error) {
      console.error('Error fetching student schedule:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'submitted': return 'bg-blue-100 text-blue-800';
      case 'graded': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Chưa nộp';
      case 'submitted': return 'Đã nộp';
      case 'graded': return 'Đã chấm';
      default: return status;
    }
  };

  if (loading) {
    return (
      <Layout title="Dashboard Học viên">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Dashboard Học viên">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Chào mừng, {user?.full_name}
            </h1>
            <p className="text-gray-600">
              Theo dõi tiến độ học tập và lịch học của bạn
            </p>
          </div>
          
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { key: 'overview', label: 'Tổng quan', icon: '📊' },
              // { key: 'courses', label: 'Khóa học', icon: '📚' },
              // { key: 'schedule', label: 'Lịch học', icon: '📅' },
              // { key: 'assignments', label: 'Bài tập', icon: '📝' },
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="p-6">
                <div className="flex items-center">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-600">Khóa học đang học</p>
                    <p className="text-2xl font-bold text-gray-900">{enrolledCourses.length}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">📚</span>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-600">Lớp học tuần này</p>
                    <p className="text-2xl font-bold text-gray-900">{upcomingSchedules.length}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">📅</span>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-600">Bài tập chưa nộp</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {assignments.filter(a => a.status === 'pending').length}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <span className="text-2xl">📝</span>
                  </div>
                </div>
              </Card>
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Upcoming Classes */}
              <Card title="Lịch học sắp tới" padding="lg">
                <div className="space-y-4">
                  {upcomingSchedules.slice(0, 3).map((schedule) => (
                    <div key={schedule.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <h4 className="font-medium text-gray-900">{schedule.course_name}</h4>
                        <p className="text-sm text-gray-600">
                          {formatDate(schedule.schedule_date)} • {schedule.start_time} - {schedule.end_time}
                        </p>
                        <p className="text-sm text-gray-600">
                          Giáo viên: {schedule.teacher_name} • Phòng: {schedule.room}
                        </p>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleRateTeacher(schedule)}
                      >
                        Đánh giá
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Course Progress */}
              <Card title="Tiến độ học tập" padding="lg">
                <div className="space-y-4">
                  {enrolledCourses.map((course) => (
                    <div key={course.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-gray-900">{course.name}</h4>
                        <span className="text-sm text-gray-600">{course.progress}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${course.progress}%` }}
                        />
                      </div>
                      <p className="text-sm text-gray-600">
                        {course.completedClasses}/{course.totalClasses} buổi học
                      </p>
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
            {/* Schedule Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <StatCard
                title="Tổng khóa học"
                value={scheduleStats.total_courses || 0}
                icon="📚"
                color="blue"
              />
              <StatCard
                title="Lớp sắp tới"
                value={scheduleStats.upcoming_classes || 0}
                icon="📅"
                color="green"
              />
              <StatCard
                title="Lớp đã hoàn thành"
                value={scheduleStats.completed_classes || 0}
                icon="✅"
                color="purple"
              />
              <StatCard
                title="Tỷ lệ tham gia"
                value={`${scheduleStats.overall_attendance_rate || 0}%`}
                icon="📊"
                color="yellow"
              />
            </div>

            {/* Calendar View */}
            <Calendar
              events={studentSchedules.map(schedule => ({
                id: schedule.id,
                title: schedule.course_name,
                date: new Date().toISOString().split('T')[0], // Mock date
                startTime: schedule.start_time,
                endTime: schedule.end_time,
                status: schedule.status,
                type: 'class' as const,
                description: `Giáo viên: ${schedule.teacher_name}`,
                room: schedule.room_name,
              }))}
              onEventClick={(event) => {
                console.log('Schedule event clicked:', event);
                // TODO: Show schedule details
              }}
              onDateClick={(date) => {
                console.log('Date clicked:', date);
              }}
            />

            {/* Schedule Details Table */}
            <Card title="Chi tiết lịch học" padding="lg">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Khóa học
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Giáo viên
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Thời gian
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Phòng học
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tỷ lệ tham gia
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Trạng thái
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {studentSchedules.map((schedule) => (
                      <tr key={schedule.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {schedule.course_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {schedule.teacher_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {schedule.day_of_week} {schedule.start_time}-{schedule.end_time}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {schedule.room_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {schedule.attendance_rate}%
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            schedule.status === 'scheduled'
                              ? 'bg-blue-100 text-blue-800'
                              : schedule.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {schedule.status === 'scheduled' ? 'Đã lên lịch' :
                             schedule.status === 'completed' ? 'Hoàn thành' : 'Đã hủy'}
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

        {/* Other tabs content would go here */}
        {activeTab !== 'overview' && activeTab !== 'schedule' && (
          <div className="text-center py-12">
            <p className="text-gray-500">
              Nội dung tab "{activeTab}" đang được phát triển...
            </p>
          </div>
        )}
      </div>

      {/* Rating Modal */}
      <Modal
        isOpen={showRatingModal}
        onClose={() => setShowRatingModal(false)}
        title="Đánh giá giáo viên"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setShowRatingModal(false)}
            >
              Hủy
            </Button>
            <Button
              variant="primary"
              onClick={submitRating}
              disabled={rating === 0}
            >
              Gửi đánh giá
            </Button>
          </>
        }
      >
        {selectedSchedule && (
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-600">Khóa học</p>
              <p className="font-medium">{selectedSchedule.course_name}</p>
            </div>
            
            <div>
              <p className="text-sm text-gray-600">Giáo viên</p>
              <p className="font-medium">{selectedSchedule.teacher_name}</p>
            </div>

            <div>
              <p className="text-sm text-gray-600 mb-2">Đánh giá</p>
              <StarRating
                rating={rating}
                interactive={true}
                onRatingChange={setRating}
              />
            </div>

            <div>
              <p className="text-sm text-gray-600 mb-2">Nhận xét</p>
              <Input
                type="textarea"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Chia sẻ trải nghiệm của bạn về buổi học..."
                rows={4}
              />
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default StudentDashboard;
