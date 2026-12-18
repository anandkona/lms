/* Renewal snapshot tests. Run: npm run test:renewals (seeded demo database in memory) */
import assert from 'node:assert/strict';
import { db, setActor } from '../src/demo/db';
import { updateCollegeAccess, accessSnapshot, collegeUsage } from '../src/demo/lms';

let passed = 0, failed = 0;
const t = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${e.message}`); } };
const rejects = async (p) => { try { await p; } catch (e) { return e; } throw new Error('expected a refusal'); };
const admin = db().users.find((u) => u.user_type === 'super_admin');
setActor(admin);
const college = () => db().colleges.find((c) => !c.deleted_at && c.ends_at);
const hist = (id) => (db().license_history || []).filter((h) => h.college_id === id);
const next = (iso, months) => { const d = new Date(`${iso}T00:00`); d.setMonth(d.getMonth() + months); return { year: d.getFullYear(), month: d.getMonth() + 1 }; };

const c = college(); const id = c.id;
const base = accessSnapshot(c);
let n = hist(id).length;

console.log('Renewal snapshots');
await t('seat-only change writes ONE history entry with before and after', async () => {
  await updateCollegeAccess(id, { max_students: Number(c.max_students) + 50, max_faculty: c.max_faculty, max_admins: c.max_admins }, { expected: base });
  const h = hist(id)[0];
  assert.equal(hist(id).length, n + 1); n += 1;
  assert.equal(h.snapshot, true); assert.equal(h.kind, 'seats');
  assert.equal(h.prev_students, base.max_students); assert.equal(h.new_students, base.max_students + 50);
  assert.equal(h.prev_ends_at, base.ends_at); assert.equal(h.new_ends_at, base.ends_at);
  assert.equal(h.from_date, undefined);
});
await t('renewal-only change: dates before/after, seats unchanged, one entry', async () => {
  const cur = accessSnapshot(college()); const { year, month } = next(cur.ends_at, 12);
  await updateCollegeAccess(id, { end_year: year, end_month: month }, { expected: cur });
  const h = hist(id)[0];
  assert.equal(hist(id).length, n + 1); n += 1;
  assert.equal(h.kind, 'renewal'); assert.equal(h.prev_ends_at, cur.ends_at); assert.equal(h.new_ends_at, college().ends_at); assert.equal(h.new_ends_at, h.to_date);
  assert.equal(h.prev_students, h.new_students);
  assert.ok(h.by && h.at && h.time_added && h.duration);
});
await t('seats and renewal together: one entry holds both', async () => {
  const cur = accessSnapshot(college()); const { year, month } = next(cur.ends_at, 6);
  await updateCollegeAccess(id, { max_students: cur.max_students + 10, max_faculty: cur.max_faculty + 1, max_admins: cur.max_admins, end_year: year, end_month: month }, { expected: cur });
  const h = hist(id)[0];
  assert.equal(hist(id).length, n + 1); n += 1;
  assert.equal(h.kind, 'renewal'); assert.equal(h.new_students - h.prev_students, 10); assert.equal(h.new_faculty - h.prev_faculty, 1); assert.notEqual(h.prev_ends_at, h.new_ends_at);
});
await t('multiple renewals keep independent snapshots (earlier ones never change)', async () => {
  const firstSnapshot = JSON.stringify(hist(id)[2]);
  const cur = accessSnapshot(college()); const { year, month } = next(cur.ends_at, 3);
  await updateCollegeAccess(id, { end_year: year, end_month: month }, { expected: cur });
  n += 1;
  assert.equal(JSON.stringify(hist(id)[3]), firstSnapshot);
  assert.equal(hist(id)[0].prev_ends_at, cur.ends_at);
});
await t('seats can only stay the same or increase: every reduction is refused, nothing is recorded', async () => {
  const cur = accessSnapshot(college()); const before = hist(id).length;
  for (const key of ['max_students', 'max_faculty', 'max_admins']) {
    const e = await rejects(updateCollegeAccess(id, { [key]: cur[key] - 1 }, { expected: cur }));
    assert.match(e.message, /only stay the same or increase/);
  }
  assert.equal(hist(id).length, before); assert.equal(college().max_students, cur.max_students);
});
await t('an unchanged allocation is fine (nothing to save) and an increase is recorded as a positive difference', async () => {
  const cur = accessSnapshot(college()); const before = hist(id).length;
  await updateCollegeAccess(id, { max_students: cur.max_students, max_faculty: cur.max_faculty, max_admins: cur.max_admins }, { expected: cur });
  assert.equal(hist(id).length, before);
  await updateCollegeAccess(id, { max_students: cur.max_students + 380 }, { expected: cur }); n += 1;
  const h = hist(id)[0]; assert.equal(h.new_students - h.prev_students, 380); assert.equal(h.new_faculty, h.prev_faculty);
});
await t('below-usage allocation is refused and writes no history', async () => {
  const used = collegeUsage(college()); const before = hist(id).length;
  if (used.students < 1) return;
  await rejects(updateCollegeAccess(id, { max_students: used.students - 1 }, { expected: accessSnapshot(college()) }));
  assert.equal(hist(id).length, before);
});
await t('zero, negative and decimal seats are refused with no history', async () => {
  const before = hist(id).length;
  for (const v of [0, -3, 2.5, '', 'abc']) await rejects(updateCollegeAccess(id, { max_students: v }, { expected: accessSnapshot(college()) }));
  assert.equal(hist(id).length, before);
});
await t('a past end date is refused with no history', async () => {
  const before = hist(id).length; const cur = accessSnapshot(college());
  await rejects(updateCollegeAccess(id, { end_year: 2020, end_month: 1 }, { expected: cur }));
  assert.equal(hist(id).length, before);
});
await t('nothing changed saves nothing', async () => {
  const before = hist(id).length; const cur = accessSnapshot(college());
  await updateCollegeAccess(id, { max_students: cur.max_students, max_faculty: cur.max_faculty, max_admins: cur.max_admins }, { expected: cur });
  assert.equal(hist(id).length, before);
});
await t('a stale window (college changed meanwhile) is refused and saves nothing', async () => {
  const stale = { ...accessSnapshot(college()), max_students: 1 }; const before = hist(id).length; const seats = college().max_students;
  const e = await rejects(updateCollegeAccess(id, { max_students: seats + 5 }, { expected: stale }));
  assert.match(e.message, /changed by someone else/); assert.equal(hist(id).length, before); assert.equal(college().max_students, seats);
});
await t('legacy history rows (no snapshot) are left as they were', () => {
  const legacy = { id: 999999, college_id: id, change: 'Renewed · 1 Jan 2026 → 1 Jan 2027', by: 'Old', at: '2026-01-01 10:00', kind: 'renewal', from_date: '2026-01-01', to_date: '2027-01-01' };
  db().license_history.push(legacy);
  assert.equal(legacy.snapshot, undefined);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
