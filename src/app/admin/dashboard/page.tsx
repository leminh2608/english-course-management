'use client';

import React, { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { StatCard, Chart, Button, Table, Modal, Input, Card } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';

interface AdminStats {
  overview: {
    totalUsers: number;
    totalStudents: number;
    totalTeachers: number;
    totalCourses: number;
    totalEnrollments: number;
    recentEnrollments: number;
  };
  changes: {
    users: { value: number; type: 'increase' | 'decrease'; period: string };
    students: { value: number; type: 'increase' | 'decrease'; period: string };
    teachers: { value: number; type: 'increase' | 'decrease'; period: string };
    enrollments: { value: number; type: 'increase' | 'decrease'; period: string };
  };
  revenue: {
    monthly: Array<{ month: string; revenue: number }>;
    total: number;
    change: { value: number; type: 'increase' | 'decrease'; period: string };
  };
  topCourses: Array<{ name: string; enrollments: number }>;
}

interface User {
  id: number;
  email: string;
  full_name: string;
  role: 'student' | 'teacher' | 'admin';
  phone?: string;
  created_at: string;
  enrolledCourses?: number;
  teachingClasses?: number;
  averageRating?: number;
}

/**
 * Dashboard Admin - Tổng quan hệ thống
 */
const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'schedules' | 'courses' | 'reports'>('overview');
  const [userFilter, setUserFilter] = useState<'all' | 'student' | 'teacher'>('all');
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [schedulesLoading, setSchedulesLoading] = useState(false);
  const [scheduleView, setScheduleView] = useState<'all' | 'conflicts' | 'upcoming'>('all');
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<any>(null);

  // Lấy dữ liệu thống kê
  useEffect(() => {
    fetchStats();
  }, []);

  // Lấy dữ liệu schedules khi tab schedules được chọn
  useEffect(() => {
    if (activeTab === 'schedules') {
      fetchSchedules();
    }
  }, [activeTab, scheduleView]);

  // Lấy danh sách users khi tab users được chọn
  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    }
  }, [activeTab, userFilter]);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/admin/stats');
      const data = await response.json();
      
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    setUsersLoading(true);
    try {
      const role = userFilter === 'all' ? '' : userFilter;
      const response = await fetch(`/api/admin/users?role=${role}&limit=20`);
      const data = await response.json();
      
      if (data.success) {
        setUsers(data.users);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setUsersLoading(false);
    }
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setShowUserModal(true);
  };

  const handleEditSchedule = (schedule: any) => {
    setSelectedSchedule(schedule);
    setShowScheduleModal(true);
  };

  const handleDeleteSchedule = async (scheduleId: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa lịch học này?')) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/schedule/${scheduleId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        // Refresh schedules list
        fetchSchedules();
        alert('Xóa lịch học thành công!');
      } else {
        alert('Có lỗi xảy ra khi xóa lịch học. Vui lòng thử lại.');
      }
    } catch (error) {
      console.error('Error deleting schedule:', error);
      alert('Có lỗi xảy ra khi xóa lịch học. Vui lòng thử lại.');
    }
  };

  const handleSaveSchedule = async (scheduleData: any) => {
    try {
      const url = selectedSchedule
        ? `/api/admin/schedule/${selectedSchedule.id}`
        : '/api/admin/schedule';

      const method = selectedSchedule ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(scheduleData),
      });

      if (response.ok) {
        // Refresh schedules list
        fetchSchedules();
        setShowScheduleModal(false);
        setSelectedSchedule(null);
        alert(selectedSchedule ? 'Cập nhật lịch học thành công!' : 'Tạo lịch học thành công!');
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Có lỗi xảy ra. Vui lòng thử lại.');
      }
    } catch (error) {
      console.error('Error saving schedule:', error);
      alert('Có lỗi xảy ra. Vui lòng thử lại.');
    }
  };

  // Lấy dữ liệu schedules
  const fetchSchedules = async () => {
    try {
      setSchedulesLoading(true);
      const response = await fetch(`/api/admin/schedule?view=${scheduleView}`, {
        method: 'GET',
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setSchedules(data.schedules || []);
      } else {
        console.error('Failed to fetch schedules');
        // Fallback to mock data
        setSchedules([
          {
            id: 1,
            course_name: 'English for Beginners',
            teacher_name: 'Nguyễn Văn Giáo',
            day_of_week: 'Monday',
            start_time: '19:00',
            end_time: '20:30',
            room_name: 'A101',
            enrolled_students: 15,
            status: 'scheduled',
          },
          {
            id: 2,
            course_name: 'Business English',
            teacher_name: 'Trần Thị Lan',
            day_of_week: 'Wednesday',
            start_time: '18:30',
            end_time: '20:00',
            room_name: 'B205',
            enrolled_students: 12,
            status: 'scheduled',
          },
        ]);
      }
    } catch (error) {
      console.error('Error fetching schedules:', error);
    } finally {
      setSchedulesLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US');
  };

  if (loading) {
    return (
      <Layout title="Dashboard Admin">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Dashboard Admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome, {user?.full_name}
            </h1>
            <p className="text-gray-600">
              English Course Management System Overview
            </p>
          </div>
          <div className="flex space-x-3">
            <Button variant="secondary">
              Export Report
            </Button>
            <Button variant="primary">
              System Settings
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8 overflow-x-auto">
            {[
              { key: 'overview', label: 'Tổng quan', icon: '📊' },
              { key: 'users', label: 'Người dùng', icon: '👥' },
              { key: 'schedules', label: 'Lịch học', icon: '📅' },
              { key: 'courses', label: 'Khóa học', icon: '📚' },
              { key: 'reports', label: 'Báo cáo', icon: '📈' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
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
        {activeTab === 'overview' && stats && (
          <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="Tổng người dùng"
                value={stats.overview.totalUsers}
                change={stats.changes.users}
                color="blue"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                }
              />
              
              <StatCard
                title="Học viên"
                value={stats.overview.totalStudents}
                change={stats.changes.students}
                color="green"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                  </svg>
                }
              />
              
              <StatCard
                title="Teachers"
                value={stats.overview.totalTeachers}
                change={stats.changes.teachers}
                color="purple"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                }
              />

              <StatCard
                title="Monthly Revenue"
                value={formatCurrency(stats.revenue.total)}
                change={stats.revenue.change}
                color="yellow"
                icon={
                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                }
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Chart
                title="Doanh thu theo tháng"
                type="line"
                data={stats.revenue.monthly.map(item => ({
                  label: item.month,
                  value: item.revenue / 1000000, // Convert to millions
                }))}
              />
              
              <Chart
                title="Top khóa học được đăng ký"
                type="bar"
                data={stats.topCourses.map(course => ({
                  label: course.name,
                  value: course.enrollments,
                  color: 'bg-blue-500'
                }))}
              />
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            {/* User Filters */}
            <div className="flex items-center justify-between">
              <div className="flex space-x-4">
                {[
                  { key: 'all', label: 'Tất cả' },
                  { key: 'student', label: 'Học viên' },
                  { key: 'teacher', label: 'Giáo viên' },
                ].map((filter) => (
                  <button
                    key={filter.key}
                    onClick={() => setUserFilter(filter.key as any)}
                    className={`px-4 py-2 rounded-lg font-medium ${
                      userFilter === filter.key
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
              
              <Button variant="primary">
                Thêm người dùng
              </Button>
            </div>

            {/* Users Table */}
            {usersLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <Table
                columns={[
                  { key: 'full_name', title: 'Họ tên' },
                  { key: 'email', title: 'Email' },
                  { key: 'role', title: 'Vai trò' },
                  { key: 'stats', title: 'Thống kê' },
                  { key: 'created_at', title: 'Ngày tạo' },
                  { key: 'actions', title: 'Thao tác' },
                ]}
                data={users.map(user => ({
                  ...user,
                  role: user.role === 'student' ? 'Học viên' : user.role === 'teacher' ? 'Giáo viên' : 'Admin',
                  stats: user.role === 'student' 
                    ? `${user.enrolledCourses || 0} khóa học`
                    : user.role === 'teacher'
                    ? `${user.teachingClasses || 0} lớp, ${(user.averageRating || 0).toFixed(1)}⭐`
                    : '-',
                  created_at: formatDate(user.created_at),
                  actions: (
                    <div className="flex space-x-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleEditUser(user)}
                      >
                        Sửa
                      </Button>
                    </div>
                  )
                }))}
              />
            )}
          </div>
        )}

        {/* Schedules Tab */}
        {activeTab === 'schedules' && (
          <div className="space-y-6">
            {/* Schedule Filters */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <h3 className="text-lg font-semibold text-gray-900">Quản lý lịch học</h3>
                <div className="flex items-center space-x-2">
                  {(['all', 'upcoming', 'conflicts'] as const).map((view) => (
                    <button
                      key={view}
                      onClick={() => setScheduleView(view)}
                      className={`px-3 py-1 text-sm rounded-md transition-colors ${
                        scheduleView === view
                          ? 'bg-blue-100 text-blue-700 font-medium'
                          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                      }`}
                    >
                      {view === 'all' ? 'Tất cả' : view === 'upcoming' ? 'Sắp tới' : 'Xung đột'}
                    </button>
                  ))}
                </div>
              </div>
              <Button
                variant="primary"
                onClick={() => {
                  setSelectedSchedule(null);
                  setShowScheduleModal(true);
                }}
              >
                Tạo lịch học mới
              </Button>
            </div>

            {/* Schedules Table */}
            <Card title="Danh sách lịch học" padding="lg">
              {schedulesLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : schedules.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-gray-400 mb-4">
                    <svg className="mx-auto h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Chưa có lịch học nào</h3>
                  <p className="text-gray-500 mb-4">Bắt đầu bằng cách tạo lịch học mới cho các khóa học.</p>
                  <Button
                    variant="primary"
                    onClick={() => {
                      setSelectedSchedule(null);
                      setShowScheduleModal(true);
                    }}
                  >
                    Tạo lịch học đầu tiên
                  </Button>
                </div>
              ) : (
                <Table
                  columns={[
                    { key: 'course_name', title: 'Khóa học' },
                    { key: 'teacher_name', title: 'Giáo viên' },
                    { key: 'schedule_time', title: 'Thời gian' },
                    { key: 'room_name', title: 'Phòng học' },
                    { key: 'enrolled_students', title: 'Học viên' },
                    { key: 'status', title: 'Trạng thái' },
                    { key: 'actions', title: 'Thao tác' },
                  ]}
                  data={schedules.map(schedule => ({
                    ...schedule,
                    schedule_time: `${schedule.day_of_week || 'N/A'} ${schedule.start_time || ''}-${schedule.end_time || ''}`,
                    room_name: schedule.room_name || 'Chưa xác định',
                    enrolled_students: schedule.enrolled_students || 0,
                    status: (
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
                    ),
                    actions: (
                      <div className="flex space-x-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleEditSchedule(schedule)}
                        >
                          Sửa
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleDeleteSchedule(schedule.id)}
                        >
                          Xóa
                        </Button>
                      </div>
                    )
                  }))}
                />
              )}
            </Card>
          </div>
        )}

        {/* Courses Tab */}
        {activeTab === 'courses' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Quản lý khóa học</h3>
              <Button variant="primary">
                Tạo khóa học mới
              </Button>
            </div>

            <Card title="Danh sách khóa học" padding="lg">
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <svg className="mx-auto h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Quản lý khóa học</h3>
                <p className="text-gray-500 mb-4">Tính năng quản lý khóa học đang được phát triển.</p>
                <p className="text-sm text-gray-400">Hiện tại bạn có thể xem danh sách khóa học tại trang Khóa học.</p>
              </div>
            </Card>
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Báo cáo và thống kê</h3>
              <div className="flex space-x-3">
                <Button variant="secondary">
                  Xuất Excel
                </Button>
                <Button variant="primary">
                  Tạo báo cáo
                </Button>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card title="Tổng quan hôm nay" padding="lg">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Đăng ký mới:</span>
                    <span className="font-semibold text-green-600">+5</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Lớp học:</span>
                    <span className="font-semibold text-blue-600">12</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Doanh thu:</span>
                    <span className="font-semibold text-yellow-600">2.5M VND</span>
                  </div>
                </div>
              </Card>

              <Card title="Hiệu suất tuần này" padding="lg">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Tỷ lệ tham gia:</span>
                    <span className="font-semibold text-green-600">85%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Điểm trung bình:</span>
                    <span className="font-semibold text-blue-600">7.8/10</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Hoàn thành:</span>
                    <span className="font-semibold text-purple-600">92%</span>
                  </div>
                </div>
              </Card>

              <Card title="Xu hướng tháng" padding="lg">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Tăng trưởng:</span>
                    <span className="font-semibold text-green-600">+15%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Khóa học mới:</span>
                    <span className="font-semibold text-blue-600">3</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Đánh giá TB:</span>
                    <span className="font-semibold text-yellow-600">4.6/5</span>
                  </div>
                </div>
              </Card>
            </div>

            {/* Detailed Reports */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card title="Báo cáo chi tiết" padding="lg">
                <div className="space-y-4">
                  <div className="border-l-4 border-blue-500 pl-4">
                    <h4 className="font-medium text-gray-900">Báo cáo học viên</h4>
                    <p className="text-sm text-gray-600">Thống kê chi tiết về học viên, tỷ lệ tham gia, kết quả học tập</p>
                    <Button variant="secondary" size="sm" className="mt-2">
                      Xem chi tiết
                    </Button>
                  </div>

                  <div className="border-l-4 border-green-500 pl-4">
                    <h4 className="font-medium text-gray-900">Báo cáo giáo viên</h4>
                    <p className="text-sm text-gray-600">Hiệu suất giảng dạy, đánh giá từ học viên, lịch trình</p>
                    <Button variant="secondary" size="sm" className="mt-2">
                      Xem chi tiết
                    </Button>
                  </div>

                  <div className="border-l-4 border-yellow-500 pl-4">
                    <h4 className="font-medium text-gray-900">Báo cáo doanh thu</h4>
                    <p className="text-sm text-gray-600">Doanh thu theo khóa học, theo thời gian, dự báo</p>
                    <Button variant="secondary" size="sm" className="mt-2">
                      Xem chi tiết
                    </Button>
                  </div>
                </div>
              </Card>

              <Card title="Hoạt động gần đây" padding="lg">
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                    <div>
                      <p className="text-sm text-gray-900">Học viên mới đăng ký khóa IELTS Cơ Bản</p>
                      <p className="text-xs text-gray-500">5 phút trước</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                    <div>
                      <p className="text-sm text-gray-900">Lịch học mới được tạo cho lớp A1</p>
                      <p className="text-xs text-gray-500">15 phút trước</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
                    <div>
                      <p className="text-sm text-gray-900">Giáo viên Nguyễn Văn Giáo cập nhật điểm</p>
                      <p className="text-xs text-gray-500">30 phút trước</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
                    <div>
                      <p className="text-sm text-gray-900">Báo cáo tháng 12 đã được tạo</p>
                      <p className="text-xs text-gray-500">1 giờ trước</p>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>

      {/* User Edit Modal */}
      <Modal
        isOpen={showUserModal}
        onClose={() => setShowUserModal(false)}
        title="Chỉnh sửa thông tin người dùng"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            Chức năng chỉnh sửa người dùng đang được phát triển...
          </p>
        </div>
      </Modal>

      {/* Schedule Modal */}
      <Modal
        isOpen={showScheduleModal}
        onClose={() => {
          setShowScheduleModal(false);
          setSelectedSchedule(null);
        }}
        title={selectedSchedule ? 'Chỉnh sửa lịch học' : 'Tạo lịch học mới'}
        size="lg"
      >
        <ScheduleForm
          schedule={selectedSchedule}
          onSave={handleSaveSchedule}
          onCancel={() => {
            setShowScheduleModal(false);
            setSelectedSchedule(null);
          }}
        />
      </Modal>
    </Layout>
  );
};

// Schedule Form Component
interface ScheduleFormProps {
  schedule?: any;
  onSave: (data: any) => void;
  onCancel: () => void;
}

const ScheduleForm: React.FC<ScheduleFormProps> = ({ schedule, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    course_id: schedule?.course_id || '',
    teacher_id: schedule?.teacher_id || '',
    room_id: schedule?.room_id || '',
    day_of_week: schedule?.day_of_week || 'Monday',
    start_time: schedule?.start_time || '09:00',
    end_time: schedule?.end_time || '10:30',
    schedule_date: schedule?.schedule_date || '',
    notes: schedule?.notes || '',
  });

  const [courses, setCourses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Load courses, teachers, and rooms for the form
    const loadFormData = async () => {
      try {
        // Mock data for now - replace with actual API calls
        setCourses([
          { id: 1, name: 'Tiếng Anh Cơ Bản A1' },
          { id: 2, name: 'Tiếng Anh Giao Tiếp A2' },
          { id: 3, name: 'Tiếng Anh Thương Mại B1' },
          { id: 4, name: 'IELTS Cơ Bản' },
        ]);

        setTeachers([
          { id: 2, full_name: 'Nguyễn Văn Giáo' },
          { id: 3, full_name: 'Trần Thị Lan' },
        ]);

        setRooms([
          { id: 1, name: 'A101' },
          { id: 2, name: 'A102' },
          { id: 3, name: 'B205' },
          { id: 4, name: 'B206' },
          { id: 5, name: 'C301' },
          { id: 6, name: 'C302' },
          { id: 7, name: 'D401' },
          { id: 8, name: 'LAB01' },
        ]);
      } catch (error) {
        console.error('Error loading form data:', error);
      }
    };

    loadFormData();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Validate form
    if (!formData.course_id || !formData.teacher_id || !formData.room_id) {
      alert('Vui lòng điền đầy đủ thông tin bắt buộc.');
      setLoading(false);
      return;
    }

    onSave(formData);
    setLoading(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Course Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Khóa học <span className="text-red-500">*</span>
          </label>
          <select
            name="course_id"
            value={formData.course_id}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
            required
          >
            <option value="">Chọn khóa học</option>
            {courses.map(course => (
              <option key={course.id} value={course.id}>
                {course.name}
              </option>
            ))}
          </select>
        </div>

        {/* Teacher Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Giáo viên <span className="text-red-500">*</span>
          </label>
          <select
            name="teacher_id"
            value={formData.teacher_id}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
            required
          >
            <option value="">Chọn giáo viên</option>
            {teachers.map(teacher => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.full_name}
              </option>
            ))}
          </select>
        </div>

        {/* Room Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Phòng học <span className="text-red-500">*</span>
          </label>
          <select
            name="room_id"
            value={formData.room_id}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
            required
          >
            <option value="">Chọn phòng học</option>
            {rooms.map(room => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))}
          </select>
        </div>

        {/* Day of Week */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Ngày trong tuần
          </label>
          <select
            name="day_of_week"
            value={formData.day_of_week}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
          >
            <option value="Monday">Thứ 2</option>
            <option value="Tuesday">Thứ 3</option>
            <option value="Wednesday">Thứ 4</option>
            <option value="Thursday">Thứ 5</option>
            <option value="Friday">Thứ 6</option>
            <option value="Saturday">Thứ 7</option>
            <option value="Sunday">Chủ nhật</option>
          </select>
        </div>

        {/* Start Time */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Giờ bắt đầu
          </label>
          <input
            type="time"
            name="start_time"
            value={formData.start_time}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
          />
        </div>

        {/* End Time */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Giờ kết thúc
          </label>
          <input
            type="time"
            name="end_time"
            value={formData.end_time}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
          />
        </div>
      </div>

      {/* Schedule Date */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Ngày học cụ thể (tùy chọn)
        </label>
        <input
          type="date"
          name="schedule_date"
          value={formData.schedule_date}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
        />
      </div>

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Ghi chú
        </label>
        <textarea
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
          placeholder="Nhập ghi chú về lịch học..."
        />
      </div>

      {/* Form Actions */}
      <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={loading}
        >
          Hủy
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={loading}
        >
          {schedule ? 'Cập nhật' : 'Tạo mới'}
        </Button>
      </div>
    </form>
  );
};

export default AdminDashboard;
