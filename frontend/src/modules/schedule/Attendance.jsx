import React, { useMemo, useState } from 'react';
import { Alert, Box, Button, Grid2 as Grid, IconButton, MenuItem, Paper, Tab, Tabs, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import { Meter, PageHeader, Ring, Section, StatGrid, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { localDate, rows, today } from '../../demo/db';
import { decideCorrection, markAttendance, markTrainerAttendance, requestCorrection, sessionAttendance, studentAttendance, userName } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';
import { can } from '../../demo/rbac';
import { timeRange } from '../../ui/time';
import { colorOf, splitTitle } from './Schedule';

const STATES = ['present', 'absent', 'late', 'leave'];


/* Faculty: simple attendance in two steps. 1) pick one of your classes from the last week (coloured like the
   timetable, marked or not yet marked); 2) mark the register: roll no., name and Present / Absent / Late / Leave. */
const STATE_STYLE = {
  present: { label: 'Present', short: 'P', color: '#16A34A', bg: '#DCFCE7' },
  absent: { label: 'Absent', short: 'A', color: '#DC2626', bg: '#FEE2E2' },
  late: { label: 'Late', short: 'L', color: '#D97706', bg: '#FEF3C7' },
  leave: { label: 'Leave', short: 'LV', color: '#2563EB', bg: '#DBEAFE' },
};
function FacultyAttendance() {
  useStore();
  const { user } = useAuth();
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
  const from = localDate(weekAgo);
  const sessions = rows('sessions').filter((s) => s.faculty_id === user.id && s.status !== 'cancelled' && s.date <= today() && s.date >= from)
    .sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
  const [sid, setSid] = useState(() => (sessions.find((s) => !sessionAttendance(s.id).length) || sessions[0])?.id || null);
  const [marks, setMarks] = useState({});
  const session = sessions.find((s) => s.id === sid);
  const batches = rows('batches');
  const bn = (id) => batches.find((b) => b.id === id)?.name;
  const students = session ? rows('users').filter((u) => u.user_type === 'student' && u.status === 'active' && u.batch_id === session.batch_id).sort((a, b) => String(a.roll_number).localeCompare(String(b.roll_number))) : [];
  const saved = session ? sessionAttendance(session.id) : [];
  const m = (id) => marks[`${sid}:${id}`] || 'present';
  const counts = Object.fromEntries(STATES.map((st) => [st, students.filter((s) => (saved.find((a) => a.student_id === s.id)?.status || m(s.id)) === st).length]));
  const byDay = sessions.reduce((g, s) => { (g[s.date] = g[s.date] || []).push(s); return g; }, {});
  const dayLabel = (d) => (d === today() ? 'Today' : new Date(`${d}T00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }));

  const save = async () => {
    if (!students.length) return;
    const summary = STATES.map((st) => `${counts[st]} ${STATE_STYLE[st].label.toLowerCase()}`).join(' · ');
    if (!await confirm({ title: 'Save attendance?', text: `${summary}. After saving, a change needs an approved correction request.`, ok: 'Save attendance' })) return;
    await run(() => markAttendance(session.id, Object.fromEntries(students.map((s) => [s.id, m(s.id)]))), 'Attendance saved');
  };
  const cellSx = { borderBottom: '1px solid', borderColor: 'divider', px: 1.5, py: 1.1, textAlign: 'left' };

  return (
    <Box>
      <PageHeader icon={<EventAvailableIcon />} title="Attendance" subtitle="Pick a class, then mark each student" />
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2 }}>
            <Typography fontWeight={600} mb={1.5}>1. Pick a class</Typography>
            {!sessions.length && <Typography variant="body2" color="text.secondary">No classes in the last 7 days.</Typography>}
            {Object.entries(byDay).map(([d, list]) => (
              <Box key={d} mb={1.5}>
                <Typography variant="caption" fontWeight={600} color={d === today() ? 'primary' : 'text.secondary'}>{dayLabel(d)}</Typography>
                {list.map((s) => {
                  const c = colorOf(s); const done = sessionAttendance(s.id).length > 0; const on = s.id === sid;
                  return (
                    <Box key={s.id} role="button" tabIndex={0} onClick={() => setSid(s.id)} onKeyDown={(e) => { if (e.key === 'Enter') setSid(s.id); }}
                      sx={{ mt: 0.75, p: 1.25, borderRadius: 2, cursor: 'pointer', bgcolor: c.bg, borderLeft: `4px solid ${c.bar}`, outline: on ? `2px solid ${c.bar}` : 'none', outlineOffset: 1 }}>
                      <Box display="flex" justifyContent="space-between" gap={1} alignItems="flex-start">
                        <Typography variant="body2" fontWeight={600} lineHeight={1.35}>{splitTitle(s.title).subject}</Typography>
                        <Box component="span" sx={{ flexShrink: 0, fontSize: 11, fontWeight: 600, px: 1, py: 0.25, borderRadius: 99, bgcolor: done ? '#DCFCE7' : '#FFFFFF', color: done ? '#15803D' : 'text.secondary', border: done ? 'none' : '1px solid', borderColor: 'divider' }}>{done ? 'Marked' : 'To mark'}</Box>
                      </Box>
                      <Typography variant="caption" color="text.secondary" display="block">{timeRange(s.start, s.end)} · {bn(s.batch_id)}</Typography>
                    </Box>
                  );
                })}
              </Box>
            ))}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 2 }}>
            {!session ? <Typography color="text.secondary">Pick a class on the left.</Typography> : (
              <>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1.5} flexWrap="wrap" mb={1.5}>
                  <Box>
                    <Typography fontWeight={600}>2. {splitTitle(session.title).subject}</Typography>
                    <Typography variant="body2" color="text.secondary">{dayLabel(session.date)} · {timeRange(session.start, session.end)} · {bn(session.batch_id)} · {students.length} students</Typography>
                  </Box>
                  {!saved.length && students.length > 0 && (
                    <Box display="flex" gap={1}>
                      <Button onClick={() => setMarks({ ...marks, ...Object.fromEntries(students.map((s) => [`${sid}:${s.id}`, 'present'])) })}>Mark all present</Button>
                      <Button variant="contained" onClick={save}>Save attendance</Button>
                    </Box>
                  )}
                </Box>
                <Box display="flex" gap={1} flexWrap="wrap" mb={1.5}>
                  {STATES.map((st) => <Box key={st} sx={{ px: 1.25, py: 0.5, borderRadius: 99, bgcolor: STATE_STYLE[st].bg, color: STATE_STYLE[st].color, fontSize: 13, fontWeight: 600 }}>{STATE_STYLE[st].label}: {counts[st]}</Box>)}
                </Box>
                {saved.length > 0 && <Alert severity="success" sx={{ mb: 1.5 }}>Attendance is saved. To change a mark, the student raises a correction request and the College Admin approves it.</Alert>}
                {!students.length ? <Typography color="text.secondary">No active students in this batch.</Typography> : (
                  <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 18px rgba(31,35,55,.08)' }}>
                    <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <Box component="tr" sx={{ bgcolor: 'action.hover', '& th': { ...cellSx, fontSize: 13, fontWeight: 600 } }}>
                          <th style={{ width: 48 }}>#</th><th style={{ width: 150 }}>Roll No.</th><th>Student</th><th style={{ textAlign: 'right' }}>Status</th>
                        </Box>
                      </thead>
                      <tbody>
                        {students.map((s, i) => {
                          const rec = saved.find((a) => a.student_id === s.id);
                          const cur = rec?.status || m(s.id);
                          return (
                            <Box component="tr" key={s.id} sx={{ '& td': cellSx, '&:last-of-type td': { borderBottom: 'none' }, bgcolor: cur === 'absent' ? '#FEF2F2' : 'transparent' }}>
                              <td><Typography variant="body2" color="text.secondary">{i + 1}</Typography></td>
                              <td><Typography variant="body2" fontWeight={600}>{s.roll_number}</Typography></td>
                              <td><Typography variant="body2">{s.full_name}</Typography></td>
                              <Box component="td" sx={{ textAlign: 'right !important' }}>
                                {rec ? (
                                  <Box component="span" sx={{ px: 1.25, py: 0.4, borderRadius: 99, fontSize: 13, fontWeight: 600, bgcolor: STATE_STYLE[rec.status].bg, color: STATE_STYLE[rec.status].color }}>{STATE_STYLE[rec.status].label}{rec.corrected ? ' (corrected)' : ''}</Box>
                                ) : (
                                  <Box display="inline-flex" gap={0.5}>
                                    {STATES.map((st) => {
                                      const on = cur === st; const c = STATE_STYLE[st];
                                      return (
                                        <Box key={st} component="button" type="button" onClick={() => setMarks({ ...marks, [`${sid}:${s.id}`]: st })} aria-pressed={on} title={c.label}
                                          sx={{ all: 'unset', cursor: 'pointer', minWidth: 62, textAlign: 'center', px: 1, py: 0.5, borderRadius: 1.5, fontSize: 13, fontWeight: 600, border: '1px solid', borderColor: on ? c.color : 'divider', bgcolor: on ? c.bg : 'transparent', color: on ? c.color : 'text.secondary', '&:focus-visible': { outline: `2px solid ${c.color}` } }}>
                                          {c.label}
                                        </Box>
                                      );
                                    })}
                                  </Box>
                                )}
                              </Box>
                            </Box>
                          );
                        })}
                      </tbody>
                    </Box>
                  </Box>
                )}
              </>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

/* Staff attendance: faculty get the simple two-step page; admins and HODs keep the tabbed page */
export function AttendanceStaff() {
  const { role } = useAuth();
  return role === 'faculty' ? <FacultyAttendance /> : <AttendanceAdmin />;
}

/* Admin / HOD: mark attendance per session, batch overview, and review correction requests */
function AttendanceAdmin() {
  useStore();
  const { role, user } = useAuth();
  const write = can(role, 'attendance.mark', 'write');
  const approve = role === 'college_admin';
  const [tab, setTab] = useState(write ? 'mark' : 'overview');
  let sessions = rows('sessions').filter((s) => s.date <= today());
  if (role === 'faculty') sessions = sessions.filter((s) => s.faculty_id === user.id);
  sessions.sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
  const [sid, setSid] = useState(sessions[0]?.id || '');
  const session = sessions.find((s) => s.id === Number(sid));
  const students = useMemo(() => (session ? rows('users').filter((u) => u.user_type === 'student' && u.status === 'active' && u.batch_id === session.batch_id) : []), [session]);
  const saved = session ? sessionAttendance(session.id) : [];
  const [marks, setMarks] = useState({});
  const m = (id) => marks[`${sid}:${id}`] || 'present';
  const batches = rows('batches');
  const att = rows('attendance');
  const overview = batches.map((b) => { const list = att.filter((a) => rows('users').find((u) => u.id === a.student_id)?.batch_id === b.id); return { ...b, sessions: new Set(list.map((a) => a.session_id)).size, pct: list.length ? Math.round(list.filter((a) => a.status !== 'absent').length / list.length * 100) : null }; });
  const corrections = rows('corrections');
  const held = rows('sessions').filter((s) => s.date <= today() && s.status !== 'cancelled');
  const tAtt = rows('trainer_attendance');
  const trainerRows = held.map((s) => ({ ...s, rec: tAtt.find((t) => t.session_id === s.id) })).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
  const pctOf = (list) => (list.length ? Math.round(list.filter((a) => a.status !== 'absent').length / list.length * 100) : null);
  const byTrainer = rows('users').filter((u) => u.user_type === 'faculty' && u.status === 'active').map((f) => { const ss = held.filter((s) => s.faculty_id === f.id); const ids = ss.map((s) => s.id);
    return { id: f.id, name: f.full_name, sessions: ss.length, present: tAtt.filter((t) => ids.includes(t.session_id) && ['present', 'late'].includes(t.status)).length, submitted: ss.filter((s) => att.some((a) => a.session_id === s.id)).length, pct: pctOf(att.filter((a) => ids.includes(a.session_id))) }; });
  const byCourse = rows('courses').map((c) => { const ids = held.filter((s) => s.course_id === c.id).map((s) => s.id); const marks = att.filter((a) => ids.includes(a.session_id));
    return { id: c.id, title: c.title, sessions: ids.length, marks: marks.length, pct: pctOf(marks) }; }).filter((r) => r.sessions);

  const save = async () => {
    const counts = STATES.map((s) => `${students.filter((st) => m(st.id) === s).length} ${s}`).join(' · ');
    if (!await confirm({ title: 'Save attendance?', text: `${counts}. After saving, changes need an approved correction.`, ok: 'Save attendance' })) return;
    await run(() => markAttendance(session.id, Object.fromEntries(students.map((s) => [s.id, m(s.id)]))), 'Attendance saved');
  };

  return (
    <Box>
      <PageHeader icon={<EventAvailableIcon />} title="Attendance" subtitle="Present / Absent / Late / Leave, with audited corrections" quote="Attend today, achieve tomorrow." art="books" />
      <Paper sx={{ mb: 2, px: 1 }}><Tabs value={tab} onChange={(e, v) => setTab(v)}>{write && <Tab value="mark" label="Mark attendance" />}<Tab value="overview" label="Batch overview" /><Tab value="trainers" label="Trainer attendance" /><Tab value="by_trainer" label="By trainer" /><Tab value="by_course" label="By course" /><Tab value="corrections" label={`Corrections (${corrections.filter((c) => c.status === 'pending').length})`} /></Tabs></Paper>
      {tab === 'mark' && (
        <Paper sx={{ p: 2.5 }}>
          <Box display="flex" gap={2} alignItems="center" flexWrap="wrap" mb={2}>
            <TextField select size="small" label="Session" value={sid} onChange={(e) => setSid(e.target.value)} sx={{ minWidth: 360 }}>
              {sessions.map((s) => <MenuItem key={s.id} value={s.id}>{s.date} {timeRange(s.start, s.end)} · {s.title} · {batches.find((b) => b.id === s.batch_id)?.name}</MenuItem>)}
            </TextField>
            {!saved.length && students.length > 0 && <><Button onClick={() => setMarks({ ...marks, ...Object.fromEntries(students.map((s) => [`${sid}:${s.id}`, 'present'])) })}>All present</Button><Button variant="contained" onClick={save}>Save attendance</Button></>}
          </Box>
          {saved.length > 0 && <Alert severity="success" sx={{ mb: 2 }}>Saved. To change a mark, the student raises a correction request and the College Admin approves it.</Alert>}
          {students.map((s, i) => {
            const rec = saved.find((a) => a.student_id === s.id);
            return (
              <Box key={s.id} display="flex" alignItems="center" gap={2} py={1} borderBottom="1px solid" borderColor="divider">
                <Typography sx={{ width: 30 }} color="text.secondary">{i + 1}</Typography>
                <Box flexGrow={1}><Typography variant="body2" fontWeight={600}>{s.full_name}</Typography><Typography variant="caption" color="text.secondary">{s.roll_number}</Typography></Box>
                {rec ? <StatusChip status={rec.status} label={`${rec.status}${rec.corrected ? ' (corrected)' : ''}`} /> : (
                  <ToggleButtonGroup size="small" exclusive color="primary" value={m(s.id)} onChange={(e, v) => v && setMarks({ ...marks, [`${sid}:${s.id}`]: v })}>
                    {STATES.map((st) => <ToggleButton key={st} value={st} sx={{ textTransform: 'capitalize', px: 1.5 }}>{st}</ToggleButton>)}
                  </ToggleButtonGroup>
                )}
              </Box>
            );
          })}
          {!students.length && <Typography color="text.secondary">Pick a session.</Typography>}
        </Paper>
      )}
      {tab === 'overview' && <DataTable rows={overview} exportName="attendance_by_batch" columns={[{ key: 'name', label: 'Batch' }, { key: 'department', label: 'Dept' }, { key: 'sessions', label: 'Sessions marked' }, { key: 'pct', label: 'Attendance', value: (b) => b.pct ?? -1, render: (b) => (b.pct == null ? '—' : <Meter value={b.pct} color={b.pct < 75 ? '#EF4444' : '#22B573'} />) }]} />}
      {tab === 'trainers' && (
        <DataTable rows={trainerRows} exportName="trainer_attendance" title="Trainer attendance per session"
          columns={[{ key: 'date', label: 'Date' }, { key: 'time', label: 'Time', value: (s) => timeRange(s.start, s.end) }, { key: 'title', label: 'Session' }, { key: 'trainer', label: 'Trainer', value: (s) => userName(s.faculty_id) },
            { key: 'status', label: 'Status', value: (s) => s.rec?.status || '', render: (s) => (approve ? (
              <TextField select size="small" value={s.rec?.status || ''} onChange={(e) => run(() => markTrainerAttendance(s.id, e.target.value), 'Trainer attendance saved')} sx={{ minWidth: 130 }} SelectProps={{ displayEmpty: true }}>
                <MenuItem value="" disabled>Not marked</MenuItem>{STATES.map((st) => <MenuItem key={st} value={st} sx={{ textTransform: 'capitalize' }}>{st}</MenuItem>)}
              </TextField>) : s.rec ? <StatusChip status={s.rec.status} /> : '—') },
            { key: 'how', label: 'Recorded', value: (s) => (s.rec ? (s.rec.auto ? 'Auto (submitted student attendance)' : `By ${s.rec.marked_by}`) : '—') }]} />
      )}
      {tab === 'by_trainer' && (
        <DataTable rows={byTrainer} exportName="attendance_by_trainer" title="Attendance summary by trainer"
          columns={[{ key: 'name', label: 'Trainer' }, { key: 'sessions', label: 'Sessions held' }, { key: 'present', label: 'Trainer present' }, { key: 'submitted', label: 'Student attendance submitted' },
            { key: 'pct', label: 'Student attendance', value: (r) => r.pct ?? -1, render: (r) => (r.pct == null ? '—' : <Meter value={r.pct} color={r.pct < 75 ? '#EF4444' : '#22B573'} />) }]} />
      )}
      {tab === 'by_course' && (
        <DataTable rows={byCourse} exportName="attendance_by_course" title="Attendance summary by course"
          columns={[{ key: 'title', label: 'Course' }, { key: 'sessions', label: 'Sessions held' }, { key: 'marks', label: 'Student marks' },
            { key: 'pct', label: 'Attendance', value: (r) => r.pct ?? -1, render: (r) => (r.pct == null ? '—' : <Meter value={r.pct} color={r.pct < 75 ? '#EF4444' : '#22B573'} />) }]} />
      )}
      {tab === 'corrections' && (
        <DataTable rows={corrections} exportName="attendance_corrections"
          columns={[{ key: 'requested_at', label: 'Requested' }, { key: 'student', label: 'Student', value: (c) => userName(c.student_id) }, { key: 'session', label: 'Session', value: (c) => { const s = rows('sessions').find((x) => x.id === c.session_id); return s ? `${s.date} · ${s.title}` : '—'; } },
            { key: 'change', label: 'Change', value: (c) => `${c.from} → ${c.to}` }, { key: 'reason', label: 'Reason', wrap: true }, { key: 'status', label: 'Status', render: (c) => <StatusChip status={c.status} /> }, { key: 'decided_by', label: 'Decided by', value: (c) => c.decided_by || '—' }]}
          actions={approve ? (c) => c.status === 'pending' && (
            <Box display="flex" gap={1} justifyContent="flex-end">
              <Button size="small" color="error" onClick={async () => { if (await confirm({ title: 'Reject this correction?', ok: 'Reject', danger: true })) await run(() => decideCorrection(c.id, false), 'Rejected'); }}>Reject</Button>
              <Button size="small" variant="contained" onClick={async () => { if (await confirm({ title: 'Approve this correction?', text: `Attendance changes from ${c.from} to ${c.to}. Recorded in the audit log.`, ok: 'Approve' })) await run(() => decideCorrection(c.id, true), 'Approved'); }}>Approve</Button>
            </Box>) : undefined} />
      )}
    </Box>
  );
}

/* Student: own attendance with calendar, subject-wise %, and correction requests */
export function AttendanceStudent() {
  useStore();
  const { user } = useAuth();
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [req, setReq] = useState(null);
  const list = studentAttendance(user.id).sort((a, b) => b.session.date.localeCompare(a.session.date));
  const pct = list.length ? Math.round(list.filter((a) => a.status !== 'absent').length / list.length * 100) : 0;
  const courses = rows('courses');
  const bySubject = courses.map((c) => { const l = list.filter((a) => a.session.course_id === c.id); return { c, n: l.length, pct: l.length ? Math.round(l.filter((a) => a.status !== 'absent').length / l.length * 100) : null }; }).filter((x) => x.n);
  const pending = new Set(rows('corrections').filter((c) => c.student_id === user.id && c.status === 'pending').map((c) => c.attendance_id));
  const first = (month.getDay() + 6) % 7, daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const byDate = Object.fromEntries(list.map((a) => [a.session.date, a.status === 'absent' ? 'absent' : a.status]));
  const holidays = new Set();

  return (
    <Box>
      <PageHeader icon={<EventAvailableIcon />} title="Attendance" subtitle="Track your attendance and view your attendance history" quote="Attend today, achieve tomorrow." art="books" />
      <StatGrid items={[
        { label: 'Overall attendance', value: `${pct}%`, sub: pct >= 75 ? 'Excellent!' : 'Below the 75% minimum', icon: <EventAvailableIcon /> },
        { label: 'Classes attended', value: `${list.filter((a) => a.status !== 'absent').length} / ${list.length}`, icon: <CheckCircleIcon /> },
        { label: 'Classes missed', value: list.filter((a) => a.status === 'absent').length, icon: <CancelIcon /> },
        { label: 'Late / leave', value: `${list.filter((a) => a.status === 'late').length} / ${list.filter((a) => a.status === 'leave').length}`, icon: <EventBusyIcon /> },
      ]} />
      <Grid container spacing={2} mb={2.5}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Section title="Attendance calendar" action={<Box display="flex" alignItems="center"><IconButton size="small" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeftIcon /></IconButton>
            <Typography variant="body2" fontWeight={600}>{month.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</Typography>
            <IconButton size="small" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRightIcon /></IconButton></Box>}>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 0.5, textAlign: 'center' }}>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <Typography key={d} variant="caption" color="text.secondary" fontWeight={600}>{d}</Typography>)}
              {Array.from({ length: first }, (_, i) => <Box key={`e${i}`} />)}
              {Array.from({ length: daysIn }, (_, i) => {
                const ds = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`, st = byDate[ds];
                const bg = { present: '#6C47FF', late: '#F5A623', leave: '#22B573', absent: '#EF4444' }[st];
                return <Box key={ds} sx={{ py: 0.75, borderRadius: 1.5, fontSize: 13, fontWeight: ds === today() ? 700 : 500, bgcolor: bg || (holidays.has(ds) ? '#ECFDF5' : 'transparent'), color: bg ? '#fff' : 'text.primary', outline: ds === today() ? '2px solid #6C47FF' : 'none', outlineOffset: -2 }}>{i + 1}</Box>;
              })}
            </Box>
            <Box display="flex" gap={2} justifyContent="center" mt={2} flexWrap="wrap">{[['Present', '#6C47FF'], ['Late', '#F5A623'], ['Leave', '#22B573'], ['Absent', '#EF4444']].map(([l, c]) => <Box key={l} display="flex" alignItems="center" gap={0.5}><Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: c }} /><Typography variant="caption">{l}</Typography></Box>)}</Box>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}><Section title="Overall"><Ring value={pct} label={pct >= 75 ? 'Excellent' : 'Needs attention'} color={pct >= 75 ? '#6C47FF' : '#EF4444'} /></Section></Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Section title="Subject-wise attendance">
            {bySubject.map(({ c, pct: p }, i) => <Box key={c.id} mb={1.5}><Typography variant="body2">{c.title}</Typography><Meter value={p} color={['#6C47FF', '#7357E8', '#22B573', '#F5A623'][i % 4]} /></Box>)}
          </Section>
        </Grid>
      </Grid>
      <DataTable title="Attendance history" rows={list} exportName="my_attendance"
        columns={[{ key: 'date', label: 'Date', value: (a) => a.session.date }, { key: 'session', label: 'Session', value: (a) => a.session.title }, { key: 'time', label: 'Time', value: (a) => timeRange(a.session.start, a.session.end) }, { key: 'status', label: 'Status', render: (a) => <StatusChip status={a.status} label={`${a.status}${a.corrected ? ' (corrected)' : ''}`} /> }]}
        actions={(a) => (['absent', 'late'].includes(a.status) && !a.corrected ? (pending.has(a.id) ? <StatusChip status="pending" label="Correction pending" /> : <Button size="small" onClick={() => setReq(a)}>Request correction</Button>) : null)} />
      <FormDialog open={Boolean(req)} title="Request a correction" initial={{ to: 'present' }} onClose={() => setReq(null)} submitLabel="Send request"
        fields={[{ name: 'to', label: `Marked ${req?.status}; should be`, type: 'select', options: ['present', 'late', 'leave'], required: true }, { name: 'reason', label: 'Reason', type: 'textarea', required: true }]}
        onSubmit={async (f) => { if (!await confirm({ title: 'Send correction request?', text: 'The College Admin reviews it. Every change is audited.', ok: 'Send' })) return; await requestCorrection(req.id, f.to, f.reason); notify('Request sent'); setReq(null); }} />
    </Box>
  );
}
