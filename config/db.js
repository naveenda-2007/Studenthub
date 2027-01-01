const mysql = require('mysql2/promise');

/**
 * MySQL connection pool configured exclusively via environment variables.
 * Using a pool reuses connections efficiently across concurrent API requests.
 */
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Return MySQL DATE/TIMESTAMP values as ISO-friendly strings/Date objects consistently
  timezone: 'Z',
});

/**
 * Verifies that required DB environment variables are set and that MySQL is reachable.
 */
const testConnection = async () => {
  const requiredEnvVars = ['DB_HOST', 'DB_USER', 'DB_NAME'];
  const missingVars = requiredEnvVars.filter((key) => !process.env[key]);

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required database environment variable(s): ${missingVars.join(', ')}. ` +
        'Please check your .env file.'
    );
  }

  const connection = await pool.getConnection();
  try {
    await connection.ping();
    console.log(
      `MySQL connected successfully -> ${process.env.DB_USER}@${process.env.DB_HOST}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME}`
    );
  } finally {
    connection.release();
  }
};

module.exports = { pool, testConnection };
