'use client';

import React, { useState, useEffect } from 'react';
import { Layout } from '@/components/layout';
import { Card, Table, Button, Modal, StarRating, Input } from '@/components/ui';

interface CompletedSchedule {
  id: number;
  course_name: string;
  teacher_name: string;
  teacher_id: number;
  schedule_date: string;
  start_time: string;
  end_time: string;
  has_rating: number;
}

interface TeacherRating {
  teacher_id: number;
  teacher_name: string;
  total_ratings: number;
  average_rating: number;
  latest_rating_date: string;
}

/**
 * Trang đánh giá giáo viên
 */
const RatingsPage: React.FC = () => {
  const [completedSchedules, setCompletedSchedules] = useState<CompletedSchedule[]>([]);
  const [teacherRatings, setTeacherRatings] = useState<TeacherRating[]>([]);
  const [loading, setLoading] = useState(true);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<CompletedSchedule | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Lấy dữ liệu
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [schedulesResponse, ratingsResponse] = await Promise.all([
        fetch('/api/schedules/completed'),
        fetch('/api/ratings')
      ]);

      if (schedulesResponse.ok) {
        const schedulesData = await schedulesResponse.json();
        setCompletedSchedules(schedulesData.schedules);
      }

      if (ratingsResponse.ok) {
        const ratingsData = await ratingsResponse.json();
        setTeacherRatings(ratingsData.ratings);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Mở modal đánh giá
  const openRatingModal = (schedule: CompletedSchedule) => {
    setSelectedSchedule(schedule);
    setRating(5);
    setComment('');
    setShowRatingModal(true);
  };

  // Xử lý submit đánh giá
  const handleSubmitRating = async () => {
    if (!selectedSchedule) return;

    setSubmitting(true);

    try {
      const response = await fetch('/api/ratings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          scheduleId: selectedSchedule.id,
          teacherId: selectedSchedule.teacher_id,
          rating,
          comment: comment.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        alert('Đánh giá thành công!');
        setShowRatingModal(false);
        fetchData(); // Refresh data
      } else {
        alert(data.error || 'Đánh giá thất bại');
      }
    } catch (error) {
      console.error('Rating error:', error);
      alert('Lỗi kết nối, vui lòng thử lại');
    } finally {
      setSubmitting(false);
    }
  };

  // Định dạng ngày
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  // Định dạng thời gian
  const formatTime = (time: string) => {
    return time.substring(0, 5);
  };

  // Cấu hình columns cho bảng lịch đã hoàn thành
  const scheduleColumns = [
    {
      key: 'course_name',
      title: 'Khóa học',
      render: (value: string, record: CompletedSchedule) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-sm text-gray-500">
            Giáo viên: {record.teacher_name}
          </div>
        </div>
      ),
    },
    {
      key: 'schedule_date',
      title: 'Ngày học',
      render: (value: string, record: CompletedSchedule) => (
        <div>
          <div className="font-medium">{formatDate(value)}</div>
          <div className="text-sm text-gray-500">
            {formatTime(record.start_time)} - {formatTime(record.end_time)}
          </div>
        </div>
      ),
      align: 'center' as const,
    },
    {
      key: 'has_rating',
      title: 'Trạng thái',
      render: (value: number, record: CompletedSchedule) => (
        <div className="text-center">
          {value ? (
            <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
              Đã đánh giá
            </span>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => openRatingModal(record)}
            >
              Đánh giá
            </Button>
          )}
        </div>
      ),
      align: 'center' as const,
    },
  ];

  // Cấu hình columns cho bảng rating giáo viên
  const teacherColumns = [
    {
      key: 'teacher_name',
      title: 'Giáo viên',
      render: (value: string) => (
        <div className="font-medium text-gray-900">{value}</div>
      ),
    },
    {
      key: 'average_rating',
      title: 'Điểm trung bình',
      render: (value: number) => (
        <div className="flex items-center">
          <StarRating rating={value || 0} size="sm" />
        </div>
      ),
      align: 'center' as const,
    },
    {
      key: 'total_ratings',
      title: 'Số đánh giá',
      render: (value: number) => (
        <span className="font-medium">{value || 0}</span>
      ),
      align: 'center' as const,
    },
    {
      key: 'latest_rating_date',
      title: 'Đánh giá gần nhất',
      render: (value: string) => (
        value ? formatDate(value) : 'Chưa có'
      ),
      align: 'center' as const,
    },
  ];

  return (
    <Layout title="Đánh giá giáo viên">
      {/* Thống kê */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card padding="md">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">
              {completedSchedules.length}
            </div>
            <div className="text-sm text-gray-500">Buổi học đã hoàn thành</div>
          </div>
        </Card>
        
        <Card padding="md">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {completedSchedules.filter(s => s.has_rating).length}
            </div>
            <div className="text-sm text-gray-500">Đã đánh giá</div>
          </div>
        </Card>
        
        <Card padding="md">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {completedSchedules.filter(s => !s.has_rating).length}
            </div>
            <div className="text-sm text-gray-500">Chưa đánh giá</div>
          </div>
        </Card>
      </div>

      {/* Bảng lịch đã hoàn thành */}
      <div className="mb-8">
        <Card title="Buổi học đã hoàn thành" padding="none">
          <Table
            columns={scheduleColumns}
            data={completedSchedules}
            loading={loading}
            emptyText="Chưa có buổi học nào hoàn thành"
            striped
            hoverable
          />
        </Card>
      </div>

      {/* Bảng rating giáo viên */}
      <Card title="Xếp hạng giáo viên" padding="none">
        <Table
          columns={teacherColumns}
          data={teacherRatings}
          loading={loading}
          emptyText="Chưa có đánh giá nào"
          striped
          hoverable
        />
      </Card>

      {/* Modal đánh giá */}
      <Modal
        isOpen={showRatingModal}
        onClose={() => setShowRatingModal(false)}
        title="Đánh giá giáo viên"
        size="md"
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
              loading={submitting}
              onClick={handleSubmitRating}
            >
              Gửi đánh giá
            </Button>
          </>
        }
      >
        {selectedSchedule && (
          <div className="space-y-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-semibold text-lg text-gray-900 mb-2">
                {selectedSchedule.course_name}
              </h4>
              <div className="text-sm text-gray-600 space-y-1">
                <div>Giáo viên: {selectedSchedule.teacher_name}</div>
                <div>Ngày học: {formatDate(selectedSchedule.schedule_date)}</div>
                <div>
                  Thời gian: {formatTime(selectedSchedule.start_time)} - {formatTime(selectedSchedule.end_time)}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Điểm đánh giá *
              </label>
              <StarRating
                rating={rating}
                interactive
                onRatingChange={setRating}
                size="lg"
                className="justify-center"
              />
              <div className="text-center mt-2 text-sm text-gray-500">
                {rating} / 5 sao
              </div>
            </div>

            <div>
              <Input
                label="Nhận xét (tùy chọn)"
                type="textarea"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Chia sẻ trải nghiệm của bạn về buổi học này..."
                rows={4}
              />
            </div>

            <div className="text-sm text-gray-500">
              <p>• Đánh giá của bạn sẽ giúp cải thiện chất lượng giảng dạy</p>
              <p>• Thông tin đánh giá sẽ được bảo mật</p>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default RatingsPage;
