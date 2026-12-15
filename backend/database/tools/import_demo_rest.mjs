/* Builds the sync payload for the rest of the old demo data (everything not covered by import_demo_users.mjs and
   import_demo_courses.mjs): timetable sessions, attendance, assignments and submissions, readiness, resumes,
   notifications, announcements, certificates, support tickets, templates, mock interviews, training groups,
   licence history, backups list and the other demo colleges.
   Kept as they are in the live database: plans, platform settings, college 1 and its settings, the audit trail, AI usage.
   Users whose live id differs from the demo id (matched by email) are re-linked, also inside id lists.
   Usage: node database/tools/import_demo_rest.mjs <live-users.json> > payload.json */
import fs from 'fs';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { buildSeed } = await import(new URL('../../lms-frontend/src/demo/seed.js', import.meta.url));
const s = buildSeed();
const live = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const liveId = Object.fromEntries(live.map((u) => [u.email.toLowerCase(), u.id]));
const USER = Object.fromEntries(s.users.map((u) => [u.id, liveId[u.email.toLowerCase()] ?? u.id]));
const one = (v) => (typeof v === 'number' && USER[v] != null ? USER[v] : v);
const ID_KEYS = ['faculty_id', 'student_id', 'created_by', 'author_id', 'user_id', 'marked_by', 'graded_by', 'actor_id'];
const LIST_KEYS = ['read_by', 'hidden_by', 'student_ids'];
const relink = (row) => {
  const r = structuredClone(row);
  ID_KEYS.forEach((k) => { r[k] = one(r[k]); });
  LIST_KEYS.forEach((k) => { if (Array.isArray(r[k])) r[k] = r[k].map(one); });
  return r;
};
const TABLES = ['transfers', 'sessions', 'attendance', 'corrections', 'assignments', 'submissions', 'readiness', 'resumes', 'notifications', 'announcements',
  'webhooks', 'certificate_templates', 'certificates', 'tickets', 'platform_announcements', 'message_templates', 'mock_interviews', 'license_history', 'backups', 'training_groups'];
const changes = { colleges: s.colleges.filter((c) => c.id !== 1) };
TABLES.forEach((t) => { changes[t] = (s[t] || []).map(relink); });
process.stdout.write(JSON.stringify({ changes }));
