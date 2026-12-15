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
const isValidDate = (v) => { if (!RX.date.test(v)) return false; const [y, m, d] = v.split('-').map(Number); const dt = new Date(y, m - 1, d); return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d; };

export const isEmail = (v) => RX.email.test(String(v || '').trim());
export const isPhone = (v) => RX.phone.test(String(v || '').replace(/[\s-]/g, '').replace(/^\+91/, '+91'));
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
    case 'number': {
      const n = Number(v);
      if (!Number.isFinite(n)) return `${label} must be a number`;
      if (fd.integer && !Number.isInteger(n)) return `${label} must be a whole number`;
      if (fd.min != null && n < fd.min) return fd.max != null ? `${label} must be between ${fd.min} and ${fd.max}` : `${label} must be at least ${fd.min}`;
      if (fd.max != null && n > fd.max) return fd.min != null ? `${label} must be between ${fd.min} and ${fd.max}` : `${label} must be at most ${fd.max}`;
      return '';
    }
    case 'date':
      if (!isValidDate(v)) return `Enter a valid date for ${label}`;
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
  if (looksLikeEmail(fd) && !isEmail(s)) return 'Enter a valid email address (like name@college.edu)';
  if (looksLikePhone(fd) && !isPhone(s)) return 'Enter a valid 10-digit mobile number';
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
