// Service to manage data - use database when possible, fallback to mock data
import { executeQuery } from './database';
import { 
  mockUsers, 
  mockCourses, 
  mockEnrollments, 
  mockSchedules, 
  mockRatings, 
  mockTeacherRatings,
  findUserByEmail as mockFindUserByEmail,
  findUserById as mockFindUserById,
  getSchedulesByUserId as mockGetSchedulesByUserId,
  getCompletedSchedulesByStudentId as mockGetCompletedSchedulesByStudentId,
  getRatingsByTeacherId as mockGetRatingsByTeacherId
} from './mockData';

// Flag to check if database is working
let isDatabaseConnected = true;

// Helper function để thử database trước, fallback về mock data
async function tryDatabaseFirst<T>(
  databaseQuery: () => Promise<T>,
  mockDataFallback: () => T,
  operationName: string
): Promise<T> {
  if (!isDatabaseConnected) {
    console.log(`Using mock data for ${operationName} (database disabled)`);
    return mockDataFallback();
  }

  try {
    const result = await databaseQuery();
    return result;
  } catch (error) {
    console.warn(`Database error for ${operationName}, falling back to mock data:`, error);
    isDatabaseConnected = false; // Tạm thời disable database
    
    // Re-enable database sau 30 giây
    setTimeout(() => {
      isDatabaseConnected = true;
      console.log('Re-enabling database connection attempts');
    }, 30000);
    
    return mockDataFallback();
  }
}

// User services
export async function findUserByEmail(email: string) {
  return tryDatabaseFirst(
    async () => {
      const users = await executeQuery(
        'SELECT id, email, password, full_name, role, phone FROM users WHERE email = ?',
        [email]
      );
      return Array.isArray(users) && users.length > 0 ? users[0] : null;
    },
    () => mockFindUserByEmail(email),
    'findUserByEmail'
  );
}

export async function findUserById(id: number) {
  return tryDatabaseFirst(
    async () => {
      const users = await executeQuery(
        'SELECT id, email, full_name, role, phone FROM users WHERE id = ?',
        [id]
      );
      return Array.isArray(users) && users.length > 0 ? users[0] : null;
    },
    () => mockFindUserById(id),
    'findUserById'
  );
}

export async function createUser(userData: {
  email: string;
  password: string;
  full_name: string;
  role: string;
  phone?: string;
}) {
  return tryDatabaseFirst(
    async () => {
      const result = await executeQuery(
        'INSERT INTO users (email, password, full_name, role, phone) VALUES (?, ?, ?, ?, ?)',
        [userData.email, userData.password, userData.full_name, userData.role, userData.phone || null]
      );
      return result;
    },
    () => {
      // Mock: không thể tạo user mới với mock data
      throw new Error('Cannot create user with mock data');
    },
    'createUser'
  );
}

// Course services (always use mock data as requested)
export async function getCourses() {
  console.log('Using mock data for courses (as requested)');
  return mockCourses.map(course => ({
    ...course,
    enrolled_count: mockEnrollments.filter(e => e.course_id === course.id && e.status === 'active').length,
  }));
}

// Enrollment services
export async function getEnrollments() {
  return tryDatabaseFirst(
    async () => {
      const enrollments = await executeQuery(`
        SELECT 
          e.*,
          s.full_name as student_name,
          c.name as course_name
        FROM enrollments e
        JOIN users s ON e.student_id = s.id
        JOIN courses c ON e.course_id = c.id
        ORDER BY e.enrollment_date DESC
      `);
      return enrollments;
    },
    () => mockEnrollments,
    'getEnrollments'
  );
}

export async function createEnrollment(studentId: number, courseId: number) {
  return tryDatabaseFirst(
    async () => {
      const result = await executeQuery(
        'INSERT INTO enrollments (student_id, course_id) VALUES (?, ?)',
        [studentId, courseId]
      );
      return result;
    },
    () => {
      // Mock: không thể tạo enrollment mới với mock data
      throw new Error('Cannot create enrollment with mock data');
    },
    'createEnrollment'
  );
}

// Schedule services
export async function getSchedulesByUserId(userId: number, role: string) {
  return tryDatabaseFirst(
    async () => {
      let query = '';
      let params: any[] = [];

      if (role === 'admin') {
        query = `
          SELECT 
            s.*,
            c.name as course_name,
            t.full_name as teacher_name,
            st.full_name as student_name
          FROM schedules s
          JOIN courses c ON s.course_id = c.id
          JOIN users t ON s.teacher_id = t.id
          LEFT JOIN users st ON s.student_id = st.id
          ORDER BY s.schedule_date DESC, s.start_time DESC
        `;
      } else if (role === 'teacher') {
        query = `
          SELECT 
            s.*,
            c.name as course_name,
            st.full_name as student_name
          FROM schedules s
          JOIN courses c ON s.course_id = c.id
          LEFT JOIN users st ON s.student_id = st.id
          WHERE s.teacher_id = ?
          ORDER BY s.schedule_date DESC, s.start_time DESC
        `;
        params = [userId];
      } else if (role === 'student') {
        query = `
          SELECT 
            s.*,
            c.name as course_name,
            t.full_name as teacher_name
          FROM schedules s
          JOIN courses c ON s.course_id = c.id
          JOIN users t ON s.teacher_id = t.id
          WHERE s.student_id = ?
          ORDER BY s.schedule_date DESC, s.start_time DESC
        `;
        params = [userId];
      }

      const schedules = await executeQuery(query, params);
      return schedules;
    },
    () => mockGetSchedulesByUserId(userId, role),
    'getSchedulesByUserId'
  );
}

export async function getCompletedSchedulesByStudentId(studentId: number) {
  return tryDatabaseFirst(
    async () => {
      const schedules = await executeQuery(`
        SELECT 
          s.id,
          s.course_id,
          s.teacher_id,
          s.schedule_date,
          s.start_time,
          s.end_time,
          s.notes,
          c.name as course_name,
          t.full_name as teacher_name,
          CASE WHEN r.id IS NOT NULL THEN 1 ELSE 0 END as has_rating
        FROM schedules s
        JOIN courses c ON s.course_id = c.id
        JOIN users t ON s.teacher_id = t.id
        LEFT JOIN ratings r ON s.id = r.schedule_id AND r.student_id = ?
        WHERE s.student_id = ? 
          AND s.status = 'completed'
          AND s.schedule_date <= CURDATE()
        ORDER BY s.schedule_date DESC, s.start_time DESC
      `, [studentId, studentId]);
      return schedules;
    },
    () => mockGetCompletedSchedulesByStudentId(studentId),
    'getCompletedSchedulesByStudentId'
  );
}

// Rating services
export async function getTeacherRatings() {
  return tryDatabaseFirst(
    async () => {
      const ratings = await executeQuery(`
        SELECT 
          t.id as teacher_id,
          t.full_name as teacher_name,
          COUNT(r.id) as total_ratings,
          AVG(r.rating) as average_rating,
          MAX(r.created_at) as latest_rating_date
        FROM users t
        LEFT JOIN ratings r ON t.id = r.teacher_id
        WHERE t.role = 'teacher'
        GROUP BY t.id, t.full_name
        ORDER BY average_rating DESC, total_ratings DESC
      `);
      return ratings;
    },
    () => mockTeacherRatings,
    'getTeacherRatings'
  );
}

export async function getRatingsByTeacherId(teacherId: number) {
  return tryDatabaseFirst(
    async () => {
      const ratings = await executeQuery(`
        SELECT 
          r.*,
          s.full_name as student_name,
          sc.course_name,
          sc.schedule_date,
          sc.start_time,
          sc.end_time
        FROM ratings r
        JOIN users s ON r.student_id = s.id
        JOIN (
          SELECT 
            sch.id,
            c.name as course_name,
            sch.schedule_date,
            sch.start_time,
            sch.end_time
          FROM schedules sch
          JOIN courses c ON sch.course_id = c.id
        ) sc ON r.schedule_id = sc.id
        WHERE r.teacher_id = ?
        ORDER BY r.created_at DESC
      `, [teacherId]);
      return ratings;
    },
    () => mockGetRatingsByTeacherId(teacherId),
    'getRatingsByTeacherId'
  );
}

export async function createRating(ratingData: {
  student_id: number;
  teacher_id: number;
  schedule_id: number;
  rating: number;
  comment?: string;
}) {
  return tryDatabaseFirst(
    async () => {
      const result = await executeQuery(
        'INSERT INTO ratings (student_id, teacher_id, schedule_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
        [ratingData.student_id, ratingData.teacher_id, ratingData.schedule_id, ratingData.rating, ratingData.comment || null]
      );
      return result;
    },
    () => {
      // Mock: không thể tạo rating mới với mock data
      throw new Error('Cannot create rating with mock data');
    },
    'createRating'
  );
}
