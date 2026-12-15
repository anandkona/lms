-- Agnes CRT & LMS - Seed Data (Roles, Permissions Matrix, Plans)
INSERT INTO roles (code, name, scope) VALUES
('super_admin', 'Super Admin', 'platform'),
('college_admin', 'College Admin', 'tenant'),
('hod', 'HOD / Training Coordinator', 'department'),
('faculty', 'Faculty / Trainer', 'assigned'),
('student', 'Student', 'own');

INSERT INTO permissions (code, module, description) VALUES
('colleges.manage', 'SuperAdmin', 'Create/suspend colleges'),
('quotas.manage', 'SuperAdmin', 'Set licence quotas'),
('subscriptions.manage', 'SuperAdmin', 'Manage subscriptions'),
('users.manage', 'CollegeAdmin', 'Create users within quota'),
('academics.manage', 'Academics', 'Academic structure'),
('courses.manage', 'Curriculum', 'Course and curriculum'),
('lms.upload', 'LMS', 'Upload LMS content'),
('sessions.schedule', 'Scheduling', 'Schedule sessions'),
('attendance.mark', 'Attendance', 'Mark attendance'),
('question_bank.manage', 'QuestionBank', 'Question bank'),
('assessments.manage', 'Assessments', 'Create/publish assessments'),
('exams.take', 'Assessments', 'Take exams'),
('results.manage', 'Results', 'Grade and publish results'),
('assignments.manage', 'Assignments', 'Assignments'),
('certificates.manage', 'Certificates', 'Certificates'),
('reports.view', 'Reports', 'Reports and exports'),
('audit_logs.view', 'Audit', 'Audit logs');

-- Super Admin (F)
INSERT INTO role_permissions (role_id, permission_id, access_level)
SELECT r.id, p.id, 'F' FROM roles r CROSS JOIN permissions p
WHERE r.code = 'super_admin' AND p.code IN ('colleges.manage','quotas.manage','subscriptions.manage','reports.view','audit_logs.view');

-- College Admin (F, except subscriptions = R, audit_logs = R)
INSERT INTO role_permissions (role_id, permission_id, access_level)
SELECT r.id, p.id, CASE WHEN p.code IN ('subscriptions.manage','audit_logs.view') THEN 'R' ELSE 'F' END
FROM roles r CROSS JOIN permissions p
WHERE r.code = 'college_admin' AND p.code NOT IN ('colleges.manage','quotas.manage','exams.take');

-- HOD (R/S)
INSERT INTO role_permissions (role_id, permission_id, access_level)
SELECT r.id, p.id, CASE WHEN p.code = 'sessions.schedule' THEN 'S' ELSE 'R' END
FROM roles r CROSS JOIN permissions p
WHERE r.code = 'hod' AND p.code IN ('academics.manage','courses.manage','sessions.schedule','attendance.mark','question_bank.manage','results.manage','assignments.manage','certificates.manage','reports.view');

-- Faculty (S, academics = R)
INSERT INTO role_permissions (role_id, permission_id, access_level)
SELECT r.id, p.id, CASE WHEN p.code = 'academics.manage' THEN 'R' ELSE 'S' END
FROM roles r CROSS JOIN permissions p
WHERE r.code = 'faculty' AND p.code IN ('academics.manage','courses.manage','lms.upload','sessions.schedule','attendance.mark','question_bank.manage','assessments.manage','results.manage','assignments.manage','certificates.manage','reports.view');

-- Student (R/S)
INSERT INTO role_permissions (role_id, permission_id, access_level)
SELECT r.id, p.id, CASE WHEN p.code IN ('exams.take','assignments.manage') THEN 'S' ELSE 'R' END
FROM roles r CROSS JOIN permissions p
WHERE r.code = 'student' AND p.code IN ('academics.manage','courses.manage','sessions.schedule','attendance.mark','exams.take','results.manage','assignments.manage','certificates.manage','reports.view');

INSERT INTO plans (code, name, default_student_quota, default_faculty_quota, default_admin_quota, price_monthly) VALUES
('starter', 'Starter Campus', 500, 30, 3, 299.00),
('growth', 'Growth Campus', 2000, 100, 10, 799.00),
('enterprise', 'Enterprise University', 10000, 500, 25, 1999.00);
