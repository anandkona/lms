/* Phone, onboarding-date and seat tests. Run:  npm run test:rules   (uses the seeded demo database in memory) */
import assert from 'node:assert/strict';
import { db, setActor, localDate } from '../src/demo/db';
import { isPhone, phoneError } from '../src/ui/validation';
import { recordProblem } from '../src/ui/validation';
import { subscriptionState, onboardCollege, onboardingProblems, seatSummary, updateCollege, updateCollegeAccess, addDuration, endDateFor, fmtDate, accessText, cleanChange, requestSeats } from '../src/demo/lms';

let passed = 0, failed = 0;
const t = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${e.message}`); } };
const rejects = async (p) => { try { await p; } catch (e) { return e; } throw new Error('expected a refusal'); };
setActor(db().users.find((u) => u.user_type === 'super_admin'));
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return localDate(d); };
const good = () => ({ name: 'Test College', code: 'TST' + Math.floor(Math.random() * 9000 + 1000), location: 'Pune', email: 'office@test.edu', phone: '9876543210', admin_name: 'Asha Rao', admin_email: `asha${Date.now()}@test.edu`,
  starts_at: day(0), years: '1', months: '0', features: {}, max_students: '500', max_faculty: '50', max_admins: '5' });

console.log('Phone numbers');
for (const [v, ok] of [['9876543210', true], ['+91 98765 43210', true], ['098765-43210', true], ['6000000000', true], ['987654321', false], ['98765', false], ['12345678', false], ['5876543210', false], ['98765432101', false], ['98765abcde', false], ['', false]]) {
  await t(`"${v}" is ${ok ? 'accepted' : 'rejected'}`, () => assert.equal(isPhone(v), ok));
}
await t('empty phone is fine when optional, an error when required', () => { assert.equal(phoneError(''), ''); assert.notEqual(phoneError('', true), ''); });

console.log('Onboarding');
await t('a complete form with today as start date passes', () => assert.deepEqual(onboardingProblems(good()), []));
await t('a start date in the past is refused', () => assert.match(onboardingProblems({ ...good(), starts_at: day(-1) }, 1)[0], /past/));
await t('a start date years ago is refused', () => assert.match(onboardingProblems({ ...good(), starts_at: '2020-01-01' }, 1)[0], /past/));
await t('an impossible date (30 Feb) is refused', () => assert.ok(onboardingProblems({ ...good(), starts_at: '2027-02-30' }, 1).length));
await t('a start date more than a year ahead is refused', () => assert.match(onboardingProblems({ ...good(), starts_at: day(400) }, 1)[0], /year/));
await t('a short phone number is refused', () => assert.ok(onboardingProblems({ ...good(), phone: '98765' }, 0).length));
await t('a missing admin email is refused', () => assert.ok(onboardingProblems({ ...good(), admin_email: '' }, 0).length));
for (const [k, v] of [['max_students', ''], ['max_students', 0], ['max_faculty', '-1'], ['max_admins', '1.5'], ['max_students', 100001], ['years', 21], ['months', 12]])
  await t(`onboarding refuses ${k} = '${v}'`, () => assert.ok(onboardingProblems({ ...good(), [k]: v }, 1).length));
await t('a duration of nothing is refused', () => assert.ok(onboardingProblems({ ...good(), years: '0', months: '0' }, 1).length));
await t('months only and 10 years are both accepted', () => { assert.deepEqual(onboardingProblems({ ...good(), years: '0', months: '1' }, 1), []); assert.deepEqual(onboardingProblems({ ...good(), years: '10', months: '' }, 1), []); });
await t('calendar maths', () => { assert.equal(addDuration('2027-01-31', 0, 1), '2027-02-28'); assert.equal(addDuration('2026-12-16', 10, 0), '2036-12-16'); assert.equal(addDuration('2026-12-16', 0, 3), '2027-03-16'); });
await t('onboardCollege refuses a past date and creates nothing', async () => { const n = db().colleges.length; await rejects(onboardCollege({ ...good(), starts_at: day(-3) })); assert.equal(db().colleges.length, n); });
await t('onboardCollege refuses a bad phone and creates nothing', async () => { const n = db().colleges.length; await rejects(onboardCollege({ ...good(), phone: '12345' })); assert.equal(db().colleges.length, n); });
let created;
await t('a valid college is created with the plan, dates and seats', async () => {
  created = await onboardCollege(good());
  assert.equal(created.starts_at, day(0)); assert.equal(created.ends_at, addDuration(day(0), 1, 0)); assert.equal(created.max_students, 500);
});

console.log('Seats and duration');
const access = () => ({ max_students: created.max_students, max_faculty: created.max_faculty, max_admins: created.max_admins, end_year: Number(created.ends_at.slice(0, 4)), end_month: Number(created.ends_at.slice(5, 7)) });
await t('summary: allocated, enrolled and available agree', () => { const s = seatSummary(created); assert.equal(s.students.allocated, 500); assert.equal(s.students.left, 500 - s.students.used); assert.equal(s.admins.used, 1); });
await t('Super Admin increases seats and renews to a later month, and it is recorded', async () => {
  const before = created.ends_at, year = Number(before.slice(0, 4)) + 2;
  await updateCollegeAccess(created.id, { ...access(), max_students: 900, end_year: year, end_month: 3 });
  assert.equal(created.max_students, 900); assert.equal(created.ends_at, endDateFor(before, year, 3));
  const h = db().license_history.find((x) => x.college_id === created.id && x.kind === 'renewal'); assert.equal(h.from_date, before); assert.equal(h.to_date, created.ends_at);
});
await t('changing only seats is not counted as a renewal', async () => { const n = db().license_history.filter((x) => x.kind === 'renewal').length; await updateCollegeAccess(created.id, { ...access(), max_students: 901 }); assert.equal(db().license_history.filter((x) => x.kind === 'renewal').length, n); });
await t('bad seat numbers and a past end month are refused', async () => { for (const bad of [{ max_students: 0 }, { max_admins: 0 }, { end_year: 2000 }]) await rejects(updateCollegeAccess(created.id, { ...access(), ...bad })); });
await t('dates read as text and short months are handled', () => { assert.equal(fmtDate('2026-12-16'), '16 Dec 2026'); assert.equal(endDateFor('2026-01-31', 2027, 2), '2027-02-28'); });
await t('an ended college is on hold, and renewing opens it', async () => { created.ends_at = day(-40); assert.equal(subscriptionState(created), 'expired'); await updateCollegeAccess(created.id, { ...access(), end_year: Number(day(60).slice(0, 4)), end_month: Number(day(60).slice(5, 7)) }); assert.notEqual(subscriptionState(created), 'expired'); });
await t('updateCollege refuses a bad phone', async () => { await rejects(updateCollege(created.id, { phone: '123' })); });
await t('seat request: bad number and short reason refused, second waiting one refused', async () => {
  const why = 'Lateral entry students are joining';
  for (const seats of [0, -5, '1.5', 'abc', '']) await rejects(requestSeats(created, { kind: 'students', seats, reason: why }));
  await rejects(requestSeats(created, { kind: 'students', seats: 5, reason: 'short' }));
  await requestSeats(created, { kind: 'students', seats: 200, reason: why });
  await rejects(requestSeats(created, { kind: 'students', seats: 1, reason: why }));
});

await t('access line reads as a sentence', () => assert.equal(accessText('2026-12-16', '2027-12-16'), 'Access for 1 year · starts on 16 Dec 2026 · ends on 16 Dec 2027'));
await t('package names are removed from old history lines', () => {
  assert.equal(cleanChange('Renewed · Growth until 2027-01-01'), 'Renewed until 2027-01-01');
  assert.equal(cleanChange('Onboarded · Campus · 500 students / 50 faculty'), 'Onboarded · 500 students / 50 faculty');
  assert.equal(cleanChange('Subscription deleted (Enterprise until 2027-01-01). Reason: x'), 'Subscription deleted (until 2027-01-01). Reason: x');
});
console.log('Field rules');
for (const [table, col, value, ok] of [['users', 'govt_id', '2345 6789 0123', true], ['users', 'govt_id', 'ABCDE1234F', true], ['users', 'govt_id', '12345', false], ['users', 'govt_id', '123456789012', false],
  ['users', 'pincode', '530001', true], ['users', 'pincode', '53001', false], ['users', 'full_name', 'Dr. K. Rao', true], ['users', 'full_name', 'Ravi123', false], ['users', 'city', '12345', false],
  ['users', 'cgpa', '10.5', false], ['users', 'backlogs', '1.5', false], ['users', 'dob', '2024-01-01', false], ['batches', 'capacity', '301', false], ['departments', 'code', '   ', false]]) {
  await t(`${table}.${col} '${value}' ${ok ? 'accepted' : 'rejected'}`, () => assert.equal(recordProblem(table, { [col]: value }) === '', ok));
}
await t('duplicate department code is refused', () => assert.match(recordProblem('departments', { code: 'cse' }, null, [{ code: 'CSE' }]), /already used/));
await t('old bad data that is not changed does not block an edit', () => assert.equal(recordProblem('users', { govt_id: '1', city: 'Guntur' }, { govt_id: '1', city: 'x' }), ''));
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
