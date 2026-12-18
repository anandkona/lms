/* Permission matrix from the project documentation (section 5.1).
   Stored as data (roles × capabilities) and editable by the Super Admin. The UI uses can()
   to decide what to show; the real backend enforces the same matrix in RbacMiddleware. */
import { db } from './db';

export const ROLES = [
  { code: 'super_admin', name: 'Super Admin', scope: 'Whole platform' },
  { code: 'college_admin', name: 'College Admin', scope: 'One college' },
  { code: 'hod', name: 'HOD / Training Coordinator', scope: 'Department' },
  { code: 'faculty', name: 'Faculty / Trainer', scope: 'Assigned courses and batches' },
  { code: 'student', name: 'Student', scope: 'Own data' },
];

// capability: [super_admin, college_admin, hod, faculty, student]  F full · S scoped · R read · - none
export const DEFAULT_MATRIX = {
  'colleges.manage': ['Create/suspend colleges', 'F', '-', '-', '-', '-'],
  'quotas.manage': ['Set licence quotas', 'F', '-', '-', '-', '-'],
  'subscriptions.manage': ['Manage subscriptions', 'F', 'R', '-', '-', '-'],
  'users.manage': ['Create users (within quota)', '-', 'F', '-', '-', '-'],
  'academics.manage': ['Academic structure', '-', 'F', 'R', 'R', 'R'],
  'courses.manage': ['Course and curriculum', '-', 'F', 'R', 'S', 'R'],
  'content.upload': ['Upload LMS content', '-', 'F', '-', 'S', '-'],
  'sessions.manage': ['Schedule sessions', '-', 'F', 'S', 'S', 'R'],
  'attendance.mark': ['Mark attendance', '-', 'F', 'R', 'S', 'R'],
  'questions.manage': ['Question bank', '-', 'F', 'R', 'S', '-'],
  'assessments.manage': ['Create/publish assessments', '-', 'F', 'S', 'S', '-'], /* HOD: only the requests sent to them */
  'exams.take': ['Take exams', '-', '-', '-', '-', 'S'],
  'results.manage': ['Grade and publish results', '-', 'F', 'R', 'S', 'R'],
  'assignments.manage': ['Assignments', '-', 'F', 'R', 'S', 'S'],
  'certificates.manage': ['Certificates', '-', 'F', 'R', 'S', 'R'],
  'reports.view': ['Reports and exports', 'F', 'F', 'S', 'S', 'R'],
  'audit.view': ['Audit logs', 'F', 'R', '-', '-', '-'],
};

export function buildRbac() {
  return Object.fromEntries(Object.entries(DEFAULT_MATRIX).map(([k, [label, ...levels]]) => [k, { label, levels: Object.fromEntries(ROLES.map((r, i) => [r.code, levels[i]])) }]));
}

export function level(role, cap) {
  const m = db().rbac || buildRbac();
  return m[cap]?.levels?.[role] || '-';
}
/* can(role, cap)          → any access
   can(role, cap, 'write') → full or scoped (create / edit) */
export function can(role, cap, mode = 'read') {
  const l = level(role, cap);
  return mode === 'write' ? l === 'F' || l === 'S' : l !== '-';
}
