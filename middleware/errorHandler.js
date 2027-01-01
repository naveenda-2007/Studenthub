/**
 * Custom error class for operational HTTP errors (4xx/5xx)
 * that carry an explicit status code and optional validation details.
 */
class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Middleware to handle requests to undefined routes (404 Not Found).
 */
const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

/**
 * Global error-handling middleware.
 * Maps common JSON parsing and MySQL errors to clean, consistent JSON responses.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || undefined;

  // Handle malformed JSON request bodies sent by clients
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON syntax in request body.';
  }

  // Map MySQL-specific errors to meaningful HTTP responses
  if (err.code) {
    switch (err.code) {
      case 'ER_DUP_ENTRY': {
        statusCode = 409;
        const sqlMsg = err.sqlMessage || '';
        if (sqlMsg.includes('email')) {
          message = 'A student with this email address already exists.';
        } else if (sqlMsg.includes('register_number')) {
          message = 'A student with this register number already exists.';
        } else {
          message = 'Duplicate entry: a student record with the same unique value already exists.';
        }
        break;
      }
      case 'ER_NO_SUCH_TABLE':
        statusCode = 500;
        message = 'Database table "students" does not exist. Run sql/schema.sql to initialize the database.';
        break;
      case 'ER_BAD_DB_ERROR':
        statusCode = 500;
        message = `Database "${process.env.DB_NAME}" does not exist. Run sql/schema.sql to create it.`;
        break;
      case 'ER_DATA_TOO_LONG':
        statusCode = 400;
        message = 'One or more field values exceed the maximum allowed length.';
        break;
      case 'ECONNREFUSED':
        statusCode = 503;
        message = 'Unable to connect to the MySQL database server. Ensure MySQL is running.';
        break;
      case 'ER_ACCESS_DENIED_ERROR':
        statusCode = 500;
        message = 'MySQL access denied. Check DB_USER and DB_PASSWORD in your .env file.';
        break;
      default:
        break;
    }
  }

  const response = {
    success: false,
    message,
  };

  if (errors) {
    response.errors = errors;
  }

  // Include diagnostic details only during local development
  if (process.env.NODE_ENV === 'development' && statusCode >= 500) {
    response.stack = err.stack;
  }

  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);
  }

  return res.status(statusCode).json(response);
};

module.exports = { AppError, notFoundHandler, errorHandler };
