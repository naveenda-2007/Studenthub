-- =====================================================================
-- Student Management REST API - Database Schema & Sample Seed Data
-- Compatible with MySQL 8.0+ (and MariaDB 10.4+)
-- =====================================================================

-- 1. Create the database if it does not already exist
CREATE DATABASE IF NOT EXISTS student_management_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- 2. Select the database
USE student_management_db;

-- 3. Create the students table
CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone_number VARCHAR(20) NOT NULL,
  department VARCHAR(100) NOT NULL,
  year_of_study TINYINT UNSIGNED NOT NULL,
  section VARCHAR(10) NOT NULL,
  register_number VARCHAR(50) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  -- Unique constraints to prevent duplicate registrations
  CONSTRAINT uq_students_email UNIQUE (email),
  CONSTRAINT uq_students_register_number UNIQUE (register_number),

  -- Ensure year_of_study stays within valid academic years (1 to 6)
  CONSTRAINT chk_students_year_of_study CHECK (year_of_study BETWEEN 1 AND 6),

  -- Indexes to speed up common filter queries
  INDEX idx_students_department (department),
  INDEX idx_students_year_section (year_of_study, section)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Optional sample records (uses INSERT IGNORE so re-running is safe)
INSERT IGNORE INTO students (
  full_name,
  email,
  phone_number,
  department,
  year_of_study,
  section,
  register_number
) VALUES
  ('Ananya Sharma', 'ananya.sharma@college.edu', '+91 9876543210', 'Computer Science', 3, 'A', 'CS2024001'),
  ('Karthik Nair', 'karthik.nair@college.edu', '+91 9876501234', 'Information Technology', 2, 'B', 'IT2025014'),
  ('Meera Iyer', 'meera.iyer@college.edu', '+91 9123456789', 'Electronics and Communication', 4, 'A', 'EC2023008'),
  ('Rohan Kulkarni', 'rohan.kulkarni@college.edu', '+91 9988776655', 'Mechanical Engineering', 1, 'C', 'ME2026022');
