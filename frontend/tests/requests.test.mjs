/* Assessment request tests. Run: npm run test:requests (seeded demo database in memory) */
import assert from 'node:assert/strict';
import { db, setActor, rows } from '../src/demo/db';
import { createAssessmentRequest, updateAssessmentRequest, respondAssessmentRequest, saveAssessment, requestAssignees, assessmentsForStudent } from '../src/demo/lms';

let passed = 0, failed = 0;
const t = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${e.message}`); } };
const rejects = async (p, re) => { try { await p; } catch (e) { if (re) assert.match(e.message, re); return e; } throw new Error('expected a refusal'); };
const U = (type) => db().users.filter((u) => u.user_type === type && u.status === 'active' && u.college_id === 1);
const admin = U('college_admin')[0], hod = U('hod')[0], [fac1, fac2] = U('faculty');
const as = (u) => setActor(u);
const base = () => ({ title: 'Mock Aptitude', type: 'mock', course_id: db().courses[0].id, batch_ids: [db().batches[0].id], department_codes: [db().batches[0].department], duration: 30, attempts_allowed: 1, randomize: true, negative_marking: 0, pass_percentage: 40, start_at: '2030-01-10 10:00', end_at: '2030-01-10 12:00' });
const notes = (userId) => db().notifications.filter((n) => n.user_id === userId && n.type === 'assessment');
const q = () => db().questions.filter((x) => x.status === 'approved').slice(0, 3).map((x) => x.id);

as(admin);
let req;
console.log('Assessment requests');
await t('people available to ask are this college\'s HODs and faculty', () => { const p = requestAssignees(); assert.ok(p.length >= 2); assert.ok(p.every((u) => ['hod', 'faculty'].includes(u.user_type))); });
await t('admin sends a request: saved as PENDING, no questions, assignees get an in-app notification', async () => {
  const before = notes(hod.id).length + notes(fac1.id).length;
  req = await createAssessmentRequest({ ...base(), assigned_to: [hod.id, fac1.id], request_note: 'Please keep it easy' });
  assert.equal(req.request_status, 'pending'); assert.equal(req.status, 'draft'); assert.deepEqual(req.question_ids, []); assert.deepEqual(req.assigned_to, [hod.id, fac1.id]);
  assert.equal(notes(hod.id).length + notes(fac1.id).length, before + 2);
  const n = notes(hod.id).at(-1); assert.equal(n.audience, 'hod'); assert.match(n.title, /Assessment request/);
});
await t('a request needs at least one assignee, and only active HOD/faculty of this college', async () => {
  await rejects(createAssessmentRequest({ ...base(), assigned_to: [] }), /at least one HOD or faculty/);
  await rejects(createAssessmentRequest({ ...base(), assigned_to: [db().users.find((u) => u.user_type === 'student').id] }), /active HOD or faculty/);
});
await t('students never see a request', () => { const s = db().users.find((u) => u.user_type === 'student'); assert.ok(!assessmentsForStudent(s).some((a) => a.id === req.id)); });
await t('only the admin can send requests', async () => { as(fac1); await rejects(createAssessmentRequest({ ...base(), assigned_to: [fac1.id] }), /Only the College Admin/); });
await t('someone it was not sent to cannot answer', async () => { as(fac2); await rejects(respondAssessmentRequest(req.id, true), /not sent to you/); });
await t('the trainer cannot pick questions before accepting', async () => { as(fac1); await rejects(saveAssessment({ ...req, question_ids: q() }, req.id), /Accept the request first/); });
await t('rejecting needs a reason; one rejection of two keeps it pending and tells the admin', async () => {
  as(hod); await rejects(respondAssessmentRequest(req.id, false, ''), /reason/);
  const before = notes(admin.id).length;
  await respondAssessmentRequest(req.id, false, 'Busy with exams');
  const a = db().assessments.find((x) => x.id === req.id);
  assert.equal(a.request_status, 'pending'); assert.equal(notes(admin.id).length, before + 1); assert.match(notes(admin.id).at(-1).body, /Busy with exams/);
  await rejects(respondAssessmentRequest(req.id, false, 'again'), /already answered/);
});
await t('accepting: status ACCEPTED, admin notified, a second answer is refused', async () => {
  as(fac1); const before = notes(admin.id).length;
  await respondAssessmentRequest(req.id, true);
  const a = db().assessments.find((x) => x.id === req.id);
  assert.equal(a.request_status, 'accepted'); assert.equal(a.accepted_by, fac1.id); assert.equal(notes(admin.id).length, before + 1); assert.match(notes(admin.id).at(-1).title, /accepted/i);
  as(hod); await rejects(respondAssessmentRequest(req.id, true), /Already accepted|already answered/);
});
await t('only the one who accepted can design the questions', async () => {
  as(fac2); await rejects(saveAssessment({ ...req, question_ids: q() }, req.id), /accepted by someone else/);
  as(fac1); await saveAssessment({ ...db().assessments.find((x) => x.id === req.id), question_ids: q() }, req.id);
  assert.equal(db().assessments.find((x) => x.id === req.id).question_ids.length, 3);
});
await t('every assignee rejecting makes it REJECTED; the admin can resend and it is PENDING again', async () => {
  as(admin); const r2 = await createAssessmentRequest({ ...base(), title: 'Second', assigned_to: [fac2.id] });
  as(fac2); await respondAssessmentRequest(r2.id, false, 'Not my subject');
  assert.equal(db().assessments.find((x) => x.id === r2.id).request_status, 'rejected');
  as(admin); const before = notes(hod.id).length;
  await updateAssessmentRequest(r2.id, { ...db().assessments.find((x) => x.id === r2.id), assigned_to: [hod.id] });
  const a = db().assessments.find((x) => x.id === r2.id);
  assert.equal(a.request_status, 'pending'); assert.deepEqual(a.assigned_to, [hod.id]); assert.deepEqual(a.request_responses, []); assert.equal(notes(hod.id).length, before + 1);
});
await t('an accepted request can no longer be reassigned by the admin', async () => { as(admin); await rejects(updateAssessmentRequest(req.id, { ...db().assessments.find((x) => x.id === req.id), assigned_to: [hod.id] }), /already accepted/); });

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
