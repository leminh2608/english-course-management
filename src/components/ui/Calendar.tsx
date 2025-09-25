'use client';

import React, { useState } from 'react';
import Button from './Button';

interface CalendarEvent {
  id: number;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  type?: 'class' | 'meeting' | 'other';
  description?: string;
  students_count?: number;
  room?: string;
  course_name?: string;
}

interface CalendarProps {
  events: CalendarEvent[];
  onEventClick?: (event: CalendarEvent) => void;
  onDateClick?: (date: string) => void;
  loading?: boolean;
}

/**
 * Component Calendar để hiển thị lịch học/dạy
 */
const Calendar: React.FC<CalendarProps> = ({
  events,
  onEventClick,
  onDateClick,
  loading = false,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');

  // Lấy ngày đầu và cuối của tháng hiện tại
  const getMonthBounds = (date: Date) => {
    const start = new Date(date.getFullYear(), date.getMonth(), 1);
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    return { start, end };
  };

  // Lấy ngày đầu và cuối của tuần hiện tại
  const getWeekBounds = (date: Date) => {
    const start = new Date(date);
    start.setDate(date.getDate() - date.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { start, end };
  };

  // Tạo danh sách ngày trong tháng
  const generateMonthDays = () => {
    const { start, end } = getMonthBounds(currentDate);
    const days = [];
    
    // Thêm các ngày của tháng trước để fill tuần đầu
    const startDay = start.getDay();
    for (let i = startDay - 1; i >= 0; i--) {
      const date = new Date(start);
      date.setDate(start.getDate() - i - 1);
      days.push({ date, isCurrentMonth: false });
    }
    
    // Thêm các ngày của tháng hiện tại
    for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
      days.push({ date: new Date(date), isCurrentMonth: true });
    }
    
    // Thêm các ngày của tháng sau để fill tuần cuối
    const remainingDays = 42 - days.length; // 6 tuần x 7 ngày
    for (let i = 1; i <= remainingDays; i++) {
      const date = new Date(end);
      date.setDate(end.getDate() + i);
      days.push({ date, isCurrentMonth: false });
    }
    
    return days;
  };

  // Lấy events cho một ngày cụ thể
  const getEventsForDate = (date: Date) => {
    const dateString = date.toISOString().split('T')[0];
    return events.filter(event => event.date === dateString);
  };

  // Điều hướng tháng/tuần/ngày
  const navigate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    
    if (viewMode === 'month') {
      newDate.setMonth(currentDate.getMonth() + (direction === 'next' ? 1 : -1));
    } else if (viewMode === 'week') {
      newDate.setDate(currentDate.getDate() + (direction === 'next' ? 7 : -7));
    } else {
      newDate.setDate(currentDate.getDate() + (direction === 'next' ? 1 : -1));
    }
    
    setCurrentDate(newDate);
  };

  // Định dạng tiêu đề
  const getTitle = () => {
    if (viewMode === 'month') {
      return currentDate.toLocaleDateString('vi-VN', { 
        year: 'numeric', 
        month: 'long' 
      });
    } else if (viewMode === 'week') {
      const { start, end } = getWeekBounds(currentDate);
      return `${start.toLocaleDateString('vi-VN')} - ${end.toLocaleDateString('vi-VN')}`;
    } else {
      return currentDate.toLocaleDateString('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    }
  };

  // Màu sắc cho status
  const getStatusColor = (status: string) => {
    const colorMap = {
      scheduled: 'bg-blue-100 text-blue-800 border-blue-200',
      completed: 'bg-green-100 text-green-800 border-green-200',
      cancelled: 'bg-red-100 text-red-800 border-red-200',
    };
    return colorMap[status as keyof typeof colorMap] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  // Render event
  const renderEvent = (event: CalendarEvent) => (
    <div
      key={event.id}
      className={`text-xs p-1 mb-1 rounded border cursor-pointer hover:shadow-sm transition-shadow ${getStatusColor(event.status)}`}
      onClick={() => onEventClick?.(event)}
      title={`${event.title} (${event.startTime} - ${event.endTime})`}
    >
      <div className="font-medium truncate">{event.title}</div>
      <div className="truncate">{event.startTime} - {event.endTime}</div>
    </div>
  );

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-4"></div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-semibold text-gray-900">
              {getTitle()}
            </h2>
            <div className="flex items-center space-x-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('prev')}
              >
                ←
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCurrentDate(new Date())}
              >
                Hôm nay
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('next')}
              >
                →
              </Button>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {(['month', 'week', 'day'] as const).map((mode) => (
              <Button
                key={mode}
                variant={viewMode === mode ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setViewMode(mode)}
              >
                {mode === 'month' ? 'Tháng' : mode === 'week' ? 'Tuần' : 'Ngày'}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Calendar body */}
      <div className="p-4">
        {viewMode === 'month' && (
          <>
            {/* Days of week header */}
            <div className="grid grid-cols-7 gap-2 mb-2">
              {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((day) => (
                <div key={day} className="text-center text-sm font-medium text-gray-500 py-2">
                  {day}
                </div>
              ))}
            </div>
            
            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-2">
              {generateMonthDays().map(({ date, isCurrentMonth }, index) => {
                const dayEvents = getEventsForDate(date);
                const isToday = date.toDateString() === new Date().toDateString();
                
                return (
                  <div
                    key={index}
                    className={`min-h-[100px] p-2 border rounded cursor-pointer hover:bg-gray-50 transition-colors ${
                      isCurrentMonth ? 'bg-white' : 'bg-gray-50'
                    } ${isToday ? 'ring-2 ring-blue-500' : ''}`}
                    onClick={() => onDateClick?.(date.toISOString().split('T')[0])}
                  >
                    <div className={`text-sm font-medium mb-1 ${
                      isCurrentMonth ? 'text-gray-900' : 'text-gray-400'
                    } ${isToday ? 'text-blue-600' : ''}`}>
                      {date.getDate()}
                    </div>
                    <div className="space-y-1">
                      {dayEvents.slice(0, 3).map(renderEvent)}
                      {dayEvents.length > 3 && (
                        <div className="text-xs text-gray-500">
                          +{dayEvents.length - 3} khác
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {viewMode === 'week' && (
          <div className="text-center text-gray-500 py-8">
            Chế độ xem tuần đang được phát triển
          </div>
        )}

        {viewMode === 'day' && (
          <div className="text-center text-gray-500 py-8">
            Chế độ xem ngày đang được phát triển
          </div>
        )}
      </div>
    </div>
  );
};

export default Calendar;
