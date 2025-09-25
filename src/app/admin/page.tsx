'use client';

import React, { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Card, Table } from '@/components/ui';

interface Enrollment {
  id: number;
  student_name: string;
  student_email: string;
  student_phone: string;
  course_name: string;
  course_level: string;
  duration_weeks: number;
  price: number;
  status: 'active' | 'completed' | 'cancelled';
  enrollment_date: string;
}

/**
 * Trang quản lý đăng ký cho admin
 */
const AdminPage: React.FC = () => {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  // Lấy danh sách đăng ký
  useEffect(() => {
    fetchEnrollments();
  }, []);

  const fetchEnrollments = async () => {
    try {
      const response = await fetch('/api/enrollments');
      const data = await response.json();
      
      if (response.ok) {
        setEnrollments(data.enrollments);
      } else {
        console.error('Error fetching enrollments:', data.error);
      }
    } catch (error) {
      console.error('Error fetching enrollments:', error);
    } finally {
      setLoading(false);
    }
  };

  // Format price
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US');
  };

  // Format level
  const formatLevel = (level: string) => {
    const levelMap = {
      beginner: 'Beginner',
      intermediate: 'Intermediate',
      advanced: 'Advanced',
    };
    return levelMap[level as keyof typeof levelMap] || level;
  };

  // Format status
  const formatStatus = (status: string) => {
    const statusMap = {
      active: 'Active',
      completed: 'Completed',
      cancelled: 'Cancelled',
    };
    return statusMap[status as keyof typeof statusMap] || status;
  };

  // Màu sắc cho status
  const getStatusColor = (status: string) => {
    const colorMap = {
      active: 'bg-green-100 text-green-800',
      completed: 'bg-blue-100 text-blue-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return colorMap[status as keyof typeof colorMap] || 'bg-gray-100 text-gray-800';
  };

  // Cấu hình columns cho table
  const columns = [
    {
      key: 'student_name',
      title: 'Học viên',
      render: (value: string, record: Enrollment) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-sm text-gray-500">{record.student_email}</div>
          {record.student_phone && (
            <div className="text-sm text-gray-500">{record.student_phone}</div>
          )}
        </div>
      ),
    },
    {
      key: 'course_name',
      title: 'Khóa học',
      render: (value: string, record: Enrollment) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-sm text-gray-500">
            {formatLevel(record.course_level)} • {record.duration_weeks} tuần
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      title: 'Học phí',
      render: (value: number) => (
        <span className="font-medium text-blue-600">
          {formatPrice(value)}
        </span>
      ),
      align: 'right' as const,
    },
    {
      key: 'status',
      title: 'Trạng thái',
      render: (value: string) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(value)}`}>
          {formatStatus(value)}
        </span>
      ),
      align: 'center' as const,
    },
    {
      key: 'enrollment_date',
      title: 'Ngày đăng ký',
      render: (value: string) => formatDate(value),
      align: 'center' as const,
    },
  ];

  // Thống kê
  const stats = {
    total: enrollments.length,
    active: enrollments.filter(e => e.status === 'active').length,
    completed: enrollments.filter(e => e.status === 'completed').length,
    cancelled: enrollments.filter(e => e.status === 'cancelled').length,
    totalRevenue: enrollments
      .filter(e => e.status !== 'cancelled')
      .reduce((sum, e) => sum + e.price, 0),
  };

  return (
    <Layout title="Quản lý đăng ký">
      {/* Thống kê tổng quan */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
        <Card padding="md">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
            <div className="text-sm text-gray-500">Tổng đăng ký</div>
          </div>
        </Card>
        
        <Card padding="md">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{stats.active}</div>
            <div className="text-sm text-gray-500">Đang học</div>
          </div>
        </Card>
        
        <Card padding="md">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.completed}</div>
            <div className="text-sm text-gray-500">Hoàn thành</div>
          </div>
        </Card>
        
        <Card padding="md">
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{stats.cancelled}</div>
            <div className="text-sm text-gray-500">Đã hủy</div>
          </div>
        </Card>
        
        <Card padding="md">
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">
              {formatPrice(stats.totalRevenue)}
            </div>
            <div className="text-sm text-gray-500">Doanh thu</div>
          </div>
        </Card>
      </div>

      {/* Bảng danh sách đăng ký */}
      <Card title="Danh sách đăng ký" padding="none">
        <Table
          columns={columns}
          data={enrollments}
          loading={loading}
          emptyText="Chưa có đăng ký nào"
          striped
          hoverable
        />
      </Card>
    </Layout>
  );
};

export default AdminPage;
