import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Chip, Collapse, Divider, Grid2 as Grid, IconButton, LinearProgress, List, ListItemButton, ListItemIcon, ListItemText, Paper, Radio, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ScheduleIcon from '@mui/icons-material/Schedule';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import ListAltIcon from '@mui/icons-material/ListAlt';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { COLORS } from '../../theme/theme';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import CalculateIcon from '@mui/icons-material/Calculate';
import PsychologyIcon from '@mui/icons-material/Psychology';
import SpellcheckIcon from '@mui/icons-material/Spellcheck';
import CodeIcon from '@mui/icons-material/Code';
import ComputerIcon from '@mui/icons-material/Computer';
import GroupsIcon from '@mui/icons-material/Groups';
import DescriptionIcon from '@mui/icons-material/Description';
import WorkIcon from '@mui/icons-material/Work';
import EditIcon from '@mui/icons-material/Edit';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import TipsAndUpdatesIcon from '@mui/icons-material/TipsAndUpdates';
import { PageHeader, Ring, Section, StatGrid, StatusChip } from '../../ui/kit';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify } from '../../ui/feedback';
import { rows, today } from '../../demo/db';
import { courseProgress, readinessOf, save } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';
import { can } from '../../demo/rbac';
import { timeRange } from '../../ui/time';

const ICON_FALLBACK = <WorkIcon />;
const ICON = { Aptitude: <CalculateIcon />, Reasoning: <PsychologyIcon />, 'Verbal Ability': <SpellcheckIcon />, Programming: <CodeIcon />, 'Core CS': <ComputerIcon />, 'Soft Skills': <GroupsIcon />, 'Resume Preparation': <DescriptionIcon />, 'Interview Preparation': <WorkIcon /> };
const SUBJECTS = { Aptitude: ['Aptitude'], Reasoning: ['Reasoning'], 'Verbal Ability': ['Verbal'], Programming: ['C', 'C++', 'Java', 'Python', 'DSA'], 'Core CS': ['DBMS'] };

/* Staff: CRT tracks assigned to batches. Every card has the same layout: icon, name and duration on top, a short
   description, then labelled rows (course, batches, topics, completion rule) and the topic plan on demand. */
function InfoRow({ icon, label, children }) {
  return (
    <Box display="flex" alignItems="flex-start" gap={1.25} py={0.75}>
      <Box sx={{ color: 'text.secondary', display: 'grid', placeItems: 'center', mt: '1px', '& svg': { fontSize: 18 } }}>{icon}</Box>
      <Typography variant="body2" color="text.secondary" sx={{ width: 84, flexShrink: 0 }}>{label}</Typography>
      <Box flexGrow={1} minWidth={0} sx={{ fontSize: 14 }}>{children}</Box>
    </Box>
  );
}

function TrackCard({ t, courses, batches, write, onEdit }) {
  const [open, setOpen] = useState(false);
  const topics = (t.topic_plan || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const course = courses.find((c) => c.id === t.course_id);
  const names = t.batch_ids.map((b) => batches.find((x) => x.id === b)?.name).filter(Boolean);
  const notSet = <Typography component="span" variant="body2" color="text.disabled">Not set</Typography>;
  return (
    <Paper sx={{ p: 0, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', transition: 'box-shadow .2s, transform .2s', '&:hover': { boxShadow: '0 14px 32px rgba(30,21,56,.10)', transform: 'translateY(-2px)' } }}>
      <Box sx={{ height: 4, bgcolor: 'primary.main' }} />
      <Box sx={{ p: 2.25, pb: 1.5, display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
        <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: '#F3F0FF', color: 'primary.main', display: 'grid', placeItems: 'center', flexShrink: 0 }}>{ICON[t.name] || ICON_FALLBACK}</Box>
        <Box flexGrow={1} minWidth={0}>
          <Typography fontWeight={600} fontSize={16} lineHeight={1.3}>{t.name}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{t.description}</Typography>
        </Box>
        {write && <Tooltip title="Edit track"><IconButton size="small" onClick={() => onEdit(t)} sx={{ mt: -0.5, mr: -0.5 }}><EditIcon fontSize="small" /></IconButton></Tooltip>}
      </Box>
      <Box sx={{ px: 2.25, pb: 1 }}>
        <Chip size="small" icon={<ScheduleIcon />} label={t.duration_weeks ? `${t.duration_weeks} weeks` : 'Duration not set'}
          sx={{ bgcolor: t.duration_weeks ? COLORS.goldSoft : 'action.hover', color: t.duration_weeks ? '#B45309' : 'text.secondary', fontWeight: 500, '& svg': { color: 'inherit' } }} />
      </Box>
      <Divider />
      <Box sx={{ px: 2.25, py: 1, flexGrow: 1 }}>
        <InfoRow icon={<MenuBookOutlinedIcon />} label="Course">{course ? <Typography variant="body2" fontWeight={500} noWrap title={course.title}>{course.title}</Typography> : notSet}</InfoRow>
        <InfoRow icon={<GroupsOutlinedIcon />} label="Batches">
          {names.length ? <Tooltip title={names.join(', ')}><Typography variant="body2" fontWeight={500}>{names.length} {names.length === 1 ? 'batch' : 'batches'} <Typography component="span" variant="body2" color="text.secondary">· {names.slice(0, 2).join(', ')}{names.length > 2 ? ` +${names.length - 2}` : ''}</Typography></Typography></Tooltip> : notSet}
        </InfoRow>
        <InfoRow icon={<ListAltIcon />} label="Topics">{topics.length ? <Typography variant="body2" fontWeight={500}>{topics.length} topics</Typography> : notSet}</InfoRow>
        <InfoRow icon={<FlagOutlinedIcon />} label="Completion">{t.completion_criteria ? <Typography variant="body2" fontWeight={500}>{t.completion_criteria}</Typography> : notSet}</InfoRow>
      </Box>
      {topics.length > 0 && (
        <>
          <Divider />
          <Button onClick={() => setOpen(!open)} endIcon={open ? <ExpandLessIcon /> : <ExpandMoreIcon />} sx={{ borderRadius: 0, justifyContent: 'space-between', px: 2.25, py: 1 }}>{open ? 'Hide topic plan' : 'View topic plan'}</Button>
          <Collapse in={open}>
            <Box component="ol" sx={{ m: 0, px: 2.25, pb: 2, pl: 4.5, '& li': { fontSize: 14, py: 0.3, color: 'text.primary' } }}>{topics.map((x, i) => <li key={i}>{x}</li>)}</Box>
          </Collapse>
        </>
      )}
    </Paper>
  );
}

export function CrtTracks() {
  useStore();
  const { role } = useAuth();
  const write = can(role, 'courses.manage', 'write') && role !== 'faculty';
  const [edit, setEdit] = useState(null);
  const courses = rows('courses'), batches = rows('batches');
  const tracks = rows('crt_tracks');
  const covered = new Set(tracks.flatMap((t) => t.batch_ids)).size;
  const withWeeks = tracks.filter((t) => t.duration_weeks);
  const avgWeeks = withWeeks.length ? Math.round(withWeeks.reduce((a, t) => a + t.duration_weeks, 0) / withWeeks.length) : 0;
  const TRACK_FIELDS = [{ name: 'name', label: 'Track name (e.g. TCS NQT preparation)', required: true }, { name: 'description', label: 'Description', required: true }, { name: 'course_id', label: 'Course', type: 'select', options: courses.map((c) => ({ value: c.id, label: c.title })), required: true, half: true },
    { name: 'duration_weeks', label: 'Duration (weeks)', type: 'number', min: 1, max: 52, half: true }, { name: 'topic_plan', label: 'Topic plan (one topic per line)', type: 'textarea' }, { name: 'completion_criteria', label: 'Completion criteria', help: 'e.g. 80% lessons + mock test ≥ 60%' },
    { name: 'batch_ids', label: 'Target batches', type: 'multiselect', options: batches.map((b) => ({ value: b.id, label: b.name })) }];
  return (
    <Box>
      <PageHeader icon={<RocketLaunchIcon />} title="CRT Training Tracks" subtitle="Each track links a course to the batches that take it, with a duration, topic plan and completion rule" quote="Learn. Practice. Get placed." art="rocket"
        actions={write && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEdit({ name: '', batch_ids: [], duration_weeks: 4 })}>Add track</Button>} />
      <StatGrid items={[
        { label: 'Training tracks', value: tracks.length, icon: <RocketLaunchIcon /> },
        { label: 'Batches covered', value: `${covered} / ${batches.length}`, icon: <GroupsOutlinedIcon /> },
        { label: 'Average duration', value: avgWeeks ? `${avgWeeks} weeks` : '—', icon: <ScheduleIcon /> },
        { label: 'Tracks with a topic plan', value: `${tracks.filter((t) => t.topic_plan).length} / ${tracks.length}`, icon: <ListAltIcon /> },
      ]} />
      {tracks.length ? (
        <Grid container spacing={2.5} mt={0.5}>
          {tracks.map((t) => (
            <Grid key={t.id} size={{ xs: 12, sm: 6, lg: 4, xl: 3 }}>
              <TrackCard t={t} courses={courses} batches={batches} write={write} onEdit={setEdit} />
            </Grid>
          ))}
        </Grid>
      ) : <Alert severity="info" sx={{ mt: 2 }}>No CRT tracks yet.{write ? ' Use "Add track" to create the first one.' : ''}</Alert>}
      <FormDialog open={Boolean(edit)} title={edit?.id ? `Edit ${edit?.name}` : 'New CRT track'} initial={edit || {}} onClose={() => setEdit(null)} fields={TRACK_FIELDS} maxWidth="md"
        onSubmit={async (f) => { if (!await confirm({ title: 'Save track?', ok: 'Save' })) return; await save('crt_tracks', { name: f.name, description: f.description, course_id: Number(f.course_id), duration_weeks: Number(f.duration_weeks) || 0, topic_plan: f.topic_plan || '', completion_criteria: f.completion_criteria || '', batch_ids: f.batch_ids || [] }, edit.id); notify('Track saved'); setEdit(null); }} />
    </Box>
  );
}

/* Untimed practice with instant answers; does not count towards results */
function Practice({ track, onExit }) {
  const subjects = SUBJECTS[track.name] || [];
  const [qs] = useState(() => rows('questions').filter((q) => subjects.includes(q.subject) && q.status === 'approved' && ['mcq', 'truefalse'].includes(q.question_type) && Array.isArray(q.answer) && q.answer.length).sort(() => Math.random() - 0.5).slice(0, 10));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState({});
  if (!qs.length) return <Alert severity="info" action={<Button onClick={onExit}>Back</Button>}>No practice questions for {track.name} yet.</Alert>;
  if (i >= qs.length) {
    const score = qs.filter((q) => picked[q.id] === q.answer[0]).length;
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="overline" color="primary">Practice complete</Typography>
        <Typography variant="h3" my={1}>{score} / {qs.length}</Typography>
        <Typography color="text.secondary">{score === qs.length ? 'Perfect score!' : score / qs.length >= 0.6 ? 'Good work. Try again to beat it.' : 'Keep practising. Review the answers you missed.'}</Typography>
        <Button variant="contained" sx={{ mt: 3 }} onClick={onExit}>Back to CRT training</Button>
      </Paper>
    );
  }
  const q = qs[i], ans = picked[q.id];
  return (
    <Paper sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}><Typography variant="h6">{track.name} – Practice & improve</Typography><Button onClick={onExit}>End practice</Button></Box>
      <LinearProgress variant="determinate" value={(i / qs.length) * 100} sx={{ mb: 3, height: 6, borderRadius: 3 }} />
      <Typography fontWeight={600} mb={2}>{i + 1}. {q.prompt}</Typography>
      <List>
        {q.options.map((o, j) => {
          const right = ans != null && j === q.answer[0], wrong = ans === j && j !== q.answer[0];
          return (
            <ListItemButton key={j} disabled={ans != null} onClick={() => setPicked({ ...picked, [q.id]: j })}
              sx={{ border: '1px solid', borderColor: right ? 'success.main' : wrong ? 'error.main' : 'divider', bgcolor: right ? '#ECFDF5' : wrong ? '#FEF2F2' : 'transparent', borderRadius: 2, mb: 1, '&.Mui-disabled': { opacity: 1 } }}>
              <ListItemIcon sx={{ minWidth: 36 }}><Radio size="small" checked={ans === j} /></ListItemIcon><ListItemText primary={o} />
            </ListItemButton>
          );
        })}
      </List>
      {ans != null && <Alert severity={ans === q.answer[0] ? 'success' : 'error'} sx={{ mb: 2 }}>{ans === q.answer[0] ? 'Correct!' : `Not quite. The answer is "${q.options[q.answer[0]]}".`}</Alert>}
      <Box display="flex" justifyContent="space-between"><Typography color="text.secondary">{i + 1} / {qs.length}</Typography><Button variant="contained" disabled={ans == null} onClick={() => setI(i + 1)}>{i === qs.length - 1 ? 'See score' : 'Next question →'}</Button></Box>
    </Paper>
  );
}

/* Student: CRT training hub */
export function CrtTraining() {
  useStore();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [practice, setPractice] = useState(null);
  const tracks = rows('crt_tracks').filter((t) => t.batch_ids.includes(user.batch_id));
  const prog = (t) => courseProgress(t.course_id, user.id);
  const r = rows('readiness').find((x) => x.student_id === user.id);
  const overall = readinessOf(r);
  const done = tracks.filter((t) => prog(t) === 100).length;
  const sessions = rows('sessions').filter((s) => s.batch_id === user.batch_id && s.date >= today() && tracks.some((t) => t.course_id === s.course_id)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 3);
  if (practice) return <Box><PageHeader icon={<RocketLaunchIcon />} title="CRT Training" subtitle="Practice and improve" /><Practice track={practice} onExit={() => setPractice(null)} /></Box>;
  const next = tracks.find((t) => SUBJECTS[t.name]) || tracks[0];
  return (
    <Box>
      <PageHeader icon={<RocketLaunchIcon />} title="CRT Training" subtitle="Prepare for campus recruitment with industry-relevant training" quote="Learn. Practice. Get placed." art="rocket" />
      {/* Top KPI Strip */}
      <Grid container spacing={2} mb={2.5}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <Box display="flex" alignItems="center" justifyContent="space-between" gap={1}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>READINESS SCORE</Typography>
              <StatusChip status="active" label={overall.tier} />
            </Box>
            <Typography variant="h5" fontWeight={700} mt={0.25}>{overall.score}%</Typography>
            <LinearProgress variant="determinate" value={overall.score} sx={{ height: 6, borderRadius: 3, mt: 1 }} />
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>MODULES COMPLETED</Typography>
            <Typography variant="h5" fontWeight={700} mt={0.25}>{done} / {tracks.length}</Typography>
            <LinearProgress variant="determinate" value={tracks.length ? (done / tracks.length) * 100 : 0} sx={{ height: 6, borderRadius: 3, mt: 1 }} />
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>NEXT CRT SESSION</Typography>
            <Typography variant="h6" fontWeight={700} mt={0.25} noWrap>{sessions[0] ? sessions[0].title : 'None scheduled'}</Typography>
            <Typography variant="caption" color="text.secondary" mt={0.25}>{sessions[0] ? `${sessions[0].date} · ${timeRange(sessions[0].start, sessions[0].end)}` : 'Check back later'}</Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Main 2-Column Grid */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Section title="Training modules">
            <Box display="flex" flexDirection="column" gap={1}>
            {tracks.map((t) => {
              const p = prog(t);
              return (
                <Box key={t.id} onClick={() => navigate(`/courses/${t.course_id}`)}
                  sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.25, borderRadius: 2, border: '1px solid', borderColor: 'divider', cursor: 'pointer', transition: 'all .15s', '&:hover': { borderColor: 'primary.light', bgcolor: 'action.hover' } }}>
                  <Box sx={{ width: 38, height: 38, borderRadius: 1.75, bgcolor: 'rgba(108,71,255,.1)', color: '#6C47FF', display: 'grid', placeItems: 'center', flexShrink: 0 }}>{ICON[t.name] || ICON_FALLBACK}</Box>
                  <Box flexGrow={1} minWidth={0}><Typography variant="body2" fontWeight={600}>{t.name}</Typography><Typography variant="caption" color="text.secondary" noWrap display="block">{t.description}</Typography>
                    <Box display="flex" alignItems="center" gap={1} mt={0.5}><LinearProgress variant="determinate" value={p} sx={{ flex: 1, height: 5, borderRadius: 3 }} /><Typography variant="caption" fontWeight={600} sx={{ minWidth: 30 }}>{p}%</Typography></Box></Box>
                  <Chip size="small" label={p === 100 ? 'Completed' : p ? 'In progress' : 'Not started'} color={p === 100 ? 'success' : p ? 'primary' : 'default'} variant={p ? 'filled' : 'outlined'} />
                </Box>
              );
            })}
            </Box>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Box display="grid" gap={2.5}>
            <Section title="Practice launcher">
              <Typography variant="body2" color="text.secondary" mb={1.5}>Untimed · Instant answers · Doesn't affect results</Typography>
              <Box display="flex" gap={0.75} flexWrap="wrap" mb={2}>
                {tracks.filter((t) => SUBJECTS[t.name]).map((t) => (
                  <Chip key={t.id} size="small" label={t.name} onClick={() => setPractice(t)} clickable variant="outlined" color="primary" />
                ))}
              </Box>
              <Button fullWidth variant="contained" onClick={() => setPractice(next)} disabled={!next}>▶ Start {next?.name} Practice</Button>
            </Section>
            <Section title="Upcoming CRT sessions">
              {sessions.length ? sessions.map((s) => (
                <Box key={s.id} display="flex" gap={1.5} alignItems="center" py={1} borderBottom="1px solid" borderColor="divider">
                  <Box className="date-tile" sx={{ minWidth: 48, textAlign: 'center', borderRadius: 2, py: 0.5 }}><Typography variant="caption" color="primary" fontWeight={600}>{new Date(s.date).toLocaleDateString('en-GB', { month: 'short' }).toUpperCase()}</Typography><Typography fontWeight={600} lineHeight={1}>{s.date.slice(8)}</Typography></Box>
                  <Box><Typography variant="body2" fontWeight={600}>{s.title}</Typography><Typography variant="caption" color="text.secondary">{timeRange(s.start, s.end)} · {s.room}</Typography></Box>
                </Box>
              )) : <Typography variant="body2" color="text.secondary">No CRT sessions scheduled.</Typography>}
            </Section>
            <Section title="Study tips" icon={<TipsAndUpdatesIcon />}>
              {['Practise daily to improve speed and accuracy.', 'Focus on weak topics like reasoning and verbal ability.', 'Take mock tests regularly.'].map((t) => (
                <Box key={t} display="flex" gap={1} py={0.6}><CheckCircleIcon color="success" fontSize="small" /><Typography variant="body2">{t}</Typography></Box>
              ))}
            </Section>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
}
