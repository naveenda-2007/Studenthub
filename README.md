# Student Management REST API

A complete, modular **Student Management REST API** built with **Node.js**, **Express.js**, and **MySQL** (`mysql2`). Designed for the **Week 3 Intermediate Internship Module**, this backend demonstrates clean MVC-style separation, parameterized SQL queries, input validation, centralized error handling, and consistent JSON responses.

---

## Tech Stack

- **Runtime:** Node.js (v18+ recommended)
- **Framework:** Express.js
- **Database:** MySQL (v8.0+ / MariaDB 10.4+)
- **Database Driver:** `mysql2` (Promise pool + parameterized queries)
- **Configuration:** `dotenv`
- **CORS Support:** `cors`
- **Dev Auto-Reload:** `nodemon`
- **API Testing:** Postman

---

## Project Structure

```text
StudentHub/
├── config/
│   └── db.js                                        # MySQL2 connection pool & startup ping check
├── controllers/
│   └── studentController.js                         # CRUD business logic using async/await
├── middleware/
│   ├── errorHandler.js                              # AppError class, 404 & global error handlers
│   └── validateStudent.js                           # Input & route parameter validation
├── routes/
│   └── studentRoutes.js                             # /api/students route definitions
├── sql/
│   └── schema.sql                                   # Database, table schema & sample seed data
├── postman/
│   └── Student_Management_API.postman_collection.json # Ready-to-import Postman collection
├── .env                                             # Local environment variables (git-ignored)
├── .env.example                                     # Environment configuration template
├── .gitignore                                       # Git ignore rules
├── app.js                                           # Express setup, middleware & server startup
├── package.json                                     # Project metadata, scripts & dependencies
└── README.md                                        # Documentation & setup guide
```

---

## Prerequisites

1. **Node.js** (v18 or higher) and **npm**
2. **MySQL Server** (v8.0+ via MySQL Community Server, Laragon, XAMPP, or WAMP)
3. **VS Code** (recommended editor)
4. **Postman** (for testing API endpoints)

> **Note for Laragon users:** If `node` or `mysql` is not recognized in your global terminal, add your Laragon binary folders to your system `PATH` or open the terminal from inside Laragon:
> - Node.js: `E:\laragon\bin\nodejs\node-v22`
> - MySQL: `E:\laragon\bin\mysql\mysql-8.4.3-winx64\bin`

---

## Installation & Setup Guide

### 1. Open the Project and Install Dependencies

```bash
cd e:\IdeaProjects\StudentHub
npm install
```

### 2. Set Up the MySQL Database

Start your MySQL server (for example, click **Start All** in Laragon, or start the MySQL Windows service), then execute [`sql/schema.sql`](sql/schema.sql).

**Option A — Using MySQL CLI:**

```bash
mysql -u root -p < sql/schema.sql
```

*(If your local `root` user has no password, press Enter when prompted or omit `-p`.)*

**Option B — Using HeidiSQL / MySQL Workbench / phpMyAdmin:**

1. Open your MySQL client and connect to `localhost:3306`.
2. Open `sql/schema.sql`.
3. Execute the entire script.

This creates the `student_management_db` database, the `students` table, unique/check constraints, indexes, and 4 sample student records.

### 3. Configure Environment Variables

Check your `.env` file (or copy `.env.example` to `.env`):

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=student_management_db
```

Update `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT` to match your local MySQL configuration. **Never commit `.env` to Git.**

### 4. Start the Server

- **Development mode (auto-reloads on file changes):**
  ```bash
  npm run dev
  ```
- **Production mode:**
  ```bash
  npm start
  ```

When started successfully, you should see:

```text
MySQL connected successfully -> root@localhost:3306/student_management_db
Server running in development mode on http://localhost:5000
```

---

## Database Schema (`students`)

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INT` | `AUTO_INCREMENT`, `PRIMARY KEY` | Auto-generated Student ID |
| `full_name` | `VARCHAR(100)` | `NOT NULL` | Student's full name |
| `email` | `VARCHAR(150)` | `NOT NULL`, `UNIQUE` | Student's email address |
| `phone_number` | `VARCHAR(20)` | `NOT NULL` | Contact phone number (10–15 digits) |
| `department` | `VARCHAR(100)` | `NOT NULL` | Academic department |
| `year_of_study` | `TINYINT UNSIGNED` | `NOT NULL`, `CHECK (1..6)` | Current year of study |
| `section` | `VARCHAR(10)` | `NOT NULL` | Class section (e.g., `A`, `B`, `C1`) |
| `register_number` | `VARCHAR(50)` | `NOT NULL`, `UNIQUE` | University/college register number |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Record creation timestamp |
| `updated_at` | `TIMESTAMP` | `ON UPDATE CURRENT_TIMESTAMP` | Last update timestamp |

---

## API Documentation

**Base URL:** `http://localhost:5000`

### Endpoint Summary

| Method | Endpoint | Description | Success Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | API welcome & endpoint list | `200 OK` |
| `GET` | `/api/health` | Server & MySQL connectivity check | `200 OK` |
| `POST` | `/api/students` | Register a new student | `201 Created` |
| `GET` | `/api/students` | Retrieve all students (supports filters) | `200 OK` |
| `GET` | `/api/students/:id` | Retrieve a single student by ID | `200 OK` |
| `PUT` | `/api/students/:id` | Update a student's details | `200 OK` |
| `DELETE` | `/api/students/:id` | Delete a student record | `200 OK` |

---

### 1. Register a New Student

`POST /api/students`

**Sample Request Body:**

```json
{
  "full_name": "Priya Menon",
  "email": "priya.menon@college.edu",
  "phone_number": "+91 9845012345",
  "department": "Computer Science",
  "year_of_study": 3,
  "section": "B",
  "register_number": "CS2024045"
}
```

**Success Response (`201 Created`):**

```json
{
  "success": true,
  "message": "Student registered successfully.",
  "data": {
    "id": 5,
    "full_name": "Priya Menon",
    "email": "priya.menon@college.edu",
    "phone_number": "+91 9845012345",
    "department": "Computer Science",
    "year_of_study": 3,
    "section": "B",
    "register_number": "CS2024045",
    "created_at": "2027-01-01T06:50:12.000Z",
    "updated_at": "2027-01-01T06:50:12.000Z"
  }
}
```

**Error Response — Validation Failure (`400 Bad Request`):**

```json
{
  "success": false,
  "message": "Validation failed. Please fix the highlighted fields.",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email address (max 150 characters)."
    },
    {
      "field": "year_of_study",
      "message": "year_of_study must be an integer between 1 and 6."
    }
  ]
}
```

**Error Response — Duplicate Email or Register Number (`409 Conflict`):**

```json
{
  "success": false,
  "message": "A student with this email address already exists."
}
```

---

### 2. Retrieve All Students

`GET /api/students`

**Optional Query Parameters:**
- `department` — exact match (case-insensitive), e.g., `?department=Computer Science`
- `year_of_study` — integer `1`–`6`, e.g., `?year_of_study=3`
- `section` — exact match (case-insensitive), e.g., `?section=A`
- `search` — partial match on `full_name`, `email`, or `register_number`

**Success Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Students retrieved successfully.",
  "count": 2,
  "data": [
    {
      "id": 5,
      "full_name": "Priya Menon",
      "email": "priya.menon@college.edu",
      "phone_number": "+91 9845012345",
      "department": "Computer Science",
      "year_of_study": 3,
      "section": "B",
      "register_number": "CS2024045",
      "created_at": "2027-01-01T06:50:12.000Z",
      "updated_at": "2027-01-01T06:50:12.000Z"
    },
    {
      "id": 1,
      "full_name": "Ananya Sharma",
      "email": "ananya.sharma@college.edu",
      "phone_number": "+91 9876543210",
      "department": "Computer Science",
      "year_of_study": 3,
      "section": "A",
      "register_number": "CS2024001",
      "created_at": "2027-01-01T06:45:00.000Z",
      "updated_at": "2027-01-01T06:45:00.000Z"
    }
  ]
}
```

**Error Response — Invalid Filter (`400 Bad Request`):**

```json
{
  "success": false,
  "message": "Query parameter year_of_study must be an integer between 1 and 6."
}
```

---

### 3. Retrieve a Student by ID

`GET /api/students/:id`

**Success Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Student retrieved successfully.",
  "data": {
    "id": 1,
    "full_name": "Ananya Sharma",
    "email": "ananya.sharma@college.edu",
    "phone_number": "+91 9876543210",
    "department": "Computer Science",
    "year_of_study": 3,
    "section": "A",
    "register_number": "CS2024001",
    "created_at": "2027-01-01T06:45:00.000Z",
    "updated_at": "2027-01-01T06:45:00.000Z"
  }
}
```

**Error Response — Invalid ID Format (`400 Bad Request`):**

```json
{
  "success": false,
  "message": "Invalid student ID. Please provide a positive integer ID."
}
```

**Error Response — Student Not Found (`404 Not Found`):**

```json
{
  "success": false,
  "message": "Student with ID 99999 not found."
}
```

---

### 4. Update Student Details

`PUT /api/students/:id`

> Expects all required student fields in the request body (full RESTful update).

**Sample Request Body:**

```json
{
  "full_name": "Priya Menon",
  "email": "priya.menon@college.edu",
  "phone_number": "+91 9845099999",
  "department": "Computer Science",
  "year_of_study": 4,
  "section": "A",
  "register_number": "CS2024045"
}
```

**Success Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Student updated successfully.",
  "data": {
    "id": 5,
    "full_name": "Priya Menon",
    "email": "priya.menon@college.edu",
    "phone_number": "+91 9845099999",
    "department": "Computer Science",
    "year_of_study": 4,
    "section": "A",
    "register_number": "CS2024045",
    "created_at": "2027-01-01T06:50:12.000Z",
    "updated_at": "2027-01-01T06:55:41.000Z"
  }
}
```

**Error Responses:**
- `400 Bad Request` — Invalid ID or validation error
- `404 Not Found` — Student with the given ID does not exist
- `409 Conflict` — Updated `email` or `register_number` already belongs to another student

---

### 5. Delete a Student Record

`DELETE /api/students/:id`

**Success Response (`200 OK`):**

```json
{
  "success": true,
  "message": "Student deleted successfully.",
  "data": {
    "id": 5,
    "full_name": "Priya Menon",
    "email": "priya.menon@college.edu",
    "phone_number": "+91 9845099999",
    "department": "Computer Science",
    "year_of_study": 4,
    "section": "A",
    "register_number": "CS2024045",
    "created_at": "2027-01-01T06:50:12.000Z",
    "updated_at": "2027-01-01T06:55:41.000Z"
  }
}
```

**Error Responses:**
- `400 Bad Request` — Invalid ID format
- `404 Not Found` — Student with the given ID does not exist

---

### 6. Health Check

`GET /api/health`

**Success Response (`200 OK`):**

```json
{
  "success": true,
  "status": "OK",
  "database": "connected",
  "timestamp": "2027-01-01T06:50:00.000Z"
}
```

---

## Testing with Postman

1. Open **Postman**.
2. Click **Import** (top-left) and select `postman/Student_Management_API.postman_collection.json`.
3. Verify the collection variable `baseUrl` is set to `http://localhost:5000`.
4. Run the requests in order:
   - **Health Check (DB Connection)** to confirm connectivity.
   - **Register a New Student** (automatically saves the new student's `id` to `{{studentId}}`).
   - **Get All Students**, **Get Student by ID**, **Update Student Details**, and **Delete Student Record**.
   - Folder **3. Error & Validation Tests** to verify `400`, `404`, and `409` responses.

---

## Security & Best Practices Included

- **SQL Injection Prevention:** All queries use `mysql2` parameterized placeholders (`?`).
- **Environment-based Secrets:** Database credentials are loaded via `dotenv` from `.env` and never hardcoded.
- **Input Validation & Normalization:** Emails are lowercased, sections and register numbers are uppercased, whitespace is trimmed, and strict format/length checks run before touching the database.
- **Clean Error Handling:** Operational errors, malformed JSON bodies, duplicate key conflicts (`ER_DUP_ENTRY`), missing tables, and DB connection errors return structured JSON without leaking stack traces in production.
- **Connection Pooling:** Reuses MySQL connections cleanly across requests using `mysql.createPool()`.
