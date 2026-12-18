/* Data store for every page. Two modes (VITE_DATA_MODE in lms-frontend/.env):
   - live (default): rows come from the PHP API (GET /api/data/bootstrap) after sign-in, and every change is sent
     back (POST /api/data/sync) as the rows that changed since the last load. The server enforces tenant, role,
     quota and audit rules; if it refuses a change, the page reloads the server's data and shows why.
   - demo: the original browser-only database in localStorage.
   Both modes mirror the backend rules from the documentation:
   - tenant isolation: tenant rows are filtered by the signed-in user's college_id, never by a value from the page
   - soft deletes only (deleted_at), so data is preserved
   - an audit entry for every change, without secrets */
import { buildSeed, exampleSessions } from './seed';
import { buildRbac } from './rbac';
import { libraryQuestions } from './aiEngine';
import api, { getCsrf } from '../services/api';
import { recordProblem } from '../ui/validation';

export const LIVE = (import.meta.env.VITE_DATA_MODE || 'live') !== 'demo';

const KEY = 'agnes-crt-demo-v2';
let state = null;
let current = null;
let version = 0;
const listeners = new Set();

/* every table empty, for live mode before the server's data arrives */
function emptyState() { return { ...Object.fromEntries(Object.keys(buildSeed()).map((k) => [k, []])), rbac: buildRbac() }; }

export function db() {
  if (LIVE) { if (!state) state = emptyState(); return state; }
  if (!state) {
    try { state = JSON.parse(localStorage.getItem(KEY)); } catch { state = null; }
    if (!state) { state = { ...buildSeed(), rbac: buildRbac() }; persist(); }
    const fresh = buildSeed(); // add tables and settings introduced after this browser's data was saved
    Object.keys(fresh).forEach((k) => { if (!(k in state)) state[k] = fresh[k]; });
    fresh.platform_settings.forEach((x) => { if (!state.platform_settings.some((y) => y.key === x.key)) state.platform_settings.push(x); });
    state.platform_settings.forEach((x) => { if (x.key === 'ai.provider' && x.value === 'Anthropic Claude') x.value = 'Pollinations (free model)'; });
    fresh.users.forEach((fu) => { const u = state.users.find((x) => x.id === fu.id && x.user_type === fu.user_type); if (u) Object.keys(fu).forEach((k) => { if (!(k in u)) u[k] = fu[k]; }); });
    if (state.questions && !state.questions.some((q) => q.subject === 'C')) libraryQuestions(['c', 'cpp']).forEach((q) => state.questions.push({ id: nextId('questions'), college_id: 1, created_at: localDate(), ...q }));
    (state.semesters || []).forEach((s) => { const f = fresh.semesters.find((x) => x.id === s.id && x.name === s.name); if (f && !s.starts_at) Object.assign(s, { starts_at: f.starts_at, ends_at: f.ends_at, year_id: f.year_id, status: f.status }); });
    // example week of classes for the demo trainer (added once to older browser data, dated from the current week)
    if (state.sessions && !state.sessions.some((s) => s.example)) state.sessions.push(...exampleSessions(Math.max(100, ...state.sessions.map((s) => s.id)) + 1));
    const SKILL_OF = { Aptitude: 'Aptitude', Reasoning: 'Reasoning', Verbal: 'Verbal', Java: 'Programming', Python: 'Programming', DSA: 'Programming', C: 'Programming', 'C++': 'Programming' };
    (state.questions || []).forEach((q) => { if (!q.skill) q.skill = SKILL_OF[q.subject] || 'Technical'; });
    (state.crt_tracks || []).forEach((t) => { if (t.name === 'Programming' && t.topic_plan && !t.topic_plan.includes('C / C++')) t.topic_plan = `C / C++ basics\n${t.topic_plan}`; });
    (state.crt_tracks || []).forEach((t) => { const f = fresh.crt_tracks.find((x) => x.id === t.id && x.name === t.name); if (f) ['duration_weeks', 'topic_plan', 'completion_criteria'].forEach((k) => { if (!t[k]) t[k] = f[k]; }); });
    (state.college_settings || []).forEach((c) => { if (!c.readiness_weights) c.readiness_weights = { aptitude: 30, technical: 25, coding: 25, communication: 20 }; });
  }
  return state;
}
/* Save and tell every mounted page to re-read.
   Several saves in one action are combined: pages refresh once, and the (large) storage write
   happens once, after the screen has updated, so actions don't stall the UI. */
let notifyQueued = false;
let writeTimer = null;
function writeNow() { if (writeTimer) { clearTimeout(writeTimer); writeTimer = null; } if (state) localStorage.setItem(KEY, JSON.stringify(state)); }
export function persist() {
  version += 1;
  if (!notifyQueued) { notifyQueued = true; queueMicrotask(() => { notifyQueued = false; listeners.forEach((l) => l()); }); }
  if (LIVE) { if (!syncTimer) syncTimer = setTimeout(flushSync, 250); return; }
  if (!writeTimer) writeTimer = setTimeout(writeNow, 120);
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => (LIVE ? flushOnExit() : writeNow()));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (LIVE) flushOnExit(); else writeNow(); } });
}
/* Replaces the whole data set (used by backup restore) */
export function replaceDb(next) {
  if (LIVE) throw new Error('With the live database, restore a backup on the server (Neon point-in-time restore), not from the browser.');
  state = next; persist();
}
export function resetDb() {
  if (LIVE) throw new Error('Reset is only for the demo database. The live database is never wiped from the browser.');
  state = { ...buildSeed(), rbac: buildRbac() }; persist();
}

/* ---- live mode: load from and save to the PHP API ---- */
let snap = null; // table → Map(id → row JSON) as last loaded from / sent to the server
let syncTimer = null;
let syncing = Promise.resolve();
let syncErrorHandler = null;
const notify = () => { version += 1; listeners.forEach((l) => l()); };
function takeSnapshot() {
  snap = {};
  Object.entries(state).forEach(([t, list]) => { if (Array.isArray(list)) snap[t] = new Map(list.filter(Boolean).map((r) => [String(r.id), JSON.stringify(r)])); });
}
/* rows added or changed since the snapshot, and rows removed (only a few tables remove rows; the server checks which) */
function pending() {
  const changes = {}; const deletes = {};
  Object.entries(state || {}).forEach(([t, list]) => {
    if (!Array.isArray(list)) return;
    const old = snap[t] || new Map(); const seen = new Set();
    list.forEach((r) => {
      if (!r || r.id == null) return;
      const k = String(r.id); seen.add(k);
      if (old.get(k) !== JSON.stringify(r)) (changes[t] = changes[t] || []).push(r);
    });
    old.forEach((_, k) => { if (!seen.has(k)) (deletes[t] = deletes[t] || []).push(Number(k)); });
  });
  return Object.keys(changes).length || Object.keys(deletes).length ? { changes, deletes } : null;
}
function markSent({ changes, deletes }) {
  Object.entries(changes).forEach(([t, list]) => { snap[t] = snap[t] || new Map(); list.forEach((r) => snap[t].set(String(r.id), JSON.stringify(r))); });
  Object.entries(deletes).forEach(([t, ids]) => ids.forEach((id) => snap[t]?.delete(String(id))));
}
/* Loads everything the signed-in user may see. Called after sign-in and when the page is reopened. */
/* preloaded: the data the sign-in answer already carried (saves a second request) */
export async function loadRemote(preloaded) {
  const data = preloaded ? { data: preloaded } : (await api.get('/data/bootstrap')).data;
  const rbac = state?.rbac || buildRbac();
  state = { ...emptyState(), ...data.data, rbac };
  takeSnapshot();
  notify();
  return state;
}
/* Puts a row the server just wrote (e.g. an exam attempt) into this screen's data as already saved,
   so it is shown at once and never sent back through /api/data/sync. */
export function adoptRow(table, row) {
  if (!state || !row) return row;
  const list = state[table] || (state[table] = []);
  const i = list.findIndex((r) => String(r.id) === String(row.id));
  if (i >= 0) list[i] = row; else list.push(row);
  if (snap) { snap[table] = snap[table] || new Map(); snap[table].set(String(row.id), JSON.stringify(row)); }
  notify();
  return row;
}
/* after sign-out: forget the previous user's data */
export function clearRemote() { state = emptyState(); snap = null; notify(); }

/* Keeps every open screen current with what other people change (a released result, a new announcement,
   an issued certificate): reloads from the server every 30 s while the tab is visible and when the user comes back
   to it. Never while this screen has unsaved changes or a save in flight, never during an exam, and a reload that
   overlaps a local change is thrown away. */
let refreshing = false;
let syncInFlight = 0;
export async function refreshRemote() {
  if (!LIVE || !snap || refreshing || syncInFlight || syncTimer || pending()) return;
  if (typeof window !== 'undefined' && /\/take\b/.test(window.location.pathname)) return;
  refreshing = true;
  const before = version;
  try {
    const { data } = await api.get('/data/bootstrap');
    if (version !== before || pending() || syncInFlight) return; // something changed here meanwhile: keep the local view
    const next = { ...emptyState(), ...data.data, rbac: state?.rbac || buildRbac() };
    const changed = Object.keys(next).some((t) => Array.isArray(next[t]) && JSON.stringify(next[t]) !== JSON.stringify(state[t]));
    if (!changed) return;
    state = next;
    takeSnapshot();
    notify();
  } catch { /* offline or signed out: try again later */ } finally { refreshing = false; }
}
if (typeof window !== 'undefined' && LIVE) {
  setInterval(() => { if (document.visibilityState === 'visible') refreshRemote(); }, 30000);
  window.addEventListener('focus', () => refreshRemote());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshRemote(); });
}
/* the page shows this message when the server refuses a change */
export function onSyncError(fn) { syncErrorHandler = fn; }
export function flushSync() {
  if (syncTimer) { clearTimeout(syncTimer); syncTimer = null; }
  if (!snap) return syncing;
  const batch = pending();
  if (!batch) return syncing;
  markSent(batch);
  syncInFlight += 1;
  syncing = syncing
    .then(() => api.post('/data/sync', batch))
    .finally(() => { syncInFlight -= 1; })
    .catch(async (e) => {
      const msg = e.response?.data?.error || e.message || 'The change could not be saved';
      try { await loadRemote(); } catch { /* offline: keep what is on screen */ }
      syncErrorHandler?.(msg);
    });
  return syncing;
}
/* closing the tab: send what is left with a keepalive request */
function flushOnExit() {
  if (!snap) return;
  const batch = pending();
  if (!batch) return;
  markSent(batch);
  try { fetch('/api/data/sync', { method: 'POST', keepalive: true, credentials: 'include', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': getCsrf() }, body: JSON.stringify(batch) }); } catch { /* nothing more we can do */ }
}
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const getVersion = () => version;

export function setActor(user) { current = user || null; }
export const actor = () => current;
export const tenantId = () => (current && current.college_id != null ? current.college_id : null);
/* Calendar date in the user's own time zone (toISOString would give the UTC date, a day off in India before 5:30 AM) */
export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const now = () => { const d = new Date(); return `${localDate(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const today = () => localDate();

/* New record ids. Live: time-based, so two people saving at once never pick the same id
   (stays below Number.MAX_SAFE_INTEGER until the year 2255). Demo: next number. */
let idSeq = 0;
export function nextId(table) {
  if (LIVE) { idSeq = (idSeq + 1) % 1000; return Date.now() * 1000 + idSeq; }
  return db()[table].reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
}

/* ---- Semester view (top bar): 'current' = the semester marked active in Academic Structure ----
   Date-based records (sessions, attendance, assessments, assignments and their attempts/submissions) are shown
   for the chosen semester's dates only. Records with no date, and everything else, are never hidden. */
const SEM_KEY = 'agnes-semester';
let semChoice = (typeof localStorage !== 'undefined' && localStorage.getItem(SEM_KEY)) || 'current';
const SEM_FIELD = { sessions: 'date', attendance: 'marked_at', trainer_attendance: 'marked_at', corrections: 'requested_at', assessments: 'start_at', attempts: 'started_at', assignments: 'due_at', submissions: 'submitted_at' };
export const semesterChoice = () => semChoice;
export function semesterList() {
  const t = tenantId();
  return (db().semesters || []).filter((s) => !s.deleted_at && (t == null || s.college_id === t)).sort((a, b) => String(a.starts_at || '').localeCompare(String(b.starts_at || '')) || a.id - b.id);
}
export function currentSemester() { return semesterList().find((s) => s.status === 'active') || null; }
export function viewSemester() {
  if (tenantId() == null) return null; // Super Admin sees platform-wide data, no semester filter
  return semChoice === 'current' ? currentSemester() : semesterList().find((s) => String(s.id) === String(semChoice)) || currentSemester();
}
export function setSemester(choice) {
  semChoice = choice || 'current';
  try { localStorage.setItem(SEM_KEY, semChoice); } catch { /* private mode */ }
  version += 1; listeners.forEach((l) => l());
}
function inSemester(table, r) {
  const f = SEM_FIELD[table]; if (!f) return true;
  const sem = viewSemester(); if (!sem || !sem.starts_at || !sem.ends_at) return true;
  const d = String(r[f] || r.created_at || '').slice(0, 10); if (!d) return true;
  return d >= sem.starts_at && d <= sem.ends_at;
}

/* rows of a table visible to the current user (all: true skips the semester view, for checks across semesters) */
export function rows(table, { withDeleted = false, all = false } = {}) {
  const t = tenantId();
  if (t != null && table === 'colleges') return db().colleges.filter((c) => c.id === t);
  return (db()[table] || []).filter((r) => (withDeleted || !r.deleted_at) && (t == null || !('college_id' in r) || r.college_id === t) && (all || inSemester(table, r)));
}
export function find(table, id) { return rows(table, { all: true }).find((r) => String(r.id) === String(id)) || null; }

export function audit(action, target) {
  const a = actor();
  db().audit.unshift({ id: nextId('audit'), college_id: tenantId(), actor_id: a?.id ?? null, actor: a?.full_name || 'system', action, target, at: now(), ip: '127.0.0.1' });
}

export function insert(table, row, action) {
  const t = tenantId();
  const problem = recordProblem(table, row, null, rows(table)); if (problem) throw new Error(problem);
  const rec = { id: nextId(table), ...(t != null && table !== 'colleges' && table !== 'plans' ? { college_id: t } : {}), ...row, created_at: now(), created_by: actor()?.id ?? null };
  db()[table].push(rec);
  audit(action || `${table}.create`, `${table}#${rec.id}`);
  persist();
  return rec;
}
export function update(table, id, patch, action) {
  const rec = find(table, id);
  if (!rec) throw new Error('Record not found');
  const problem = recordProblem(table, patch, rec, rows(table).filter((x) => x.id !== rec.id)); if (problem) throw new Error(problem);
  Object.assign(rec, patch, { updated_at: now() });
  audit(action || `${table}.update`, `${table}#${rec.id}`);
  persist();
  return rec;
}
export function softDelete(table, id, action) {
  return update(table, id, { deleted_at: now(), status: 'archived' }, action || `${table}.archive`);
}

/* small delay so the UI behaves like it talks to a server */
export const wait = (ms = 150) => new Promise((r) => setTimeout(r, ms));
