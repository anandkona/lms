/* Every detail a college keeps for a student, in groups. Used by the admin add/edit form,
   the admin "view student" panel and the student's own profile page. */

import { validateField } from '../../ui/validation';

export const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];
export const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS', 'Other'];
export const PROGRAMMES = ['B.Tech', 'M.Tech', 'MCA', 'MBA', 'B.Sc', 'M.Sc', 'Diploma'];

/* key: section id; edit: who may change it ('student'/'self' = the person themselves and staff, 'staff' = college staff only) */
export const STUDENT_SECTIONS = (batches = [], depts = []) => [
  {
    key: 'personal', title: 'Personal details', edit: 'student',
    fields: [
      { name: 'full_name', label: 'Full name', required: true, half: true },
      { name: 'email', label: 'College email', type: 'email', required: true, half: true, staffOnly: true },
      { name: 'phone', label: 'Mobile number', required: true, half: true },
      { name: 'alt_phone', label: 'Alternate mobile', half: true },
      { name: 'personal_email', label: 'Personal email (code is sent here)', type: 'email', half: true },
      { name: 'dob', label: 'Date of birth', type: 'date', half: true },
      { name: 'gender', label: 'Gender', type: 'select', options: GENDERS, half: true },
      { name: 'blood_group', label: 'Blood group', type: 'select', options: BLOOD, half: true },
      { name: 'nationality', label: 'Nationality', half: true },
      { name: 'category', label: 'Category', type: 'select', options: CATEGORIES, half: true },
      { name: 'govt_id', label: 'Aadhaar / Govt. ID number', half: true, mask: true },
      { name: 'address', label: 'Address', type: 'textarea' },
      { name: 'city', label: 'City', half: true }, { name: 'state', label: 'State', half: true },
      { name: 'pincode', label: 'PIN code', half: true, pattern: /^\d{6}$/ },
    ],
  },
  {
    key: 'guardian', title: 'Parent / guardian', edit: 'student',
    fields: [
      { name: 'father_name', label: "Father's name", half: true }, { name: 'mother_name', label: "Mother's name", half: true },
      { name: 'guardian_name', label: 'Guardian name (if different)', half: true }, { name: 'guardian_relation', label: 'Relation', half: true },
      { name: 'guardian_phone', label: 'Parent / guardian mobile', half: true },
      { name: 'guardian_email', label: 'Parent / guardian email', type: 'email', half: true },
      { name: 'guardian_occupation', label: 'Occupation', half: true },
    ],
  },
  {
    key: 'academic', title: 'Academic details', edit: 'staff', lockedNote: 'Academic details are managed by your college.',
    fields: [
      { name: 'roll_number', label: 'Roll number (login User ID)', required: true, half: true },
      { name: 'admission_number', label: 'Admission number', half: true },
      { name: 'programme', label: 'Course', type: 'select', options: PROGRAMMES, required: true, half: true },
      { name: 'department', label: 'Department', type: 'select', options: depts, required: true, half: true },
      { name: 'branch', label: 'Branch / specialisation', half: true },
      { name: 'batch_id', label: 'Batch', type: 'select', options: batches.map((b) => ({ value: b.id, label: b.name })), required: true, half: true },
      { name: 'admission_year', label: 'Admission year', type: 'number', min: 2000, max: 2100, half: true },
      { name: 'year', label: 'Academic year (current year of study)', type: 'select', options: ['1', '2', '3', '4', '5'], required: true, half: true },
      { name: 'semester', label: 'Semester', type: 'select', options: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], half: true },
      { name: 'section', label: 'Section', type: 'select', options: ['A', 'B', 'C', 'D', 'E'], half: true },
      { name: 'cgpa', label: 'CGPA', type: 'number', min: 0, max: 10, step: 0.01, half: true },
      { name: 'backlogs', label: 'Active backlogs', type: 'number', min: 0, max: 40, half: true },
      { name: 'tenth_percent', label: '10th %', type: 'number', min: 0, max: 100, step: 0.01, half: true },
      { name: 'twelfth_percent', label: '12th / Intermediate %', type: 'number', min: 0, max: 100, step: 0.01, half: true },
      { name: 'diploma_percent', label: 'Diploma % (if any)', type: 'number', min: 0, max: 100, step: 0.01, half: true },
      { name: 'eligible', label: 'Placement eligible', type: 'select', options: ['yes', 'no'], half: true },
    ],
  },
  {
    key: 'career', title: 'Skills & career', edit: 'student',
    fields: [
      { name: 'skills', label: 'Skills', type: 'tags' },
      { name: 'languages', label: 'Languages known', type: 'tags' },
      { name: 'preferred_role', label: 'Preferred job role', half: true },
      { name: 'preferred_locations', label: 'Preferred locations', type: 'tags', half: true },
      { name: 'linkedin', label: 'LinkedIn URL', half: true, url: true }, { name: 'github', label: 'GitHub URL', half: true, url: true },
      { name: 'portfolio', label: 'Portfolio / website', url: true },
      { name: 'achievements', label: 'Achievements, internships, projects', type: 'textarea' },
    ],
  },
];

/* Flat field list for FormDialog, with group headings */
export const studentFormFields = (batches, depts) =>
  STUDENT_SECTIONS(batches, depts).flatMap((s) => [{ name: `__${s.key}`, label: s.title, type: 'section' }, ...s.fields]);

export const NUMERIC = ['batch_id', 'cgpa', 'backlogs', 'admission_year', 'tenth_percent', 'twelfth_percent', 'diploma_percent'];

/* Check formats; returns an error message or '' */
export function checkStudent(f, sections) {
  for (const s of sections) {
    for (const fd of s.fields) {
      const v = f[fd.name];
      if (v == null || v === '' || (Array.isArray(v) && !v.length)) continue;
      if (fd.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) return `${fd.label}: enter a valid email`;
      if (fd.pattern && !fd.pattern.test(String(v).trim())) return `${fd.label}: check the format`;
      if (fd.url && !/^https?:\/\/\S+\.\S+/.test(v)) return `${fd.label}: start with https://`;
      if (fd.type === 'number' && ((fd.min != null && +v < fd.min) || (fd.max != null && +v > fd.max))) return `${fd.label} must be between ${fd.min} and ${fd.max}`;
      const problem = validateField({ ...fd, required: false }, v, f); if (problem) return `${fd.label}: ${problem}`;
    }
  }
  if (f.dob && new Date(f.dob) > new Date()) return 'Date of birth cannot be in the future';
  return '';
}

/* Shows only the last 4 digits of an ID */
export const maskId = (v) => (v ? `XXXX XXXX ${String(v).replace(/\s/g, '').slice(-4)}` : '');

/* How complete a profile is (0–100) */
export function profileCompletion(u, sections) {
  const all = sections.flatMap((s) => s.fields).filter((f) => !OPTIONAL_FOR_COMPLETION.includes(f.name));
  const filled = all.filter((f) => { const v = u[f.name]; return !(v == null || v === '' || (Array.isArray(v) && !v.length)); }).length;
  return Math.round((filled / all.length) * 100);
}

/* ---------------- Faculty / trainers ---------------- */
export const DESIGNATIONS = ['Professor', 'Associate Professor', 'Assistant Professor', 'Senior Trainer', 'Trainer', 'Lab Instructor', 'Visiting Faculty'];
export const EMPLOYMENT = ['Full-time', 'Part-time', 'Contract', 'Visiting'];

export const FACULTY_SECTIONS = (depts = []) => [
  {
    key: 'personal', title: 'Personal details', edit: 'self',
    fields: [
      { name: 'full_name', label: 'Full name (with title)', required: true, half: true },
      { name: 'email', label: 'College email (login)', type: 'email', required: true, half: true, staffOnly: true },
      { name: 'phone', label: 'Mobile number', half: true },
      { name: 'alt_phone', label: 'Alternate mobile', half: true },
      { name: 'personal_email', label: 'Personal email', type: 'email', half: true },
      { name: 'dob', label: 'Date of birth', type: 'date', half: true },
      { name: 'gender', label: 'Gender', type: 'select', options: GENDERS, half: true },
      { name: 'blood_group', label: 'Blood group', type: 'select', options: BLOOD, half: true },
      { name: 'govt_id', label: 'Aadhaar / PAN number', half: true, mask: true },
      { name: 'address', label: 'Address', type: 'textarea' },
      { name: 'city', label: 'City', half: true }, { name: 'state', label: 'State', half: true },
      { name: 'pincode', label: 'PIN code', half: true, pattern: /^\d{6}$/ },
    ],
  },
  {
    key: 'employment', title: 'Employment', edit: 'staff', lockedNote: 'Employment details are managed by your college admin.',
    fields: [
      { name: 'employee_id', label: 'Employee ID', required: true, half: true },
      { name: 'designation', label: 'Designation', type: 'select', options: DESIGNATIONS, half: true },
      { name: 'department', label: 'Department', type: 'select', options: depts, required: true, half: true },
      { name: 'employment_type', label: 'Employment type', type: 'select', options: EMPLOYMENT, half: true },
      { name: 'date_of_joining', label: 'Date of joining', type: 'date', half: true },
      { name: 'experience_years', label: 'Teaching experience (years)', type: 'number', min: 0, max: 50, half: true },
      { name: 'industry_experience_years', label: 'Industry experience (years)', type: 'number', min: 0, max: 50, half: true },
      { name: 'workload', label: 'Weekly workload (hours)', type: 'number', min: 0, max: 40, half: true },
      { name: 'subjects', label: 'Subjects / tracks taught', type: 'tags' },
      { name: 'cabin', label: 'Cabin / staff room', half: true },
    ],
  },
  {
    key: 'qualification', title: 'Qualifications', edit: 'self',
    fields: [
      { name: 'qualification', label: 'Highest qualification', required: true, half: true },
      { name: 'specialization', label: 'Specialisation', half: true },
      { name: 'university', label: 'University / institute', half: true },
      { name: 'year_of_passing', label: 'Year of passing', type: 'number', min: 1960, max: 2100, half: true },
      { name: 'phd_status', label: 'Ph.D.', type: 'select', options: ['Completed', 'Pursuing', 'No'], half: true },
      { name: 'publications', label: 'Publications', type: 'number', min: 0, max: 1000, half: true },
      { name: 'certifications', label: 'Certifications', type: 'tags' },
      { name: 'research_interests', label: 'Research / training interests', type: 'tags' },
    ],
  },
  {
    key: 'contact', title: 'Emergency & online', edit: 'self',
    fields: [
      { name: 'emergency_name', label: 'Emergency contact name', half: true }, { name: 'emergency_relation', label: 'Relation', half: true },
      { name: 'emergency_phone', label: 'Emergency contact mobile', half: true },
      { name: 'linkedin', label: 'LinkedIn URL', half: true, url: true },
      { name: 'google_scholar', label: 'Google Scholar URL', half: true, url: true },
      { name: 'website', label: 'Website / portfolio', half: true, url: true },
    ],
  },
];
export const facultyFormFields = (depts) =>
  FACULTY_SECTIONS(depts).flatMap((s) => [{ name: `__${s.key}`, label: s.title, type: 'section' }, ...s.fields]);
export const FACULTY_NUMERIC = ['workload', 'experience_years', 'industry_experience_years', 'publications', 'year_of_passing'];
export const OPTIONAL_FOR_COMPLETION = ['diploma_percent', 'guardian_name', 'guardian_relation', 'portfolio', 'alt_phone', 'google_scholar', 'website', 'cabin', 'industry_experience_years', 'publications', 'personal_email'];

/* College admins and the super admin: no one manages their work details for them, so all groups are self-editable. */
export const ADMIN_SECTIONS = () => [
  {
    key: 'personal', title: 'Personal details', edit: 'self',
    fields: [
      { name: 'full_name', label: 'Full name', required: true, half: true },
      { name: 'phone', label: 'Mobile number', half: true },
      { name: 'alt_phone', label: 'Alternate mobile', half: true },
      { name: 'personal_email', label: 'Personal email', type: 'email', half: true },
      { name: 'dob', label: 'Date of birth', type: 'date', half: true },
      { name: 'gender', label: 'Gender', type: 'select', options: GENDERS, half: true },
      { name: 'address', label: 'Address', type: 'textarea' },
      { name: 'city', label: 'City', half: true }, { name: 'state', label: 'State', half: true },
      { name: 'pincode', label: 'PIN code', half: true, pattern: /^\d{6}$/ },
    ],
  },
  {
    key: 'work', title: 'Work details', edit: 'self',
    fields: [
      { name: 'designation', label: 'Designation', half: true },
      { name: 'office', label: 'Office / location', half: true },
      { name: 'bio', label: 'About me', type: 'textarea' },
    ],
  },
  {
    key: 'contact', title: 'Emergency & online', edit: 'self',
    fields: [
      { name: 'emergency_name', label: 'Emergency contact name', half: true }, { name: 'emergency_relation', label: 'Relation', half: true },
      { name: 'emergency_phone', label: 'Emergency contact mobile', half: true },
      { name: 'linkedin', label: 'LinkedIn URL', half: true, url: true },
    ],
  },
];
