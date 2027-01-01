require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const { pool, testConnection } = require('./config/db');
const studentRoutes = require('./routes/studentRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Core middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve the HTML dashboard from /public
app.use(express.static(path.join(__dirname, 'public')));

// API welcome metadata route
app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the Student Management REST API.',
    version: '1.0.0',
    dashboard: `http://localhost:${PORT}/`,
    endpoints: {
      health: 'GET /api/health',
      createStudent: 'POST /api/students',
      getAllStudents: 'GET /api/students',
      getStudentById: 'GET /api/students/:id',
      updateStudent: 'PUT /api/students/:id',
      deleteStudent: 'DELETE /api/students/:id',
    },
  });
});

// Health check endpoint (verifies server and MySQL connectivity)
app.get('/api/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    return res.status(200).json({
      success: true,
      status: 'OK',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return next(error);
  }
});

// Mount student API routes
app.use('/api/students', studentRoutes);

// 404 and global error handlers (must be registered after all routes)
app.use(notFoundHandler);
app.use(errorHandler);

/**
 * Starts the HTTP server after confirming MySQL connectivity.
 */
const startServer = async () => {
  try {
    await testConnection();
    app.listen(PORT, () => {
      console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server due to database connection error:', error.message);
    process.exit(1);
  }
};

// Only start listening when this file is executed directly (allows importing app for tests)
if (require.main === module) {
  startServer();
}

module.exports = app;
