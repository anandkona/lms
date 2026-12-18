import React, { useMemo, useState } from 'react';
import { Alert, Box, Button, Grid2 as Grid, MenuItem, Paper, TextField, Typography } from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import PrintIcon from '@mui/icons-material/Print';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import GroupsIcon from '@mui/icons-material/Groups';
import ApartmentIcon from '@mui/icons-material/Apartment';
import QuizIcon from '@mui/icons-material/Quiz';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader, Section, StatGrid } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import { downloadPdf } from '../../ui/exportPdf';
import useStore from '../../ui/useStore';
import { run } from '../../ui/feedback';
import { db, rows } from '../../demo/db';
import { collegeUsage, facultyActivity, readinessOf, studentAttendance, subscriptionState, userName } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';

/* Module 18: filterable reports with Excel (CSV) and PDF (print) export */
export function Reports() {
  useStore();
  const { role, user } = useAuth();
  const [type, setType] = useState(role === 'super_admin' ? 'colleges' : 'students');
  const [dept, setDept] = useState('');
  const [batch, setBatch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const inRange = (d) => (!from || String(d).slice(0, 10) >= from) && (!to || String(d).slice(0, 10) <= to);
  const pct = (t) => Math.round((t.score / t.max_score) * 100);

  const report = useMemo(() => {
    if (role === 'super_admin') {
      const list = db().colleges.filter((c) => !c.deleted_at && inRange(c.created_at)).map((c) => ({ id: c.id, name: c.name, location: c.location, ...collegeUsage(c), state: subscriptionState(c), onboarded: String(c.created_at || '').slice(0, 10), expires: c.ends_at }));
      return { rows: list, chart: list.map((c) => ({ x: c.name.split(' ')[0], v: c.students })), chartLabel: 'Students per college',
        columns: [{ key: 'name', label: 'College' }, { key: 'location', label: 'Location' }, { key: 'students', label: 'Students' }, { key: 'faculty', label: 'Faculty' }, { key: 'state', label: 'Status' }, { key: 'onboarded', label: 'Onboarded' }, { key: 'expires', label: 'Valid until' }] };
    }
    let students = rows('users').filter((u) => u.user_type === 'student' && u.status === 'active');
    if (role === 'hod') students = students.filter((s) => s.department === user.department);
    if (role === 'faculty') { const b = new Set(rows('sessions').filter((s) => s.faculty_id === user.id).map((s) => s.batch_id)); students = students.filter((s) => b.has(s.batch_id)); }
    if (dept) students = students.filter((s) => s.department === dept);
    if (batch) students = students.filter((s) => s.batch_id === Number(batch));
    const bn = (id) => rows('batches').find((b) => b.id === id)?.name;
    if (type === 'students') {
      const list = students.map((s) => { const att = studentAttendance(s.id); const res = rows('attempts').filter((t) => t.student_id === s.id && t.status === 'graded' && inRange(t.submitted_at)); const rd = readinessOf(rows('readiness').find((r) => r.student_id === s.id));
        return { id: s.id, name: s.full_name, roll: s.roll_number, dept: s.department, batch: bn(s.batch_id), cgpa: s.cgpa, backlogs: s.backlogs, attendance: att.length ? Math.round(att.filter((a) => a.status !== 'absent').length / att.length * 100) : null, avg: res.length ? Math.round(res.reduce((x, t) => x + pct(t), 0) / res.length) : null, tier: rd.tier }; });
      return { rows: list, chart: list.map((s) => ({ x: s.name.split(' ').pop(), v: s.avg ?? 0 })), chartLabel: 'Average score %',
        columns: [{ key: 'name', label: 'Student' }, { key: 'roll', label: 'Roll no.' }, { key: 'dept', label: 'Dept' }, { key: 'batch', label: 'Batch' }, { key: 'cgpa', label: 'CGPA' }, { key: 'backlogs', label: 'Backlogs' }, { key: 'attendance', label: 'Attendance %', nowrap: true }, { key: 'avg', label: 'Avg score %', nowrap: true }, { key: 'tier', label: 'Readiness' }] };
    }
    if (type === 'faculty') {
      const list = rows('users').filter((u) => u.user_type === 'faculty' && u.status === 'active' && (!dept || u.department === dept)).map((u) => ({ id: u.id, name: u.full_name, dept: u.department, ...facultyActivity(u.id) }));
      return { rows: list, chart: list.map((f) => ({ x: f.name.split(' ').pop(), v: f.hours })), chartLabel: 'Training hours delivered',
        columns: [{ key: 'name', label: 'Faculty' }, { key: 'dept', label: 'Dept' }, { key: 'courses', label: 'Courses' }, { key: 'sessions', label: 'Sessions' }, { key: 'completed', label: 'Completed' }, { key: 'hours', label: 'Hours' }, { key: 'attendance', label: 'Attendance submitted' }, { key: 'toMark', label: 'Attendance pending' }, { key: 'assessments', label: 'Assessments' }, { key: 'pendingEval', label: 'Evaluations pending' }] };
    }
    if (type === 'assessments') {
      const list = rows('assessments').map((a) => { const l = rows('attempts').filter((t) => t.assessment_id === a.id && t.status === 'graded' && inRange(t.submitted_at) && students.some((s) => s.id === t.student_id)); const pass = (rows('college_settings')[0] || {}).pass_percentage ?? 40;
        return { id: a.id, title: a.title, status: a.status, attempts: l.length, avg: l.length ? Math.round(l.reduce((x, t) => x + pct(t), 0) / l.length) : null, pass_rate: l.length ? Math.round(l.filter((t) => pct(t) >= pass).length / l.length * 100) : null, released: a.results_released ? 'Yes' : 'No' }; }).filter((a) => a.attempts);
      return { rows: list, chart: list.map((a) => ({ x: a.title.slice(0, 14), v: a.avg ?? 0 })), chartLabel: 'Average %',
        columns: [{ key: 'title', label: 'Assessment' }, { key: 'status', label: 'Stage' }, { key: 'attempts', label: 'Attempts' }, { key: 'avg', label: 'Average %' }, { key: 'pass_rate', label: 'Pass rate %' }, { key: 'released', label: 'Released' }] };
    }
    const list = rows('batches').filter((b) => !dept || b.department === dept).map((b) => { const ids = students.filter((s) => s.batch_id === b.id).map((s) => s.id); const att = rows('attendance').filter((a) => ids.includes(a.student_id) && inRange(a.marked_at));
      return { id: b.id, batch: b.name, students: ids.length, records: att.length, pct: att.length ? Math.round(att.filter((a) => a.status !== 'absent').length / att.length * 100) : null, absent: att.filter((a) => a.status === 'absent').length }; });
    return { rows: list, chart: list.map((b) => ({ x: b.batch, v: b.pct ?? 0 })), chartLabel: 'Attendance %', columns: [{ key: 'batch', label: 'Batch' }, { key: 'students', label: 'Students' }, { key: 'records', label: 'Records' }, { key: 'pct', label: 'Attendance %' }, { key: 'absent', label: 'Absences' }] };
  }, [role, user, type, dept, batch, from, to, db().audit.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const totals = role === 'super_admin'
    ? [{ label: 'Total students', value: report.rows.reduce((s, c) => s + c.students, 0).toLocaleString('en-IN'), icon: <GroupsIcon /> }, { label: 'Total colleges', value: report.rows.length, icon: <ApartmentIcon /> }, { label: 'Exams conducted', value: db().assessments.length, icon: <QuizIcon /> }, { label: 'Certificates issued', value: db().certificates.length, icon: <EmojiEventsIcon /> }]
    : [{ label: 'Students in report', value: type === 'students' ? report.rows.length : '—', icon: <GroupsIcon /> }, { label: 'Assessments', value: rows('assessments').length, icon: <QuizIcon /> }, { label: 'Certificates', value: rows('certificates').length, icon: <EmojiEventsIcon /> }, { label: 'Rows', value: report.rows.length, icon: <AssessmentIcon /> }];

  return (
    <Box>
      <PageHeader icon={<AssessmentIcon />} title={role === 'super_admin' ? 'Global Analytics' : 'Reports & Analytics'} subtitle="Filter, preview and export to Excel or PDF" quote="Insights for better decisions." art="chart"
        actions={<Button variant="outlined" startIcon={<PrintIcon />} onClick={() => run(() => downloadPdf({ name: `report_${role === 'super_admin' ? 'colleges' : type}`, title: role === 'super_admin' ? 'Global Analytics' : `${{ students: 'Student performance', faculty: 'Faculty activity', assessments: 'Assessment results' }[type] || 'Attendance'} report`, org: (db().colleges || []).find((c) => c.id === user.college_id)?.name || 'Agnes CRT & LMS', header: report.columns.map((c) => c.label), data: report.rows.map((r) => report.columns.map((c) => (c.value ? c.value(r) : r[c.key]))) }), 'PDF downloaded')}>Export PDF</Button>} />
      <StatGrid items={totals} />
      {role === 'super_admin' && (
        <Paper sx={{ p: 2, mb: 2.5, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">Colleges onboarded between</Typography>
          <TextField size="small" type="date" label="From" value={from} onChange={(e) => setFrom(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField size="small" type="date" label="To" error={Boolean(from && to && from > to)} helperText={from && to && from > to ? '"To" must be on or after "From"' : undefined} value={to} onChange={(e) => setTo(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        </Paper>
      )}
      {role !== 'super_admin' && (
        <Paper sx={{ p: 2, mb: 2.5, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField select size="small" label="Report" value={type} onChange={(e) => setType(e.target.value)} sx={{ minWidth: 200 }}><MenuItem value="students">Student performance</MenuItem><MenuItem value="assessments">Assessment results</MenuItem><MenuItem value="attendance">Attendance by batch</MenuItem>{role !== 'faculty' && <MenuItem value="faculty">Faculty activity</MenuItem>}</TextField>
          <TextField size="small" type="date" label="From" value={from} onChange={(e) => setFrom(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField size="small" type="date" label="To" error={Boolean(from && to && from > to)} helperText={from && to && from > to ? '"To" must be on or after "From"' : undefined} value={to} onChange={(e) => setTo(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
          {role !== 'hod' && <TextField select size="small" label="Department" value={dept} onChange={(e) => setDept(e.target.value)} sx={{ minWidth: 160 }}><MenuItem value="">All</MenuItem>{rows('departments').map((d) => <MenuItem key={d.code} value={d.code}>{d.code}</MenuItem>)}</TextField>}
          <TextField select size="small" label="Batch" value={batch} onChange={(e) => setBatch(e.target.value)} sx={{ minWidth: 160 }}><MenuItem value="">All</MenuItem>{rows('batches').map((b) => <MenuItem key={b.id} value={b.id}>{b.name}</MenuItem>)}</TextField>
        </Paper>
      )}
      <Section title={report.chartLabel} sx={{ mb: 2.5 }}><Box height={260}><ResponsiveContainer><BarChart data={report.chart}><CartesianGrid strokeDasharray="3 3" stroke="#E5EAF2" /><XAxis dataKey="x" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="v" name={report.chartLabel} fill="#4F46E5" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></Box></Section>
      <DataTable rows={report.rows} columns={report.columns} exportName={`report_${type}`} />
    </Box>
  );
}

/* Module 19: AI Assistant (chat UI in its own file) */
export { default as AiAssistant } from './AiAssistant';
