import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Grid2 as Grid, Typography } from '@mui/material';
import GroupsIcon from '@mui/icons-material/Groups';
import SchoolIcon from '@mui/icons-material/School';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import AddIcon from '@mui/icons-material/Add';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader, Ring, Section, StatGrid, ShowMore, greet } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { db, rows, today } from '../../demo/db';
import { TIERS, readinessOf } from '../../demo/lms';
import SubscriptionCard from './SubscriptionCard';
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
  /* Placement readiness of these students */
  const rdRows = rows('readiness').filter((r) => students.some((s) => s.id === r.student_id)).map((r) => readinessOf(r).tier);
  const readyN = rdRows.filter((t) => t === 'Placement Ready' || t === 'Advanced').length;
  const readyPct = rdRows.length ? Math.round(readyN / rdRows.length * 100) : 0;
  const BAND = [['Ready', ['Placement Ready', 'Advanced'], '#4F46E5'], ['Almost', ['Developing'], '#B45309'], ['Needs training', ['Beginner', 'In Training'], '#DC2626']];
  const first = user.full_name.replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/, '').split(' ')[0];

  return (
    <Box>
      <PageHeader greeting title={`${greet()}, ${first}!`}
        actions={<>
          <Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={() => navigate(`${base}/reports`)}>Export report</Button>
          {role === 'hod'
            ? <Button variant="contained" startIcon={<EventAvailableIcon />} onClick={() => navigate(`${base}/schedule`)}>View schedule</Button>
            : <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate(`${base}/assessments/new`)} sx={{ boxShadow: '0 8px 18px rgba(79,70,229,.3)' }}>Schedule exam</Button>}
        </>} />
      <SubscriptionCard />
      <StatGrid fancy items={[
        { label: department ? 'Department students' : 'Total students', value: students.length, icon: <GroupsIcon /> },
        { label: 'Faculty & trainers', value: faculty.length, icon: <SchoolIcon /> },
        { label: 'Courses', value: rows('courses').filter((c) => c.status === 'published').length, sub: `${rows('courses').filter((c) => c.status === 'draft').length} in draft`, icon: <MenuBookIcon /> },
        { label: 'Attendance', value: `${attPct}%`, sub: 'last class days', icon: <EventAvailableIcon /> },
      ]} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Section title={department ? 'Readiness tiers' : 'Students by department'}>
            <Box height={250}>
              <ResponsiveContainer>
                <BarChart data={department ? tiers : byDept}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E7F1" /><XAxis dataKey={department ? 't' : 'd'} tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} tick={{ fontSize: 12 }} /><Tooltip />
                  <Bar dataKey={department ? 'n' : 'students'} name="Students" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Section title="Placement readiness" action={<Button size="small" onClick={() => navigate(`${base}/readiness`)}>Details →</Button>}>
            <Typography variant="body2" color="text.secondary" mt={-1.5} mb={2}>Students by readiness band</Typography>
            <Box display="flex" alignItems="center" gap={2.5} flexWrap="wrap" justifyContent="center">
              <Ring value={readyPct} size={132} label="job ready" />
              <Box display="flex" flexDirection="column" gap={1.5} flex="1 1 140px" minWidth={140}>
                {BAND.map(([l, ts, c]) => (
                  <Box key={l} display="flex" alignItems="center" justifyContent="space-between" gap={1}>
                    <Box display="flex" alignItems="center" gap={1}><Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: c, flexShrink: 0 }} /><Typography variant="body2">{l}</Typography></Box>
                    <Typography variant="body2" fontWeight={700}>{rdRows.filter((t) => ts.includes(t)).length}</Typography>
                  </Box>
                ))}
              </Box>
            </Box>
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
        <ShowMore>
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
          <Section title="Recent activity">
            {rows('audit').slice(0, 5).map((a) => (
              <Box key={a.id} display="flex" justifyContent="space-between" gap={2} py={1} borderBottom="1px solid" borderColor="divider">
                <Typography variant="body2"><b>{a.actor}</b> · {a.action.replace(/[._]/g, ' ')}</Typography><Typography variant="caption" color="text.secondary" noWrap>{a.at.slice(5)}</Typography>
              </Box>
            ))}
            <Typography variant="caption" color="text.secondary" display="block" mt={1}>{exams.length} assessments scheduled or open</Typography>
          </Section>
        </Grid>
        </ShowMore>
      </Grid>
    </Box>
  );
}
