import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Button, Checkbox, Chip, FormControlLabel, Grid2 as Grid, IconButton, MenuItem, Paper, Step, StepLabel, Stepper, Switch, TextField, Tooltip, Typography } from '@mui/material';
import QuizIcon from '@mui/icons-material/Quiz';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import ReplayIcon from '@mui/icons-material/Replay';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import DescriptionIcon from '@mui/icons-material/Description';
import PeopleIcon from '@mui/icons-material/People';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { PageHeader, StatGrid, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import useStore from '../../ui/useStore';
import { confirm, run } from '../../ui/feedback';
import { find, rows, today } from '../../demo/db';
import { LIFECYCLE, advanceAssessment, grantReattempt, saveAssessment, userName } from '../../demo/lms';
import FormDialog from '../../ui/FormDialog';
import { notify } from '../../ui/feedback';
import { QTYPES } from './QuestionBank';
import { useAuth } from '../../auth/AuthContext';
import { can } from '../../demo/rbac';
import { dateTime12 } from '../../ui/time';

const TYPE = { quiz: 'Quiz', mock: 'Mock test', exam: 'Exam' };

export default function Assessments() {
  useStore();
  const navigate = useNavigate();
  const { role, user } = useAuth();
  const base = { college_admin: '/admin', hod: '/hod', faculty: '/faculty' }[role];
  const write = can(role, 'assessments.manage', 'write');
  let list = rows('assessments');
  if (role === 'faculty') list = list.filter((a) => a.created_by === user.id || rows('courses').find((c) => c.id === a.course_id)?.faculty_id === user.id);
  const attempts = rows('attempts');
  const batches = rows('batches');
  const [re, setRe] = React.useState(null);
  const [expandedBatches, setExpandedBatches] = React.useState({});

  const advance = async (a) => {
    const next = LIFECYCLE[LIFECYCLE.indexOf(a.status) + 1];
    const text = { scheduled: 'It appears in the timetable; students cannot start it yet.', published: 'Students in the assigned batches can start it inside its window.', in_progress: 'Marks the exam as running.', completed: 'No new attempts start. Grade answers, then release results.', closed: 'The assessment is archived. Released results stay visible.' }[next];
    if (await confirm({ title: `Move "${a.title}" to ${next.replace('_', ' ')}?`, text: `${text} Stages cannot be undone.`, ok: `Move to ${next.replace('_', ' ')}` })) await run(() => advanceAssessment(a.id), `Now ${next.replace('_', ' ')}`);
  };

  return (
    <Box>
      <PageHeader icon={<QuizIcon />} title="Assessments & Exams" subtitle="Draft is hidden from students. From Scheduled on, students see the exam, and it opens by itself at its start time. Releasing results is a separate step." quote="Assess fairly. Grow faster." art="laptop"
        actions={write && <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate(`${base}/assessments/new`)}>Create assessment</Button>} />
      <StatGrid items={[
        { label: 'Total assessments', value: list.length, icon: <DescriptionIcon /> },
        { label: 'Open now', value: list.filter((a) => ['published', 'in_progress'].includes(a.status)).length, icon: <PeopleIcon /> },
        { label: 'Attempts submitted', value: attempts.filter((t) => list.some((a) => a.id === t.assessment_id) && t.status !== 'in_progress').length, icon: <TaskAltIcon /> },
        { label: 'Results released', value: list.filter((a) => a.results_released).length, icon: <EmojiEventsIcon /> },
      ]} />
      <DataTable exportName="assessments" rows={list}
        filters={[{ key: 'status', label: 'Status', options: LIFECYCLE }, { key: 'type', label: 'Type', options: Object.entries(TYPE).map(([v, l]) => ({ value: v, label: l })) }]}
        columns={[
          { key: 'title', label: 'Assessment', render: (a) => <Typography variant="body2" fontWeight={600}>{a.title}</Typography> },
          { key: 'course', label: 'Course', value: (a) => find('courses', a.course_id)?.title || '—' },
          { key: 'type', label: 'Type', value: (a) => TYPE[a.type], render: (a) => <Chip size="small" label={TYPE[a.type]} sx={{ borderRadius: 1, bgcolor: 'rgba(108,71,255,.1)', color: '#6C47FF', fontWeight: 600 }} /> },
          { key: 'duration', label: 'Duration', value: (a) => `${a.duration} min` }, { key: 'q', label: 'Questions', value: (a) => a.question_ids.length },
          { key: 'batches', label: 'Batches', value: (a) => a.batch_ids.map((b) => batches.find((x) => x.id === b)?.name).join(', '), render: (a) => { const text = a.batch_ids.map((b) => batches.find((x) => x.id === b)?.name).filter(Boolean).join(', '); const open = Boolean(expandedBatches[a.id]); return text ? <Typography variant="body2" noWrap={!open} onClick={(e) => { e.stopPropagation(); setExpandedBatches((s) => ({ ...s, [a.id]: !s[a.id] })); }} sx={{ maxWidth: open ? 260 : 140, cursor: 'pointer', '&:hover': { color: 'primary.main' } }}>{text}</Typography> : '—'; } },
          { key: 'attempts', label: 'Attempts', value: (a) => attempts.filter((t) => t.assessment_id === a.id && t.status !== 'in_progress').length },
          { key: 'status', label: 'Stage', render: (a) => <StatusChip status={a.status} /> },
          { key: 'results', label: 'Results', value: (a) => (a.results_released ? 'released' : 'not released'), render: (a) => <StatusChip status={a.results_released ? 'released' : 'draft'} label={a.results_released ? 'Released' : 'Not released'} /> },
        ]}
        actions={write ? (a) => (
          <Box display="flex" gap={0.5} justifyContent="flex-end">
            {['draft', 'scheduled'].includes(a.status) && <Tooltip title="Edit"><IconButton size="small" onClick={() => navigate(`${base}/assessments/${a.id}/edit`)}><EditIcon fontSize="small" /></IconButton></Tooltip>}
            {a.status !== 'closed' && <Tooltip title={`Move to ${LIFECYCLE[LIFECYCLE.indexOf(a.status) + 1].replace('_', ' ')}`}><IconButton size="small" color="primary" onClick={() => advance(a)}><ArrowForwardIcon fontSize="small" /></IconButton></Tooltip>}
            {['completed', 'closed'].includes(a.status) && !a.results_released && <Tooltip title="Evaluate"><IconButton size="small" color="secondary" onClick={() => navigate(`${base}/evaluation`)}><FactCheckIcon fontSize="small" /></IconButton></Tooltip>}
            {['published', 'in_progress'].includes(a.status) && <Tooltip title="Grant re-attempt"><IconButton size="small" onClick={() => setRe(a)}><ReplayIcon fontSize="small" /></IconButton></Tooltip>}
          </Box>) : undefined} />
      <FormDialog open={Boolean(re)} title={`Grant a re-attempt · ${re?.title}`} initial={{}} onClose={() => setRe(null)} submitLabel="Grant"
        fields={[{ name: 'student_id', label: 'Student', type: 'select', options: rows('users').filter((u) => u.user_type === 'student' && u.status === 'active' && (re?.batch_ids.includes(u.batch_id) || (re?.student_ids || []).includes(u.id))).map((u) => ({ value: u.id, label: `${u.full_name} · ${u.roll_number}` })), required: true },
        { name: 'reason', label: 'Reason (kept in the attempt history)', type: 'textarea', required: true }]}
        onSubmit={async (f) => { if (!await confirm({ title: `Give ${userName(Number(f.student_id))} one more attempt?`, ok: 'Grant' })) return; await grantReattempt(re.id, f.student_id, f.reason); notify('Re-attempt granted'); setRe(null); }} />
    </Box>
  );
}

const STEPS = ['Exam details', 'Select questions', 'Settings', 'Preview'];
export function AssessmentBuilder() {
  useStore();
  const navigate = useNavigate();
  const { id } = useParams();
  const { role, user } = useAuth();
  const base = { college_admin: '/admin', faculty: '/faculty' }[role];
  const existing = id ? find('assessments', id) : null;
  const courses = role === 'faculty' ? rows('courses').filter((c) => c.faculty_id === user.id) : rows('courses');
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [subj, setSubj] = useState('');
  const [a, setA] = useState(() => existing ? { ...existing } : { title: '', type: 'quiz', course_id: courses[0]?.id, batch_ids: [], duration: 30, attempts_allowed: 1, randomize: true, negative_marking: 0, pass_percentage: 40, student_ids: [], start_at: `${today()} 10:00`, end_at: `${today()} 18:00`, question_ids: [] });
  const set = (k, v) => setA({ ...a, [k]: v });
  const bank = rows('questions').filter((q) => q.status === 'approved' && (!subj || q.subject === subj));
  const chosen = a.question_ids.map((qid) => find('questions', qid)).filter(Boolean);
  const total = chosen.reduce((s, q) => s + q.marks, 0);

  const next = () => {
    setError('');
    if (step === 0 && (!a.title.trim() || !a.course_id || (!a.batch_ids.length && !(a.student_ids || []).length && !(a.department_codes || []).length))) return setError('Add a title, a course and at least one department, batch or student');
    if (step === 1 && !a.question_ids.length) return setError('Pick at least one question');
    if (step === 2 && (a.duration < 1 || a.attempts_allowed < 1 || a.end_at <= a.start_at)) return setError('Check duration, attempts and the time window');
    setStep(step + 1);
  };
  const finish = async () => {
    if (!await confirm({ title: existing ? 'Save changes?' : 'Create this assessment?', text: 'It is saved as a draft. Move it to scheduled and then published when it is ready.', ok: existing ? 'Save' : 'Create' })) return;
    const { id: _ignore, ...data } = a;
    if (await run(() => saveAssessment({ ...data, course_id: Number(a.course_id) }, existing?.id), 'Assessment saved')) navigate(`${base}/assessments`);
  };

  return (
    <Box>
      <PageHeader icon={<QuizIcon />} title={existing ? 'Edit Assessment' : 'Create Assessment'} subtitle="Configure your exam" quote="Give your best, achieve more." art="laptop" />
      <Paper sx={{ p: { xs: 2, md: 4 } }}>
        <Stepper activeStep={step} alternativeLabel sx={{ mb: 4 }}>{STEPS.map((s) => <Step key={s}><StepLabel>{s}</StepLabel></Step>)}</Stepper>
        {step === 0 && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 8 }}><TextField fullWidth size="small" label="Exam title" value={a.title} onChange={(e) => set('title', e.target.value)} /></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField select fullWidth size="small" label="Type" value={a.type} onChange={(e) => set('type', e.target.value)}>{Object.entries(TYPE).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField select fullWidth size="small" label="Course" value={a.course_id || ''} onChange={(e) => set('course_id', Number(e.target.value))}>{courses.map((c) => <MenuItem key={c.id} value={c.id}>{c.title}</MenuItem>)}</TextField></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField select fullWidth size="small" label="Departments (every student in them)" value={a.department_codes || []} onChange={(e) => set('department_codes', e.target.value)} slotProps={{ select: { multiple: true, renderValue: (s) => s.join(', ') } }}>{rows('departments').map((d) => <MenuItem key={d.code} value={d.code}>{d.code} · {d.name}</MenuItem>)}</TextField></Grid>
            <Grid size={12}><TextField select fullWidth size="small" label="Also assign to individual students (optional)" value={a.student_ids || []} onChange={(e) => set('student_ids', e.target.value)} slotProps={{ select: { multiple: true, renderValue: (s) => s.map((id) => userName(id)).join(', ') } }}>{rows('users').filter((u) => u.user_type === 'student' && u.status === 'active').map((u) => <MenuItem key={u.id} value={u.id}><Checkbox size="small" checked={(a.student_ids || []).includes(u.id)} />{u.full_name} · {u.roll_number}</MenuItem>)}</TextField></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField select fullWidth size="small" label="Batches" value={a.batch_ids} onChange={(e) => set('batch_ids', e.target.value)} slotProps={{ select: { multiple: true, renderValue: (s) => s.map((b) => rows('batches').find((x) => x.id === b)?.name).join(', ') } }}>{rows('batches').map((b) => <MenuItem key={b.id} value={b.id}><Checkbox size="small" checked={a.batch_ids.includes(b.id)} />{b.name}</MenuItem>)}</TextField></Grid>
          </Grid>
        )}
        {step === 1 && (
          <Box>
            <Box display="flex" gap={2} alignItems="center" mb={2} flexWrap="wrap">
              <TextField select size="small" label="Subject" value={subj} onChange={(e) => setSubj(e.target.value)} sx={{ minWidth: 180 }}><MenuItem value="">All subjects</MenuItem>{[...new Set(rows('questions').map((q) => q.subject))].map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}</TextField>
              <Chip color="primary" label={`${a.question_ids.length} selected · ${total} marks`} />
              <Button size="small" onClick={() => set('question_ids', [...new Set([...a.question_ids, ...bank.map((q) => q.id)])])}>Select all shown</Button>
            </Box>
            <Box sx={{ maxHeight: 420, overflow: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
              {bank.map((q) => (
                <Box key={q.id} display="flex" alignItems="center" gap={1} px={1.5} py={0.8} borderBottom="1px solid" borderColor="divider">
                  <Checkbox checked={a.question_ids.includes(q.id)} onChange={(e) => set('question_ids', e.target.checked ? [...a.question_ids, q.id] : a.question_ids.filter((x) => x !== q.id))} />
                  <Box flexGrow={1}><Typography variant="body2">{q.prompt}</Typography><Typography variant="caption" color="text.secondary">{q.subject} · {q.topic} · {QTYPES[q.question_type]} · {q.difficulty}</Typography></Box>
                  <Chip size="small" label={`${q.marks} mark${q.marks > 1 ? 's' : ''}`} />
                </Box>
              ))}
            </Box>
          </Box>
        )}
        {step === 2 && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}><TextField fullWidth size="small" type="number" label="Duration (minutes)" value={a.duration} onChange={(e) => set('duration', Number(e.target.value))} slotProps={{ htmlInput: { min: 1, max: 300 } }} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><TextField fullWidth size="small" type="number" label="Attempts allowed" value={a.attempts_allowed} onChange={(e) => set('attempts_allowed', Number(e.target.value))} slotProps={{ htmlInput: { min: 1, max: 5 } }} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><TextField select fullWidth size="small" label="Negative marking" value={a.negative_marking} onChange={(e) => set('negative_marking', Number(e.target.value))}>{[0, 0.25, 0.33, 0.5].map((n) => <MenuItem key={n} value={n}>{n ? `−${n} per wrong answer` : 'None'}</MenuItem>)}</TextField></Grid>
            <Grid size={{ xs: 6, md: 3 }}><TextField fullWidth size="small" type="number" label="Pass mark (%)" value={a.pass_percentage ?? 40} onChange={(e) => set('pass_percentage', Number(e.target.value))} slotProps={{ htmlInput: { min: 0, max: 100 } }} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><FormControlLabel control={<Switch checked={a.randomize} onChange={(e) => set('randomize', e.target.checked)} />} label="Randomize question order" /></Grid>
            <Grid size={{ xs: 12, md: 6 }}><FormControlLabel control={<Switch checked={Boolean(a.sectioned)} onChange={(e) => set('sectioned', e.target.checked)} />} label={`Section-wise test (one section per subject: ${[...new Set(chosen.map((q) => q.subject))].join(', ') || 'pick questions first'})`} /></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField fullWidth size="small" type="datetime-local" label="Opens" value={a.start_at.replace(' ', 'T')} onChange={(e) => set('start_at', e.target.value.replace('T', ' '))} slotProps={{ inputLabel: { shrink: true } }} /></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField fullWidth size="small" type="datetime-local" label="Closes" value={a.end_at.replace(' ', 'T')} onChange={(e) => set('end_at', e.target.value.replace('T', ' '))} slotProps={{ inputLabel: { shrink: true } }} /></Grid>
            <Grid size={12}><Alert severity="info">Students get a countdown timer and autosave. The test submits itself when time runs out or after the tab-switch warnings set in Institution settings.</Alert></Grid>
          </Grid>
        )}
        {step === 3 && (
          <Box>
            {[['Title', a.title], ['Type', TYPE[a.type]], ['Course', find('courses', a.course_id)?.title], ['Departments', (a.department_codes || []).join(', ') || '—'], ['Batches', a.batch_ids.map((b) => rows('batches').find((x) => x.id === b)?.name).join(', ') || '—'], ['Sections', a.sectioned ? [...new Set(chosen.map((q) => q.subject))].join(' → ') : 'None'], ['Questions', `${a.question_ids.length} · ${total} marks`], ['Pass mark', `${a.pass_percentage ?? 40}% (${Math.ceil(total * (a.pass_percentage ?? 40) / 100)} marks)`], ['Sections', [...new Set(chosen.map((q) => q.subject))].join(', ')], ['Individual students', (a.student_ids || []).length || 'None'],
            ['Duration', `${a.duration} min`], ['Attempts', a.attempts_allowed], ['Negative marking', a.negative_marking || 'None'], ['Randomized', a.randomize ? 'Yes' : 'No'], ['Window', `${dateTime12(a.start_at)} → ${dateTime12(a.end_at)}`]].map(([k, v]) => (
              <Box key={k} display="flex" gap={2} py={0.9} borderBottom="1px solid" borderColor="divider"><Typography sx={{ width: 160 }} color="text.secondary" variant="body2">{k}</Typography><Typography variant="body2" fontWeight={500}>{v}</Typography></Box>
            ))}
          </Box>
        )}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        <Box display="flex" justifyContent="space-between" mt={4}>
          <Button onClick={() => (step ? setStep(step - 1) : navigate(-1))}>{step ? 'Back' : 'Cancel'}</Button>
          {step < 3 ? <Button variant="contained" onClick={next}>Next</Button> : <Button variant="contained" onClick={finish}>{existing ? 'Save changes' : 'Create assessment'}</Button>}
        </Box>
      </Paper>
    </Box>
  );
}
