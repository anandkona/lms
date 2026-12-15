let csrfToken = '';
let currentUser = null;

async function api(path, method = 'GET', body = null) {
  const headers = { 'Accept': 'application/json' };
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }
  if (method !== 'GET' && csrfToken) {
    headers['X-CSRF-Token'] = csrfToken;
  }
  const res = await fetch(path, {
    method,
    headers,
    credentials: 'include',
    body: body !== null ? JSON.stringify(body) : null,
  });
  const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 3200);
}

function showTab(tabId) {
  document.querySelectorAll('.tab-panel').forEach((p) => p.style.display = 'none');
  document.getElementById(tabId).style.display = 'block';
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
}

async function initAuth() {
  try {
    const c = await api('/api/auth/csrf');
    csrfToken = c.csrf_token || '';
    const me = await api('/api/auth/me');
    if (me.user) {
      currentUser = me.user;
      renderSession();
      loadDashboard();
    }
  } catch {
    renderSession();
  }
}

function renderSession() {
  const loginBox = document.getElementById('loginBox');
  const appShell = document.getElementById('appShell');
  if (currentUser) {
    loginBox.style.display = 'none';
    appShell.style.display = 'grid';
    document.getElementById('userName').textContent = currentUser.full_name;
    document.getElementById('userRole').textContent = currentUser.user_type.toUpperCase();
  } else {
    loginBox.style.display = 'block';
    appShell.style.display = 'none';
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  try {
    const res = await api('/api/auth/login', 'POST', { email, password });
    currentUser = res.user;
    csrfToken = res.csrf_token || csrfToken;
    renderSession();
    toast('Signed in');
    loadDashboard();
  } catch (err) {
    toast(err.message);
  }
}

async function handleLogout() {
  try {
    await api('/api/auth/logout', 'POST', {});
  } catch {}
  currentUser = null;
  renderSession();
  toast('Logged out');
}

async function loadDashboard() {
  try {
    const s = await api('/api/reports/summary');
    document.getElementById('statStudents').textContent = s.data.students;
    document.getElementById('statFaculty').textContent = s.data.faculty;
    document.getElementById('statCourses').textContent = s.data.courses;
    document.getElementById('statAssessments').textContent = s.data.assessments;
  } catch {}
}

async function loadList(endpoint, tbodyId, cols) {
  try {
    const res = await api(endpoint);
    const rows = res.data || [];
    const tbody = document.getElementById(tbodyId);
    tbody.innerHTML = rows.length
      ? rows.map((r) => `<tr>${cols.map((c) => `<td>${escapeHtml(r[c] ?? '')}</td>`).join('')}</tr>`).join('')
      : `<tr><td colspan="${cols.length}" style="color:var(--muted)">No records yet</td></tr>`;
  } catch (err) {
    toast(err.message);
  }
}

function escapeHtml(val) {
  return String(val).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

async function createCollege(e) {
  e.preventDefault();
  try {
    await api('/api/super-admin/colleges', 'POST', {
      code: document.getElementById('colCode').value.trim(),
      name: document.getElementById('colName').value.trim(),
      email: document.getElementById('colEmail').value.trim(),
    });
    toast('College onboarded');
    loadList('/api/super-admin/colleges', 'collegesBody', ['id', 'code', 'name', 'email', 'status']);
  } catch (err) { toast(err.message); }
}

async function createCourse(e) {
  e.preventDefault();
  try {
    await api('/api/courses', 'POST', {
      code: document.getElementById('courseCode').value.trim(),
      title: document.getElementById('courseTitle').value.trim(),
    });
    toast('Course created');
    loadList('/api/courses', 'coursesBody', ['id', 'code', 'title', 'status']);
  } catch (err) { toast(err.message); }
}

document.addEventListener('DOMContentLoaded', () => {
  initAuth();
  document.getElementById('loginForm').addEventListener('submit', handleLogin);
  document.getElementById('logoutBtn').addEventListener('click', handleLogout);
  document.getElementById('collegeForm').addEventListener('submit', createCollege);
  document.getElementById('courseForm').addEventListener('submit', createCourse);
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      showTab(btn.dataset.tab);
      if (btn.dataset.tab === 'tabColleges') loadList('/api/super-admin/colleges', 'collegesBody', ['id', 'code', 'name', 'email', 'status']);
      if (btn.dataset.tab === 'tabCourses') loadList('/api/courses', 'coursesBody', ['id', 'code', 'title', 'status']);
      if (btn.dataset.tab === 'tabAssessments') loadList('/api/assessments', 'assessmentsBody', ['id', 'title', 'duration_minutes', 'status']);
    });
  });
});
