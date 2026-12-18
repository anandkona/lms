/* Scheduling conflict tests. Run:  npm run test:conflicts
   They use the seeded demo database in memory (nothing is saved) and add their own bookings for each case. */
import assert from 'node:assert/strict';
import { db, insert, localDate, setActor, rows } from '../src/demo/db';
import { createSession, rescheduleSession, saveAssessment, advanceAssessment } from '../src/demo/lms';
import { ConflictError, findConflicts, freeFaculty, overlaps, scanAll, sessionBooking, examBooking, suggestSlots } from '../src/demo/conflicts';

let passed = 0, failed = 0;
const t = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${e.message}`); } };

setActor(db().users.find((u) => u.user_type === 'college_admin'));
const admin = db().users.find((u) => u.user_type === 'college_admin');
const hod = db().users.find((u) => u.user_type === 'hod');
const futureDay = (n) => { const d = new Date(); d.setDate(d.getDate() + n); while (d.getDay() === 0) d.setDate(d.getDate() + 1); return localDate(d); };
const DAY = futureDay(20), OTHER = futureDay(21);
const faculty = db().users.filter((u) => u.user_type === 'faculty');
const [F1, F2] = faculty;
const batches = db().batches;
const [B1, B2, B3] = batches; // B2 has no students in the seed; B3 has, and is used where students matter
const base = { title: 'Test class', course_id: 1, batch_id: B1.id, faculty_id: F1.id, mode: 'classroom', room: 'Test Hall 1', date: DAY, start: '10:00', end: '11:00' };
const crtCourse = db().crt_tracks[0].course_id;
const fail = async (p) => { try { await p; } catch (e) { return e; } assert.fail('expected a conflict, nothing was thrown'); };

console.log('Time ranges');
await t('partial overlap is detected', () => assert.ok(overlaps('10:00', '11:00', '10:30', '11:30')));
await t('adjacent slots do not overlap', () => assert.ok(!overlaps('10:00', '11:00', '11:00', '12:00')));
await t('contained range overlaps', () => assert.ok(overlaps('09:00', '12:00', '10:00', '11:00')));

console.log('Sessions (timetable)');
await createSession(base);
await t('same faculty, same time', async () => { const e = await fail(createSession({ ...base, batch_id: B2.id, room: 'Test Hall 2' })); assert.ok(e instanceof ConflictError); assert.ok(e.conflicts.some((c) => c.type === 'faculty')); });
await t('same faculty, partial overlap 10:30-11:30', async () => { const e = await fail(createSession({ ...base, start: '10:30', end: '11:30', batch_id: B2.id, room: 'Test Hall 2' })); assert.ok(e.conflicts.some((c) => c.type === 'faculty')); });
await t('same section, different faculty', async () => { const e = await fail(createSession({ ...base, faculty_id: F2.id, room: 'Test Hall 2' })); assert.deepEqual(e.conflicts.map((c) => c.type), ['section']); });
await t('same classroom, different faculty and batch', async () => { const e = await fail(createSession({ ...base, faculty_id: F2.id, batch_id: B2.id })); assert.deepEqual(e.conflicts.map((c) => c.type), ['room']); });
await t('same classroom typed differently (test-hall 1 / TEST  HALL1)', async () => { const e = await fail(createSession({ ...base, faculty_id: F2.id, batch_id: B2.id, room: 'test-hall  1' })); assert.deepEqual(e.conflicts.map((c) => c.type), ['room']); });
await t('online link is not a room', async () => { await createSession({ ...base, faculty_id: F2.id, batch_id: B2.id, mode: 'online', room: 'https://meet.example/abc', start: '10:00', end: '11:00' }); });
await t('adjacent slot 11:00-12:00 is accepted', async () => { await createSession({ ...base, start: '11:00', end: '12:00' }); });
await t('different date is accepted', async () => { await createSession({ ...base, date: OTHER }); });
await t('cross-module: CRT session vs timetable, same faculty', async () => {
  const e = await fail(createSession({ ...base, title: 'CRT aptitude', course_id: crtCourse, batch_id: B2.id, room: 'CRT Lab', start: '10:30', end: '11:30' }));
  const c = e.conflicts.find((x) => x.type === 'faculty'); assert.equal(c.requested.module, 'CRT Training'); assert.equal(c.existing.module, 'Timetable');
});
await t('conflict carries history of the existing booking', async () => {
  const e = await fail(createSession({ ...base, batch_id: B2.id, room: 'Test Hall 2' })); const { historyOf } = await import('../src/demo/conflicts');
  const h = historyOf(e.conflicts[0].existing); assert.equal(h.available, true); assert.equal(h.created_by, admin.full_name);
});
await t('reschedule into a clash is refused', async () => {
  const s = rows('sessions', { all: true }).find((x) => x.date === OTHER && x.title === 'Test class');
  const e = await fail(rescheduleSession(s.id, { date: DAY, start: '10:00', end: '11:00' })); assert.ok(e instanceof ConflictError);
});
await t('reschedule to a free time works', async () => {
  const s = rows('sessions', { all: true }).find((x) => x.date === OTHER && x.title === 'Test class'); await rescheduleSession(s.id, { date: OTHER, start: '13:00', end: '14:00' });
});

console.log('Override rules');
await t('admin can override with a written reason, and it is audited', async () => {
  const before = db().audit.length; await createSession({ ...base, batch_id: B2.id, room: 'Test Hall 3', conflict_override: { reason: 'Guest lecture approved by principal' } });
  assert.ok(db().audit.slice(0, db().audit.length - before + 3).some((a) => a.action === 'conflict.override'));
});
await t('override without enough reason is refused', async () => { const e = await fail(createSession({ ...base, batch_id: B2.id, room: 'Test Hall 4', conflict_override: { reason: 'ok' } })); assert.match(e.message, /reason/); });
await t('HOD cannot override', async () => { setActor(hod); try { const e = await fail(createSession({ ...base, batch_id: B2.id, room: 'Test Hall 5', conflict_override: { reason: 'Because I said so' } })); assert.match(e.message, /Only a College Admin/); } finally { setActor(admin); } });

console.log('Alternatives');
await t('suggested slots are all genuinely free', () => { const cand = sessionBooking({ ...base, id: null }); const slots = suggestSlots(cand); assert.ok(slots.length > 0); slots.forEach((s) => assert.equal(findConflicts({ ...cand, ...s }).length, 0)); });
await t('free faculty list excludes the busy trainer', () => { const cand = sessionBooking({ ...base, id: null }); const free = freeFaculty(cand); assert.ok(!free.some((f) => f.id === F1.id)); });

console.log('Examinations');
const exam = (over) => ({ title: 'Test exam', type: 'exam', course_id: 1, batch_ids: [B1.id], duration: 30, attempts_allowed: 1, randomize: false, negative_marking: 0, question_ids: [1, 2], start_at: `${futureDay(30)} 10:00`, end_at: `${futureDay(30)} 10:30`, status: 'scheduled', results_released: false, ...over });
const EXAM_DAY = futureDay(30);
insert('assessments', { id: 9001, ...exam({ title: 'Fixed exam A' }) });
insert('assessments', { id: 9002, ...exam({ title: 'Open window exam', start_at: `${EXAM_DAY} 09:00`, end_at: `${futureDay(34)} 18:00` }) });
await t('open-window exam is not treated as a booked slot', () => assert.equal(examBooking(db().assessments.find((a) => a.id === 9002)).fixed, false));
await t('same students, overlapping exams', () => { const c = findConflicts(examBooking({ id: 9100, ...exam({ title: 'B', start_at: `${EXAM_DAY} 10:15`, end_at: `${EXAM_DAY} 10:45` }) })); assert.ok(c.some((x) => x.type === 'student')); });
await t('same students, adjacent exams are fine', () => assert.equal(findConflicts(examBooking({ id: 9101, ...exam({ title: 'C', start_at: `${EXAM_DAY} 10:30`, end_at: `${EXAM_DAY} 11:00` }) })).length, 0));
await t('different students, same time are fine', () => assert.equal(findConflicts(examBooking({ id: 9102, ...exam({ batch_ids: [B3.id], title: 'D' }) })).filter((x) => x.type === 'student').length, 0));
await t('exam overlapping a class of the same batch', async () => {
  const c = findConflicts({ ...sessionBooking({ ...base, id: null, date: EXAM_DAY, start: '10:00', end: '11:00', faculty_id: F2.id, room: 'X' }) }); assert.ok(c.some((x) => x.type === 'exam_class'));
});
await t('saving an exam that is already scheduled into a clash is refused', async () => {
  const day = futureDay(40);
  const x = insert('assessments', { id: 9103, ...exam({ title: 'E', batch_ids: [B3.id], start_at: `${day} 10:00`, end_at: `${day} 10:30` }) });
  insert('sessions', { ...base, date: day, batch_id: B3.id, faculty_id: F2.id, room: 'Room X', start: '10:00', end: '11:00', title: 'Class in exam', status: 'scheduled' });
  const e = await fail(saveAssessment({ ...x, question_ids: [1, 2] }, x.id)); assert.ok(e instanceof ConflictError); assert.ok(e.conflicts.some((c) => c.type === 'exam_class'));
});
await t('advancing a draft exam to scheduled checks conflicts', async () => {
  const d = insert('assessments', { id: 9104, ...exam({ title: 'Draft F', status: 'draft' }) });
  const e = await fail(advanceAssessment(d.id)); assert.ok(e instanceof ConflictError);
});

console.log('Existing-data audit');
await t('scan finds overlaps and changes nothing', () => {
  const snapshot = JSON.stringify([db().sessions, db().assessments]);
  const found = scanAll(); assert.ok(found.length > 0); assert.equal(JSON.stringify([db().sessions, db().assessments]), snapshot);
  found.forEach((f) => { assert.ok(f.reason); assert.ok(f.a && f.b); });
});

console.log('Concurrent requests (same tick, browser copy; the server serialises with an advisory lock)');
await t('two simultaneous bookings: exactly one succeeds', async () => {
  const spec = { ...base, date: futureDay(50), faculty_id: F2.id, batch_id: B2.id, room: 'Race Hall' };
  const r = await Promise.allSettled([createSession(spec), createSession({ ...spec, batch_id: B1.id, room: 'Race Hall 2' })]);
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1);
  assert.ok(r.find((x) => x.status === 'rejected').reason instanceof ConflictError);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
