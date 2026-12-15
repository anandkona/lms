import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Grid2 as Grid, Paper, Typography } from '@mui/material';
import GroupsIcon from '@mui/icons-material/Groups';
import SchoolIcon from '@mui/icons-material/School';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import AssessmentIcon from '@mui/icons-material/Assessment';
import QuizIcon from '@mui/icons-material/Quiz';
import CampaignIcon from '@mui/icons-material/Campaign';
import DashboardIcon from '@mui/icons-material/Dashboard';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Meter, PageHeader, Section, StatGrid } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { db, rows, today } from '../../demo/db';
import { TIERS, quotaLeft, readinessOf } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';
import { timeRange } from '../../ui/time';

export default function AdminDashboard({ department }) {
  useStore();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const base = role === 'hod' ? '/hod' : '/admin';
  const college = rows('colleges')[0];
  let students = rows('users').filter((u) => u.user_type === 'student' && u.status === 'active');
  if (department) students = students.filter((s) => s.department === department);
  const faculty = rows('users').filter((u) => ['faculty', 'hod'].includes(u.user_type) && u.status === 'active' && (!department || u.department === department || u.department === 'CRT'));
  const att = rows('attendance').filter((a) => students.some((s) => s.id === a.student_id));
  const attPct = att.length ? Math.round(att.filter((a) => a.status !== 'absent').length / att.length * 100) : 0;
  const byDept = ['CSE', 'ECE', 'IT', 'EEE', 'MECH'].map((d) => ({ d, students: rows('users').filter((u) => u.user_type === 'student' && u.department === d && u.status === 'active').length }));
  const tiers = TIERS.map((t) => ({ t, n: rows('readiness').filter((r) => students.some((s) => s.id === r.student_id) && readinessOf(r).tier === t).length }));
  const upcoming = rows('sessions').filter((s) => s.date >= today()).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 4);
  const exams = rows('assessments').filter((a) => ['scheduled', 'published'].includes(a.status));
  const qs = quotaLeft('student'), qf = quotaLeft('faculty');

  return (
    <Box>
      <PageHeader icon={<DashboardIcon />} title={`Welcome, ${user.full_name.split(' ').slice(0, 2).join(' ')}`} subtitle={department ? `${department} department · monitoring performance and training progress` : college?.name} quote={department ? 'Monitor. Mentor. Move ahead.' : 'Every student placement-ready.'} art="building" />
      <StatGrid items={[
        { label: department ? 'Department students' : 'Total students', value: students.length, trend: department ? undefined : `${qs.left} seats left`, icon: <GroupsIcon /> },
        { label: 'Faculty & trainers', value: faculty.length, trend: department ? undefined : `${qf.left} left`, icon: <SchoolIcon /> },
        { label: 'Courses', value: rows('courses').filter((c) => c.status === 'published').length, sub: `${rows('courses').filter((c) => c.status === 'draft').length} in draft`, icon: <MenuBookIcon /> },
        { label: 'Attendance', value: `${attPct}%`, sub: 'last sessions', icon: <EventAvailableIcon /> },
      ]} />
      {!department && (
        <Paper sx={{ p: 2.5, mb: 2.5, color: '#fff', border: 'none', background: 'linear-gradient(110deg,#1E1538,#6C47FF)', display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1.3fr 1fr 1fr auto' }, alignItems: 'center' }}>
          <Box><Typography variant="overline" sx={{ color: '#FCD34D', fontWeight: 600 }}>Licence quota</Typography><Typography variant="body2" sx={{ opacity: 0.85 }}>Set by Agnes IT Solutions · subscription ends {college?.ends_at}</Typography></Box>
          {[['Students', qs], ['Faculty', qf]].map(([k, q]) => (
            <Box key={k}><Box display="flex" justifyContent="space-between"><Typography variant="body2">{k}</Typography><Typography variant="body2" fontWeight={600}>{q.used} / {q.max}</Typography></Box>
              <Meter value={q.used} max={q.max} color="#FCD34D" label={`${q.left} left`} /></Box>
          ))}
          <Button variant="contained" sx={{ bgcolor: '#fff', color: '#6C47FF', '&:hover': { bgcolor: '#F3F0FF' } }} onClick={() => navigate('/admin/students')}>Manage users</Button>
        </Paper>
      )}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Section title={department ? 'Readiness tiers' : 'Students by department'}>
            <Box height={250}>
              <ResponsiveContainer>
                <BarChart data={department ? tiers : byDept}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF2" /><XAxis dataKey={department ? 't' : 'd'} tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip />
                  <Bar dataKey={department ? 'n' : 'students'} name="Students" fill="#6C47FF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Section title="Quick links">
            <Box display="grid" gridTemplateColumns="1fr 1fr" gap={1.5}>
              {(role === 'hod'
                ? [['Students', <GroupsIcon />, `${base}/students`], ['Reports', <AssessmentIcon />, `${base}/reports`], ['Schedule', <EventAvailableIcon />, `${base}/schedule`], ['Results', <QuizIcon />, `${base}/results`]]
                : [['Add student', <PersonAddIcon />, `${base}/students`], ['Courses', <MenuBookIcon />, `${base}/courses`], ['Assessments', <QuizIcon />, `${base}/assessments`], ['Announce', <CampaignIcon />, `${base}/announcements`]]
              ).map(([l, ic, to]) => (
                <Paper key={l} onClick={() => navigate(to)} sx={{ p: 2, textAlign: 'center', cursor: 'pointer', bgcolor: '#F3F0FF', border: 'none', '&:hover': { bgcolor: '#EDE7FF' }, '& svg': { color: '#6C47FF', fontSize: 28 } }}>{ic}<Typography variant="body2" fontWeight={600} mt={0.5}>{l}</Typography></Paper>
              ))}
            </Box>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Upcoming sessions" action={<Button size="small" onClick={() => navigate(`${base}/schedule`)}>View all →</Button>}>
            {upcoming.map((s) => (
              <Box key={s.id} display="flex" gap={2} alignItems="center" py={1} borderBottom="1px solid" borderColor="divider">
                <Box className="date-tile" sx={{ minWidth: 52, textAlign: 'center', borderRadius: 2, py: 0.5 }}><Typography variant="caption" color="primary" fontWeight={600}>{new Date(s.date).toLocaleDateString('en-GB', { month: 'short' }).toUpperCase()}</Typography><Typography fontWeight={600} lineHeight={1}>{s.date.slice(8)}</Typography></Box>
                <Box><Typography variant="body2" fontWeight={600}>{s.title}</Typography><Typography variant="caption" color="text.secondary">{timeRange(s.start, s.end)} · {s.room} · {db().batches.find((b) => b.id === s.batch_id)?.name}</Typography></Box>
              </Box>
            ))}
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Pending work">
            {[['Attendance corrections waiting', rows('corrections').filter((c) => c.status === 'pending').length, 'attendance'], ['Answers to grade', rows('attempts').filter((t) => t.status === 'needs_grading').length, 'evaluation'],
              ['Results ready to release', rows('assessments').filter((a) => ['completed', 'closed'].includes(a.status) && !a.results_released).length, 'evaluation'], ['Assignments to grade', rows('submissions').filter((x) => x.status === 'submitted').length, 'assignments'],
              ['AI questions to approve', rows('questions').filter((q) => q.status === 'pending').length, 'questions'], ["Today's sessions", rows('sessions').filter((x) => x.date === today() && x.status !== 'cancelled').length, 'schedule']].map(([l, n, to]) => (
              <Box key={l} display="flex" justifyContent="space-between" alignItems="center" py={0.9} borderBottom="1px solid" borderColor="divider">
                <Typography variant="body2">{l}</Typography><Button size="small" variant={n ? 'contained' : 'text'} onClick={() => navigate(`${base}/${to}`)}>{n}</Button></Box>))}
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Recent activity">
            {rows('audit').slice(0, 5).map((a) => (
              <Box key={a.id} display="flex" justifyContent="space-between" gap={2} py={1} borderBottom="1px solid" borderColor="divider">
                <Typography variant="body2"><b>{a.actor}</b> · {a.action.replace(/[._]/g, ' ')}</Typography><Typography variant="caption" color="text.secondary" noWrap>{a.at.slice(5)}</Typography>
              </Box>
            ))}
            <Typography variant="caption" color="text.secondary" display="block" mt={1}>{exams.length} assessments scheduled or open</Typography>
          </Section>
        </Grid>
      </Grid>
    </Box>
  );
}
