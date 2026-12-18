/* Shared validation rules for every form in the app (FormDialog, custom forms and the demo data layer).
   Each check returns an error message, or '' when the value is fine. */

export const RX = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  phone: /^(?:\+91[\s-]?|0)?[6-9]\d{9}$/,          // Indian mobile: 10 digits starting 6–9, optional +91 or 0
  url: /^https?:\/\/[^\s/$.?#].[^\s]*$/i,
  personName: /^[A-Za-z][A-Za-z .'-]*$/,             // letters, spaces, dot, apostrophe, hyphen (Dr. A. K'umar-Rao)
  code: /^[A-Z0-9][A-Z0-9-]*$/,                      // upper-case codes such as CSE, CRT-APT, 22AG1A0501
  pincode: /^[1-9]\d{5}$/,
  time: /^([01]\d|2[0-3]):[0-5]\d$/,
  date: /^\d{4}-\d{2}-\d{2}$/,
};

const blank = (v) => v == null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);
/* real calendar date check, done on the numbers (no time-zone conversion): rejects 2026-02-30, 2026-13-01 */
export const isValidDate = (v) => { if (!RX.date.test(v)) return false; const [y, m, d] = v.split('-').map(Number); const dt = new Date(y, m - 1, d); return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d; };

export const isEmail = (v) => RX.email.test(String(v || '').trim());
export const isPhone = (v) => RX.phone.test(String(v || '').replace(/[\s-]/g, '').replace(/^\+91/, '+91'));
export const PHONE_MSG = 'Enter a valid 10-digit mobile number (digits only, starting 6–9)';
/* '' when fine; an empty value is fine unless `required` */
export const phoneError = (v, required = false) => { const s = String(v ?? '').trim(); if (!s) return required ? 'Phone number is required' : ''; return isPhone(s) ? '' : PHONE_MSG; };
export const isUrl = (v) => RX.url.test(String(v || '').trim());

/* Field-name hints, so existing forms get the right checks without extra props */
const looksLikePhone = (fd) => fd.type === 'tel' || /(^|_)(phone|mobile|contact_number|alt_phone|whatsapp)$/.test(fd.name || '');
const looksLikeEmail = (fd) => fd.type === 'email' || /(^|_)email$/.test(fd.name || '');
const looksLikePersonName = (fd) => /^(full_name|name|first_name|last_name|father_name|mother_name|guardian_name|admin_name|contact_name)$/.test(fd.name || '') && !/track|course|college|batch|template|plan|department|title/i.test(fd.label || '');
const looksLikePincode = (fd) => /pincode|pin_code|zip/.test(fd.name || '');

export function validateField(fd, raw, form = {}) {
  const label = fd.label?.replace(/\s*\(.*?\)\s*$/, '') || 'This field';
  const v = typeof raw === 'string' ? raw.trim() : raw;
  if (fd.type === 'checkbox') return fd.required && !v ? `Please tick "${label}"` : '';
  if (blank(v)) return fd.required ? `${label} is required` : '';

  switch (fd.type) {
    case 'file': {
      if (typeof File === 'undefined' || !(v instanceof File)) return '';
      const ext = v.name.split('.').pop().toLowerCase();
      if (fd.exts && !fd.exts.includes(ext)) return `Choose a ${fd.exts.map((e) => `.${e}`).join(' ')} file`;
      if (fd.maxBytes && v.size > fd.maxBytes) return `The file must be ${Math.round(fd.maxBytes / 1048576)} MB or smaller`;
      return '';
    }
    case 'number': {
      const rule = fd.min == null && fd.max == null ? fieldProblem(fd.name, v) : '';
      if (rule) return rule;
      const n = Number(v);
      if (!Number.isFinite(n)) return `${label} must be a number`;
      if (fd.integer && !Number.isInteger(n)) return `${label} must be a whole number`;
      if (fd.min != null && n < fd.min) return fd.max != null ? `${label} must be between ${fd.min} and ${fd.max}` : `${label} must be at least ${fd.min}`;
      if (fd.max != null && n > fd.max) return fd.min != null ? `${label} must be between ${fd.min} and ${fd.max}` : `${label} must be at most ${fd.max}`;
      return '';
    }
    case 'date':
      if (!isValidDate(v)) return `Enter a valid date for ${label}`;
      if (fieldProblem(fd.name, v)) return fieldProblem(fd.name, v);
      if (fd.min && v < fd.min) return `${label} cannot be before ${fd.min}`;
      if (fd.max && v > fd.max) return `${label} cannot be after ${fd.max}`;
      return '';
    case 'time':
      return RX.time.test(v) ? '' : `Pick a valid time for ${label}`;
    case 'datetime':
      return Number.isNaN(new Date(String(v).replace(' ', 'T')).getTime()) ? `Enter a valid date and time for ${label}` : '';
    case 'url':
      return isUrl(v) ? '' : `${label} must be a link starting with http:// or https://`;
    case 'select': case 'multiselect': case 'tags':
      return '';
    default:
      break;
  }
  const s = String(v);
  if (fd.name && !['name', 'title', 'code', 'topic', 'subject'].includes(fd.name)) { const msg = fieldProblem(fd.name, s); if (msg) return msg; }
  if (looksLikeEmail(fd) && !isEmail(s)) return 'Enter a valid email address (like name@college.edu)';
  if (looksLikePhone(fd) && !isPhone(s)) return PHONE_MSG;
  if (looksLikePincode(fd) && !RX.pincode.test(s)) return 'Enter a valid 6-digit PIN code';
  if (looksLikePersonName(fd)) {
    if (s.length < 2) return `${label} is too short`;
    if (!RX.personName.test(s)) return `${label} can contain only letters, spaces, dots and hyphens`;
  }
  const min = fd.minLength ?? (fd.type === 'textarea' && fd.required ? 3 : 0);
  const max = fd.maxLength ?? (fd.type === 'textarea' ? 5000 : 200);
  if (s.length < min) return `${label} must be at least ${min} characters`;
  if (s.length > max) return `${label} must be at most ${max} characters`;
  if (fd.pattern && !new RegExp(fd.pattern).test(s)) return fd.patternMessage || `${label} is not in the right format`;
  return '';
}

/* Rules that involve two fields of the same form */
const PAIRS = [['start', 'end', 'End time must be after the start time'], ['start_time', 'end_time', 'End time must be after the start time'],
  ['start_date', 'end_date', 'End date must be on or after the start date', true], ['from', 'to', '"To" must be on or after "From"', true],
  ['start_at', 'end_at', 'The end must be after the start'], ['valid_from', 'valid_to', 'The end date must be after the start date']];

export function validateForm(fields, form) {
  const errors = {};
  const values = { ...form };
  for (const fd of fields) {
    if (fd.type === 'section') continue;
    if (typeof values[fd.name] === 'string') values[fd.name] = values[fd.name].trim();
    const msg = validateField(fd, values[fd.name], values);
    if (msg) errors[fd.name] = msg;
  }
  const names = new Set(fields.map((f) => f.name));
  for (const [a, b, msg, allowEqual] of PAIRS) {
    if (names.has(a) && names.has(b) && !errors[a] && !errors[b] && values[a] && values[b] && (allowEqual ? values[b] < values[a] : values[b] <= values[a])) errors[b] = msg;
  }
  if (names.has('password') && values.password && String(values.password).length < 8) errors.password = 'Password must be at least 8 characters';
  if (names.has('confirm_password') && values.confirm_password !== values.password) errors.confirm_password = 'Passwords do not match';
  return { errors, values };
}

/* For the demo data layer: throws the first problem as an Error (shown by the page) */
export function assertValid(fields, data) {
  const { errors } = validateForm(fields, data);
  const first = Object.values(errors)[0];
  if (first) throw new Error(first);
}

/* ---------------- Field rules by stored column name. The server has the same list (app/Core/Validator.php: fieldProblem). ---------------- */
const YEAR = new Date().getFullYear();
const NUMBER_RULES = { /* [min, max, whole number] */
  cgpa: [0, 10], backlogs: [0, 40, true], tenth_percent: [0, 100], twelfth_percent: [0, 100], diploma_percent: [0, 100],
  admission_year: [2000, YEAR + 1, true], year_of_passing: [1950, YEAR + 6, true], experience_years: [0, 50], industry_experience_years: [0, 50],
  workload: [0, 40], publications: [0, 1000, true], capacity: [1, 300, true], duration_years: [1, 6, true], duration_hours: [1, 500], duration_weeks: [1, 52, true],
  completion: [1, 100], attempts_allowed: [1, 5, true], pass_percentage: [0, 100], max_marks: [1, 100], price_year: [0, 10000000], grace_days: [0, 90, true],
};
const TABLE_NUMBER_RULES = { assessments: { duration: [1, 300, true] }, questions: { marks: [0.5, 50], negative_marks: [0, 10] },
  plans: { max_students: [1, 100000, true], max_faculty: [1, 100000, true], max_admins: [1, 100000, true] } };
const PERSON_COLS = ['full_name', 'father_name', 'mother_name', 'guardian_name', 'emergency_name'];
const PLACE_COLS = ['city', 'state', 'nationality', 'guardian_relation', 'emergency_relation'];
const ID_COLS = ['roll_number', 'employee_id', 'admission_number'];
const LINK_COLS = ['linkedin', 'github', 'portfolio', 'website', 'google_scholar', 'logo_url'];
const label = (col) => ({ govt_id: 'Aadhaar / Govt. ID', dob: 'Date of birth', cgpa: 'CGPA', pincode: 'PIN code', tenth_percent: '10th %', twelfth_percent: '12th %' }[col] || (col.charAt(0).toUpperCase() + col.slice(1)).replace(/_/g, ' '));

/* '' when the value is fine (or empty). `table` and `row` are only needed for rules that depend on them. */
export function fieldProblem(col, value, table = '', row = {}) {
  if (value == null || typeof value === 'object' || typeof value === 'boolean') return '';
  const v = String(value).trim();
  if (!v) return '';
  const name = label(col);
  const num = TABLE_NUMBER_RULES[table]?.[col] || NUMBER_RULES[col];
  if (num) {
    const [min, max, whole] = num; const n = Number(v);
    if (!Number.isFinite(n) || n < min || n > max) return `${name} must be between ${min} and ${max}`;
    return whole && !Number.isInteger(n) ? `${name} must be a whole number` : '';
  }
  if (col === 'govt_id') {
    const id = v.replace(/[\s-]/g, '').toUpperCase();
    return /^[2-9]\d{11}$/.test(id) || /^[A-Z]{5}\d{4}[A-Z]$/.test(id) ? '' : 'Enter a 12-digit Aadhaar number (not starting with 0 or 1) or a PAN like ABCDE1234F';
  }
  if (col === 'pincode') return RX.pincode.test(v) ? '' : 'PIN code must be 6 digits and cannot start with 0';
  if (col === 'email' || col.endsWith('_email')) return v.length <= 120 && RX.email.test(v) ? '' : `${name} is not a valid email address`;
  if (PERSON_COLS.includes(col)) return v.length >= 2 && v.length <= 80 && RX.personName.test(v) ? '' : `${name} must be 2–80 letters (spaces, dots and hyphens allowed)`;
  if (PLACE_COLS.includes(col)) return /^\p{L}[\p{L} .'()/&-]{1,59}$/u.test(v) ? '' : `${name} must be 2–60 letters, without numbers`;
  if (ID_COLS.includes(col)) return /^[A-Za-z0-9][A-Za-z0-9/-]{1,29}$/.test(v) ? '' : `${name} must be 2–30 letters, digits, / or -`;
  if (LINK_COLS.includes(col)) return v.length <= 300 && isUrl(v) ? '' : `${name} must be a link starting with http:// or https://`;
  if (col === 'dob') {
    if (!isValidDate(v)) return 'Date of birth is not a valid date';
    const age = (Date.now() - new Date(`${v}T00:00`).getTime()) / 31557600000; const min = row.user_type === 'student' ? 15 : row.user_type ? 18 : 15;
    return age >= min && age <= 100 ? '' : `Age must be between ${min} and 100 years`;
  }
  if (col === 'date_of_joining') {
    if (!isValidDate(v)) return 'Date of joining is not a valid date';
    return v >= '1970-01-01' && new Date(`${v}T00:00`).getTime() <= Date.now() + 180 * 86400000 ? '' : 'Date of joining must be after 1970 and at most 6 months ahead';
  }
  if (['name', 'title', 'code', 'topic', 'subject'].includes(col) && v.length > 200) return `${name} must be at most 200 characters`;
  return '';
}

/* Rules for a whole record, used by the data layer so custom forms cannot skip them. The server repeats them. */
export const CHECKED_TABLES = ['users', 'colleges', 'plans', 'years', 'programmes', 'departments', 'branches', 'semesters', 'sections', 'batches', 'courses', 'crt_tracks', 'questions', 'assessments', 'assignments', 'training_groups', 'message_templates'];
const REQUIRED_COLS = { users: ['full_name', 'email'], colleges: ['name', 'email'], plans: ['name'], years: ['name'], programmes: ['name'], departments: ['code', 'name'], branches: ['name'], semesters: ['name'],
  sections: ['name'], batches: ['name'], courses: ['title', 'code'], crt_tracks: ['name'], questions: ['prompt'], assessments: ['title'], assignments: ['title'], training_groups: ['name'], message_templates: ['name', 'body'] };
export const UNIQUE_COLS = { users: ['roll_number', 'employee_id'], plans: ['name'], years: ['name'], programmes: ['name'], departments: ['code', 'name'], batches: ['name'], courses: ['code'] };
const same = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '') || String(a ?? '') === String(b ?? '');

/* First problem in the values being added or changed ('' = fine). Old values that are not being changed are left alone.
   `others` = the other records of the same table, for duplicate checks. */
export function recordProblem(table, patch, prev = null, others = []) {
  if (!CHECKED_TABLES.includes(table)) return '';
  const row = { ...(prev || {}), ...patch };
  for (const [col, value] of Object.entries(patch)) {
    if (prev && same(prev[col], value)) continue;
    if (REQUIRED_COLS[table]?.includes(col) && !String(value ?? '').trim()) return `${label(col)} is required`;
    const msg = fieldProblem(col, value, table, row);
    if (msg) return msg;
    const v = String(value ?? '').trim().toLowerCase();
    if (v && UNIQUE_COLS[table]?.includes(col) && others.some((x) => !x.deleted_at && String(x[col] ?? '').trim().toLowerCase() === v)) return `${label(col)} "${String(value).trim()}" is already used`;
  }
  if (['years', 'semesters'].includes(table) && row.starts_at && row.ends_at && ('starts_at' in patch || 'ends_at' in patch) && row.ends_at <= row.starts_at) return 'The end date must be after the start date';
  return '';
}
