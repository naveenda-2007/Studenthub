const express = require('express');
const {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
} = require('../controllers/studentController');
const {
  validateStudentId,
  validateStudentPayload,
} = require('../middleware/validateStudent');

const router = express.Router();

// POST /api/students - Register a new student
router.post('/', validateStudentPayload, createStudent);

// GET /api/students - Retrieve all students (supports optional query filters)
router.get('/', getAllStudents);

// GET /api/students/:id - Retrieve a single student by ID
router.get('/:id', validateStudentId, getStudentById);

// PUT /api/students/:id - Update an existing student record
router.put('/:id', validateStudentId, validateStudentPayload, updateStudent);

// DELETE /api/students/:id - Delete a student record
router.delete('/:id', validateStudentId, deleteStudent);

module.exports = router;
