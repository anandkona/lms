import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Grid2 as Grid, LinearProgress, Paper, Typography } from '@mui/material';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import EventIcon from '@mui/icons-material/Event';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import AssignmentIcon from '@mui/icons-material/Assignment';
import AddIcon from '@mui/icons-material/Add';
import UploadIcon from '@mui/icons-material/Upload';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import { CourseBanner, PageHeader, Section, StatGrid, greet } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { rows, today } from '../../demo/db';
import { allLessons, coursesForFaculty } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';
import { timeRange } from '../../ui/time';

export default function FacultyDashboard() {
  useStore();
  const navigate = useNavigate();
  const { user } = useAuth();
  const courses = coursesForFaculty(user.id);
  const mine = rows('sessions').filter((s) => s.faculty_id === user.id);
  const upcoming = mine.filter((s) => s.date >= today()).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 4);
  const asIds = new Set(rows('assessments').filter((a) => a.created_by === user.id || courses.some((c) => c.id === a.course_id)).map((a) => a.id));
  const pendingEval = rows('attempts').filter((t) => asIds.has(t.assessment_id) && t.status === 'needs_grading').length;
  const toGrade = rows('submissions').filter((s) => s.status === 'submitted' && rows('assignments').some((a) => a.id === s.assignment_id && courses.some((c) => c.id === a.course_id))).length;
  return (
    <Box>
      <PageHeader greeting title={`${greet()}, ${user.full_name.replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/, '').split(' ')[0]}!`}
        actions={<>
          <Button variant="outlined" startIcon={<EventAvailableIcon />} onClick={() => navigate('/faculty/attendance')}>Mark attendance</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/faculty/assessments/new')} sx={{ boxShadow: '0 8px 18px rgba(79,70,229,.3)' }}>Create test</Button>
        </>} />
      <StatGrid fancy items={[
        { label: 'My courses', value: courses.length, icon: <MenuBookIcon /> }, { label: "Today's sessions", value: mine.filter((s) => s.date === today()).length, icon: <EventIcon /> },
        { label: 'Pending evaluation', value: pendingEval, icon: <FactCheckIcon /> }, { label: 'Assignments to grade', value: toGrade, icon: <AssignmentIcon /> },
      ]} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Section title="My courses" action={<Button size="small" onClick={() => navigate('/faculty/courses')}>View all →</Button>}>
            <Grid container spacing={2}>
              {courses.map((c) => (
                <Grid key={c.id} size={{ xs: 12, sm: 6 }}>
                  <Paper variant="outlined" sx={{ overflow: 'hidden', cursor: 'pointer' }} onClick={() => navigate(`/faculty/courses/${c.id}`)}>
                    <CourseBanner course={c} height={90} />
                    <Box p={1.5}><Typography fontWeight={600}>{c.title}</Typography><Typography variant="caption" color="text.secondary">{allLessons(c).length} lessons · v{c.version}</Typography>
                      <LinearProgress variant="determinate" value={c.status === 'published' ? 100 : 40} sx={{ mt: 1, height: 6, borderRadius: 3 }} /></Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Box display="grid" gap={2.5}>
            <Section title="Upcoming sessions">
              {upcoming.map((s) => <Box key={s.id} py={1} borderBottom="1px solid" borderColor="divider"><Typography variant="body2" fontWeight={600}>{s.title}</Typography><Typography variant="caption" color="text.secondary">{s.date} · {timeRange(s.start, s.end)} · {s.room}</Typography></Box>)}
            </Section>
            <Section title="Quick actions">
              <Box display="grid" gridTemplateColumns="1fr 1fr" gap={1.5}>
                {[['Create test', <AddIcon />, '/faculty/assessments/new'], ['Add material', <UploadIcon />, '/faculty/courses'], ['Mark attendance', <EventAvailableIcon />, '/faculty/attendance'], ['Evaluate', <FactCheckIcon />, '/faculty/evaluation']].map(([l, ic, to]) => (
                  <Paper key={l} onClick={() => navigate(to)} sx={{ p: 2, textAlign: 'center', cursor: 'pointer', bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(79,70,229,.14)' : 'rgba(99,102,241,.12)'), border: 'none', '&:hover': { bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(79,70,229,.22)' : 'rgba(99,102,241,.2)') }, '& svg': { color: '#4F46E5', fontSize: 28 } }}>{ic}<Typography variant="body2" fontWeight={600} mt={0.5}>{l}</Typography></Paper>
                ))}
              </Box>
            </Section>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
}
