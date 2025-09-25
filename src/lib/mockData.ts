// Mock data for system demo

export const mockUsers = [
  {
    id: 1,
    email: 'admin@example.com',
    password: '$2b$10$eP1zaQO02drgp1e.Gduyd.pwrWJhopFLMha3orbdyZS2Ve5FLOVSq', // password123
    full_name: 'System Administrator',
    role: 'admin',
    created_at: '2024-01-01 00:00:00',
  },
  {
    id: 2,
    email: 'teacher1@example.com',
    password: '$2b$10$eP1zaQO02drgp1e.Gduyd.pwrWJhopFLMha3orbdyZS2Ve5FLOVSq', // password123
    full_name: 'John Smith',
    role: 'teacher',
    created_at: '2024-01-01 00:00:00',
  },
  {
    id: 3,
    email: 'teacher2@example.com',
    password: '$2b$10$eP1zaQO02drgp1e.Gduyd.pwrWJhopFLMha3orbdyZS2Ve5FLOVSq', // password123
    full_name: 'Sarah Johnson',
    role: 'teacher',
    created_at: '2024-01-01 00:00:00',
  },
  {
    id: 4,
    email: 'student1@example.com',
    password: '$2b$10$eP1zaQO02drgp1e.Gduyd.pwrWJhopFLMha3orbdyZS2Ve5FLOVSq', // password123
    full_name: 'Michael Brown',
    role: 'student',
    created_at: '2024-01-01 00:00:00',
  },
  {
    id: 5,
    email: 'student2@example.com',
    password: '$2b$10$eP1zaQO02drgp1e.Gduyd.pwrWJhopFLMha3orbdyZS2Ve5FLOVSq', // password123
    full_name: 'Emily Davis',
    role: 'student',
    created_at: '2024-01-01 00:00:00',
  },
];

export const mockCourses = [
  {
    id: 1,
    name: 'Basic English A1',
    description: 'Basic English course for beginners. Learn vocabulary, grammar and basic communication.',
    level: 'beginner',
    duration_weeks: 12,
    price: 80,
    max_students: 20,
    current_students: 15,
    status: 'active',
    created_at: '2024-01-01 00:00:00',
  },
  {
    id: 2,
    name: 'Conversational English A2',
    description: 'Course focused on English communication skills in real-life situations.',
    level: 'intermediate',
    duration_weeks: 16,
    price: 100,
    max_students: 15,
    current_students: 12,
    status: 'active',
    created_at: '2024-01-01 00:00:00',
  },
  {
    id: 3,
    name: 'Business English B1',
    description: 'Specialized business English course, suitable for working professionals.',
    level: 'advanced',
    duration_weeks: 20,
    price: 120,
    max_students: 12,
    current_students: 8,
    status: 'active',
    created_at: '2024-01-01 00:00:00',
  },
  {
    id: 4,
    name: 'Basic IELTS Preparation',
    description: 'IELTS preparation course, targeting scores of 5.5-6.0.',
    level: 'intermediate',
    duration_weeks: 24,
    price: 160,
    max_students: 10,
    current_students: 7,
    status: 'active',
    created_at: '2024-01-01 00:00:00',
  },
];

export const mockEnrollments = [
  {
    id: 1,
    student_id: 4,
    course_id: 1,
    enrollment_date: '2024-01-15 00:00:00',
    status: 'active',
    student_name: 'Lê Văn Học',
    course_name: 'Tiếng Anh Cơ Bản A1',
  },
  {
    id: 2,
    student_id: 5,
    course_id: 1,
    enrollment_date: '2024-01-16 00:00:00',
    status: 'active',
    student_name: 'Phạm Thị Mai',
    course_name: 'Tiếng Anh Cơ Bản A1',
  },
  {
    id: 3,
    student_id: 4,
    course_id: 2,
    enrollment_date: '2024-01-20 00:00:00',
    status: 'active',
    student_name: 'Lê Văn Học',
    course_name: 'Tiếng Anh Giao Tiếp A2',
  },
];

export const mockSchedules = [
  {
    id: 1,
    course_id: 1,
    teacher_id: 2,
    student_id: 4,
    schedule_date: '2024-01-22',
    start_time: '09:00:00',
    end_time: '10:30:00',
    status: 'scheduled',
    notes: 'Buổi học đầu tiên',
    course_name: 'Tiếng Anh Cơ Bản A1',
    teacher_name: 'Nguyễn Văn Giáo',
    student_name: 'Lê Văn Học',
  },
  {
    id: 2,
    course_id: 1,
    teacher_id: 2,
    student_id: 5,
    schedule_date: '2024-01-22',
    start_time: '10:45:00',
    end_time: '12:15:00',
    status: 'scheduled',
    notes: 'Buổi học đầu tiên',
    course_name: 'Tiếng Anh Cơ Bản A1',
    teacher_name: 'Nguyễn Văn Giáo',
    student_name: 'Phạm Thị Mai',
  },
  {
    id: 3,
    course_id: 2,
    teacher_id: 3,
    student_id: 4,
    schedule_date: '2024-01-20',
    start_time: '14:00:00',
    end_time: '15:30:00',
    status: 'completed',
    notes: 'Buổi học hoàn thành tốt',
    course_name: 'Tiếng Anh Giao Tiếp A2',
    teacher_name: 'Trần Thị Lan',
    student_name: 'Lê Văn Học',
  },
];

export const mockRatings = [
  {
    id: 1,
    student_id: 4,
    teacher_id: 3,
    schedule_id: 3,
    rating: 5,
    comment: 'Giáo viên dạy rất hay và nhiệt tình!',
    created_at: '2024-01-21 00:00:00',
    student_name: 'Lê Văn Học',
    course_name: 'Tiếng Anh Giao Tiếp A2',
    schedule_date: '2024-01-20',
    start_time: '14:00:00',
    end_time: '15:30:00',
  },
];

export const mockTeacherRatings = [
  {
    teacher_id: 2,
    teacher_name: 'Nguyễn Văn Giáo',
    total_ratings: 0,
    average_rating: null,
    latest_rating_date: null,
  },
  {
    teacher_id: 3,
    teacher_name: 'Trần Thị Lan',
    total_ratings: 1,
    average_rating: 5.0,
    latest_rating_date: '2024-01-21',
  },
];

// Helper functions để tìm kiếm mock data
export const findUserByEmail = (email: string) => {
  return mockUsers.find(user => user.email === email);
};

export const findUserById = (id: number) => {
  return mockUsers.find(user => user.id === id);
};

export const findCourseById = (id: number) => {
  return mockCourses.find(course => course.id === id);
};

export const getEnrollmentsByStudentId = (studentId: number) => {
  return mockEnrollments.filter(enrollment => enrollment.student_id === studentId);
};

export const getSchedulesByUserId = (userId: number, role: string) => {
  if (role === 'teacher') {
    return mockSchedules.filter(schedule => schedule.teacher_id === userId);
  } else if (role === 'student') {
    return mockSchedules.filter(schedule => schedule.student_id === userId);
  }
  return mockSchedules;
};

export const getCompletedSchedulesByStudentId = (studentId: number) => {
  return mockSchedules.filter(schedule => 
    schedule.student_id === studentId && schedule.status === 'completed'
  ).map(schedule => ({
    ...schedule,
    has_rating: mockRatings.some(rating => rating.schedule_id === schedule.id) ? 1 : 0,
  }));
};

export const getRatingsByTeacherId = (teacherId: number) => {
  return mockRatings.filter(rating => rating.teacher_id === teacherId);
};
