const { AppError } = require('./errorHandler');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_REGEX = /^\+?[\d\s-]+$/;
const NAME_REGEX = /^[A-Za-z][A-Za-z\s.'-]*$/;
const SECTION_REGEX = /^[A-Za-z0-9]+$/;
const REGISTER_NUMBER_REGEX = /^[A-Za-z0-9-/]+$/;

const REQUIRED_FIELDS = [
  'full_name',
  'email',
  'phone_number',
  'department',
  'year_of_study',
  'section',
  'register_number',
];

/**
 * Validates that the :id route parameter is a positive integer.
 */
const validateStudentId = (req, res, next) => {
  const { id } = req.params;

  if (!/^\d+$/.test(id) || Number(id) <= 0 || !Number.isSafeInteger(Number(id))) {
    return next(
      new AppError('Invalid student ID. Please provide a positive integer ID.', 400)
    );
  }

  req.studentId = Number(id);
  return next();
};

/**
 * Validates and sanitizes the student request payload for POST and PUT requests.
 * Attaches the normalized payload to req.validatedStudent.
 */
const validateStudentPayload = (req, res, next) => {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return next(new AppError('Request body must be a valid JSON object.', 400));
  }

  const errors = [];

  // Check for missing or blank required fields first
  for (const field of REQUIRED_FIELDS) {
    const value = body[field];
    if (
      value === undefined ||
      value === null ||
      (typeof value === 'string' && value.trim() === '')
    ) {
      errors.push({
        field,
        message: `${field} is required.`,
      });
    }
  }

  // Stop early if required fields are missing to avoid redundant format errors
  if (errors.length > 0) {
    return next(new AppError('Validation failed. Please fix the highlighted fields.', 400, errors));
  }

  const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phoneNumber =
    typeof body.phone_number === 'string' || typeof body.phone_number === 'number'
      ? String(body.phone_number).trim()
      : '';
  const department = typeof body.department === 'string' ? body.department.trim() : '';
  const yearRaw = body.year_of_study;
  const yearOfStudy = Number(yearRaw);
  const section = typeof body.section === 'string' ? body.section.trim().toUpperCase() : '';
  const registerNumber =
    typeof body.register_number === 'string' ? body.register_number.trim().toUpperCase() : '';

  // full_name validation
  if (fullName.length < 2 || fullName.length > 100) {
    errors.push({ field: 'full_name', message: 'full_name must be between 2 and 100 characters.' });
  } else if (!NAME_REGEX.test(fullName)) {
    errors.push({
      field: 'full_name',
      message: 'full_name must start with a letter and contain only letters, spaces, dots, hyphens, or apostrophes.',
    });
  }

  // email validation
  if (email.length > 150 || !EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'Please provide a valid email address (max 150 characters).' });
  }

  // phone_number validation (10 to 15 digits, allowing optional +, spaces, hyphens)
  const digitsOnly = phoneNumber.replace(/\D/g, '');
  if (!PHONE_CHARS_REGEX.test(phoneNumber) || digitsOnly.length < 10 || digitsOnly.length > 15 || phoneNumber.length > 20) {
    errors.push({
      field: 'phone_number',
      message: 'phone_number must contain 10 to 15 digits (optional leading +, spaces, or hyphens).',
    });
  }

  // department validation
  if (department.length < 2 || department.length > 100) {
    errors.push({ field: 'department', message: 'department must be between 2 and 100 characters.' });
  }

  // year_of_study validation (1 to 6)
  if (
    typeof yearRaw === 'boolean' ||
    !Number.isInteger(yearOfStudy) ||
    yearOfStudy < 1 ||
    yearOfStudy > 6
  ) {
    errors.push({
      field: 'year_of_study',
      message: 'year_of_study must be an integer between 1 and 6.',
    });
  }

  // section validation
  if (section.length < 1 || section.length > 10 || !SECTION_REGEX.test(section)) {
    errors.push({
      field: 'section',
      message: 'section must be 1 to 10 alphanumeric characters (e.g., A, B, C1).',
    });
  }

  // register_number validation
  if (registerNumber.length < 3 || registerNumber.length > 50 || !REGISTER_NUMBER_REGEX.test(registerNumber)) {
    errors.push({
      field: 'register_number',
      message: 'register_number must be 3 to 50 characters (letters, digits, hyphens, or slashes).',
    });
  }

  if (errors.length > 0) {
    return next(new AppError('Validation failed. Please fix the highlighted fields.', 400, errors));
  }

  req.validatedStudent = {
    full_name: fullName,
    email,
    phone_number: phoneNumber,
    department,
    year_of_study: yearOfStudy,
    section,
    register_number: registerNumber,
  };

  return next();
};

module.exports = {
  validateStudentId,
  validateStudentPayload,
};
