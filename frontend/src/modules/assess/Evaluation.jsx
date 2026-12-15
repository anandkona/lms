import React, { useState } from 'react';
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Paper, Tab, Tabs, TextField, Tooltip as MuiTooltip, Typography } from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import ReplayIcon from '@mui/icons-material/Replay';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader, Ring, Section, StatGrid, StatusChip, Empty } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { find, rows } from '../../demo/db';
import { attemptBreakdown, gradeFor, gradeManual, releaseResults, requestReevaluation, resolveReevaluation, resultsForStudent, topicPerformance, userName } from '../../demo/lms';
import { Meter } from '../../ui/kit';
import { useAuth } from '../../auth/AuthContext';
import { can } from '../../demo/rbac';
import { AttemptDetail, ReleasePreview } from './ResultPreview';

/* Module 13 (staff): auto + manual grading, controlled release, re-evaluation history */
export function Evaluation() {
  useStore();
  const { role, user } = useAuth();
  const write = can(role, 'results.manage', 'write');
  const [tab, setTab] = useState('manual');
  const [grade, setGrade] = useState(null);
  const [marks, setMarks] = useState({});
  const [fb, setFb] = useState('');
  const [reev, setReev] = useState(null);
  const [preview, setPreview] = useState(null); // exam being previewed before release
  const [view, setView] = useState(null); // one attempt, question by question
  let assessments = rows('assessments');
  if (role === 'faculty') assessments = assessments.filter((a) => a.created_by === user.id || find('courses', a.course_id)?.faculty_id === user.id);
  const ids = new Set(assessments.map((a) => a.id));
  const attempts = rows('attempts').filter((t) => ids.has(t.assessment_id) && t.status !== 'in_progress');
  const pending = attempts.filter((t) => t.status === 'needs_grading');
  const reevs = rows('reevaluations').filter((r) => ids.has(r.assessment_id));
  const summary = assessments.filter((a) => attempts.some((t) => t.assessment_id === a.id)).map((a) => {
    const l = attempts.filter((t) => t.assessment_id === a.id), graded = l.filter((t) => t.status === 'graded');
    return { ...a, n: l.length, graded: graded.length, avg: graded.length ? Math.round(graded.reduce((s, t) => s + t.score / t.max_score, 0) / graded.length * 100) : null };
  });

  const openGrade = (t) => { setGrade(t); setMarks(Object.fromEntries((t.manual_pending || []).map((q) => [q, '']))); setFb(''); };
  const saveGrade = async () => {
    if (Object.values(marks).some((m) => m === '')) return notify('Enter marks for every answer', 'error');
    if (!await confirm({ title: 'Save these marks?', text: 'The student sees them only after results are released.', ok: 'Save marks' })) return;
    if (await run(() => gradeManual(grade.id, marks, fb), 'Graded')) setGrade(null);
  };

  return (
    <Box>
      <PageHeader icon={<FactCheckIcon />} title="Evaluation & Results" subtitle="Objective answers are auto-graded; subjective and coding answers are graded here. Students see scores only after release." quote="Fair marks, clear feedback." art="trophy" />
      <StatGrid items={[
        { label: 'Submitted attempts', value: attempts.length, icon: <TaskAltIcon /> }, { label: 'Waiting for manual grading', value: pending.length, icon: <PendingActionsIcon /> },
        { label: 'Results released', value: assessments.filter((a) => a.results_released).length, icon: <EmojiEventsIcon /> }, { label: 'Re-evaluation requests', value: reevs.filter((r) => r.status === 'pending').length, icon: <ReplayIcon /> },
      ]} />
      <Paper sx={{ mb: 2, px: 1 }}><Tabs value={tab} onChange={(e, v) => setTab(v)}><Tab value="manual" label={`Manual evaluation (${pending.length})`} /><Tab value="release" label="Results & release" /><Tab value="reeval" label={`Re-evaluations (${reevs.length})`} /></Tabs></Paper>
      {tab === 'manual' && (
        <DataTable rows={pending} empty="Nothing waiting for grading."
          columns={[{ key: 'student', label: 'Student', value: (t) => userName(t.student_id) }, { key: 'exam', label: 'Exam', value: (t) => find('assessments', t.assessment_id)?.title }, { key: 'submitted_at', label: 'Submitted' },
            { key: 'auto', label: 'Auto score', value: (t) => `${t.auto_score}` }, { key: 'n', label: 'To grade', value: (t) => `${t.manual_pending.length} answer(s)` }, { key: 'tab', label: 'Tab switches', value: (t) => t.tab_switches || 0 }]}
          actions={(t) => <Box display="flex" gap={1}><Button size="small" onClick={() => setView(t)}>View answers</Button>{write && <Button size="small" variant="contained" onClick={() => openGrade(t)}>Grade</Button>}</Box>} />
      )}
      {tab === 'release' && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <DataTable rows={summary} exportName="results_summary"
              columns={[{ key: 'title', label: 'Assessment', render: (a) => <Typography variant="body2" fontWeight={600}>{a.title}</Typography> }, { key: 'n', label: 'Attempts' }, { key: 'graded', label: 'Graded' },
                { key: 'avg', label: 'Average', value: (a) => (a.avg == null ? '—' : `${a.avg}%`) }, { key: 'rel', label: 'Results', render: (a) => <StatusChip status={a.results_released ? 'released' : 'pending'} label={a.results_released ? 'Released' : 'Not released'} /> }]}
              actions={(a) => (a.results_released || !write
                ? <Button size="small" onClick={() => setPreview(a)}>Preview</Button>
                : <Button size="small" variant="contained" onClick={() => setPreview(a)}>{a.graded < a.n ? `Preview · ${a.n - a.graded} to grade` : 'Preview & release'}</Button>)} />
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Section title="Average by assessment">
              <Box height={260}><ResponsiveContainer><BarChart data={summary.filter((a) => a.avg != null)}><CartesianGrid strokeDasharray="3 3" stroke="#E5EAF2" /><XAxis dataKey="id" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 11 }} /><Tooltip labelFormatter={(id) => summary.find((a) => a.id === id)?.title} /><Bar dataKey="avg" name="Average %" fill="#6C47FF" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></Box>
            </Section>
          </Grid>
        </Grid>
      )}
      {tab === 'reeval' && (
        <DataTable rows={reevs} empty="No re-evaluation requests."
          columns={[{ key: 'requested_at', label: 'Requested' }, { key: 'student', label: 'Student', value: (r) => userName(r.student_id) }, { key: 'exam', label: 'Exam', value: (r) => find('assessments', r.assessment_id)?.title }, { key: 'reason', label: 'Reason', wrap: true },
            { key: 'score', label: 'Score', value: (r) => (r.new_score != null ? `${r.old_score} → ${r.new_score}` : r.old_score) }, { key: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> },
            { key: 'history', label: 'History', wrap: true, value: (r) => r.history.map((h) => `${h.at} ${h.by}: ${h.note}`).join(' | ') }]}
          actions={write ? (r) => r.status === 'pending' && <Button size="small" variant="contained" onClick={() => setReev(r)}>Resolve</Button> : undefined} />
      )}
      <Dialog open={Boolean(grade)} onClose={() => setGrade(null)} fullWidth maxWidth="md">
        {grade && (<>
          <DialogTitle sx={{ fontWeight: 600 }}>{userName(grade.student_id)} · {find('assessments', grade.assessment_id)?.title}</DialogTitle>
          <DialogContent dividers>
            <Alert severity="info" sx={{ mb: 2 }}>Auto-graded part: {grade.auto_score} marks. Grade the answers below.</Alert>
            {grade.manual_pending.map((qid) => { const q = find('questions', qid); return (
              <Paper key={qid} variant="outlined" sx={{ p: 2, mb: 2 }}>
                <Typography fontWeight={600}>{q.prompt}</Typography>
                {q.model_answer && <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>Marking scheme: {q.model_answer}</Typography>}
                <Box component="pre" sx={{ whiteSpace: 'pre-wrap', bgcolor: 'action.hover', p: 1.5, borderRadius: 1, mt: 1, fontFamily: q.question_type === 'coding' ? 'monospace' : 'inherit', fontSize: 14 }}>{grade.answers[qid] || '(no answer)'}</Box>
                <TextField size="small" type="number" label={`Marks (0–${q.marks})`} value={marks[qid]} onChange={(e) => setMarks({ ...marks, [qid]: e.target.value })} slotProps={{ htmlInput: { min: 0, max: q.marks, step: 0.5 } }} sx={{ mt: 1, width: 160 }} />
              </Paper>); })}
            <TextField fullWidth multiline minRows={2} label="Feedback for the student (optional)" value={fb} onChange={(e) => setFb(e.target.value)} />
          </DialogContent>
          <DialogActions sx={{ px: 3 }}><Button onClick={() => setGrade(null)}>Cancel</Button><Button variant="contained" onClick={saveGrade}>Save marks</Button></DialogActions>
        </>)}
      </Dialog>
      {preview && <ReleasePreview assessment={rows('assessments').find((x) => x.id === preview.id) || preview} canRelease={write} onClose={() => setPreview(null)} />}
      <AttemptDetail attempt={view} onClose={() => setView(null)} />
      <FormDialog open={Boolean(reev)} title="Resolve re-evaluation" initial={{ score: reev?.old_score }} onClose={() => setReev(null)} submitLabel="Save decision"
        fields={[{ name: 'score', label: 'New score', type: 'number', min: 0, required: true }, { name: 'note', label: 'Note for the history', type: 'textarea', required: true }]}
        onSubmit={async (f) => { if (!await confirm({ title: 'Save this decision?', text: 'The change is recorded in the re-evaluation history and the audit log.', ok: 'Save' })) return; await resolveReevaluation(reev.id, f.score, f.note); notify('Resolved'); setReev(null); }} />
    </Box>
  );
}

/* Module 13 (student): released results only, grades, answer review, re-evaluation */
export function StudentResults() {
  useStore();
  const { user } = useAuth();
  const [review, setReview] = useState(null);
  const [req, setReq] = useState(null);
  const list = resultsForStudent(user.id);
  const released = list.filter((t) => t.assessment.results_released);
  const defPass = (rows('college_settings')[0] || {}).pass_percentage ?? 40;
  const passOf = (t) => t.assessment.pass_percentage ?? defPass;
  const pct = (t) => Math.round((t.score / t.max_score) * 100);
  const topics = topicPerformance(user.id);
  const avg = released.length ? Math.round(released.reduce((s, t) => s + pct(t), 0) / released.length) : 0;
  const dist = ['A+', 'A', 'B+', 'B', 'C', 'F'].map((g) => ({ g, n: released.filter((t) => gradeFor(pct(t)) === g).length }));
  return (
    <Box>
      <PageHeader icon={<EmojiEventsIcon />} title="Results" subtitle="View your exam results and performance" quote="Aim high, achieve more." art="trophy" />
      <StatGrid items={[
        { label: 'Total exams', value: list.length, icon: <EmojiEventsIcon /> }, { label: 'Passed exams', value: released.filter((t) => pct(t) >= passOf(t)).length, icon: <TaskAltIcon /> },
        { label: 'Average score', value: released.length ? `${avg}%` : '—', icon: <FactCheckIcon /> }, { label: 'Overall grade', value: released.length ? gradeFor(avg) : '—', icon: <ReplayIcon /> },
      ]} />
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12 }}>
          <DataTable title="My results" rows={list} exportName="my_results"
            columns={[{ key: 'exam', label: 'Exam', value: (t) => t.assessment.title, render: (t) => <Typography variant="body2" fontWeight={600}>{t.assessment.title}</Typography> },
              { key: 'submitted_at', label: 'Submitted', nowrap: true },
              { key: 'answers', label: 'Answers', value: (t) => { if (t.score == null) return '—'; const b = attemptBreakdown(t); return b.recorded ? `${b.attempted}/${b.total} · ${b.correct} right` : '—'; } },
              { key: 'score', label: 'Score', nowrap: true, value: (t) => (t.score == null ? 'Not released' : `${t.score} / ${t.max_score}`) },
              { key: 'grade', label: 'Grade', render: (t) => (t.score == null ? '—' : <Chip size="small" label={gradeFor(pct(t))} sx={{ borderRadius: 1, bgcolor: 'rgba(108,71,255,.1)', color: '#6C47FF', fontWeight: 700 }} />) },
              { key: 'status', label: 'Status', render: (t) => (t.score == null ? <StatusChip status="pending" label="Not released" /> : <StatusChip status={pct(t) >= passOf(t) ? 'approved' : 'rejected'} label={pct(t) >= passOf(t) ? 'Pass' : 'Fail'} />) }]}
            actions={(t) => t.score != null && <MuiTooltip title="View details"><IconButton size="small" color="primary" onClick={() => setReview(t)}><VisibilityOutlinedIcon fontSize="small" /></IconButton></MuiTooltip>} />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Section title="Performance summary">
            <Grid container spacing={2.5} alignItems="center">
              <Grid size={{ xs: 12, md: 3 }} display="flex" justifyContent="center">
                <Ring value={avg} label="Overall score" />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Typography variant="subtitle2" mb={1}>Strengths & weak topics</Typography>
                {topics.length ? topics.slice(0, 6).map((x) => <Box key={x.topic} mt={1}><Typography variant="caption">{x.topic} · {x.right}/{x.total}</Typography><Meter value={x.pct} color={x.pct >= 70 ? '#22B573' : x.pct >= 40 ? '#F5A623' : '#EF4444'} /></Box>) : <Typography variant="body2" color="text.secondary">Appears after results with answers are released.</Typography>}
              </Grid>
              <Grid size={{ xs: 12, md: 5 }}>
                <Typography variant="subtitle2" mb={1}>Grade distribution</Typography>
                <Box height={180}><ResponsiveContainer><BarChart data={dist}><XAxis dataKey="g" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="n" name="Exams" fill="#7357E8" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></Box>
              </Grid>
            </Grid>
          </Section>
        </Grid>
      </Grid>
      {review && <AttemptDetail attempt={review} student showQuestions={(rows('college_settings')[0] || {}).review_after_release !== false} onClose={() => setReview(null)} onRecheck={() => { setReq(review); setReview(null); }} />}
      <FormDialog open={Boolean(req)} title="Request re-evaluation" onClose={() => setReq(null)} submitLabel="Send request" fields={[{ name: 'reason', label: 'Reason', type: 'textarea', required: true }]}
        onSubmit={async (f) => { if (!await confirm({ title: 'Request re-evaluation?', text: 'Your trainer re-checks the paper. Your score can go up or down.', ok: 'Send' })) return; await requestReevaluation(req.id, f.reason); notify('Request sent'); setReq(null); }} />
    </Box>
  );
}
