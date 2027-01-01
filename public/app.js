const API_BASE = '/api/students';

// Application state
let allStudents = [];
let visibleStudents = [];
let pendingDeleteId = null;
let viewedStudent = null;
let searchDebounceTimer = null;

// DOM references
const healthBadge = document.getElementById('healthBadge');
const healthText = document.getElementById('healthText');

const statTotal = document.getElementById('statTotal');
const statDepartments = document.getElementById('statDepartments');
const statYears = document.getElementById('statYears');
const statSections = document.getElementById('statSections');

const searchInput = document.getElementById('searchInput');
const departmentFilter = document.getElementById('departmentFilter');
const yearFilter = document.getElementById('yearFilter');
const sectionFilter = document.getElementById('sectionFilter');
const clearFiltersBtn = document.getElementById('clearFiltersBtn');
const refreshBtn = document.getElementById('refreshBtn');
const resultsCount = document.getElementById('resultsCount');
const studentsTableBody = document.getElementById('studentsTableBody');

// Add/Edit modal
const studentModal = document.getElementById('studentModal');
const studentModalTitle = document.getElementById('studentModalTitle');
const studentForm = document.getElementById('studentForm');
const formAlert = document.getElementById('formAlert');
const studentIdInput = document.getElementById('studentIdInput');
const fullNameInput = document.getElementById('fullNameInput');
const emailInput = document.getElementById('emailInput');
const phoneInput = document.getElementById('phoneInput');
const departmentInput = document.getElementById('departmentInput');
const registerNumberInput = document.getElementById('registerNumberInput');
const yearInput = document.getElementById('yearInput');
const sectionInput = document.getElementById('sectionInput');
const saveStudentBtn = document.getElementById('saveStudentBtn');

// View modal
const viewModal = document.getElementById('viewModal');
const viewModalBody = document.getElementById('viewModalBody');
const viewEditBtn = document.getElementById('viewEditBtn');

// Delete modal
const deleteModal = document.getElementById('deleteModal');
const deleteModalText = document.getElementById('deleteModalText');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

const toastContainer = document.getElementById('toastContainer');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return String(dateString);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : ''}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3500);
}

async function checkHealth() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    if (res.ok && data.database === 'connected') {
      healthBadge.className = 'status-badge status-online';
      healthText.textContent = 'API & MySQL Connected';
    } else {
      throw new Error(data.message || 'Unhealthy');
    }
  } catch (_) {
    healthBadge.className = 'status-badge status-offline';
    healthText.textContent = 'API / MySQL Offline';
  }
}

function populateFilterOptions(students) {
  const selectedDept = departmentFilter.value;
  const selectedSection = sectionFilter.value;

  const departments = [...new Set(students.map((s) => s.department).filter(Boolean))].sort();
  const sections = [...new Set(students.map((s) => s.section).filter(Boolean))].sort();

  departmentFilter.innerHTML =
    '<option value="">All Departments</option>' +
    departments
      .map(
        (dept) =>
          `<option value="${escapeHtml(dept)}" ${dept === selectedDept ? 'selected' : ''}>${escapeHtml(dept)}</option>`
      )
      .join('');

  sectionFilter.innerHTML =
    '<option value="">All Sections</option>' +
    sections
      .map(
        (sec) =>
          `<option value="${escapeHtml(sec)}" ${sec === selectedSection ? 'selected' : ''}>Section ${escapeHtml(sec)}</option>`
      )
      .join('');
}

function updateStats(students) {
  const departments = new Set(students.map((s) => s.department));
  const years = new Set(students.map((s) => s.year_of_study));
  const sections = new Set(students.map((s) => `${s.department}-${s.year_of_study}-${s.section}`));

  statTotal.textContent = students.length;
  statDepartments.textContent = departments.size;
  statYears.textContent = years.size;
  statSections.textContent = sections.size;
}

function renderStudentsTable(students) {
  visibleStudents = students;

  if (students.length === 0) {
    resultsCount.textContent = 'Showing 0 students';
    studentsTableBody.innerHTML = `
      <tr>
        <td colspan="8" class="state-cell">
          No students found. Try adjusting your filters or click <strong>+ Register Student</strong>.
        </td>
      </tr>
    `;
    return;
  }

  resultsCount.textContent = `Showing ${students.length} ${students.length === 1 ? 'student' : 'students'}`;

  studentsTableBody.innerHTML = students
    .map(
      (student) => `
      <tr>
        <td class="mono">#${escapeHtml(student.id)}</td>
        <td>
          <div class="student-name">${escapeHtml(student.full_name)}</div>
          <div class="student-email">${escapeHtml(student.email)}</div>
        </td>
        <td class="mono">${escapeHtml(student.register_number)}</td>
        <td>${escapeHtml(student.department)}</td>
        <td>
          <span class="badge">Year ${escapeHtml(student.year_of_study)}</span>
          <span class="badge badge-sec">Sec ${escapeHtml(student.section)}</span>
        </td>
        <td>${escapeHtml(student.phone_number)}</td>
        <td>${escapeHtml(formatDate(student.created_at))}</td>
        <td class="actions-col">
          <div class="action-group">
            <button class="btn btn-secondary btn-sm" type="button" data-action="view" data-id="${escapeHtml(student.id)}">View</button>
            <button class="btn btn-secondary btn-sm" type="button" data-action="edit" data-id="${escapeHtml(student.id)}">Edit</button>
            <button class="btn btn-ghost-danger btn-sm" type="button" data-action="delete" data-id="${escapeHtml(student.id)}">Delete</button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');
}

function buildFilterQuery() {
  const params = new URLSearchParams();
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
  if (departmentFilter.value) params.set('department', departmentFilter.value);
  if (yearFilter.value) params.set('year_of_study', yearFilter.value);
  if (sectionFilter.value) params.set('section', sectionFilter.value);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

async function loadAllStatsAndOptions() {
  const res = await fetch(API_BASE);
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Failed to load students.');
  allStudents = json.data || [];
  updateStats(allStudents);
  populateFilterOptions(allStudents);
}

async function fetchStudents({ refreshStats = false } = {}) {
  try {
    if (refreshStats) {
      await loadAllStatsAndOptions();
    }

    const query = buildFilterQuery();
    const res = await fetch(`${API_BASE}${query}`);
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || 'Failed to fetch students.');
    }

    const records = json.data || [];
    if (!query && !refreshStats) {
      allStudents = records;
      updateStats(allStudents);
      populateFilterOptions(allStudents);
    }

    renderStudentsTable(records);
  } catch (error) {
    resultsCount.textContent = 'Error loading students';
    studentsTableBody.innerHTML = `
      <tr>
        <td colspan="8" class="state-cell">
          ${escapeHtml(error.message || 'Unable to connect to the API server.')}
        </td>
      </tr>
    `;
    showToast(error.message || 'Unable to load students.', 'error');
  }
}

// Form helpers
function clearFormErrors() {
  formAlert.classList.add('hidden');
  formAlert.textContent = '';
  document.querySelectorAll('.field-error').forEach((el) => {
    el.textContent = '';
  });
  studentForm.querySelectorAll('input, select').forEach((el) => {
    el.classList.remove('invalid');
  });
}

function showFormErrors(message, errors = []) {
  formAlert.textContent = message;
  formAlert.classList.remove('hidden');

  for (const err of errors) {
    const errorEl = document.querySelector(`[data-error-for="${err.field}"]`);
    const inputEl = studentForm.querySelector(`[name="${err.field}"]`);
    if (errorEl) errorEl.textContent = err.message;
    if (inputEl) inputEl.classList.add('invalid');
  }
}

function openAddModal() {
  clearFormErrors();
  studentForm.reset();
  studentIdInput.value = '';
  studentModalTitle.textContent = 'Register New Student';
  saveStudentBtn.textContent = 'Register Student';
  studentModal.classList.remove('hidden');
  fullNameInput.focus();
}

function openEditModal(student) {
  clearFormErrors();
  studentIdInput.value = student.id;
  fullNameInput.value = student.full_name;
  emailInput.value = student.email;
  phoneInput.value = student.phone_number;
  departmentInput.value = student.department;
  registerNumberInput.value = student.register_number;
  yearInput.value = String(student.year_of_study);
  sectionInput.value = student.section;
  studentModalTitle.textContent = `Edit Student #${student.id}`;
  saveStudentBtn.textContent = 'Save Changes';
  studentModal.classList.remove('hidden');
  fullNameInput.focus();
}

function closeStudentModal() {
  studentModal.classList.add('hidden');
}

function openViewModal(student) {
  viewedStudent = student;
  viewModalBody.innerHTML = `
    <div class="detail-item">
      <span class="detail-label">Student ID</span>
      <span class="detail-value mono">#${escapeHtml(student.id)}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Register Number</span>
      <span class="detail-value mono">${escapeHtml(student.register_number)}</span>
    </div>
    <div class="detail-item full">
      <span class="detail-label">Full Name</span>
      <span class="detail-value">${escapeHtml(student.full_name)}</span>
    </div>
    <div class="detail-item full">
      <span class="detail-label">Email Address</span>
      <span class="detail-value">${escapeHtml(student.email)}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Phone Number</span>
      <span class="detail-value">${escapeHtml(student.phone_number)}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Department</span>
      <span class="detail-value">${escapeHtml(student.department)}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Year of Study</span>
      <span class="detail-value">Year ${escapeHtml(student.year_of_study)}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Section</span>
      <span class="detail-value">${escapeHtml(student.section)}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Created At</span>
      <span class="detail-value">${escapeHtml(formatDate(student.created_at))}</span>
    </div>
    <div class="detail-item">
      <span class="detail-label">Last Updated</span>
      <span class="detail-value">${escapeHtml(formatDate(student.updated_at))}</span>
    </div>
  `;
  viewModal.classList.remove('hidden');
}

function closeViewModal() {
  viewModal.classList.add('hidden');
  viewedStudent = null;
}

function openDeleteModal(student) {
  pendingDeleteId = student.id;
  deleteModalText.innerHTML = `Are you sure you want to delete <strong>${escapeHtml(student.full_name)}</strong> (<span class="mono">${escapeHtml(student.register_number)}</span>)? This action cannot be undone.`;
  deleteModal.classList.remove('hidden');
}

function closeDeleteModal() {
  deleteModal.classList.add('hidden');
  pendingDeleteId = null;
}

// Event listeners
document.getElementById('openAddModalBtn').addEventListener('click', openAddModal);
document.getElementById('closeStudentModalBtn').addEventListener('click', closeStudentModal);
document.getElementById('cancelStudentModalBtn').addEventListener('click', closeStudentModal);

document.getElementById('closeViewModalBtn').addEventListener('click', closeViewModal);
document.getElementById('closeViewFooterBtn').addEventListener('click', closeViewModal);
viewEditBtn.addEventListener('click', () => {
  if (!viewedStudent) return;
  const student = viewedStudent;
  closeViewModal();
  openEditModal(student);
});

document.getElementById('closeDeleteModalBtn').addEventListener('click', closeDeleteModal);
document.getElementById('cancelDeleteBtn').addEventListener('click', closeDeleteModal);

// Close modals when clicking backdrop or pressing Escape
[studentModal, viewModal, deleteModal].forEach((backdrop) => {
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) {
      backdrop.classList.add('hidden');
    }
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeStudentModal();
    closeViewModal();
    closeDeleteModal();
  }
});

// Table row actions (event delegation)
studentsTableBody.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const id = Number(button.dataset.id);
  const action = button.dataset.action;
  const student = visibleStudents.find((s) => s.id === id);
  if (!student) return;

  if (action === 'view') openViewModal(student);
  if (action === 'edit') openEditModal(student);
  if (action === 'delete') openDeleteModal(student);
});

// Create / Update submit
studentForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearFormErrors();

  const editingId = studentIdInput.value;
  const payload = {
    full_name: fullNameInput.value.trim(),
    email: emailInput.value.trim(),
    phone_number: phoneInput.value.trim(),
    department: departmentInput.value.trim(),
    year_of_study: yearInput.value ? Number(yearInput.value) : '',
    section: sectionInput.value.trim(),
    register_number: registerNumberInput.value.trim(),
  };

  saveStudentBtn.disabled = true;
  const originalLabel = saveStudentBtn.textContent;
  saveStudentBtn.textContent = editingId ? 'Saving...' : 'Registering...';

  try {
    const url = editingId ? `${API_BASE}/${editingId}` : API_BASE;
    const method = editingId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const json = await res.json();

    if (!res.ok) {
      showFormErrors(json.message || 'Please check the form fields.', json.errors || []);
      return;
    }

    closeStudentModal();
    showToast(json.message || 'Student saved successfully.', 'success');
    await fetchStudents({ refreshStats: true });
  } catch (error) {
    showFormErrors(error.message || 'Network error while saving student.');
  } finally {
    saveStudentBtn.disabled = false;
    saveStudentBtn.textContent = originalLabel;
  }
});

// Confirm Delete
confirmDeleteBtn.addEventListener('click', async () => {
  if (!pendingDeleteId) return;

  confirmDeleteBtn.disabled = true;
  confirmDeleteBtn.textContent = 'Deleting...';

  try {
    const res = await fetch(`${API_BASE}/${pendingDeleteId}`, {
      method: 'DELETE',
    });
    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.message || 'Failed to delete student.');
    }

    closeDeleteModal();
    showToast(json.message || 'Student deleted successfully.', 'success');
    await fetchStudents({ refreshStats: true });
  } catch (error) {
    showToast(error.message || 'Unable to delete student.', 'error');
  } finally {
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.textContent = 'Delete';
  }
});

// Filters & search
searchInput.addEventListener('input', () => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => fetchStudents(), 250);
});

[departmentFilter, yearFilter, sectionFilter].forEach((el) => {
  el.addEventListener('change', () => fetchStudents());
});

clearFiltersBtn.addEventListener('click', () => {
  searchInput.value = '';
  departmentFilter.value = '';
  yearFilter.value = '';
  sectionFilter.value = '';
  fetchStudents();
});

refreshBtn.addEventListener('click', () => {
  checkHealth();
  fetchStudents({ refreshStats: true });
});

// Initial load
checkHealth();
fetchStudents({ refreshStats: true });
