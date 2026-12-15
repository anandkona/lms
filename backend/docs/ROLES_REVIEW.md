# Agnes CRT & LMS: how each role behaves (review, 2026-12-14)

**Overall:** each role does the job it is meant to do, and the server, not just the menu, stops most actions a role should not take. This review found **3 gaps** where a student can still change something they should not, and **1 area that is not yet verified** (the new limits on Faculty and HOD).

How this was checked: the menus in `lms-frontend/src/portals/portals.jsx`, the permission matrix in `lms-frontend/src/demo/rbac.js`, and the server rules in `app/Controllers/Api/DataController.php`. Behaviour was confirmed in browser and API tests against the live database earlier today. This review itself changed no data.

## 1. Who does what

| Job | Super Admin | College Admin | HOD | Faculty | Student |
|---|---|---|---|---|---|
| Colleges, plans, licence quotas | Does it | Views own subscription | – | – | – |
| Student and faculty accounts | – | Does it (within quota) | Views | – | Own profile only |
| Academic structure, college timings | – | Does it | Views | Views | – |
| Courses | – | Creates and assigns the trainer | Views | Adds content to **own** courses | Learns (published courses only) |
| Class timetable | – | Any class | Classes for **own department's** batches | **Own** classes | Views |
| Attendance | – | Marks | Views | Marks **own** classes | Views own; asks for corrections |
| Question bank | – | Any question | Views | Adds; edits **own** questions | – |
| Exams | – | Creates and publishes | – | Creates and publishes for **own** courses | Takes (graded on the server) |
| Grading and results | – | Grades and releases | Views | Grades and releases **own** exams | Views own after release |
| Assignments | – | Creates and grades | Views | Creates and grades for **own** courses | Submits |
| Certificates | – | Issues and revokes | Views | Issues | Views and downloads own |
| Announcements | Notice to all colleges | Whole college | – | Batch messages | Receives |
| Audit log | Everything | Own college | – | – | – |

"Own" limits marked in **bold** were added to the server today (section 3).

## 2. What the server enforces for each role

### Super Admin
- Only role that may change `plans`, `platform_settings`, `platform_announcements` and `backups`; others are refused.
- Sees every college. Onboarding a college also creates its licence quota and subscription records.
- **Verified:** a College Admin trying to change a plan was refused.

### College Admin
- Sees and changes only their own college. Rows from another college are refused, and the college is taken from the session, never from the request.
- Can edit the college profile, but plan, quota, dates and status stay with the Super Admin. A request to raise the quota to 99999 was ignored.
- Adding users is checked against the licence quota and duplicate emails on the server, and new users get a role link and a starting password.
- **Verified:** quota and duplicate-email checks, college profile edits, and the full training cycle.

### HOD / Training Coordinator
- **New today:** sees staff plus only **their own department's** students, and those students' attempts, attendance, readiness and certificates.
- **New today:** may change only classes for their department's batches, plus personal items such as profile and notifications. Every other change is refused with "The HOD can view … but not change it".
- **Verified before today's change:** scheduling a class. The new department limit is **not yet verified** (section 4).

### Faculty / Trainer
- **New today:** sees exams, attempts, assignments and submissions only for **courses they teach** (or items they created). Courses, the question bank and the timetable stay visible college-wide, because pages need their names and rooms.
- **New today:** cannot create courses, change another trainer's course, exams or results, schedule classes for another trainer, mark attendance for others' classes, edit others' questions, or change the academic structure.
- **Verified before today's change:** building and publishing an exam, releasing results, issuing a certificate, setting and grading an assignment. The new limits are **not yet verified**.

### Student
- Sees only their own attempts, submissions, attendance, readiness, resume, certificates and tickets, plus staff names. They do not see other students.
- Exams are started, autosaved and graded **on the server**. Answer keys of unreleased exams are never sent to the browser, and students cannot write attempt records directly.
- Can change their own profile, but not their role, email, college or status.
- **Verified:** 4/7 graded exactly; a forged score of 999 was ignored; another student's resume and a course change were refused; no other student's certificate was visible.

### All roles
- Every change is written to the audit log under the signed-in person's name, whatever the request claims.
- Passwords never reach the browser. They can be changed only with the current password (`POST /api/auth/password`).
- Sessions last 8 idle hours. An expired CSRF token is renewed and the request retried automatically; an expired session signs the user out with a message.

## 3. Gaps found (to fix next)

| # | Gap | Who could misuse it | Fix |
|---|---|---|---|
| 1 | A student can write the marks, feedback and status fields on **their own assignment submission** | Student | On the server, let students set only the content and file of a submission; marks, feedback and status come from staff only |
| 2 | A student can write **their own readiness scores** (aptitude, coding, …) and mock-interview records | Student | Let staff set the readiness scores. The AI interview result should be saved through a server endpoint, as exams are |
| 3 | A student can change the status of their own **attendance correction** or **re-evaluation request** (for example to "approved") | Student | Students create these requests; only staff change their status. This does not change the attendance or the score itself, but the request looks approved |
| 4 | Faculty can issue certificates to, and send messages to, **any** student or batch in the college, not just their own | Faculty | Limit to students in the batches of the courses they teach |
| 5 | Saved permission-matrix changes (Super Admin → Roles & Permissions) **are not saved** on the live database, and the server rules are written separately | Super Admin | Store the matrix as a platform setting and have the server read it |

## 4. Not yet verified
- **The new Faculty and HOD limits (section 2)** are written, but their test was stopped before it ran. Running it again was then interrupted too. A read-only check confirms it left nothing behind: no test records, and course 1 and exam 1 are unchanged.
- To verify:
  - sign in as `priya.sharma@agnes.edu` (teaches DBMS): she should not see or be able to change the Java exams;
  - as `faculty@agnes.edu` (Java, Data Structures): still manages his own exams;
  - as `hod@agnes.edu` (CSE): sees only CSE students and cannot schedule an ECE class.

## 5. Current data note
- **Java Programming (course 1) is in "draft".** The audit log shows the change was made from the `faculty@agnes.edu` account at 12:12 today, and none of the test scripts did it. While it is a draft, students cannot see the course.
- To publish it again: Courses → Java Programming → Publish, as Faculty or College Admin.

## Test accounts
The password for every test account is `Admin@123`.

| Role | Email | Notes |
|---|---|---|
| Super Admin | superadmin@agnes.com | – |
| College Admin | collegeadmin@agnes.edu | – |
| HOD | hod@agnes.edu | CSE |
| Faculty | faculty@agnes.edu | Java, Data Structures |
| Faculty | priya.sharma@agnes.edu | DBMS |
| Student | suraz@agnes.edu, student@agnes.edu | CSE 2027 · A |
