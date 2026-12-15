/* Domain services for all 20 modules (demo implementation).
   Each function follows the rules in the documentation: quota checks before creating users,
   answer keys hidden from students until release, audited changes, soft deletes. */
import { LIVE, actor, adoptRow, audit, db, find, insert, localDate, nextId, now, persist, replaceDb, rows, softDelete, tenantId, today, update, wait } from './db';
import { evaluateAnswer, generateMcqs } from './aiEngine';
import { aiChat, aiJson, aiStream, markSource, typeOut } from './aiClient';
import { timeRange } from '../ui/time';
import { RX, isEmail, isPhone, isUrl } from '../ui/validation';
import api from '../services/api';

const err = (m) => { throw new Error(m); };
const me = () => actor();
export const byId = (table) => Object.fromEntries(rows(table).map((r) => [r.id, r]));
export const userName = (id) => (db().users.find((u) => u.id === id) || {}).full_name || '—';

/* ---------------- 1–2. Super admin, onboarding, subscriptions ---------------- */
export function collegeUsage(c) {
  const users = db().users.filter((u) => u.college_id === c.id && u.status === 'active' && !u.deleted_at);
  const count = (t) => users.filter((u) => t.includes(u.user_type)).length;
  return {
    students: c.used_students ?? count(['student']), faculty: c.used_faculty ?? count(['faculty', 'hod']), admins: count(['college_admin']) || 1,
  };
}
export function subscriptionState(c) {
  const t = today();
  if (c.status === 'suspended' || c.status === 'archived') return c.status;
  if (c.ends_at >= t) return c.ends_at <= addDays(t, 30) ? 'expiring' : 'active';
  if (c.grace_until && c.grace_until >= t) return 'grace';
  return 'expired';
}
/* quota and subscription change history (spec: licence model) */
function licenseLog(collegeId, change) {
  const d = db(); d.license_history = d.license_history || [];
  d.license_history.unshift({ id: nextId('license_history'), college_id: collegeId, change, by: me()?.full_name || 'system', at: now() });
}
export const releaseOnDeactivate = () => (db().platform_settings.find((x) => x.key === 'licenses.release_on_deactivate')?.value ?? 'true') === 'true';
export function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return localDate(x); }

export async function onboardCollege(form) {
  await wait();
  const d = db();
  if (!/^[A-Z0-9]{3,10}$/.test(form.code)) err('College code must be 3–10 capital letters or digits');
  if (d.colleges.some((c) => c.code === form.code)) err('A college with this code already exists');
  if (d.users.some((u) => u.email.toLowerCase() === form.admin_email.toLowerCase())) err('The admin email is already in use');
  const plan = d.plans.find((p) => p.id === Number(form.plan_id)) || err('Pick a plan');
  const id = nextId('colleges');
  const college = { id, code: form.code, name: form.name, location: form.location, email: form.email, phone: form.phone || '', address: form.address || '', contact_person: form.contact_person || '', logo_url: form.logo_url || '', features: form.features, plan_id: plan.id, starts_at: form.starts_at || today(),
    ends_at: addDays(form.starts_at || today(), 365), grace_until: null, status: 'active',
    max_students: Number(form.max_students || plan.max_students), max_faculty: Number(form.max_faculty || plan.max_faculty), max_admins: Number(form.max_admins || plan.max_admins), created_at: now() };
  // one transaction in the real backend: college + quota + subscription + first admin
  d.colleges.push(college);
  d.users.push({ id: nextId('users'), college_id: id, user_type: 'college_admin', full_name: form.admin_name, email: form.admin_email, status: 'invited', created_at: now() });
  licenseLog(id, `Onboarded · ${plan.name} · ${college.max_students} students / ${college.max_faculty} faculty / ${college.max_admins} admins`);
  audit('colleges.onboard', `colleges#${id}`);
  persist();
  return college;
}
export async function setCollegeStatus(id, status) {
  await wait();
  const c = db().colleges.find((x) => x.id === id) || err('College not found');
  c.status = status; licenseLog(id, `Status → ${status}`); audit(`colleges.status.${status}`, `colleges#${id}`); persist(); // data is never deleted
}
export async function renewSubscription(id, { plan_id, months = 12 }) {
  await wait();
  const c = db().colleges.find((x) => x.id === id) || err('College not found');
  const from = c.ends_at > today() ? c.ends_at : today();
  Object.assign(c, { plan_id: Number(plan_id || c.plan_id), ends_at: addDays(from, Math.round(months * 30.4)), grace_until: null, status: 'active' });
  licenseLog(id, `Renewed · ${db().plans.find((p) => p.id === c.plan_id)?.name} until ${c.ends_at}`); audit('subscriptions.renew', `colleges#${id}`); persist();
}
export async function extendGrace(id, days) {
  await wait();
  const c = db().colleges.find((x) => x.id === id) || err('College not found');
  c.grace_until = addDays(c.grace_until && c.grace_until > today() ? c.grace_until : today(), Number(days)); c.status = 'grace';
  licenseLog(id, `Grace period until ${c.grace_until}`); audit('subscriptions.grace', `colleges#${id}`); persist();
}
export async function setQuotas(id, q) {
  await wait();
  const c = db().colleges.find((x) => x.id === id) || err('College not found');
  const used = collegeUsage(c);
  if (q.max_students < used.students) err(`Student quota cannot go below ${used.students} seats already in use`);
  if (q.max_faculty < used.faculty) err(`Faculty quota cannot go below ${used.faculty} seats already in use`);
  if (q.max_admins < used.admins) err(`Admin quota cannot go below ${used.admins}`);
  licenseLog(id, `Quotas ${c.max_students}/${c.max_faculty}/${c.max_admins} → ${q.max_students}/${q.max_faculty}/${q.max_admins}`);
  Object.assign(c, { max_students: +q.max_students, max_faculty: +q.max_faculty, max_admins: +q.max_admins });
  audit('quotas.update', `colleges#${id}`); persist();
}

/* ---------------- 4–5. Students and faculty, within licence quota ---------------- */
const QUOTA_KEY = { student: ['max_students', ['student']], faculty: ['max_faculty', ['faculty', 'hod']], hod: ['max_faculty', ['faculty', 'hod']], college_admin: ['max_admins', ['college_admin']] };
export function quotaLeft(type) {
  const c = db().colleges.find((x) => x.id === tenantId());
  const [key, types] = QUOTA_KEY[type];
  const used = db().users.filter((u) => u.college_id === c.id && types.includes(u.user_type) && !u.deleted_at && (u.status === 'active' || (!releaseOnDeactivate() && u.status === 'inactive'))).length;
  return { max: c[key], used, left: c[key] - used };
}
/* Checks the format of person/profile fields that are present in `data`; returns a list of problems */
const EMAIL_FIELDS = ['email', 'personal_email', 'guardian_email'];
const PHONE_FIELDS = ['phone', 'alt_phone', 'guardian_phone', 'emergency_phone'];
const NAME_FIELDS = { full_name: 'Full name', father_name: "Father's name", mother_name: "Mother's name", guardian_name: "Guardian's name", emergency_name: 'Emergency contact name' };
const URL_FIELDS = ['linkedin', 'github', 'portfolio', 'website', 'google_scholar'];
function personProblems(data, type) {
  const e = [];
  const has = (k) => data[k] != null && String(data[k]).trim() !== '';
  EMAIL_FIELDS.forEach((k) => { if (has(k) && !isEmail(data[k])) e.push(`${k.replace(/_/g, ' ')} is not a valid email address`); });
  PHONE_FIELDS.forEach((k) => { if (has(k) && !isPhone(data[k])) e.push(`${k.replace(/_/g, ' ')} must be a valid 10-digit mobile number`); });
  Object.entries(NAME_FIELDS).forEach(([k, label]) => { if (has(k) && (String(data[k]).trim().length < 2 || !RX.personName.test(String(data[k]).trim()))) e.push(`${label} can contain only letters, spaces, dots and hyphens`); });
  URL_FIELDS.forEach((k) => { if (has(k) && !isUrl(data[k])) e.push(`${k.replace(/_/g, ' ')} must be a link starting with https://`); });
  if (has('pincode') && !RX.pincode.test(String(data.pincode).trim())) e.push('PIN code must be 6 digits');
  if (has('dob')) {
    const d = String(data.dob); const age = (Date.now() - new Date(`${d}T00:00`).getTime()) / 31557600000;
    if (!RX.date.test(d) || Number.isNaN(age)) e.push('Date of birth is not a valid date');
    else if (age < (type === 'student' ? 15 : 18) || age > 100) e.push(`Date of birth looks wrong (age must be ${type === 'student' ? 15 : 18}–100)`);
  }
  if (has('year_of_passing')) { const y = Number(data.year_of_passing); const now = new Date().getFullYear(); if (!Number.isInteger(y) || y < 1950 || y > now + 6) e.push(`Year of passing must be between 1950 and ${now + 6}`); }
  if (has('roll_number') && !RX.code.test(String(data.roll_number).trim().toUpperCase())) e.push('Roll number can contain only letters, digits and hyphens');
  if (Array.isArray(data.links)) data.links.forEach((l) => { if (!String(l?.title || '').trim()) e.push('Each link needs a title'); else if (!isUrl(l?.url)) e.push(`"${l.title}" must be a link starting with https://`); });
  return e;
}
function validateUser(u, type, existing) {
  const e = [];
  if (!u.full_name || u.full_name.trim().length < 3) e.push('name is required');
  if (!isEmail(u.email || '')) e.push('valid email is required');
  if (existing.some((x) => x.email.toLowerCase() === String(u.email).toLowerCase())) e.push('duplicate email');
  if (type === 'student') {
    if (!u.roll_number) e.push('roll number is required');
    else if (existing.some((x) => x.roll_number && x.roll_number.toUpperCase() === String(u.roll_number).toUpperCase())) e.push('duplicate roll number');
  }
  if (type !== 'student' && !u.employee_id) e.push('employee ID is required');
  e.push(...personProblems(u, type).filter((x) => !/full name/i.test(x) || !e.includes('name is required')));
  return e;
}
export async function createUser(type, form) {
  await wait();
  const q = quotaLeft(type);
  if (q.left < 1) err(`Licence quota reached: ${q.used} of ${q.max} seats used. Ask Agnes IT Solutions for more seats.`);
  const problems = validateUser(form, type, rows('users'));
  if (problems.length) err(problems.join(', '));
  return insert('users', { ...form, user_type: type, status: 'active', skills: form.skills || [] }, `users.create.${type}`);
}
export async function updateUser(id, patch) {
  await wait();
  const u = find('users', id) || err('User not found');
  const others = rows('users').filter((x) => x.id !== u.id);
  const probs = personProblems(patch, u.user_type); if (probs.length) err(probs.join('; '));
  if (patch.email && others.some((x) => x.email.toLowerCase() === String(patch.email).toLowerCase())) err('Another user already has this email');
  if (patch.roll_number && others.some((x) => x.roll_number && x.roll_number.toUpperCase() === String(patch.roll_number).toUpperCase())) err('Another student already has this roll number');
  return update('users', id, patch, 'users.update');
}
/* A student may change only their own personal, guardian and career details. */
const SELF_EDITABLE = ['full_name', 'phone', 'alt_phone', 'personal_email', 'dob', 'gender', 'blood_group', 'nationality', 'category', 'govt_id', 'address', 'city', 'state', 'pincode',
  'father_name', 'mother_name', 'guardian_name', 'guardian_relation', 'guardian_phone', 'guardian_email', 'guardian_occupation',
  'skills', 'languages', 'preferred_role', 'preferred_locations', 'linkedin', 'github', 'portfolio', 'achievements', 'photo',
  'qualification', 'specialization', 'university', 'year_of_passing', 'phd_status', 'publications', 'certifications', 'research_interests',
  'emergency_name', 'emergency_relation', 'emergency_phone', 'google_scholar', 'website', 'links', 'bio'];
/* Admins have no one above them to manage their work details, so they edit those too. */
const ADMIN_SELF_EDITABLE = ['designation', 'office'];
export async function updateMyProfile(patch) {
  await wait(60);
  const u = me();
  const allowed = ['super_admin', 'college_admin'].includes(u.user_type) ? [...SELF_EDITABLE, ...ADMIN_SELF_EDITABLE] : SELF_EDITABLE;
  const clean = Object.fromEntries(Object.entries(patch).filter(([k]) => allowed.includes(k)));
  if ('full_name' in clean && String(clean.full_name).trim().length < 3) err('Enter your full name');
  const probs = personProblems(clean, u.user_type); if (probs.length) err(probs.join('; '));
  Object.keys(clean).forEach((k) => { if (typeof clean[k] === 'string') clean[k] = clean[k].trim(); });
  return update('users', u.id, clean, 'profile.update');
}
/* Delete = soft delete: the student disappears from lists and frees a seat; results and certificates stay for records. */
export async function deleteUser(id) {
  await wait();
  const u = find('users', id) || err('User not found');
  return update('users', u.id, { deleted_at: now(), status: 'archived' }, 'users.delete');
}
export async function setUserStatus(id, status) {
  await wait();
  const u = find('users', id) || err('User not found');
  if (status === 'active' && u.status !== 'active' && releaseOnDeactivate() && quotaLeft(u.user_type).left < 1) err('Licence quota reached; cannot reactivate');
  return update('users', id, { status }, `users.${status}`);
}
/* Bulk import: check every row, then all-or-nothing against the remaining quota (row-level errors returned). */
export function checkImport(type, records) {
  const existing = [...rows('users')], seen = [];
  const result = records.map((r, i) => {
    const errors = validateUser(r, type, existing.concat(seen));
    if (!errors.length) seen.push(r);
    return { row: i + 2, data: r, errors };
  });
  const valid = result.filter((r) => !r.errors.length).length, q = quotaLeft(type);
  return { result, valid, quota: q, overQuota: valid > q.left };
}
export async function commitImport(type, records) {
  await wait(300);
  const check = checkImport(type, records);
  if (check.overQuota) err(`Only ${check.quota.left} seats left; ${check.valid} valid rows`);
  check.result.filter((r) => !r.errors.length).forEach((r) => insert('users', { ...r.data, user_type: type, status: 'active', skills: r.data.skills ? String(r.data.skills).split(/[;|]/).map((x) => x.trim()) : [] }, `users.import.${type}`));
  audit(`users.bulk_import.${type}`, `${check.valid} added, ${check.result.length - check.valid} rejected`); persist();
  return check;
}
export async function transferStudent(studentId, toBatch, reason) {
  if (len(reason) < 5) err('Give a reason of at least 5 characters');
  await wait();
  const s = find('users', studentId) || err('Student not found');
  if (s.batch_id === Number(toBatch)) err('Student is already in that batch');
  insert('transfers', { student_id: s.id, from_batch: s.batch_id, to_batch: Number(toBatch), reason, by: me()?.full_name, at: now() }, 'batches.transfer');
  update('users', s.id, { batch_id: Number(toBatch) }, 'users.batch');
}

/* ---------------- 6. Academic structure (generic tenant CRUD) ---------------- */
const len = (v) => String(v ?? '').trim().length;
const SAVE_RULES = {
  crt_tracks: (d) => [len(d.name) < 3 && 'Track name must be at least 3 characters', len(d.description) < 5 && 'Add a short description',
    !d.course_id && 'Pick a course', d.duration_weeks && !(d.duration_weeks >= 1 && d.duration_weeks <= 52) && 'Duration must be 1–52 weeks', !(d.batch_ids || []).length && 'Pick at least one batch'],
  courses: (d) => [len(d.title) < 3 && 'Course title must be at least 3 characters', !RX.code.test(String(d.code || '')) && 'Course code can contain only capital letters, digits and hyphens',
    !d.faculty_id && 'Pick a trainer', d.duration_hours != null && !(d.duration_hours >= 0 && d.duration_hours <= 2000) && 'Duration must be 0–2000 hours', d.completion != null && !(d.completion >= 1 && d.completion <= 100) && 'Completion % must be 1–100'],
  assignments: (d) => [len(d.title) < 3 && 'Assignment title must be at least 3 characters', !d.course_id && 'Pick a course', !(d.max_marks >= 1 && d.max_marks <= 100) && 'Max marks must be 1–100',
    d.due_at && String(d.due_at).slice(0, 10) < today() && 'The due date must be today or later'],
  message_templates: (d) => [len(d.name) < 3 && 'Template name must be at least 3 characters', len(d.body) < 5 && 'Write the message', d.channel === 'email' && len(d.subject) < 3 && 'Email templates need a subject'],
};
export async function save(table, data, id) {
  await wait();
  if (table === 'semesters') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data.starts_at || '')) || !/^\d{4}-\d{2}-\d{2}$/.test(String(data.ends_at || ''))) err('Give the semester a start and end date');
    if (data.ends_at <= data.starts_at) err('The semester must end after it starts');
    if (data.status === 'active' && rows('semesters').some((x) => x.status === 'active' && x.id !== id)) err('Another semester is already active. Close it first.');
  }
  if (table === 'training_groups' && (len(data.name) < 3 || !(data.student_ids || []).length)) err(len(data.name) < 3 ? 'Group name must be at least 3 characters' : 'Add at least one student');
  const problems = (SAVE_RULES[table]?.(data) || []).filter(Boolean);
  if (problems.length) err(problems[0]);
  data = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
  const saved = id ? update(table, id, data) : insert(table, { status: 'active', ...data });
  if (table === 'assignments' && !id && data.status === 'published') notifyUsers({ title: `New assignment: ${data.title}`, body: `Due ${data.due_at}.`, type: 'assignment', batch_ids: data.batch_ids || [], student_ids: data.student_ids || [] });
  return saved;
}
export async function archive(table, id) { await wait(); return softDelete(table, id); }

/* ---------------- 7–9. Curriculum, LMS, CRT ---------------- */
export const allLessons = (c) => c.subjects.flatMap((s) => s.modules.flatMap((m) => m.chapters.flatMap((ch) => ch.lessons.map((l) => ({ ...l, subject: s.name, module: m.name, chapter: ch.name })))));
export function courseProgress(courseId, studentId) {
  const c = find('courses', courseId); if (!c) return 0;
  const ids = allLessons(c).map((l) => l.id), done = rows('lesson_progress').filter((p) => p.student_id === studentId && ids.includes(p.lesson_id)).length;
  return ids.length ? Math.round(done / ids.length * 100) : 0;
}
/* Access restriction (Module 8): a course unlocks for a student once every prerequisite course is complete
   (its completion criteria, % of lessons, default 100) */
export function prereqStatus(course, studentId) {
  const missing = (course?.prerequisites || []).map((id) => find('courses', id)).filter(Boolean)
    .map((c) => ({ id: c.id, title: c.title, p: courseProgress(c.id, studentId), need: Number(c.completion) || 100 })).filter((x) => x.p < x.need);
  return { locked: missing.length > 0, missing };
}
/* Learning path (Module 7): the student's courses in prerequisite order; a course comes after the courses it needs */
export function learningPath(student) {
  const list = coursesForStudent(student); const out = []; const seen = new Set();
  const visit = (c, depth = 0) => {
    if (!c || seen.has(c.id) || depth > 20) return;
    seen.add(c.id);
    (c.prerequisites || []).forEach((id) => visit(list.find((x) => x.id === id), depth + 1));
    out.push(c);
  };
  list.forEach((c) => visit(c));
  return out;
}
const courseBatches = (courseId) => rows('batch_courses').filter((b) => b.course_id === courseId).map((b) => b.batch_id);
/* Publishing or unpublishing a course; assigned batches are told when it becomes available */
export async function setCourseStatus(courseId, status) {
  await wait();
  const c = find('courses', courseId) || err('Course not found');
  update('courses', c.id, { status }, `courses.${status}`);
  if (status === 'published') notifyUsers({ title: `New course: ${c.title}`, body: 'It is now open in My Courses.', type: 'course', batch_ids: courseBatches(c.id) });
}
export function coursesForStudent(student) {
  const ids = rows('batch_courses').filter((b) => b.batch_id === student.batch_id).map((b) => b.course_id);
  return rows('courses').filter((c) => ids.includes(c.id) && c.status === 'published');
}
export function coursesForFaculty(fid) { return rows('courses').filter((c) => c.faculty_id === fid); }
export async function markLesson(lessonId, done = true) {
  await wait(80);
  const ex = rows('lesson_progress').find((p) => p.student_id === me().id && p.lesson_id === lessonId);
  if (done && !ex) insert('lesson_progress', { student_id: me().id, lesson_id: lessonId, completed_at: now() }, 'lessons.complete');
  if (!done && ex) { db().lesson_progress = db().lesson_progress.filter((p) => p !== ex); persist(); }
}
export async function toggleBookmark(lessonId) {
  await wait(80);
  const ex = rows('bookmarks').find((b) => b.student_id === me().id && b.lesson_id === lessonId);
  if (ex) { db().bookmarks = db().bookmarks.filter((b) => b !== ex); persist(); return false; }
  insert('bookmarks', { student_id: me().id, lesson_id: lessonId }, 'bookmarks.add'); return true;
}
export async function saveCourseStructure(courseId, subjects, note) {
  await wait();
  const c = find('courses', courseId) || err('Course not found');
  facultyMay('upload_content');
  update('courses', c.id, { subjects, version: c.version + 1 }, 'courses.new_version');
  insert('versions', { course_id: c.id, version: c.version, note: note || 'Structure updated', published_at: now() }, 'courses.version');
  if (c.status === 'published') notifyUsers({ title: `New lessons in ${c.title}`, body: `Version ${c.version} of the course is now available.`, type: 'lesson', batch_ids: courseBatches(c.id) });
}
export async function addDiscussion(courseId, title, body) { await wait(); if (len(title) < 3) err('Give the question a title'); if (len(body) < 5) err('Write your question'); title = title.trim(); body = body.trim(); return insert('discussions', { course_id: courseId, author: me().full_name, author_id: me().id, title, body, posts: [] }, 'discussions.create'); }
export async function replyDiscussion(id, body) {
  if (len(body) < 2) err('Write a reply');
  await wait();
  const t = find('discussions', id) || err('Thread not found');
  t.posts.push({ id: t.posts.length + 1, author: me().full_name, role: me().user_type, body, created_at: now() });
  audit('discussions.reply', `discussions#${id}`); persist();
}

/* ---------------- 10. Schedule and attendance ---------------- */
/* Checks a session's date, times, title and room before it is created or moved */
/* College timings (Institution & Settings): when classes may run, the lunch break and the period length.
   The timetable shows every period in this window; sessions must fit inside it. */
export function collegeHours() {
  const c = rows('college_settings')[0] || {};
  return { start: c.day_start || '09:00', end: c.day_end || '16:00', lunchStart: c.lunch_start ?? '12:00', lunchEnd: c.lunch_end ?? '13:00', period: Number(c.period_minutes) || 60 };
}
/* the periods of a college day: [{ start, end, lunch }] */
export function collegePeriods() {
  const h = collegeHours(); const out = []; const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  let t = toMin(h.start); const end = toMin(h.end); const ls = h.lunchStart ? toMin(h.lunchStart) : null; const le = h.lunchEnd ? toMin(h.lunchEnd) : null;
  while (t + 15 <= end && out.length < 30) {
    if (ls != null && le != null && t >= ls && t < le) { out.push({ start: hhmm(ls), end: hhmm(le), lunch: true }); t = le; continue; }
    const stop = Math.min(t + h.period, end, ls != null && t < ls ? ls : Infinity);
    out.push({ start: hhmm(t), end: hhmm(stop) }); t = stop;
  }
  return out;
}
function checkSessionTimes(f) {
  if (!RX.date.test(String(f.date || ''))) err('Pick a valid date');
  if (f.date < today()) err('Pick today or a later date');
  if (new Date(`${f.date}T00:00`).getDay() === 0) err('No sessions on Sundays');
  if (!RX.time.test(String(f.start || '')) || !RX.time.test(String(f.end || ''))) err('Pick valid start and end times');
  if (f.end <= f.start) err('End time must be after start time');
  const mins = toMin(f.end) - toMin(f.start); if (mins < 15 || mins > 8 * 60) err('A session must be between 15 minutes and 8 hours long');
  const h = collegeHours();
  if (f.start < h.start || f.end > h.end) err(`Classes must be within college timings (${timeRange(h.start, h.end)}). To run later classes, extend the timings in Institution & Settings.`);
  if (f.date === today()) { const n = new Date(); if (toMin(f.start) < n.getHours() * 60 + n.getMinutes()) err('That start time has already passed today'); }
}
export async function createSession(form) {
  checkSessionTimes(form);
  if (len(form.title) < 3) err('Session title must be at least 3 characters');
  if (!form.course_id || !form.batch_id || !form.faculty_id) err('Pick the course, batch and trainer');
  if (len(form.room) < 2) err(form.mode === 'online' ? 'Paste the online meeting link' : 'Enter the room');
  if (form.mode === 'online' && !isUrl(form.room)) err('The online link must start with https://');
  await wait();
  const clash = rows('sessions', { all: true }).find((s) => s.status !== 'cancelled' && s.date === form.date && s.start < form.end && form.start < s.end && (s.batch_id === Number(form.batch_id) || s.faculty_id === Number(form.faculty_id) || (form.room && s.room === form.room)));
  if (clash) err(`Clash with "${clash.title}" (${timeRange(clash.start, clash.end)}, ${clash.room})`);
  if (form.end <= form.start) err('End time must be after start time');
  const created = insert('sessions', { ...form, batch_id: Number(form.batch_id), faculty_id: Number(form.faculty_id), course_id: Number(form.course_id), status: 'scheduled' }, 'sessions.create');
  notifyUsers({ title: `New class: ${form.title}`, body: `${form.date} · ${timeRange(form.start, form.end)} · ${form.room}`, type: 'session', batch_ids: [form.batch_id] });
  return created;
}
export function sessionAttendance(sessionId) { return rows('attendance').filter((a) => a.session_id === sessionId); }
export async function markAttendance(sessionId, marks) {
  await wait();
  facultyMay('mark_attendance');
  const existing = sessionAttendance(sessionId);
  if (existing.length) err('Attendance for this session is already saved. Use a correction request to change it.');
  Object.entries(marks).forEach(([sid, status]) => db().attendance.push({ id: db().attendance.length + 1, college_id: tenantId(), session_id: sessionId, student_id: Number(sid), status, marked_by: me().id, marked_at: now() }));
  update('sessions', sessionId, { status: 'completed' }, 'attendance.mark');
  const s = find('sessions', sessionId);
  if (s && !rows('trainer_attendance').some((t) => t.session_id === sessionId)) insert('trainer_attendance', { session_id: sessionId, faculty_id: s.faculty_id, status: 'present', marked_by: me().full_name, marked_at: now(), auto: true }, 'attendance.trainer.auto');
}
/* Faculty / trainer attendance (Module 10): recorded per session by the College Admin; a trainer who submits
   student attendance is marked present automatically */
export async function markTrainerAttendance(sessionId, status) {
  await wait();
  if (!['present', 'absent', 'late', 'leave'].includes(status)) err('Pick present, absent, late or leave');
  const s = find('sessions', sessionId) || err('Session not found');
  const rec = rows('trainer_attendance').find((t) => t.session_id === sessionId);
  if (rec) return update('trainer_attendance', rec.id, { status, marked_by: me().full_name, marked_at: now(), auto: false }, 'attendance.trainer.update');
  return insert('trainer_attendance', { session_id: sessionId, faculty_id: s.faculty_id, status, marked_by: me().full_name, marked_at: now() }, 'attendance.trainer.mark');
}
export function studentAttendance(studentId) {
  const s = byId('sessions');
  return rows('attendance').filter((a) => a.student_id === studentId).map((a) => ({ ...a, session: s[a.session_id] })).filter((a) => a.session);
}
export async function requestCorrection(attendanceId, to, reason) {
  if (len(reason) < 5) err('Explain the correction in at least 5 characters');
  await wait();
  const a = find('attendance', attendanceId) || err('Attendance record not found');
  if (rows('corrections').some((c) => c.attendance_id === attendanceId && c.status === 'pending')) err('A request for this session is already pending');
  return insert('corrections', { attendance_id: a.id, student_id: a.student_id, session_id: a.session_id, from: a.status, to, reason, status: 'pending', requested_at: now() }, 'attendance.correction.request');
}
export async function decideCorrection(id, approve) {
  await wait();
  const c = find('corrections', id) || err('Request not found');
  update('corrections', id, { status: approve ? 'approved' : 'rejected', decided_by: me().full_name, decided_at: now() }, `attendance.correction.${approve ? 'approve' : 'reject'}`);
  if (approve) update('attendance', c.attendance_id, { status: c.to, corrected: true }, 'attendance.corrected');
}

/* ---------------- 11. Question bank ---------------- */
export function validateQuestion(qn) {
  if (!qn.prompt || qn.prompt.trim().length < 5) err('Write the question');
  if (['mcq', 'multi', 'truefalse'].includes(qn.question_type)) {
    if ((qn.options || []).filter((o) => o.trim()).length < 2) err('Add at least two options');
    if (!qn.answer?.length) err('Mark the correct answer');
    if (qn.question_type !== 'multi' && qn.answer.length > 1) err('Only one correct answer for this type');
  }
  if (qn.question_type === 'fill' && !qn.answer?.[0]) err('Give the expected answer');
  if (qn.question_type === 'coding' && !(qn.test_cases || []).length) err('Add at least one test case');
}
export async function saveQuestion(qn, id) {
  await wait();
  facultyMay('manage_questions');
  validateQuestion(qn);
  const data = { ...qn, marks: Number(qn.marks) || 1 };
  if (id) { const old = find('questions', id); return update('questions', id, { ...data, version: (old?.version || 1) + 1 }, 'questions.update'); }
  return insert('questions', { status: 'approved', source: 'manual', visibility: 'shared', version: 1, ...data }, 'questions.create');
}
export async function approveQuestion(id) { await wait(); return update('questions', id, { status: 'approved', approved_by: me().full_name }, 'questions.ai.approve'); }

/* ---------------- 12. Assessment engine ---------------- */
export const LIFECYCLE = ['draft', 'scheduled', 'published', 'in_progress', 'completed', 'closed'];
export async function saveAssessment(a, id) {
  await wait();
  if (!a.title?.trim()) err('Give the assessment a title');
  if (!a.question_ids?.length) err('Pick at least one question');
  facultyMay('create_assessments');
  if (!a.batch_ids?.length && !a.student_ids?.length && !a.department_codes?.length) err('Assign at least one department, batch or student');
  if (a.end_at <= a.start_at) err('The window must end after it starts');
  const data = { ...a, duration: Number(a.duration), attempts_allowed: Number(a.attempts_allowed), negative_marking: Number(a.negative_marking || 0) };
  return id ? update('assessments', id, data, 'assessments.update') : insert('assessments', { status: 'draft', results_released: false, ...data }, 'assessments.create');
}
export async function advanceAssessment(id) {
  await wait();
  const a = find('assessments', id) || err('Assessment not found');
  const i = LIFECYCLE.indexOf(a.status);
  if (i < 0 || i >= LIFECYCLE.length - 1) err('Already closed');
  const out = update('assessments', id, { status: LIFECYCLE[i + 1] }, `assessments.status.${LIFECYCLE[i + 1]}`);
  if (LIFECYCLE[i + 1] === 'scheduled') notifyUsers({ title: `Exam scheduled: ${a.title}`, body: `Opens ${a.start_at}, closes ${a.end_at}.`, type: 'exam', batch_ids: a.batch_ids || [], student_ids: a.student_ids || [], departments: a.department_codes || [] });
  if (LIFECYCLE[i + 1] === 'published' && i !== LIFECYCLE.indexOf('scheduled')) notifyUsers({ title: `New exam: ${a.title}`, body: `Open from ${a.start_at} to ${a.end_at}.`, type: 'exam', batch_ids: a.batch_ids || [], student_ids: a.student_ids || [], departments: a.department_codes || [] });
  return out;
}
export function assessmentsForStudent(student) {
  /* Draft = still being written, hidden. From Scheduled on, students see it (Upcoming until its window opens). */
  return rows('assessments').filter((a) => (a.batch_ids.includes(student.batch_id) || (a.student_ids || []).includes(student.id) || (a.department_codes || []).includes(student.department)) && ['scheduled', 'published', 'in_progress', 'completed', 'closed'].includes(a.status));
}
export function myAttempts(assessmentId, studentId) { return rows('attempts').filter((t) => t.assessment_id === assessmentId && t.student_id === studentId); }
/* Questions for a student: the answer key and model answers are stripped (rule 4). */
export function paperForStudent(a, seed) {
  const qs = a.question_ids.map((qid) => find('questions', qid)).filter(Boolean)
    .map(({ answer, model_answer, test_cases, ...safe }) => ({ ...safe, test_cases: (test_cases || []).slice(0, 1) }));
  let x = seed || 1; const rnd = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
  const shuffle = (list) => (a.randomize ? list.map((q) => [rnd(), q]).sort((p, r) => p[0] - r[0]).map((p) => p[1]) : list);
  if (!a.sectioned) return shuffle(qs);
  /* Section-wise test: one section per subject, in the order the subjects were picked; shuffled within a section */
  const order = [...new Set(qs.map((q) => q.subject))];
  return order.flatMap((sub) => shuffle(qs.filter((q) => q.subject === sub)).map((q) => ({ ...q, section: sub })));
}
/* Live database: exams are started, autosaved and graded by the server (POST /api/exams/...), which checks the
   window, eligibility and attempts left, and keeps the answer keys. The browser never computes the score. */
const examApi = async (path, body) => {
  try { const { data } = await api.post(path, body || {}); return adoptRow('attempts', data.attempt); } catch (e) { err(e.response?.data?.error || 'Could not reach the server. Your answers are kept on this screen; try again.'); }
};
export async function startAttempt(a) {
  if (LIVE) return examApi(`/exams/${a.id}/start`);
  await wait();
  const used = myAttempts(a.id, me().id).filter((t) => t.status !== 'in_progress').length;
  const open = myAttempts(a.id, me().id).find((t) => t.status === 'in_progress');
  if (open) return open;
  if (used >= a.attempts_allowed + extraAttempts(a.id, me().id)) err('No attempts left');
  if (a.status !== 'published' && a.status !== 'in_progress') err('This assessment is not open');
  const t = new Date(); if (a.start_at && new Date(a.start_at.replace(' ', 'T')) > t) err('This assessment has not started yet');
  return insert('attempts', { assessment_id: a.id, student_id: me().id, answers: {}, status: 'in_progress', started_at: new Date().toISOString(), seed: Math.floor(Math.random() * 100000) + 1, tab_switches: 0 }, 'exams.start');
}
const lastSaved = new Map();
export async function autosave(attemptId, answers, tabSwitches) {
  if (LIVE) { // only when something changed since the last save
    const key = JSON.stringify([answers, tabSwitches]);
    if (lastSaved.get(attemptId) === key) return;
    try { await examApi(`/exams/attempts/${attemptId}/save`, { answers, tab_switches: tabSwitches }); lastSaved.set(attemptId, key); } catch { /* the next autosave retries */ }
    return;
  }
  const t = find('attempts', attemptId); if (!t || t.status !== 'in_progress') return;
  t.answers = answers; t.tab_switches = tabSwitches; t.saved_at = now(); persist();
}
function grade(a, answers) {
  let score = 0, max = 0; const pending = [];
  a.question_ids.forEach((qid) => {
    const q = find('questions', qid); if (!q) return;
    max += q.marks; const ans = answers[qid];
    if (['short', 'long', 'coding'].includes(q.question_type)) { if (ans != null && String(ans).trim()) pending.push(qid); return; }
    if (ans == null || (Array.isArray(ans) && !ans.length) || ans === '') return;
    let ok = false;
    if (q.question_type === 'fill') ok = q.answer.some((x) => String(x).trim().toLowerCase() === String(ans).trim().toLowerCase());
    else { const got = [].concat(ans).map(Number).sort().join(','), want = q.answer.map(Number).sort().join(','); ok = got === want; }
    score += ok ? q.marks : -(q.negative_marks != null && q.negative_marks !== '' ? Number(q.negative_marks) : (a.negative_marking || 0) * q.marks);
  });
  return { score: Math.max(0, +score.toFixed(2)), max, pending };
}
export async function submitAttempt(attemptId, answers, reason = 'manual') {
  if (LIVE) return examApi(`/exams/attempts/${attemptId}/submit`, { answers, reason });
  await wait();
  const t = find('attempts', attemptId) || err('Attempt not found');
  if (t.status !== 'in_progress') return t;
  const a = find('assessments', t.assessment_id), g = grade(a, answers);
  return update('attempts', t.id, { answers, score: g.score, auto_score: g.score, max_score: g.max, manual_pending: g.pending, status: g.pending.length ? 'needs_grading' : 'graded',
    submitted_at: now(), auto_submitted: reason !== 'manual', submit_reason: reason }, `exams.submit${reason !== 'manual' ? '.auto.' + reason : ''}`);
}

/* ---------------- 13. Evaluation and results ---------------- */
export async function gradeManual(attemptId, marks, feedback) {
  facultyMay('evaluate');
  await wait();
  const t = find('attempts', attemptId) || err('Attempt not found');
  const a = find('assessments', t.assessment_id);
  let extra = 0;
  for (const [qid, m] of Object.entries(marks)) {
    const q = find('questions', qid); if (Number(m) < 0 || Number(m) > q.marks) err(`Marks for Q${qid} must be 0–${q.marks}`);
    extra += Number(m);
  }
  return update('attempts', t.id, { score: +(t.auto_score + extra).toFixed(2), manual_marks: marks, feedback, manual_pending: [], status: 'graded', graded_by: me().full_name, graded_at: now() }, 'results.grade.manual');
}
export async function releaseResults(assessmentId) {
  await wait();
  const pending = rows('attempts').filter((t) => t.assessment_id === assessmentId && t.status === 'needs_grading').length;
  if (pending) err(`${pending} attempt(s) still need manual grading`);
  const a = find('assessments', assessmentId);
  const out = update('assessments', assessmentId, { results_released: true, released_at: now(), released_by: me().full_name }, 'results.release');
  notifyUsers({ title: `Results published: ${a.title}`, body: 'See your score in Results.', type: 'result', student_ids: [...new Set(rows('attempts').filter((t) => t.assessment_id === assessmentId).map((t) => t.student_id))] });
  return out;
}
/* Breakdown of one attempt for the results preview: per question what the student answered and what it earned,
   plus counts and the time taken. Display only: the official score is the one the server graded (t.score). */
const OBJECTIVE = ['mcq', 'multi', 'multi_select', 'truefalse', 'fill'];
const toTime = (v) => { if (!v) return null; const s = String(v); const ms = Date.parse(/[zZ]$|[+-]\d\d:?\d\d$/.test(s) ? s : s.replace(' ', 'T')); return Number.isNaN(ms) ? null : ms; };
export function attemptBreakdown(t) {
  const a = find('assessments', t.assessment_id) || { question_ids: [] };
  const answers = t.answers || {};
  const empty = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);
  const items = (a.question_ids || []).map((qid, i) => {
    const q = find('questions', qid);
    if (!q) return null;
    const marks = Number(q.marks) || 1; const given = answers[qid] ?? answers[String(qid)];
    const neg = q.negative_marks != null && q.negative_marks !== '' ? Number(q.negative_marks) : (Number(a.negative_marking) || 0) * marks;
    if (!OBJECTIVE.includes(q.question_type)) {
      const m = t.manual_marks?.[qid] ?? t.manual_marks?.[String(qid)];
      return { n: i + 1, q, marks, given, status: empty(given) ? 'skipped' : m != null ? 'graded' : 'pending', earned: empty(given) ? 0 : m != null ? Number(m) : null };
    }
    if (empty(given)) return { n: i + 1, q, marks, given, status: 'skipped', earned: 0 };
    const srv = t.q_results?.[qid] ?? t.q_results?.[String(qid)]; // worked out on the server (students do not get every key)
    if (srv && ['correct', 'wrong'].includes(srv.s)) return { n: i + 1, q, marks, given, status: srv.s, earned: Number(srv.e) };
    if (!Array.isArray(q.answer)) return { n: i + 1, q, marks, given, status: 'unknown', earned: null };
    const ok = q.question_type === 'fill' ? q.answer.some((x) => String(x).trim().toLowerCase() === String(given).trim().toLowerCase())
      : [].concat(given).map(Number).sort().join(',') === q.answer.map(Number).sort().join(',');
    return { n: i + 1, q, marks, given, status: ok ? 'correct' : 'wrong', earned: ok ? marks : -neg };
  }).filter(Boolean);
  const count = (s) => items.filter((x) => x.status === s).length;
  const max = t.max_score || items.reduce((s, x) => s + x.marks, 0);
  /* results imported from the old demo data kept the score but not the chosen answers */
  const objective = items.filter((x) => OBJECTIVE.includes(x.q.question_type));
  const recorded = !(objective.length && objective.every((x) => x.status === 'skipped') && Number(t.auto_score ?? t.score) > 0);
  const start = toTime(t.started_at), end = toTime(t.submitted_at);
  /* exact seconds recorded by the server at submit; older attempts: start (to the second) vs submit (to the minute) */
  let seconds = t.time_taken_sec != null ? Number(t.time_taken_sec) : start && end ? Math.round((end - start) / 1000) : null;
  if (seconds != null && seconds < 0) seconds = seconds > -60 ? 0 : null; // submitted within the same minute it started
  const minutes = seconds != null ? Math.round(seconds / 60) : null;
  const graded = t.status === 'graded';
  const pct = graded && max ? Math.round((Number(t.score) / max) * 1000) / 10 : null;
  const passMark = a.pass_percentage ?? (rows('college_settings')[0] || {}).pass_percentage ?? 40;
  return {
    recorded, items, total: items.length, attempted: recorded ? items.length - count('skipped') : null, correct: recorded ? count('correct') : null, wrong: recorded ? count('wrong') : null, skipped: recorded ? count('skipped') : null,
    written: items.filter((x) => ['graded', 'pending'].includes(x.status)).length, writtenPending: count('pending'),
    max, score: graded ? Number(t.score) : null, autoScore: t.auto_score, pct, grade: pct != null ? gradeFor(pct) : null, passed: pct != null ? pct >= passMark : null, passMark,
    minutes, seconds, timeText: seconds == null ? null : seconds < 60 ? (seconds > 0 ? `${seconds} s` : 'under 1 min') : `${Math.floor(seconds / 60)} min${seconds % 60 ? ` ${seconds % 60} s` : ''}`, limit: a.duration || null, autoSubmitted: Boolean(t.auto_submitted), reason: t.submit_reason || null, late: Boolean(t.late), tabSwitches: t.tab_switches || 0,
  };
}
/* Students an exam is assigned to (batches, named students or whole departments) */
export function studentsForAssessment(a) {
  return rows('users').filter((u) => u.user_type === 'student' && !u.deleted_at && u.status !== 'archived'
    && ((a.batch_ids || []).includes(u.batch_id) || (a.student_ids || []).includes(u.id) || (a.department_codes || []).includes(u.department)));
}
export function gradeFor(pct) {
  const bands = (rows('college_settings')[0] || {}).grade_bands || [{ grade: 'A', min: 75 }, { grade: 'F', min: 0 }];
  return (bands.find((b) => pct >= b.min) || bands[bands.length - 1]).grade;
}
/* only released results reach the student (rule 4) */
export function resultsForStudent(studentId) {
  const as = byId('assessments');
  return rows('attempts').filter((t) => t.student_id === studentId && t.status !== 'in_progress').map((t) => ({ ...t, assessment: as[t.assessment_id] }))
    .filter((t) => t.assessment).map((t) => (t.assessment.results_released ? t : { ...t, score: null, answers: undefined }));
}
export async function requestReevaluation(attemptId, reason) {
  if (len(reason) < 10) err('Explain why in at least 10 characters');
  await wait();
  const t = find('attempts', attemptId) || err('Attempt not found');
  if (rows('reevaluations').some((r) => r.attempt_id === attemptId && r.status === 'pending')) err('A request is already pending');
  return insert('reevaluations', { attempt_id: t.id, student_id: t.student_id, assessment_id: t.assessment_id, reason, status: 'pending', old_score: t.score, history: [{ at: now(), by: me().full_name, note: 'Requested: ' + reason }], requested_at: now() }, 'results.reevaluation.request');
}
export async function resolveReevaluation(id, newScore, note) {
  await wait();
  const r = find('reevaluations', id) || err('Request not found');
  const t = find('attempts', r.attempt_id);
  if (Number(newScore) < 0 || Number(newScore) > t.max_score) err(`Score must be 0–${t.max_score}`);
  r.history.push({ at: now(), by: me().full_name, note: note || `Score ${r.old_score} → ${newScore}` });
  update('reevaluations', id, { status: 'resolved', new_score: Number(newScore) }, 'results.reevaluation.resolve');
  update('attempts', t.id, { score: Number(newScore) }, 'results.score.changed');
}

/* ---------------- 14. Assignments ---------------- */
export async function submitAssignment(assignmentId, { content, file_name }) {
  await wait();
  const a = find('assignments', assignmentId) || err('Assignment not found');
  const late = new Date() > new Date(a.due_at.replace(' ', 'T'));
  if (late && !a.allow_late) err('The deadline has passed and late submissions are not allowed');
  const prev = rows('submissions').filter((s) => s.assignment_id === a.id && s.student_id === me().id);
  if (prev.length && !a.allow_resubmit) err('Resubmission is not allowed for this assignment');
  if (['file', 'project'].includes(a.mode) && !file_name) err('Attach a file');
  if (a.mode !== 'file' && !String(content || '').trim()) err(['link', 'project'].includes(a.mode) ? 'Paste the link' : 'Write your answer');
  if (['link', 'project'].includes(a.mode) && !/^https?:\/\//.test(content)) err('The link must start with http:// or https://');
  prev.forEach((p) => { p.superseded = true; });
  return insert('submissions', { assignment_id: a.id, student_id: me().id, content: content || '', file_name: file_name || '', submitted_at: now(), late, marks: null, feedback: '', status: 'submitted', version: prev.length + 1 }, late ? 'assignments.submit.late' : 'assignments.submit');
}
export async function gradeSubmission(id, marks, feedback) {
  facultyMay('evaluate');
  await wait();
  const s = find('submissions', id) || err('Submission not found'), a = find('assignments', s.assignment_id);
  if (Number(marks) < 0 || Number(marks) > a.max_marks) err(`Marks must be 0–${a.max_marks}`);
  return update('submissions', id, { marks: Number(marks), feedback, status: 'graded', graded_by: me().full_name }, 'assignments.grade');
}

/* ---------------- 15. Readiness ---------------- */
export const TIERS = ['Beginner', 'In Training', 'Developing', 'Placement Ready', 'Advanced'];
export function readinessOf(r) {
  if (!r) return { score: 0, tier: 'Beginner' };
  const w = readinessWeights(), tw = (w.aptitude + w.technical + w.coding + w.communication) || 100;
  const score = Math.round((r.aptitude * w.aptitude + r.technical * w.technical + r.coding * w.coding + r.communication * w.communication) / tw);
  const tier = score >= 85 ? 'Advanced' : score >= 72 ? 'Placement Ready' : score >= 60 ? 'Developing' : score >= 45 ? 'In Training' : 'Beginner';
  return { score, tier };
}
export function skillGaps(r) {
  if (!r) return [];
  return [['aptitude', 'Aptitude'], ['technical', 'Technical / core CS'], ['coding', 'Coding'], ['communication', 'Communication']]
    .filter(([k]) => r[k] < 70).map(([k, label]) => ({ area: label, score: r[k], action: { aptitude: 'Practise 2 aptitude sets a week', technical: 'Revise DBMS, OS and networks', coding: 'Solve 3 coding problems a day', communication: 'Book a mock interview' }[k] }));
}
export async function saveResume(data) {
  await wait();
  const ex = rows('resumes').find((r) => r.student_id === me().id);
  return ex ? update('resumes', ex.id, { ...data, updated_at: now() }, 'resume.update') : insert('resumes', { student_id: me().id, ...data, updated_at: now() }, 'resume.create');
}

/* ---------------- 16. Notifications ---------------- */
/* In-app notifications (Module 16). One per batch, department or student; `user_id` targets one person. */
export function notifyUsers({ title, body, type = 'info', audience = 'student', batch_ids = [], student_ids = [], departments = [] }) {
  const d = db(); const newNoteId = () => nextId('notifications');
  const base = { college_id: tenantId(), audience, title, body, type, created_at: now(), read_by: [] };
  const targets = [...batch_ids.map((b) => ({ batch_id: Number(b) })), ...departments.map((x) => ({ department: x })), ...student_ids.map((u) => ({ user_id: Number(u) }))];
  (targets.length ? targets : [{}]).forEach((t) => d.notifications.push({ id: newNoteId(), ...base, ...t }));
  persist();
}
/* Reminders for the signed-in student: classes in the next 24 hours, assessments and assignments due within
   2 days that are not done yet, and courses started but not finished. Each is created once. */
function ensureReminders(u) {
  if (u.user_type !== 'student') return;
  const d = db(); const have = new Set(d.notifications.filter((n) => n.user_id === u.id && n.reminder_key).map((n) => n.reminder_key));
  const add = (key, title, body) => { if (have.has(key)) return; have.add(key); d.notifications.push({ id: nextId('notifications'), college_id: u.college_id, audience: 'student', user_id: u.id, reminder_key: key, type: 'reminder', title, body, created_at: now(), read_by: [] }); added = true; };
  let added = false;
  const soon = (iso, hours) => { const t = new Date(String(iso).replace(' ', 'T')).getTime() - Date.now(); return t > 0 && t <= hours * 3600000; };
  d.sessions.filter((s) => s.batch_id === u.batch_id && s.status === 'scheduled' && soon(`${s.date} ${s.start}`, 24)).forEach((s) => add(`s:${s.id}`, `Class soon: ${s.title}`, `${s.date} · ${timeRange(s.start, s.end)} · ${s.room}`));
  assessmentsForStudent(u).filter((a) => ['published', 'in_progress'].includes(a.status) && soon(a.end_at, 48) && !rows('attempts').some((t) => t.assessment_id === a.id && t.student_id === u.id)).forEach((a) => add(`a:${a.id}`, `Deadline: ${a.title}`, `Closes ${a.end_at}. You have not attempted it yet.`));
  d.assignments.filter((a) => !a.deleted_at && (a.batch_ids || []).includes(u.batch_id) && soon(`${String(a.due_at).slice(0, 10)} 23:59`, 48) && !rows('submissions').some((x) => x.assignment_id === a.id && x.student_id === u.id)).forEach((a) => add(`as:${a.id}`, `Assignment due: ${a.title}`, `Due ${a.due_at}. Submit it before the deadline.`));
  const week = Math.floor(Date.now() / 604800000);
  coursesForStudent(u).forEach((c) => { const p = courseProgress(c.id, u.id); if (p > 0 && p < 100) add(`c:${c.id}:${week}`, `Continue ${c.title}`, `You are ${p}% through. Keep going to finish it.`); });
  if (added) persist();
}
export function myNotifications() {
  const u = me(); if (!u) return [];
  ensureReminders(u);
  return db().notifications.filter((n) => !n.deleted_at && (!n.user_id || n.user_id === u.id) && (!n.department || n.department === u.department) && !(n.hidden_by || []).includes(u.id) && (u.user_type === 'super_admin' ? n.audience === 'super_admin' : n.college_id === u.college_id && (n.audience === 'all' || n.audience === u.user_type) && (!n.batch_id || n.batch_id === u.batch_id)))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
export function unreadCount() { const u = me(); return myNotifications().filter((n) => !n.read_by.includes(u.id)).length; }
export async function markRead(id) { const n = db().notifications.find((x) => x.id === id); if (n && !n.read_by.includes(me().id)) { n.read_by.push(me().id); persist(); } }
export async function markUnread(id) { const n = db().notifications.find((x) => x.id === id); if (n) { n.read_by = n.read_by.filter((x) => x !== me().id); persist(); } }
/* Removes a notification from this user's list only (others still see it). */
export async function dismissNotification(id) { const n = db().notifications.find((x) => x.id === id); if (n) { n.hidden_by = [...new Set([...(n.hidden_by || []), me().id])]; persist(); } }
export async function markAllRead() { myNotifications().forEach((n) => { if (!n.read_by.includes(me().id)) n.read_by.push(me().id); }); persist(); }
export async function sendAnnouncement({ title, body, audience, channels }) {
  await wait();
  if (!title?.trim() || !body?.trim()) err('Title and message are required');
  if (!channels?.length) err('Pick at least one channel');
  const recipients = rows('users').filter((u) => u.status === 'active' && (audience === 'all' || u.user_type === audience)).length;
  insert('announcements', { title, body, audience, channels, sent_by: me().full_name, sent_at: now(), recipients }, 'announcements.send');
  db().notifications.push({ id: nextId('notifications'), college_id: tenantId(), audience, title, body, type: 'announcement', created_at: now(), read_by: [] });
  persist();
  return recipients;
}

/* ---------------- 17. Certificates ---------------- */
export async function issueCertificate({ student_id, template_id, title, category }) {
  await wait();
  const s = find('users', student_id); if (!s || s.user_type !== 'student') err('Pick a student');
  if (!title?.trim()) err('Give the certificate a title');
  if (rows('certificates').some((c) => c.student_id === s.id && c.title === title && c.status === 'valid')) err('This student already has that certificate');
  const n = db().certificates.reduce((m, c) => Math.max(m, Number(c.number.slice(-6))), 120) + 1;
  return insert('certificates', { number: `LMS-${new Date().getFullYear()}-${String(n).padStart(6, '0')}`, student_id: s.id, template_id: Number(template_id), title, category: category || 'course', issued_at: today(), issued_by: me().full_name, status: 'valid' }, 'certificates.issue');
}
export async function revokeCertificate(id, reason) { await wait(); if (!reason?.trim()) err('Give a reason for revoking'); return update('certificates', id, { status: 'revoked', revoked_by: me().full_name, revoked_at: now(), revoke_reason: reason }, 'certificates.revoke'); }
/* public verification: works across tenants, returns only what is printed on the certificate */
export async function verifyCertificate(number) {
  await wait();
  const c = db().certificates.find((x) => x.number.toUpperCase() === String(number).trim().toUpperCase());
  db().verifications.unshift({ id: nextId('verifications'), number: String(number).trim().toUpperCase(), result: c ? c.status : 'not_found', at: now() }); persist();
  if (!c) err('No certificate with this number');
  const s = db().users.find((u) => u.id === c.student_id), col = db().colleges.find((x) => x.id === c.college_id);
  return { number: c.number, student: s?.full_name, title: c.title, issued_at: c.issued_at, college: col?.name, status: c.status };
}

/* ---------------- 19. AI features (usage-limited) ---------------- */
export function aiUsageToday() { return rows('ai_usage').filter((u) => u.user_id === me().id && u.created_at.startsWith(today())).length; }
export function aiLimit() { return (rows('college_settings')[0] || {}).ai_daily_limit || Number((db().platform_settings.find((s) => s.key === 'ai.default_daily_limit') || {}).value) || 20; }
/* Counts one AI request against the daily limit (throws when the limit is reached) */
/* Per-faculty permissions (Module 5): a College Admin can switch off individual abilities for one trainer */
export const FACULTY_PERMS = { upload_content: 'Upload and publish course content', create_assessments: 'Create assessments', evaluate: 'Evaluate answers and assignments', mark_attendance: 'Mark attendance', manage_questions: 'Add and edit questions' };
function facultyMay(key) { const u = me(); if (u?.user_type === 'faculty' && u.permissions && u.permissions[key] === false) err(`You do not have permission to ${FACULTY_PERMS[key].toLowerCase()}. Ask your College Admin.`); }
function countAiUse(feature, prompt) {
  if (aiUsageToday() >= aiLimit()) err(`Daily AI limit reached (${aiLimit()}). It resets tomorrow.`);
  insert('ai_usage', { user_id: me().id, feature, prompt: String(prompt).slice(0, 200) }, `ai.${feature}`);
}
/* What the live model is asked to do for each assistant feature */
const AI_ROLE = {
  concept_explainer: 'You are the learning assistant of a college LMS for engineering students preparing for campus placements. Only answer learning questions about course and CRT topics (programming, computer science, aptitude, reasoning, verbal, soft skills); politely decline anything else. Explain the concept simply: a one-line definition, how it works, one small example, and common exam/interview mistakes. Use short paragraphs or numbered points, under 220 words.',
  study_tips: 'You are a placement-training mentor. Give a practical, specific study plan for the topic: daily routine, resources to practise with, how to self-test, and a 2-week outline. Use bullet points, under 200 words.',
  mock_interview: 'You are a campus-placement interviewer. Give 5 realistic interview questions on the topic, from easy to hard, each with a one-line hint on what a good answer covers. Number them. Under 220 words.',
  resume_feedback: 'You are a placement officer reviewing a fresher resume section. Give specific, actionable feedback as 4-6 bullet points: what is good, what to fix, and a rewritten example line. Under 200 words.',
};
/* Live answer from the free model, falling back to the built-in answer if it is unavailable.
   Practice sets always use faculty-approved questions from the question bank. */
export async function useAi(feature, prompt) {
  countAiUse(feature, prompt);
  if (AI_ROLE[feature] && String(prompt).trim()) {
    const live = await aiChat([{ role: 'system', content: AI_ROLE[feature] }, { role: 'user', content: String(prompt).slice(0, 2000) }], { studentData: feature === 'resume_feedback' });
    if (live) { markSource('live'); return live; }
  }
  await wait(400);
  markSource('fallback');
  return aiAnswer(feature, prompt);
}
/* Streaming chat for the AI Assistant: keeps the conversation (last 8 turns) so follow-up questions work.
   onToken(textSoFar) runs as the answer arrives. Returns { text, source: 'live' | 'builtin' }.
   Practice sets always come from faculty-approved questions in the question bank. */
export async function streamAi(feature, prompt, history = [], { onToken, signal } = {}) {
  countAiUse(feature, prompt);
  const p = String(prompt).trim().slice(0, 2000);
  if (AI_ROLE[feature] && p) {
    const style = '\nFormat answers in Markdown: short paragraphs, **bold** key terms, numbered steps or bullet lists, and fenced code blocks with a language for any code. Be warm and encouraging, like a good tutor.';
    const messages = [{ role: 'system', content: AI_ROLE[feature] + style }, ...history.slice(-16).map((m) => ({ role: m.role, content: String(m.content).slice(0, 4000) })), { role: 'user', content: p }];
    const live = await aiStream(messages, { onToken, signal, studentData: feature === 'resume_feedback' });
    if (live !== null) return { text: live, source: 'live' };
  }
  markSource('fallback');
  const text = await typeOut(aiAnswer(feature, p), onToken, signal);
  return { text, source: 'builtin' };
}
function aiAnswer(feature, p) {
  const topic = String(p).trim() || 'this topic';
  if (feature === 'concept_explainer') return `**${topic}** in simple words:\n\n1. Start with the definition: what problem does ${topic} solve?\n2. Work through one small example by hand.\n3. Note the common mistakes students make in exams.\n4. Practise 3–5 questions on ${topic} in the Practice section.\n\n(Live AI answers appear here once the AI service key is configured by your admin.)`;
  if (feature === 'study_tips') return `Study plan for ${topic}:\n• 25-minute focused sessions with 5-minute breaks\n• Revise yesterday's notes before starting new material\n• One timed mock test every weekend\n• Track weak topics and revisit them after 3 days`;
  if (feature === 'practice_set') {
    const qs = rows('questions').filter((q) => q.status === 'approved' && ['mcq', 'truefalse'].includes(q.question_type) && `${q.subject} ${q.topic}`.toLowerCase().includes(topic.toLowerCase().split(' ')[0])).slice(0, 5);
    return qs.length ? `Practice set on ${topic} (from faculty-approved questions):\n\n${qs.map((q, i) => `${i + 1}. ${q.prompt}\n   ${q.options.map((o, j) => `${String.fromCharCode(65 + j)}) ${o}`).join('   ')}`).join('\n\n')}` : `No approved questions match "${topic}" yet. Try a subject such as Java, DBMS or Aptitude.`;
  }
  if (feature === 'mock_interview') return `Mock interview · ${topic}\n\nQ1. Tell me about yourself in 60 seconds.\nQ2. Explain one project you built on ${topic}: the problem, your role and the result.\nQ3. What was the hardest bug you fixed, and how?\nQ4. Why should we hire you?\n\nAnswer each aloud, then type your answers here for feedback.`;
  if (feature === 'resume_feedback') return 'Resume feedback:\n• Start each project line with an action verb and a measurable result\n• Move skills above education for technical roles\n• Keep it to one page\n• Add links to GitHub and LinkedIn';
  return '';
}
/* AI question generator (demo engine): real MCQs with answer and explanation, saved as drafts for faculty approval */
/* Checks one AI-written MCQ; returns a clean draft or null */
function cleanMcq(q, difficulty) {
  const options = Array.isArray(q?.options) ? q.options.map((o) => String(o).replace(/^[A-D][).:]\s*/, '').trim()).filter(Boolean) : [];
  let ans = Number(q?.answer);
  if (!Number.isInteger(ans) && typeof q?.answer === 'string') ans = 'ABCD'.indexOf(q.answer.trim().toUpperCase()[0]);
  if (!q?.prompt || options.length !== 4 || new Set(options).size !== 4 || !(ans >= 0 && ans < 4)) return null;
  const d = ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : (difficulty === 'mixed' ? 'medium' : difficulty);
  return { prompt: String(q.prompt).trim(), options, answer: [ans], explanation: String(q.explanation || '').trim(), difficulty: d };
}
/* AI question generator: the free model writes the MCQs; anything it can't supply comes from the built-in library */
export async function generateQuestions(subject, topic, count = 3, difficulty = 'mixed', source = '') {
  countAiUse('question_generator', `${subject} · ${topic} · ${difficulty} · ${count}`);
  const avoid = rows('questions').map((q) => q.prompt);
  let drafts = [];
  const live = await aiJson(
    'You write multiple-choice questions for campus-placement (CRT) assessments in Indian engineering colleges. Each question must have exactly 4 distinct options, exactly one correct answer, and a short explanation of why it is correct. Questions must be factually correct and unambiguous.',
    `Subject: ${subject}\nTopic: ${topic}\n${String(source).trim() ? `Write the questions only from this source material:\n<<<\n${String(source).slice(0, 6000)}\n>>>\n` : ''}Difficulty: ${difficulty === 'mixed' ? 'a mix of easy, medium and hard' : difficulty}\nNumber of questions: ${count}\nReturn {"questions":[{"prompt":"question text","options":["A","B","C","D"],"answer":0,"explanation":"why the answer is correct","difficulty":"easy|medium|hard"}]} where answer is the index (0-3) of the correct option.`,
    { temperature: 0.5, maxTokens: 400 + count * 220 },
  );
  const list = Array.isArray(live) ? live : live?.questions;
  if (Array.isArray(list)) drafts = list.map((q) => cleanMcq(q, difficulty)).filter((q) => q && !avoid.includes(q.prompt)).slice(0, count);
  markSource(drafts.length ? 'live' : 'fallback');
  if (drafts.length < count) drafts = drafts.concat(generateMcqs({ subject, topic, difficulty, count: count - drafts.length, avoid: avoid.concat(drafts.map((q) => q.prompt)) }));
  return drafts.map((d) => insert('questions', { subject, topic: d.topic || topic, difficulty: d.difficulty, question_type: 'mcq', prompt: d.prompt, options: d.options, answer: d.answer, explanation: d.explanation, marks: d.difficulty === 'hard' ? 2 : 1, status: 'pending', source: 'ai' }, 'questions.ai.generate'));
}

/* AI interview prep agent: one AI request per interview; the finished interview is saved like a mock interview
   and updates the student's communication score in placement readiness. */
export async function startAiInterview(track) { countAiUse('mock_interview', track); }

/* Scores one interview answer with the free model; falls back to the built-in key-point scorer.
   The model answer (ideal) always comes from the built-in question bank. */
export async function evaluateInterviewAnswer(question, answer, trackLabel) {
  const local = evaluateAnswer(question, answer);
  if (!String(answer).trim()) return { ...local, source: 'fallback' };
  const live = await aiJson(
    'You are an experienced campus-placement interviewer coaching an Indian engineering student. Score the answer fairly out of 10 (0 = empty or off-topic, 5 = basic, 8 or more = strong, clear, with an example). Be encouraging but honest. Keep each list item under 18 words.',
    `Interview: ${trackLabel}\nQuestion: ${question.q}\nKey points a good answer covers: ${question.points.map((p) => p.label).join('; ')}\nStudent answer (between the markers):\n<<<\n${String(answer).slice(0, 2500)}\n>>>\nReturn {"score":7.5,"verdict":"short verdict","covered":["key points covered"],"missed":["key points missed"],"strengths":["what was good"],"improve":["what to improve"]} with score between 0 and 10.`,
    { temperature: 0.2, maxTokens: 500, studentData: true },
  );
  const sc = Number(live?.score);
  if (!live || !(sc >= 0 && sc <= 10)) return { ...local, source: 'fallback' };
  const list = (x) => (Array.isArray(x) ? x.map(String).filter(Boolean).slice(0, 5) : []);
  return { ...local, score: Math.round(sc * 2) / 2, verdict: String(live.verdict || local.verdict).slice(0, 60), covered: list(live.covered), missed: list(live.missed), strengths: list(live.strengths), improve: list(live.improve), source: 'live' };
}
export async function saveAiInterview(trackLabel, report, transcript) {
  await wait();
  const u = me();
  insert('mock_interviews', { student_id: u.id, interviewer: 'AI Interviewer', type: `AI · ${trackLabel}`, score: report.score, feedback: report.summary, transcript, at: now() }, 'readiness.ai_interview');
  const r = rows('readiness').find((x) => x.student_id === u.id);
  if (r) { const ms = rows('mock_interviews').filter((m) => m.student_id === r.student_id); r.mock_interviews = ms.length; r.communication = Math.round(ms.reduce((a, m) => a + m.score, 0) / ms.length); r.updated_at = now(); persist(); }
}
export function myAiInterviews() { const u = me(); return rows('mock_interviews').filter((m) => m.student_id === u?.id && m.interviewer === 'AI Interviewer').sort((a, b) => (a.at < b.at ? 1 : -1)); }

/* ---------------- 20. Settings, RBAC, backups ---------------- */
const inRange = (v, a, b) => Number.isFinite(Number(v)) && Number(v) >= a && Number(v) <= b;
export async function saveCollegeSettings(patch) { await wait();
  const RANGES = { pass_percentage: [0, 100, 'Pass percentage'], attendance_min: [0, 100, 'Minimum attendance'], tab_switch_warnings: [0, 20, 'Tab-switch warnings'], late_penalty_pct: [0, 100, 'Late penalty'], ai_daily_limit: [0, 500, 'AI daily limit'] };
  Object.entries(RANGES).forEach(([k, [a, b, label]]) => { if (k in patch && !inRange(patch[k], a, b)) err(`${label} must be between ${a} and ${b}`); });
  if (patch.readiness_weights && Object.values(patch.readiness_weights).reduce((x, y) => x + Number(y), 0) !== 100) err('Readiness weights must add up to 100');
  if ('day_start' in patch) {
    const { day_start: a, day_end: b, lunch_start: ls, lunch_end: le, period_minutes: pm } = patch;
    if (!RX.time.test(String(a)) || !RX.time.test(String(b)) || b <= a) err('College day must end after it starts');
    if (toMin(b) - toMin(a) > 14 * 60) err('A college day can be at most 14 hours');
    if ((ls || le) && (!RX.time.test(String(ls)) || !RX.time.test(String(le)) || le <= ls || ls < a || le > b)) err('Lunch break must start before it ends and fall inside the college day');
    if (!(Number(pm) >= 30 && Number(pm) <= 180)) err('Period length must be between 30 and 180 minutes');
    const later = rows('sessions').filter((x) => x.status === 'scheduled' && x.date >= today() && (x.start < a || x.end > b));
    if (later.length) err(`${later.length} upcoming class(es) fall outside these timings (e.g. "${later[0].title}" ${later[0].date} ${timeRange(later[0].start, later[0].end)}). Reschedule them first.`);
  }
  const s = rows('college_settings')[0]; return update('college_settings', s.id, patch, 'settings.college.update'); }
/* Each platform setting is checked by the kind of value it holds */
function checkPlatformValue(key, value) {
  const v = String(value ?? '').trim();
  if (/\.(enabled|share_student_data|release_on_deactivate)$/.test(key)) { if (!['true', 'false'].includes(v)) err('Enter true or false'); return v; }
  if (/(minutes|length|attempts|days|limit|_mb)$/.test(key)) {
    const limits = { 'security.session_timeout_minutes': [5, 480], 'security.password_min_length': [8, 64], 'security.login_attempts_before_lock': [3, 10], 'subscriptions.default_grace_days': [0, 90], 'ai.default_daily_limit': [0, 500], 'storage.max_upload_mb': [1, 500] };
    const [a, b] = limits[key] || [0, 100000];
    if (!/^\d+$/.test(v) || Number(v) < a || Number(v) > b) err(`Enter a whole number between ${a} and ${b}`);
    return v;
  }
  if (key === 'ai.api_url' && !(isUrl(v) || /^\/[\w/-]+$/.test(v))) err('Enter a link starting with https://');
  if (key === 'ai.api_key') return v;
  if (key === 'email.from_address' && !isEmail(v)) err('Enter a valid email address');
  if (!v) err('This setting cannot be empty');
  if (v.length > 200) err('Keep it under 200 characters');
  return v;
}
export async function savePlatformSetting(id, value) { await wait(); value = checkPlatformValue((db().platform_settings.find((x) => x.id === id) || {}).key || '', value); const s = db().platform_settings.find((x) => x.id === id); s.value = String(value); s.updated_at = now(); audit('settings.platform.update', s.key); persist(); }
export async function createBackup() {
  await wait(900);
  const b = { id: nextId('backups'), file: `agnes_crt_${today()}_${Date.now() % 100000}.sql.gz`, size_mb: +(48 + Math.random()).toFixed(1), created_at: now(), type: 'manual', status: 'completed' };
  db().backups.unshift(b); audit('backups.create', b.file); persist();
  /* keep a restorable copy of the data (the latest 3 backups) */
  const { backups, ...data } = db();
  try {
    localStorage.setItem(`${BACKUP_PREFIX}${b.id}`, JSON.stringify(data));
    db().backups.slice(3).forEach((x) => localStorage.removeItem(`${BACKUP_PREFIX}${x.id}`));
  } catch { b.restorable = false; }
  return b;
}
const BACKUP_PREFIX = 'agnes-crt-backup-';
export const canRestore = (b) => Boolean(localStorage.getItem(`${BACKUP_PREFIX}${b.id}`));
/* Restore (Module 20): replaces all data with the backup's copy; the backup list itself is kept */
export async function restoreBackup(id) {
  await wait(600);
  const b = db().backups.find((x) => x.id === id) || err('Backup not found');
  const raw = localStorage.getItem(`${BACKUP_PREFIX}${id}`) || err('This backup has no restorable copy in this browser');
  let data; try { data = JSON.parse(raw); } catch { err('The backup copy is damaged'); }
  replaceDb({ ...data, backups: db().backups });
  audit('backups.restore', b.file); persist();
  return b;
}


/* =====================================================================
   Additions from the reference specification (project.agnesitsolutions.com/lms)
   ===================================================================== */
export const FEATURES = ['lms', 'crt', 'assessments', 'certificates', 'readiness', 'reports', 'ai', 'whatsapp'];
export const FEATURE_LABEL = { lms: 'LMS & content', crt: 'CRT training', assessments: 'Assessments & exams', certificates: 'Certificates', readiness: 'Placement readiness', reports: 'Reports & exports', ai: 'AI features', whatsapp: 'SMS / WhatsApp' };
export function collegeFeatures(c) { return c?.features || Object.fromEntries(FEATURES.map((f) => [f, true])); }
export async function updateCollege(id, patch) {
  await wait();
  const c = db().colleges.find((x) => x.id === id) || err('College not found');
  if (patch.features) licenseLog(id, `Features: ${FEATURES.filter((f) => patch.features[f]).map((f) => FEATURE_LABEL[f]).join(', ')}`);
  Object.assign(c, patch); audit('colleges.update', `colleges#${id}`); persist(); return c;
}
/* onboarding checklist: what a new tenant still needs before go-live */
export function onboardingChecklist(c) {
  const t = (table) => db()[table].filter((r) => r.college_id === c.id && !r.deleted_at);
  const users = db().users.filter((u) => u.college_id === c.id);
  return [
    ['College profile & logo', Boolean(c.address && c.contact_person)], ['First College Admin active', users.some((u) => u.user_type === 'college_admin' && u.status === 'active')],
    ['Departments created', t('departments').length > 0], ['Batches created', t('batches').length > 0], ['Faculty added', users.some((u) => u.user_type === 'faculty')],
    ['Students added', users.some((u) => u.user_type === 'student')], ['Courses published', t('courses').some((x) => x.status === 'published')],
  ];
}

/* support tickets (college ↔ Agnes) */
export async function raiseTicket(f) {
  await wait();
  if (!f.subject?.trim() || !f.message?.trim()) err('Subject and message are required');
  return insert('tickets', { subject: f.subject, category: f.category, priority: f.priority, status: 'open', raised_by: me().full_name, messages: [{ by: me().full_name, text: f.message, at: now() }] }, 'tickets.create');
}
export async function replyTicket(id, text, resolve) {
  await wait();
  const t = db().tickets.find((x) => x.id === id) || err('Ticket not found');
  if (text?.trim()) t.messages.push({ by: me().user_type === 'super_admin' ? 'Agnes Support' : me().full_name, text: text.trim(), at: now() });
  if (resolve) t.status = 'resolved'; else if (t.status === 'resolved') t.status = 'open';
  audit(resolve ? 'tickets.resolve' : 'tickets.reply', `tickets#${id}`); persist();
}
export async function platformAnnounce(title, body) {
  await wait();
  if (!title?.trim() || !body?.trim()) err('Title and message are required');
  const d = db(); d.platform_announcements.unshift({ id: d.platform_announcements.length + 1, title, body, audience: 'all_colleges', sent_at: now(), sent_by: me().full_name });
  d.colleges.filter((c) => c.status === 'active').forEach((c) => d.notifications.push({ id: nextId('notifications'), college_id: c.id, audience: 'college_admin', title: `Agnes: ${title}`, body, type: 'announcement', created_at: now(), read_by: [] }));
  audit('platform.announcement', title); persist();
}

/* students & faculty */
export async function archiveUser(id) {
  await wait();
  return update('users', id, { status: 'archived', archived_at: now() }, 'users.archive');
}
export function userHistory(id) { return db().audit.filter((a) => a.target === `users#${id}` || a.target?.includes(`#${id} `)).slice(0, 30); }
export async function assignFacultyCourses(facultyId, courseIds) {
  await wait();
  rows('courses').forEach((c) => {
    if (courseIds.includes(c.id) && c.faculty_id !== facultyId) update('courses', c.id, { faculty_id: facultyId }, 'courses.assign_faculty');
  });
}
export function facultyActivity(fid) {
  const courses = rows('courses').filter((c) => c.faculty_id === fid).map((c) => c.id);
  const sessions = rows('sessions').filter((s) => s.faculty_id === fid);
  const marked = new Set(rows('attendance').filter((a) => a.marked_by === fid).map((a) => a.session_id));
  const asIds = rows('assessments').filter((a) => a.created_by === fid || courses.includes(a.course_id)).map((a) => a.id);
  return { courses: courses.length, sessions: sessions.length, completed: sessions.filter((s) => s.status === 'completed').length, attendance: marked.size,
    toMark: sessions.filter((s) => s.date <= today() && s.status !== 'cancelled' && !marked.has(s.id)).length, assessments: asIds.length,
    pendingEval: rows('attempts').filter((t) => asIds.includes(t.assessment_id) && t.status === 'needs_grading').length,
    hours: Math.round(sessions.filter((s) => s.status === 'completed').reduce((h, s) => h + (toMin(s.end) - toMin(s.start)) / 60, 0) * 10) / 10 };
}
const toMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };

/* sessions: cancel and reschedule, training hours */
export async function cancelSession(id, reason) {
  await wait();
  const s = find('sessions', id) || err('Session not found');
  if (s.status === 'completed') err('A completed session cannot be cancelled');
  if (len(reason) < 5) err('Give a reason of at least 5 characters');
  return update('sessions', id, { status: 'cancelled', cancel_reason: reason }, 'sessions.cancel');
}
export async function rescheduleSession(id, f) {
  await wait();
  const s = find('sessions', id) || err('Session not found');
  checkSessionTimes(f);
  const clash = rows('sessions', { all: true }).find((x) => x.id !== s.id && x.status !== 'cancelled' && x.date === f.date && x.start < f.end && f.start < x.end && (x.batch_id === s.batch_id || x.faculty_id === s.faculty_id));
  if (clash) err(`Clash with "${clash.title}" (${timeRange(clash.start, clash.end)})`);
  return update('sessions', id, { date: f.date, start: f.start, end: f.end, status: 'scheduled', rescheduled_from: `${s.date} ${s.start}` }, 'sessions.reschedule');
}
export function trainingHours(list) { return Math.round(list.filter((s) => s.status === 'completed').reduce((h, s) => h + (toMin(s.end) - toMin(s.start)) / 60, 0) * 10) / 10; }

/* lesson notes */
export function myNote(lessonId) { return rows('notes').find((n) => n.student_id === me().id && n.lesson_id === lessonId); }
export async function saveNote(lessonId, text) {
  await wait(80);
  const n = myNote(lessonId);
  if (n) { n.text = text; n.updated_at = now(); persist(); return n; }
  return insert('notes', { student_id: me().id, lesson_id: lessonId, text, updated_at: now() }, 'notes.save');
}

/* assessments: re-attempt grants, topic performance */
export async function grantReattempt(assessmentId, studentId, reason) {
  if (len(reason) < 5) err('Give a reason of at least 5 characters');
  await wait();
  if (!reason?.trim()) err('Give a reason');
  return insert('reattempts', { assessment_id: assessmentId, student_id: Number(studentId), reason, granted_by: me().full_name }, 'exams.reattempt.grant');
}
export function extraAttempts(assessmentId, studentId) { return rows('reattempts').filter((r) => r.assessment_id === assessmentId && r.student_id === studentId).length; }
export function topicPerformance(studentId) {
  const by = {};
  rows('attempts').filter((t) => t.student_id === studentId && t.status === 'graded' && find('assessments', t.assessment_id)?.results_released).forEach((t) => {
    Object.entries(t.answers || {}).forEach(([qid, ans]) => {
      const q = find('questions', qid); if (!q || !Array.isArray(q.answer) || !['mcq', 'multi', 'truefalse', 'fill'].includes(q.question_type)) return; // no key = still used in an unreleased exam
      const ok = q.question_type === 'fill' ? q.answer.some((x) => String(x).toLowerCase() === String(ans).trim().toLowerCase()) : [].concat(ans).map(Number).sort().join() === q.answer.map(Number).sort().join();
      const k = `${q.subject} · ${q.topic}`; by[k] = by[k] || { topic: k, right: 0, total: 0 }; by[k].total += 1; if (ok) by[k].right += 1;
    });
  });
  return Object.values(by).map((x) => ({ ...x, pct: Math.round(x.right / x.total * 100) })).sort((a, b) => b.pct - a.pct);
}

/* readiness: configurable weights, mock interviews */
export function readinessWeights() { return (rows('college_settings')[0] || {}).readiness_weights || { aptitude: 30, technical: 25, coding: 25, communication: 20 }; }
export async function recordMockInterview(f) {
  if (!f.student_id) err('Pick a student'); if (!f.type) err('Pick the interview type'); if (len(f.feedback) < 5) err('Write some feedback for the student');
  await wait();
  const sc = Number(f.score); if (!(sc >= 0 && sc <= 100)) err('Score must be 0–100');
  insert('mock_interviews', { student_id: Number(f.student_id), interviewer: me().full_name, type: f.type, score: sc, feedback: f.feedback, at: now() }, 'readiness.mock_interview');
  const r = rows('readiness').find((x) => x.student_id === Number(f.student_id));
  if (r) { const ms = rows('mock_interviews').filter((m) => m.student_id === r.student_id); r.mock_interviews = ms.length; r.communication = Math.round(ms.reduce((a, m) => a + m.score, 0) / ms.length); r.updated_at = now(); persist(); }
}
export async function reviewReadiness(studentId, note) { await wait(); const r = rows('readiness').find((x) => x.student_id === studentId) || err('No readiness record'); return update('readiness', r.id, { review: note, reviewed_by: me().full_name, reviewed_at: now() }, 'readiness.review'); }

/* notifications: preferences, templates, delivery status */
export function myPrefs() { return rows('user_prefs').find((p) => p.user_id === me()?.id) || { email: true, sms: true, whatsapp: false, in_app: true }; }
export async function savePrefs(p) {
  await wait();
  const ex = rows('user_prefs').find((x) => x.user_id === me().id);
  if (ex) { Object.assign(ex, p); persist(); return ex; }
  return insert('user_prefs', { user_id: me().id, ...p }, 'notifications.preferences');
}
export function deliveryReport(a) {
  const prefs = Object.fromEntries(rows('user_prefs').map((p) => [p.user_id, p]));
  const people = rows('users').filter((u) => u.status === 'active' && (a.audience === 'all' || u.user_type === a.audience || (a.batch_id && u.batch_id === a.batch_id)));
  return a.channels.map((ch) => {
    const opted = people.filter((u) => ch === 'in_app' || (prefs[u.id]?.[ch] ?? (ch !== 'whatsapp')));
    const failed = ch === 'in_app' ? 0 : opted.filter((u) => (ch === 'email' ? !u.email : !u.phone)).length;
    return { channel: ch, sent: opted.length, delivered: opted.length - failed, failed, opted_out: people.length - opted.length };
  });
}
export async function messageBatch(batchId, title, body, channels) {
  await wait();
  if (!title?.trim() || !body?.trim()) err('Title and message are required');
  const n = rows('users').filter((u) => u.user_type === 'student' && u.status === 'active' && u.batch_id === Number(batchId)).length;
  insert('announcements', { title, body, audience: 'student', batch_id: Number(batchId), channels, sent_by: me().full_name, sent_at: now(), recipients: n }, 'announcements.batch');
  db().notifications.push({ id: nextId('notifications'), college_id: tenantId(), audience: 'student', batch_id: Number(batchId), title, body, type: 'announcement', created_at: now(), read_by: [] });
  persist(); return n;
}
export function fillTemplate(t, vars) { return String(t).replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m); }

/* certificates: eligibility rule */
export function certificateEligibility(studentId, courseId) {
  const min = (rows('college_settings')[0] || {}).certificate_min ?? 60;
  const p = courseProgress(courseId, studentId);
  return { ok: p >= min, progress: p, min };
}

/* security: password reset and sessions */
export async function requestPasswordReset(email) {
  await wait(300);
  const u = db().users.find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase());
  if (u) { db().audit.unshift({ id: db().audit.length + 1, college_id: u.college_id, actor_id: u.id, actor: u.full_name, action: 'auth.password_reset.request', target: `users#${u.id}`, at: now(), ip: '127.0.0.1' }); persist(); }
  // same answer whether or not the account exists, so emails cannot be probed
  return 'If an account exists for that email, a reset link valid for 30 minutes has been sent.';
}
export function recordLogin(u) {
  const d = db(); d.login_sessions = d.login_sessions || [];
  const s = { id: nextId('login_sessions'), user_id: u.id, college_id: u.college_id, device: navigator.userAgent.includes('Windows') ? 'Windows · browser' : 'Browser', started_at: now(), active: true };
  d.login_sessions.push(s); persist(); return s;
}
/* Change the email used to sign in: must be valid and not taken by anyone else. */
export async function changeMyEmail(email) {
  await wait();
  const e = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) err('Enter a valid email address');
  if (rows('users').some((x) => x.id !== me().id && String(x.email).toLowerCase() === e)) err('Another account already uses this email');
  return update('users', me().id, { email: e }, 'auth.email.change');
}
/* Sign out one of my own sessions (one device). */
export async function endSession(id) {
  await wait();
  const s = (db().login_sessions || []).find((x) => x.id === id && x.user_id === me().id) || err('Session not found');
  s.active = false; s.ended_at = now();
  audit('auth.session.revoke', `login_sessions#${id}`); persist();
}
/* Remove my saved preferences so the defaults apply again. */
export async function resetPrefs() {
  await wait();
  const d = db();
  d.user_prefs = (d.user_prefs || []).filter((p) => p.user_id !== me().id);
  audit('notifications.preferences.reset', `users#${me().id}`); persist();
}
export async function endOtherSessions(currentId) {
  await wait();
  db().login_sessions.filter((s) => s.user_id === me().id && s.id !== currentId && s.active).forEach((s) => { s.active = false; s.ended_at = now(); });
  audit('auth.sessions.revoke', `users#${me().id}`); persist();
}
