import React, { useState } from 'react';
import { Box, Button, Chip, Dialog, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Paper, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import AddIcon from '@mui/icons-material/Add';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import ScheduleIcon from '@mui/icons-material/Schedule';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import StarIcon from '@mui/icons-material/Star';
import { Empty, PageHeader, Section, StatGrid, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { find, rows, today } from '../../demo/db';
import { gradeSubmission, save, submitAssignment, userName } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';
import { can } from '../../demo/rbac';

const MODE = { file: 'File upload', link: 'Link', text: 'Text answer', project: 'Project (repo link + report file)' };

/* Module 14 (staff): create assignments, review and grade submissions */
export function AssignmentsStaff() {
  useStore();
  const { role, user } = useAuth();
  const write = can(role, 'assignments.manage', 'write');
  const [form, setForm] = useState(null);
  const [open, setOpen] = useState(null);
  const [g, setG] = useState(null);
  const [expandedTitle, setExpandedTitle] = useState({});
  let list = rows('assignments');
  if (role === 'faculty') list = list.filter((a) => a.created_by === user.id || find('courses', a.course_id)?.faculty_id === user.id);
  const subs = rows('submissions').filter((s) => !s.superseded);
  const courses = role === 'faculty' ? rows('courses').filter((c) => c.faculty_id === user.id) : rows('courses');
  return (
    <Box>
      <PageHeader icon={<AssignmentIcon />} title="Assignments & Projects" subtitle="Deadlines, file/link/text submissions, late tracking and resubmission rules" quote="Plan well, submit on time!" art="books"
        actions={write && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setForm({ mode: 'file', max_marks: 10, allow_resubmit: true, allow_late: true, due_at: `${today()} 23:59` })}>New assignment</Button>} />
      <StatGrid items={[
        { label: 'Assignments', value: list.length, icon: <AssignmentIcon /> }, { label: 'Submissions', value: subs.filter((s) => list.some((a) => a.id === s.assignment_id)).length, icon: <CheckCircleIcon /> },
        { label: 'To grade', value: subs.filter((s) => s.status === 'submitted' && list.some((a) => a.id === s.assignment_id)).length, icon: <ScheduleIcon /> }, { label: 'Late submissions', value: subs.filter((s) => s.late).length, icon: <StarIcon /> },
      ]} />
      <DataTable rows={list} exportName="assignments"
        columns={[{ key: 'title', label: 'Assignment', render: (a) => { const isOpen = Boolean(expandedTitle[a.id]); return <Typography variant="body2" fontWeight={600} noWrap={!isOpen} onClick={(e) => { e.stopPropagation(); setExpandedTitle((s) => ({ ...s, [a.id]: !s[a.id] })); }} sx={{ maxWidth: isOpen ? 280 : 160, cursor: 'pointer', '&:hover': { color: 'primary.main' } }}>{a.title}</Typography>; } },
        { key: 'course', label: 'Course', value: (a) => find('courses', a.course_id)?.title || '—' },
        { key: 'due_at', label: 'Due', nowrap: true }, { key: 'mode', label: 'Submit as', value: (a) => MODE[a.mode], nowrap: true }, { key: 'max_marks', label: 'Marks', align: 'center' },
        { key: 'rules', label: 'Rules', value: (a) => `${a.allow_late ? 'Late OK' : 'No late'} · ${a.allow_resubmit ? 'Resubmit OK' : 'Single submission'}` },
        { key: 'subs', label: 'Submissions', align: 'center', value: (a) => subs.filter((s) => s.assignment_id === a.id).length }]}
        actions={(a) => <Tooltip title="View submissions"><IconButton size="small" color="primary" onClick={() => setOpen(a)}><FactCheckIcon fontSize="small" /></IconButton></Tooltip>} />
      <FormDialog open={Boolean(form)} title="New assignment" initial={form || {}} onClose={() => setForm(null)} submitLabel="Publish"
        fields={[{ name: 'title', label: 'Title', required: true }, { name: 'description', label: 'Instructions', type: 'textarea', required: true },
        { name: 'course_id', label: 'Course', type: 'select', options: courses.map((c) => ({ value: c.id, label: c.title })), required: true, half: true },
        { name: 'batch_ids', label: 'Batches', type: 'multiselect', options: rows('batches').map((b) => ({ value: b.id, label: b.name })), required: true, half: true },
        { name: 'due_at', label: 'Due', type: 'datetime', required: true, half: true }, { name: 'mode', label: 'Submit as', type: 'select', options: Object.entries(MODE).map(([v, l]) => ({ value: v, label: l })), required: true, half: true },
        { name: 'allowed_types', label: 'Allowed file types', type: 'multiselect', options: ['pdf', 'docx', 'pptx', 'zip', 'xlsx', 'jpg', 'png'], half: true }, { name: 'max_marks', label: 'Max marks', type: 'number', min: 1, max: 100, required: true, half: true }, { name: 'allow_late', label: 'Allow late submissions', type: 'checkbox', half: true }, { name: 'allow_resubmit', label: 'Allow resubmission', type: 'checkbox', half: true }]}
        onSubmit={async (f) => {
          if (f.due_at < today()) throw new Error('The due date must be today or later'); if (!await confirm({ title: 'Publish this assignment?', text: 'Students in the chosen batches see it straight away.', ok: 'Publish' })) return;
          await save('assignments', { ...f, course_id: Number(f.course_id), max_marks: Number(f.max_marks), status: 'published' }); notify('Assignment published'); setForm(null);
        }} />
      <Dialog open={Boolean(open)} onClose={() => setOpen(null)} fullWidth maxWidth="md" sx={{ '& .MuiDialog-container': { alignItems: 'center', justifyContent: 'center' } }}>
        {open && (<><DialogTitle sx={{ fontWeight: 600 }}>{open.title}</DialogTitle><DialogContent dividers>
          <DataTable rows={subs.filter((s) => s.assignment_id === open.id)} empty="No submissions yet."
            columns={[{ key: 'student', label: 'Student', value: (s) => userName(s.student_id) }, { key: 'submitted_at', label: 'Submitted', render: (s) => <>{s.submitted_at} {s.late && <Chip size="small" color="warning" label="Late" />}</> },
            { key: 'answer', label: 'Answer', wrap: true, value: (s) => s.file_name || s.content }, { key: 'version', label: 'Version' }, { key: 'marks', label: 'Marks', value: (s) => (s.marks == null ? '—' : `${s.marks}/${open.max_marks}`) }, { key: 'status', label: 'Status', render: (s) => <StatusChip status={s.status} /> }]}
            actions={write ? (s) => <Button size="small" onClick={() => setG(s)}>{s.marks == null ? 'Grade' : 'Regrade'}</Button> : undefined} />
        </DialogContent></>)}
      </Dialog>
      <FormDialog open={Boolean(g)} title={`Grade ${userName(g?.student_id)}`} initial={{ marks: g?.marks ?? '', feedback: g?.feedback || '' }} onClose={() => setG(null)} submitLabel="Save grade"
        fields={[{ name: 'marks', label: `Marks (0–${open?.max_marks})`, type: 'number', min: 0, max: open?.max_marks, required: true }, { name: 'feedback', label: 'Feedback', type: 'textarea' }]}
        onSubmit={async (f) => { if (!await confirm({ title: 'Save this grade?', text: 'The student sees marks and feedback straight away.', ok: 'Save' })) return; await gradeSubmission(g.id, f.marks, f.feedback); notify('Graded'); setG(null); }} />
    </Box>
  );
}

/* Module 14 (student) */
export function AssignmentsStudent() {
  useStore();
  const { user } = useAuth();
  const [tab, setTab] = useState('all');
  const [sub, setSub] = useState(null);
  const now = new Date();
  const list = rows('assignments').filter((a) => a.status === 'published' && a.batch_ids.includes(user.batch_id)).map((a) => {
    const mine = rows('submissions').filter((s) => s.assignment_id === a.id && s.student_id === user.id && !s.superseded)[0];
    const overdue = !mine && now > new Date(a.due_at.replace(' ', 'T'));
    return { ...a, mine, state: mine ? (mine.status === 'graded' ? 'graded' : 'submitted') : overdue ? 'overdue' : 'pending' };
  });
  const shown = list.filter((a) => tab === 'all' || a.state === tab || (tab === 'submitted' && a.state === 'graded'));
  const graded = list.filter((a) => a.mine?.marks != null);
  const avg = graded.length ? Math.round(graded.reduce((s, a) => s + a.mine.marks / a.max_marks, 0) / graded.length * 100) : 0;
  return (
    <Box>
      <PageHeader icon={<AssignmentIcon />} title="Assignments" subtitle="View and manage your assignments" quote="Plan well, submit on time!" art="books" />
      <StatGrid items={[
        { label: 'Total assignments', value: list.length, icon: <AssignmentIcon /> }, { label: 'Pending', value: list.filter((a) => a.state === 'pending').length, icon: <ScheduleIcon /> },
        { label: 'Submitted', value: list.filter((a) => ['submitted', 'graded'].includes(a.state)).length, icon: <CheckCircleIcon /> }, { label: 'Average score', value: graded.length ? `${avg}%` : '—', icon: <StarIcon /> },
      ]} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Paper sx={{ mb: 2, px: 1 }}><Tabs value={tab} onChange={(e, v) => setTab(v)} variant="scrollable">{[['all', 'All'], ['pending', 'Pending'], ['submitted', 'Submitted'], ['overdue', 'Overdue']].map(([v, l]) => <Tab key={v} value={v} label={`${l} (${v === 'all' ? list.length : list.filter((a) => a.state === v || (v === 'submitted' && a.state === 'graded')).length})`} />)}</Tabs></Paper>
          <Paper sx={{ p: 1 }}>
            {shown.length ? shown.map((a) => (
              <Box key={a.id} display="flex" alignItems="center" gap={2} p={1.5} borderBottom="1px solid" borderColor="divider" flexWrap="wrap">
                <Box sx={{ width: 52, height: 52, borderRadius: 2, bgcolor: '#F3F0FF', color: '#6C47FF', display: 'grid', placeItems: 'center' }}><AssignmentIcon /></Box>
                <Box flexGrow={1} minWidth={220}><Typography fontWeight={600}>{a.title}</Typography><Typography variant="body2" color="text.secondary">{a.description}</Typography>
                  <Typography variant="caption" color="text.secondary">{find('courses', a.course_id)?.title} · due {a.due_at} · {MODE[a.mode]}{a.mine?.marks != null ? ` · ${a.mine.marks}/${a.max_marks}${a.mine.feedback ? ` — "${a.mine.feedback}"` : ''}` : ''}</Typography></Box>
                <StatusChip status={a.state} />
                {(a.state === 'pending' || (a.state === 'overdue' && a.allow_late) || (a.state === 'submitted' && a.allow_resubmit)) && <Button variant={a.state === 'submitted' ? 'outlined' : 'contained'} onClick={() => setSub(a)}>{a.state === 'submitted' ? 'Resubmit' : 'Submit now'}</Button>}
              </Box>
            )) : <Empty text="Nothing here." />}
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Section title="Upcoming deadlines">
            {list.filter((a) => a.state === 'pending' || a.state === 'overdue').sort((x, y) => x.due_at.localeCompare(y.due_at)).map((a) => (
              <Box key={a.id} display="flex" alignItems="center" gap={1.5} py={1} borderBottom="1px solid" borderColor="divider">
                <Box className="date-tile" sx={{ minWidth: 48, textAlign: 'center', borderRadius: 2, py: 0.5 }}><Typography variant="caption" color="primary" fontWeight={600}>{new Date(a.due_at.slice(0, 10)).toLocaleDateString('en-GB', { month: 'short' }).toUpperCase()}</Typography><Typography fontWeight={600} lineHeight={1}>{a.due_at.slice(8, 10)}</Typography></Box>
                <Typography variant="body2" flexGrow={1}>{a.title}</Typography><StatusChip status={a.state} label={a.state === 'overdue' ? 'Overdue' : a.due_at.slice(0, 10) === today() ? 'Today' : undefined} />
              </Box>
            ))}
          </Section>
        </Grid>
      </Grid>
      <FormDialog open={Boolean(sub)} title={`Submit · ${sub?.title}`} initial={{}} onClose={() => setSub(null)} submitLabel="Submit"
        fields={sub?.mode === 'project' ? [{ name: 'content', label: 'Repository / demo link (https://…)', required: true }, { name: 'file_name', label: `Project report file (${(sub?.allowed_types || ['pdf']).join(', ')})`, required: true }] : sub?.mode === 'file' ? [{ name: 'file_name', label: `File name (${(sub?.allowed_types || ['pdf', 'docx', 'zip']).join(', ')})`, required: true, help: 'Files are stored outside the web root once the backend is connected' }] : sub?.mode === 'link' ? [{ name: 'content', label: 'Link (https://…)', required: true }] : [{ name: 'content', label: 'Your answer', type: 'textarea', required: true }]}
        onSubmit={async (f) => {
          const types = sub.allowed_types?.length ? sub.allowed_types : null; if (f.file_name && types && !types.includes(String(f.file_name).split('.').pop().toLowerCase())) throw new Error(`Allowed file types: ${types.join(', ')}`); const late = new Date() > new Date(sub.due_at.replace(' ', 'T')); if (!await confirm({ title: 'Submit this assignment?', text: `${late ? 'The deadline has passed, so it is marked late. ' : ''}${sub.allow_resubmit ? 'You can resubmit later.' : 'You cannot change it after submitting.'}`, ok: 'Submit' })) return;
          await submitAssignment(sub.id, f); notify('Submitted'); setSub(null);
        }} />
    </Box>
  );
}
