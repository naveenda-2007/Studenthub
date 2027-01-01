const { pool } = require('../config/db');
const { AppError } = require('../middleware/errorHandler');

const STUDENT_COLUMNS = `
  id,
  full_name,
  email,
  phone_number,
  department,
  year_of_study,
  section,
  register_number,
  created_at,
  updated_at
`;

/**
 * POST /api/students
 * Register a new student record in the MySQL database.
 */
const createStudent = async (req, res, next) => {
  try {
    const {
      full_name,
      email,
      phone_number,
      department,
      year_of_study,
      section,
      register_number,
    } = req.validatedStudent;

    const insertSql = `
      INSERT INTO students (
        full_name,
        email,
        phone_number,
        department,
        year_of_study,
        section,
        register_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.execute(insertSql, [
      full_name,
      email,
      phone_number,
      department,
      year_of_study,
      section,
      register_number,
    ]);

    const [rows] = await pool.execute(
      `SELECT ${STUDENT_COLUMNS} FROM students WHERE id = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Student registered successfully.',
      data: rows[0],
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/students
 * Retrieve all registered students with optional query filters:
 * ?department=...&year_of_study=...&section=...&search=...
 */
const getAllStudents = async (req, res, next) => {
  try {
    const { department, year_of_study, section, search } = req.query;
    const conditions = [];
    const params = [];

    if (department && department.trim() !== '') {
      conditions.push('LOWER(department) = LOWER(?)');
      params.push(department.trim());
    }

    if (year_of_study !== undefined && year_of_study !== '') {
      const year = Number(year_of_study);
      if (!Number.isInteger(year) || year < 1 || year > 6) {
        return next(
          new AppError('Query parameter year_of_study must be an integer between 1 and 6.', 400)
        );
      }
      conditions.push('year_of_study = ?');
      params.push(year);
    }

    if (section && section.trim() !== '') {
      conditions.push('UPPER(section) = UPPER(?)');
      params.push(section.trim());
    }

    if (search && search.trim() !== '') {
      const pattern = `%${search.trim()}%`;
      conditions.push('(full_name LIKE ? OR email LIKE ? OR register_number LIKE ?)');
      params.push(pattern, pattern, pattern);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const selectSql = `SELECT ${STUDENT_COLUMNS} FROM students ${whereClause} ORDER BY id DESC`;

    const [rows] = await pool.execute(selectSql, params);

    return res.status(200).json({
      success: true,
      message:
        rows.length > 0
          ? 'Students retrieved successfully.'
          : 'No students found matching the criteria.',
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/students/:id
 * Retrieve a single student record by auto-generated ID.
 */
const getStudentById = async (req, res, next) => {
  try {
    const studentId = req.studentId;

    const [rows] = await pool.execute(
      `SELECT ${STUDENT_COLUMNS} FROM students WHERE id = ?`,
      [studentId]
    );

    if (rows.length === 0) {
      return next(new AppError(`Student with ID ${studentId} not found.`, 404));
    }

    return res.status(200).json({
      success: true,
      message: 'Student retrieved successfully.',
      data: rows[0],
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/students/:id
 * Update all editable details of an existing student record.
 */
const updateStudent = async (req, res, next) => {
  try {
    const studentId = req.studentId;
    const {
      full_name,
      email,
      phone_number,
      department,
      year_of_study,
      section,
      register_number,
    } = req.validatedStudent;

    const updateSql = `
      UPDATE students
      SET
        full_name = ?,
        email = ?,
        phone_number = ?,
        department = ?,
        year_of_study = ?,
        section = ?,
        register_number = ?
      WHERE id = ?
    `;

    const [result] = await pool.execute(updateSql, [
      full_name,
      email,
      phone_number,
      department,
      year_of_study,
      section,
      register_number,
      studentId,
    ]);

    if (result.affectedRows === 0) {
      return next(new AppError(`Student with ID ${studentId} not found.`, 404));
    }

    const [rows] = await pool.execute(
      `SELECT ${STUDENT_COLUMNS} FROM students WHERE id = ?`,
      [studentId]
    );

    return res.status(200).json({
      success: true,
      message: 'Student updated successfully.',
      data: rows[0],
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/students/:id
 * Delete a student record by ID.
 */
const deleteStudent = async (req, res, next) => {
  try {
    const studentId = req.studentId;

    const [existingRows] = await pool.execute(
      `SELECT ${STUDENT_COLUMNS} FROM students WHERE id = ?`,
      [studentId]
    );

    if (existingRows.length === 0) {
      return next(new AppError(`Student with ID ${studentId} not found.`, 404));
    }

    await pool.execute('DELETE FROM students WHERE id = ?', [studentId]);

    return res.status(200).json({
      success: true,
      message: 'Student deleted successfully.',
      data: existingRows[0],
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
};
