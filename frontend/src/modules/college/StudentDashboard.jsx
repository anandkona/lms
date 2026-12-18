import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Chip, Grid2 as Grid, LinearProgress, Paper, Typography } from '@mui/material';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import EventIcon from '@mui/icons-material/Event';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import GroupsIcon from '@mui/icons-material/Groups';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { courseColor, CourseBanner, Empty, PageHeader, Ring, Section, StatGrid, StatusChip, ShowMore, greet } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { find, rows, today } from '../../demo/db';
import { notify } from '../../ui/feedback';
import { assessmentsForStudent, collegeFeatures, courseProgress, coursesForStudent, gradeFor, myAttempts, myNotifications, readinessOf, resultsForStudent, studentAttendance } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';
import { time12, timeRange } from '../../ui/time';

/* Student dashboard: every number comes from the database (spec section 6). */
export default function StudentDashboard() {
  useStore();
  const navigate = useNavigate();
  const { user } = useAuth();
  const courses = coursesForStudent(user).map((c) => ({ ...c, p: courseProgress(c.id, user.id) }));
  const now = new Date();
  const exams = assessmentsForStudent(user).filter((a) => ['published', 'in_progress'].includes(a.status) && new Date(a.end_at.replace(' ', 'T')) >= now && myAttempts(a.id, user.id).filter((t) => t.status !== 'in_progress').length < a.attempts_allowed)
    .sort((a, b) => a.start_at.localeCompare(b.start_at));
  const results = resultsForStudent(user.id).filter((t) => t.score != null).sort((a, b) => a.submitted_at.localeCompare(b.submitted_at));
  const pct = (t) => Math.round((t.score / t.max_score) * 100);
  const avg = results.length ? Math.round(results.reduce((s, t) => s + pct(t), 0) / results.length) : null;
  const att = studentAttendance(user.id), attPct = att.length ? Math.round(att.filter((a) => a.status !== 'absent').length / att.length * 100) : null;
  const trend = results.map((t) => {
    const all = rows('attempts').filter((x) => x.assessment_id === t.assessment_id && x.status === 'graded');
    return { name: t.assessment.title.slice(0, 16), you: pct(t), cls: Math.round(all.reduce((s, x) => s + x.score / x.max_score, 0) / all.length * 100) };
  });
  const sessions = rows('sessions').filter((s) => s.batch_id === user.batch_id && s.date === today()).sort((a, b) => a.start.localeCompare(b.start));
  const pending = rows('assignments').filter((a) => a.status === 'published' && a.batch_ids.includes(user.batch_id) && !rows('submissions').some((s) => s.assignment_id === a.id && s.student_id === user.id));
  const rd = readinessOf(rows('readiness').find((r) => r.student_id === user.id));

  /* the Courses pages exist only while the Super Admin has the LMS feature switched on for this college */
  const lmsOn = collegeFeatures(find('colleges', user.college_id)).lms !== false;
  const openCourse = (to) => (lmsOn ? navigate(to) : notify('Courses are switched off for your college', 'info', 'Ask your College Admin to switch on the LMS feature, then this opens your course.'));
  return (
    <Box>
      <PageHeader greeting title={`${greet(now)}, ${user.full_name.split(' ').pop()}!`} />
      <StatGrid fancy items={[
        { label: 'Enrolled courses', value: courses.length, sub: `${courses.filter((c) => c.p === 100).length} completed`, icon: <MenuBookIcon /> },
        { label: 'Upcoming exams', value: exams.length, sub: `${pending.length} assignment(s) pending`, icon: <EventIcon /> },
        { label: 'Average score', value: avg == null ? '—' : `${avg}%`, sub: avg == null ? 'no released results yet' : `grade ${gradeFor(avg)}`, icon: <EmojiEventsIcon /> },
        { label: 'Attendance', value: attPct == null ? '—' : `${attPct}%`, sub: `${att.length} sessions`, icon: <GroupsIcon /> },
      ]} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Section title="Continue learning" action={<Button size="small" onClick={() => openCourse('/courses')}>View all →</Button>}>
            {courses.length ? <Grid container spacing={2}>{courses.filter((c) => c.p < 100).slice(0, 3).map((c) => (
              <Grid key={c.id} size={{ xs: 12, sm: 4 }}>
                <Paper variant="outlined" className="lift-card" sx={{ overflow: 'hidden', transition: 'transform .25s, box-shadow .25s', '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 14px 30px rgba(30,27,75,.12)' } }}><CourseBanner course={c} height={84} />
                  <Box p={1.5}><Typography variant="body2" fontWeight={600} noWrap>{c.title}</Typography><Typography variant="caption" color="text.secondary">Progress: {c.p}%</Typography>
                    <LinearProgress variant="determinate" value={c.p} sx={{ my: 1, height: 6, borderRadius: 3, bgcolor: `${courseColor(c)}26`, '& .MuiLinearProgress-bar': { bgcolor: courseColor(c) } }} />
                    <Button fullWidth size="small" variant="contained" startIcon={<PlayArrowIcon />} onClick={() => openCourse(`/courses/${c.id}`)} sx={{ color: '#fff', bgcolor: `color-mix(in srgb, ${courseColor(c)} 70%, #000)`, '&:hover': { bgcolor: `color-mix(in srgb, ${courseColor(c)} 60%, #000)`, filter: 'brightness(.92)', boxShadow: `0 8px 18px ${courseColor(c)}55` } }}>Continue</Button></Box></Paper>
              </Grid>))}</Grid> : <Empty text="No courses assigned to your batch yet." />}
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Section title="Upcoming exams" action={<Button size="small" onClick={() => navigate('/exams')}>View all →</Button>}>
            {exams.length ? exams.slice(0, 3).map((a, i) => (
              <Box key={a.id} display="flex" alignItems="center" gap={1.5} py={1} borderBottom="1px solid" borderColor="divider">
                <Box className="date-tile" sx={{ minWidth: 50, textAlign: 'center', borderRadius: 2, py: 0.5 }}><Typography variant="caption" color="primary" fontWeight={600}>{new Date(a.start_at.slice(0, 10)).toLocaleDateString('en-GB', { month: 'short' }).toUpperCase()}</Typography><Typography fontWeight={600} lineHeight={1}>{a.start_at.slice(8, 10)}</Typography></Box>
                <Box flexGrow={1}><Typography variant="body2" fontWeight={600}>{a.title}</Typography><Typography variant="caption" color="text.secondary">{time12(a.start_at.slice(11))} · {a.duration} min</Typography></Box>
                <Button size="small" variant={i === 0 ? 'contained' : 'outlined'} onClick={() => navigate('/exams')}>{i === 0 ? 'Start exam' : 'Details'}</Button>
              </Box>)) : <Empty text="No upcoming exams." art="laptop" />}
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Section title="Performance overview">
            {trend.length ? <Box height={230}><ResponsiveContainer><LineChart data={trend}><CartesianGrid strokeDasharray="3 3" stroke="#E5EAF2" /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 11 }} /><Tooltip /><Legend />
              <Line type="monotone" dataKey="you" name="Your score" stroke="#4F46E5" strokeWidth={3} /><Line type="monotone" dataKey="cls" name="Class average" stroke="#94A3B8" strokeDasharray="5 5" /></LineChart></ResponsiveContainer></Box>
              : <Empty text="Scores appear after your results are released." art="chart" />}
          </Section>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Section title="Placement readiness"><Ring value={rd.score} label={rd.tier} size={130} /><Button fullWidth sx={{ mt: 1.5 }} onClick={() => navigate('/readiness')}>View details</Button></Section>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <Section title="Today's schedule" action={<Button size="small" onClick={() => navigate('/timetable')}>Calendar →</Button>}>
            {sessions.length ? sessions.map((s) => <Box key={s.id} py={0.8}><Typography variant="caption" color="text.secondary">{timeRange(s.start, s.end)}</Typography><Typography variant="body2" fontWeight={500}>{s.title} · {s.room}</Typography></Box>) : <Typography variant="body2" color="text.secondary">No classes today.</Typography>}
          </Section>
        </Grid>
        <ShowMore>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Section title="Notifications" action={<Button size="small" onClick={() => navigate('/notifications')}>View all →</Button>}>
            {myNotifications().slice(0, 4).map((n) => <Box key={n.id} display="flex" justifyContent="space-between" gap={2} py={0.8} borderBottom="1px solid" borderColor="divider"><Typography variant="body2">{n.title}</Typography><Typography variant="caption" color="text.secondary" noWrap>{n.created_at.slice(5)}</Typography></Box>)}
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Section title="Recent results" action={<Button size="small" onClick={() => navigate('/results')}>View all →</Button>}>
            {results.length ? results.slice(-4).reverse().map((t) => (
              <Box key={t.id} display="flex" alignItems="center" gap={2} py={0.8} borderBottom="1px solid" borderColor="divider">
                <Typography variant="body2" flexGrow={1}>{t.assessment.title}</Typography><Typography variant="body2">{t.score}/{t.max_score}</Typography><Chip size="small" color="primary" variant="outlined" label={gradeFor(pct(t))} />
              </Box>)) : <Empty text="No released results yet." art="trophy" />}
          </Section>
        </Grid>
        </ShowMore>
      </Grid>
    </Box>
  );
}
