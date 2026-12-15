/* Builds the sync payload that brings the old demo courses and exams into the live database:
   courses, versions, batch_courses, crt_tracks, questions, assessments, attempts, reevaluations,
   and course activity (lesson_progress, bookmarks, notes, discussions).
   - users whose live id differs from the demo id (matched by email) are re-linked
   - question ids move by +1000 so they never overwrite questions already in the database
   Usage: node database/tools/import_demo_courses.mjs <live-users.json> > payload.json   (live-users = [{id, email}]) */
import fs from 'fs';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { buildSeed } = await import(new URL('../../lms-frontend/src/demo/seed.js', import.meta.url));
const s = buildSeed();
const live = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const liveId = Object.fromEntries(live.map((u) => [u.email.toLowerCase(), u.id]));
const USER = Object.fromEntries(s.users.map((u) => [u.id, liveId[u.email.toLowerCase()] ?? u.id])); // demo id → live id
const Q = (id) => (id == null ? id : Number(id) + 1000);
const USER_KEYS = ['faculty_id', 'student_id', 'created_by', 'author_id', 'user_id', 'graded_by'];
const relink = (row) => {
  const r = structuredClone(row);
  USER_KEYS.forEach((k) => { if (typeof r[k] === 'number' && USER[r[k]] != null) r[k] = USER[r[k]]; });
  (r.posts || []).forEach((p) => USER_KEYS.forEach((k) => { if (typeof p[k] === 'number' && USER[p[k]] != null) p[k] = USER[p[k]]; }));
  return r;
};
const remapKeys = (obj) => (obj && typeof obj === 'object' && !Array.isArray(obj) ? Object.fromEntries(Object.entries(obj).map(([k, v]) => [/^\d+$/.test(k) ? String(Q(k)) : k, v])) : obj);
const changes = {
  courses: s.courses.map(relink),
  versions: s.versions.map(relink),
  batch_courses: s.batch_courses.map(relink),
  crt_tracks: s.crt_tracks.map(relink),
  questions: s.questions.map((q) => ({ ...relink(q), id: Q(q.id) })),
  assessments: s.assessments.map((a) => ({ ...relink(a), question_ids: (a.question_ids || []).map(Q) })),
  attempts: s.attempts.map((t) => ({ ...relink(t), answers: remapKeys(t.answers), manual_pending: Array.isArray(t.manual_pending) ? t.manual_pending.map(Q) : remapKeys(t.manual_pending) })),
  reevaluations: s.reevaluations.map(relink),
  lesson_progress: s.lesson_progress.map(relink),
  bookmarks: s.bookmarks.map(relink),
  notes: s.notes.map(relink),
  discussions: s.discussions.map(relink),
};
process.stdout.write(JSON.stringify({ changes }));
