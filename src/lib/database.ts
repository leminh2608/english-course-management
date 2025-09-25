import mysql from 'mysql2/promise';

// Cấu hình kết nối database
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'english_course_management',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  authPlugins: {
    mysql_native_password: () => () => Buffer.alloc(0),
  },
};

// Tạo connection pool
const pool = mysql.createPool(dbConfig);

/**
 * Thực hiện query với connection pool
 */
export async function executeQuery(query: string, params: any[] = []) {
  try {
    const [results] = await pool.execute(query, params);
    return results;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
}

/**
 * Đóng connection pool
 */
export async function closePool() {
  await pool.end();
}

export default pool;
