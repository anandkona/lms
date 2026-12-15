/* Time display in 12-hour format with AM/PM. Data keeps 24-hour "HH:MM" strings (they sort and compare correctly);
   only what people see is converted. */
export function time12(hhmm) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ''));
  if (!m) return hhmm || '';
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}
export const timeRange = (start, end) => `${time12(start)} – ${time12(end)}`;
/* "2026-12-11 18:00" → "11 Dec 2026, 6:00 PM" */
export function dateTime12(value) {
  const [d, t] = String(value || '').split(/[ T]/);
  if (!d) return '';
  const date = new Date(`${d}T00:00`);
  const ds = Number.isNaN(date.getTime()) ? d : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return t ? `${ds}, ${time12(t)}` : ds;
}
/* Options for a 12-hour time picker: every 15 minutes from 7:00 AM to 9:00 PM (value stays "HH:MM") */
export const TIME_OPTIONS = Array.from({ length: (21 - 7) * 4 + 1 }, (_, i) => {
  const mins = 7 * 60 + i * 15;
  const v = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  return { value: v, label: time12(v) };
});
