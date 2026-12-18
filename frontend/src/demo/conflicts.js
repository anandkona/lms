/* Central scheduling conflict service.
   Every module that books time (timetable and CRT sessions, examinations) asks this file before saving, so the same
   rules apply everywhere. The server repeats the checks (app/Services/ConflictService.php); this copy exists so a
   conflict can be explained and alternatives offered before anything is sent.

   What is checked (real data only, nothing invented):
   - faculty   : one trainer cannot take two sessions that overlap in time
   - section   : one batch / section cannot attend two sessions that overlap
   - room      : one physical room cannot host two sessions that overlap (online links are not rooms)
   - student   : a student cannot sit two fixed-time exams that overlap
   - exam_class: a fixed-time exam cannot overlap a session of a batch whose students sit it
   Fixed-time exam = the exam window is a single slot (its window is no longer than the exam duration plus 30 min).
   Longer windows ("open from Monday to Friday") have no fixed slot, so they are not treated as a booked time.
   Not checked, because the data does not exist in this system: invigilation duties, a separate classroom register,
   and assignments (they only have a due date, not a time slot). */
import { audit, find, rows, today } from './db';
import { actor } from './db';

const toMin = (t) => { const [h, m] = String(t || '00:00').split(':').map(Number); return h * 60 + m; };
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/* two time ranges overlap only when each starts before the other ends: 10:00–11:00 and 11:00–12:00 do not */
export const overlaps = (aStart, aEnd, bStart, bEnd) => toMin(aStart) < toMin(bEnd) && toMin(bStart) < toMin(aEnd);

export const CONFLICT_LABELS = {
  faculty: 'Faculty double-booked', section: 'Section / batch double-booked', room: 'Classroom double-booked',
  student: 'Student exam overlap', exam_class: 'Exam overlaps a class',
};

export class ConflictError extends Error {
  constructor(conflicts, candidate) {
    super(`Scheduling conflict: ${conflicts[0].reason}`);
    this.name = 'ConflictError'; this.conflicts = conflicts; this.candidate = candidate;
  }
}

/* ---------- normalising bookings from the different modules ---------- */
const crtCourseIds = () => new Set(rows('crt_tracks', { all: true }).map((t) => t.course_id));
const moduleOfSession = (s) => (crtCourseIds().has(Number(s.course_id)) ? 'CRT Training' : 'Timetable');
/* "Lab 1", "lab-1" and "LAB  1" are the same room */
export const roomKey = (r) => String(r || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const isRoom = (s) => s.mode !== 'online' && s.room && !/^https?:/i.test(String(s.room));
const splitStamp = (v) => { const [d, t] = String(v || '').replace('T', ' ').split(' '); return { date: d, time: (t || '00:00').slice(0, 5) }; };

export function sessionBooking(s) {
  return { kind: 'session', id: s.id, module: moduleOfSession(s), title: s.title, date: s.date, start: s.start, end: s.end, faculty_id: Number(s.faculty_id) || null,
    batch_id: Number(s.batch_id) || null, room: isRoom(s) ? String(s.room).trim() : '', course_id: Number(s.course_id) || null, status: s.status };
}
/* an exam only has a fixed slot when its window is a single sitting */
export function examBooking(a) {
  const from = splitStamp(a.start_at), to = splitStamp(a.end_at);
  const fixed = from.date && from.date === to.date && toMin(to.time) - toMin(from.time) <= (Number(a.duration) || 0) + 30;
  return { kind: 'exam', id: a.id, module: 'Examinations', title: a.title, date: from.date, start: from.time, end: to.time, fixed, batch_ids: a.batch_ids || [],
    student_ids: a.student_ids || [], department_codes: a.department_codes || [], status: a.status };
}
const ACTIVE_SESSION = (s) => s.status !== 'cancelled' && !s.deleted_at;
const ACTIVE_EXAM = (a) => !['draft', 'closed'].includes(a.status) && !a.deleted_at;

/* students who sit an exam: its batches, named students and departments */
export function examStudentIds(b) {
  const out = new Set((b.student_ids || []).map(Number));
  rows('users', { all: true }).filter((u) => u.user_type === 'student' && u.status !== 'inactive').forEach((u) => {
    if ((b.batch_ids || []).map(Number).includes(Number(u.batch_id)) || (b.department_codes || []).includes(u.department)) out.add(u.id);
  });
  return out;
}
const batchStudents = (batchId) => new Set(rows('users', { all: true }).filter((u) => u.user_type === 'student' && Number(u.batch_id) === Number(batchId)).map((u) => u.id));
const shares = (a, b) => [...a].some((x) => b.has(x));

const nameOf = (id) => rows('users', { all: true }).find((u) => u.id === Number(id))?.full_name || `User #${id}`;
const batchName = (id) => rows('batches', { all: true }).find((b) => b.id === Number(id))?.name || `Batch #${id}`;
const describe = (b) => ({ ...b, faculty: b.faculty_id ? nameOf(b.faculty_id) : '', batch: b.batch_id ? batchName(b.batch_id) : (b.batch_ids || []).map(batchName).join(', ') });
const cell = (b) => `${b.title} (${b.start}–${b.end})`;

/* ---------- the one checker ---------- */
/* candidate: a booking from sessionBooking() / examBooking(); returns every conflict it would cause */
export function findConflicts(cand, { ignoreId = null } = {}) {
  const out = [];
  const add = (type, existing, reason, resource) => out.push({ type, label: CONFLICT_LABELS[type], existing: describe(existing), requested: describe(cand), date: cand.date, reason, resource });
  const sameKind = (b) => b.kind === cand.kind && b.id === ignoreId;
  if (!cand.date || !cand.start || !cand.end) return out;

  const sessions = rows('sessions', { all: true }).filter(ACTIVE_SESSION).map(sessionBooking).filter((s) => s.date === cand.date && !(cand.kind === 'session' && s.id === ignoreId));
  const exams = rows('assessments', { all: true }).filter(ACTIVE_EXAM).map(examBooking).filter((e) => e.fixed && e.date === cand.date && !(cand.kind === 'exam' && e.id === ignoreId));
  void sameKind;

  if (cand.kind === 'session') {
    sessions.filter((s) => overlaps(cand.start, cand.end, s.start, s.end)).forEach((s) => {
      if (cand.faculty_id && s.faculty_id === cand.faculty_id) add('faculty', s, `${nameOf(cand.faculty_id)} already teaches "${cell(s)}" on ${cand.date}, which overlaps ${cand.start}–${cand.end}.`, nameOf(cand.faculty_id));
      if (cand.batch_id && s.batch_id === cand.batch_id) add('section', s, `${batchName(cand.batch_id)} already has "${cell(s)}" on ${cand.date}, which overlaps ${cand.start}–${cand.end}.`, batchName(cand.batch_id));
      if (cand.room && s.room && roomKey(s.room) === roomKey(cand.room)) add('room', s, `${cand.room} is already booked for "${cell(s)}" on ${cand.date}, which overlaps ${cand.start}–${cand.end}.`, cand.room);
    });
    if (cand.batch_id) {
      const students = batchStudents(cand.batch_id);
      exams.filter((e) => overlaps(cand.start, cand.end, e.start, e.end) && shares(students, examStudentIds(e))).forEach((e) =>
        add('exam_class', e, `Students of ${batchName(cand.batch_id)} sit the exam "${cell(e)}" on ${cand.date}, which overlaps this session (${cand.start}–${cand.end}).`, batchName(cand.batch_id)));
    }
  } else if (cand.fixed) {
    const mine = examStudentIds(cand);
    exams.filter((e) => overlaps(cand.start, cand.end, e.start, e.end)).forEach((e) => {
      const common = [...mine].filter((x) => examStudentIds(e).has(x));
      if (common.length) add('student', e, `${common.length} student${common.length === 1 ? '' : 's'} (e.g. ${nameOf(common[0])}) are also set for "${cell(e)}" on ${cand.date}, which overlaps ${cand.start}–${cand.end}.`, `${common.length} student(s)`);
    });
    sessions.filter((s) => s.batch_id && overlaps(cand.start, cand.end, s.start, s.end) && shares(mine, batchStudents(s.batch_id))).forEach((s) =>
      add('exam_class', s, `Students of ${batchName(s.batch_id)} have the class "${cell(s)}" on ${cand.date}, which overlaps this exam (${cand.start}–${cand.end}).`, batchName(s.batch_id)));
  }
  return out;
}

/* ---------- alternatives ---------- */
const collegeDay = () => { const c = rows('college_settings', { all: true })[0] || {}; return { start: c.day_start || '09:00', end: c.day_end || '16:00' }; };
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* the nearest slots of the same length, inside the college day, where nothing clashes (only genuinely free ones) */
export function suggestSlots(cand, { days = 14, limit = 8, ignoreId = null } = {}) {
  const len = toMin(cand.end) - toMin(cand.start);
  const day = collegeDay();
  const out = [];
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const from = new Date(`${cand.date}T00:00`);
  for (let i = 0; i < days && out.length < limit; i++) {
    const d = new Date(from); d.setDate(d.getDate() + i);
    const date = isoDate(d);
    if (d.getDay() === 0 || date < today()) continue;
    for (let t = toMin(day.start); t + len <= toMin(day.end) && out.length < limit; t += 30) {
      if (date === today() && t < nowMin) continue;
      if (date === cand.date && t === toMin(cand.start)) continue;
      const slot = { ...cand, date, start: hhmm(t), end: hhmm(t + len) };
      if (!findConflicts(slot, { ignoreId }).length) out.push({ date, start: slot.start, end: slot.end });
    }
  }
  return out;
}

/* trainers who are free for the requested time (faculty conflicts only; their own other duties are checked too) */
export function freeFaculty(cand, { ignoreId = null } = {}) {
  if (cand.kind !== 'session') return [];
  return rows('users', { all: true }).filter((u) => ['faculty', 'hod'].includes(u.user_type) && u.status !== 'inactive' && u.id !== cand.faculty_id)
    .filter((u) => !findConflicts({ ...cand, faculty_id: u.id, batch_id: null, room: '' }, { ignoreId }).length)
    .map((u) => ({ id: u.id, name: u.full_name, department: u.department || '' }));
}

/* ---------- who created / changed the existing booking (only what the system recorded) ---------- */
export function historyOf(b) {
  const table = b.kind === 'exam' ? 'assessments' : 'sessions';
  const rec = find(table, b.id);
  if (!rec) return { available: false, note: 'The existing booking could not be found any more.' };
  const trail = rows('audit', { all: true }).filter((a) => a.target === `${table}#${b.id}`).sort((x, y) => String(x.at).localeCompare(String(y.at)));
  return {
    available: true,
    module: b.module, created_by: rec.created_by ? nameOf(rec.created_by) : null, created_at: rec.created_at || null, updated_at: rec.updated_at || null,
    batch: b.batch_id ? batchName(b.batch_id) : null, rescheduled_from: rec.rescheduled_from || null, status: rec.status,
    trail: trail.map((a) => ({ at: a.at, actor: a.actor, action: a.action })),
  };
}

/* ---------- audit trail + authorised override ---------- */
export function logConflict(action, cand, conflicts, note = '') {
  audit(`conflict.${action}`, `${cand.kind === 'exam' ? 'assessments' : 'sessions'}#${cand.id ?? 'new'} · ${conflicts.map((c) => c.type).join(',')} · ${cand.date} ${cand.start}-${cand.end}${note ? ` · ${note}` : ''}`);
}
export const canOverride = () => ['college_admin', 'super_admin'].includes(actor()?.user_type);

/* throws ConflictError unless nothing clashes, or an authorised admin supplied a written reason */
export function assertNoConflict(cand, { ignoreId = null, override = null } = {}) {
  const conflicts = findConflicts(cand, { ignoreId });
  if (!conflicts.length) return;
  if (override) {
    if (!canOverride()) throw new Error('Only a College Admin can override a scheduling conflict');
    if (String(override.reason || '').trim().length < 8) throw new Error('Give a reason of at least 8 characters to override a conflict');
    logConflict('override', cand, conflicts, `reason: ${String(override.reason).trim()}`);
    return;
  }
  logConflict('blocked', cand, conflicts);
  throw new ConflictError(conflicts, cand);
}

/* ---------- audit of everything already stored (read only: nothing is changed or deleted) ---------- */
export function scanAll() {
  const sessions = rows('sessions', { all: true }).filter(ACTIVE_SESSION).map(sessionBooking);
  const exams = rows('assessments', { all: true }).filter(ACTIVE_EXAM).map(examBooking).filter((e) => e.fixed);
  const seen = new Set();
  const found = [];
  const push = (c, a, b) => {
    const key = `${c.type}|${[`${a.kind}${a.id}`, `${b.kind}${b.id}`].sort().join('|')}|${c.resource}`;
    if (seen.has(key)) return; seen.add(key);
    found.push({ key, type: c.type, label: c.label, date: a.date, reason: c.reason, resource: c.resource, a: describe(a), b: describe(b), module_a: a.module, module_b: b.module,
      faculty_id: a.faculty_id || b.faculty_id || null, batch_ids: [...new Set([a.batch_id, b.batch_id, ...(a.batch_ids || []), ...(b.batch_ids || [])].filter(Boolean))] });
  };
  /* test each booking against all the others (the booking itself is ignored) */
  [...sessions, ...exams].forEach((x) => findConflicts(x, { ignoreId: x.id }).forEach((c) => {
    if (c.existing.kind === x.kind && c.existing.id === x.id) return;
    push(c, x, c.existing);
  }));
  return found.sort((p, q) => p.date.localeCompare(q.date));
}

/* how many conflicts were later resolved: blocked/overridden events are in the audit trail; a conflict counts as
   resolved when it was blocked earlier and a booking with the same target was later saved without an override */
export function conflictEvents() {
  const ev = rows('audit', { all: true }).filter((a) => String(a.action).startsWith('conflict.'));
  return { blocked: ev.filter((a) => a.action === 'conflict.blocked'), overridden: ev.filter((a) => a.action === 'conflict.override') };
}
