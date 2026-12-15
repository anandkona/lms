/* Builds the sync payload that brings the old demo users (and the academic structure they belong to) into the live
   database, plus the test students the user asked for. Rows whose email already exists keep their database id.
   Usage: node database/tools/import_demo_users.mjs <existing-users.json> > payload.json */
import fs from 'fs';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { buildSeed } = await import(new URL('../../lms-frontend/src/demo/seed.js', import.meta.url));
const s = buildSeed();
const existing = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); // [{id, email}] from the live database
const byEmail = Object.fromEntries(existing.map((u) => [u.email.toLowerCase(), u.id]));
const users = s.users.map((u) => ({ ...u, id: byEmail[u.email.toLowerCase()] ?? u.id }));

const template = s.users.find((u) => u.id === 100); // a full student profile (CSE 2027 · A) to copy the shape from
const NEW = ['Anand', 'Suraz', 'Mohit', 'Dhana', 'Ragini', 'Harika'];
NEW.forEach((name, i) => {
  const email = `${name.toLowerCase()}@agnes.edu`;
  if (byEmail[email]) return; // already added on an earlier run
  users.push({ ...template, id: 200 + i, full_name: name, email, roll_number: `22AG1A05${17 + i}`, admission_number: `AG22${(517 + i)}`,
    gender: ['Ragini', 'Harika', 'Dhana'].includes(name) ? 'Female' : 'Male', status: 'active', created_at: template.created_at,
    father_name: '', guardian_phone: '', phone: `98480005${String(17 + i).padStart(2, '0')}` });
});
const changes = {};
['years', 'programmes', 'departments', 'branches', 'semesters', 'sections', 'batches'].forEach((t) => { changes[t] = s[t]; });
changes.users = users;
process.stdout.write(JSON.stringify({ changes }));
