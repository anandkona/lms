/* Results preview (Evaluation & Results): before results go to students, the trainer sees every attempt —
   questions attempted, right, wrong, skipped, written answers, time taken, score, grade, pass or fail, and warnings —
   can open any student's answers question by question, ticks "I have checked these results", then confirms the release. */
import React, { useMemo, useState } from 'react';
import { Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid2 as Grid, Paper, Tooltip, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import EditNoteIcon from '@mui/icons-material/EditNote';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import DataTable from '../../ui/DataTable';
import { find, rows } from '../../demo/db';
import { attemptBreakdown, releaseResults, studentsForAssessment, userName } from '../../demo/lms';
import { run } from '../../ui/feedback';

const STATUS = {
  correct: { label: 'Right', color: '#16A34A', bg: 'rgba(16,185,129,.12)', icon: <CheckCircleIcon sx={{ fontSize: 16 }} /> },
  wrong: { label: 'Wrong', color: '#DC2626', bg: 'rgba(239,68,68,.12)', icon: <CancelIcon sx={{ fontSize: 16 }} /> },
  skipped: { label: 'Not answered', color: '#64748B', bg: 'rgba(100,116,139,.14)', icon: <RemoveCircleOutlineIcon sx={{ fontSize: 16 }} /> },
  graded: { label: 'Written · graded', color: '#4F46E5', bg: 'rgba(99,102,241,.12)', icon: <EditNoteIcon sx={{ fontSize: 16 }} /> },
  pending: { label: 'Written · to grade', color: '#E11D48', bg: 'rgba(245,158,11,.1)', icon: <EditNoteIcon sx={{ fontSize: 16 }} /> },
  notrecorded: { label: 'Answer not recorded', color: '#64748B', bg: 'rgba(100,116,139,.14)', icon: <HelpOutlineIcon sx={{ fontSize: 16 }} /> },
  unknown: { label: 'Key not available', color: '#64748B', bg: 'rgba(100,116,139,.14)', icon: <HelpOutlineIcon sx={{ fontSize: 16 }} /> },
};
const dash = (n) => (n == null ? '—' : n);
const fmt = (n) => (n == null ? '—' : Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, ''));
const letters = (q, v) => {
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '—';
  if ((q.options || []).length && (Array.isArray(v) || typeof v === 'number')) return [].concat(v).map((i) => `${String.fromCharCode(65 + Number(i))}. ${q.options[Number(i)] ?? ''}`).join('  ·  ');
  return String(v);
};
const roll = (id) => find('users', id)?.roll_number || '';

function Stat({ label, value, sub, color }) {
  return (
    <Paper variant="outlined" sx={{ p: 1.5, height: '100%' }}>
      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{label}</Typography>
      <Typography sx={{ fontSize: 22, fontWeight: 600, color: color || 'text.primary', lineHeight: 1.3 }}>{value}</Typography>
      {sub && <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{sub}</Typography>}
    </Paper>
  );
}

/* One student's attempt, question by question */
export function AttemptDetail({ attempt, onClose, student = false, showQuestions = true, onRecheck }) {
  if (!attempt) return null;
  const a = find('assessments', attempt.assessment_id);
  const b = attemptBreakdown(attempt);
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle sx={{ fontWeight: 600 }}>
        {student ? a?.title : userName(attempt.student_id)} <Typography component="span" color="text.secondary">{student ? `· your result${attempt.submitted_at ? ` · ${attempt.submitted_at}` : ''}` : `· ${roll(attempt.student_id)} · ${a?.title}`}</Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={1.5} mb={2}>
          <Grid size={{ xs: 6, sm: 3 }}><Stat label="Attempted" value={b.recorded ? `${b.attempted} / ${b.total}` : '—'} sub={b.recorded ? 'questions answered' : 'not recorded'} /></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><Stat label="Right · Wrong" value={b.recorded ? `${b.correct} · ${b.wrong}` : '—'} sub={b.recorded ? `${b.skipped} not answered${b.written ? ` · ${b.written} written` : ''}` : 'not recorded'} /></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><Stat label="Time taken" value={b.timeText || '—'} sub={b.limit ? `of ${b.limit} min allowed` : undefined} /></Grid>
          <Grid size={{ xs: 6, sm: 3 }}><Stat label="Score" value={b.score != null ? `${fmt(b.score)} / ${fmt(b.max)}` : `${fmt(b.autoScore)} + ?`} sub={b.pct != null ? `${b.pct}% · grade ${b.grade} · ${b.passed ? 'passed' : 'failed'}` : 'written answers still to grade'} color={b.passed === false ? '#DC2626' : b.passed ? '#16A34A' : undefined} /></Grid>
        </Grid>
        {!b.recorded && <Alert severity="info" sx={{ mb: 2 }}>{student ? 'This result was imported with the score only, so your answers for it are not available.' : 'Imported result: only the score was kept, so the answers this student chose are not available. Exams taken in the app record every answer and the time taken.'}</Alert>}
        {!showQuestions && <Alert severity="info" sx={{ mb: 2 }}>Your college shows the summary only; the question-by-question review is turned off.</Alert>}
        {(b.autoSubmitted || b.late || b.tabSwitches > 0) && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {[b.autoSubmitted && `Submitted automatically${b.reason === 'tab' ? ' (left the exam tab too often)' : b.reason === 'time' ? ' (time ran out)' : ''}`, b.late && 'Submitted after the time limit', b.tabSwitches > 0 && `Switched tabs ${b.tabSwitches} time(s)`].filter(Boolean).join(' · ')}
          </Alert>
        )}
        {showQuestions && b.items.map((x) => {
          const lost = !b.recorded && x.status === 'skipped'; // imported score-only result
          const s = lost ? STATUS.notrecorded : STATUS[x.status];
          return (
            <Paper key={x.q.id} variant="outlined" sx={{ p: 1.75, mb: 1.25, borderLeft: `4px solid ${s.color}` }}>
              <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1.5}>
                <Typography fontWeight={600} fontSize={14.5}>{x.n}. {x.q.prompt}</Typography>
                <Box display="flex" alignItems="center" gap={1} flexShrink={0}>
                  <Chip size="small" icon={s.icon} label={s.label} sx={{ bgcolor: s.bg, color: s.color, '& .MuiChip-icon': { color: s.color } }} />
                  <Typography sx={{ fontSize: 13, fontWeight: 600, minWidth: 64, textAlign: 'right', color: x.earned < 0 ? '#DC2626' : 'text.primary' }}>{lost ? '—' : x.earned == null ? '?' : fmt(x.earned)} / {fmt(x.marks)}</Typography>
                </Box>
              </Box>
              <Typography sx={{ fontSize: 13.5, mt: 0.75, whiteSpace: 'pre-wrap' }}><Box component="span" color="text.secondary">{student ? 'Your answer: ' : "Student's answer: "}</Box>{letters(x.q, x.given)}</Typography>
              {Array.isArray(x.q.answer) && ['correct', 'wrong', 'skipped'].includes(x.status) && (
                <Typography sx={{ fontSize: 13.5, mt: 0.25 }}><Box component="span" color="text.secondary">Correct answer: </Box>{x.q.question_type === 'fill' ? x.q.answer.join(' / ') : letters(x.q, x.q.answer)}</Typography>
              )}
            </Paper>
          );
        })}
        {showQuestions && student && b.items.some((x) => x.status === 'unknown' || (['correct', 'wrong'].includes(x.status) && !Array.isArray(x.q.answer))) && (
          <Typography variant="caption" color="text.secondary" display="block" mb={1}>Some correct answers are hidden until every exam that uses those questions has released its results.</Typography>
        )}
        {attempt.feedback && <Alert severity="info">Trainer's feedback: {attempt.feedback}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, justifyContent: onRecheck ? 'space-between' : 'flex-end' }}>
        {onRecheck && <Button onClick={onRecheck}>Think a mark is wrong? Ask for re-check</Button>}
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

/* Every attempt of one exam, checked before the results are released */
export function ReleasePreview({ assessment, onClose, canRelease }) {
  const [checked, setChecked] = useState(false);
  const [detail, setDetail] = useState(null);
  const a = assessment;
  const list = useMemo(() => (a ? rows('attempts').filter((t) => t.assessment_id === a.id && t.status !== 'in_progress').map((t) => ({ ...t, b: attemptBreakdown(t) })) : []), [a]);
  if (!a) return null;
  const graded = list.filter((t) => t.status === 'graded');
  const pending = list.length - graded.length;
  const pcts = graded.map((t) => t.b.pct).filter((p) => p != null);
  const avg = pcts.length ? Math.round(pcts.reduce((s, p) => s + p, 0) / pcts.length * 10) / 10 : null;
  const passed = graded.filter((t) => t.b.passed).length;
  const tookIds = new Set(list.map((t) => t.student_id));
  const absent = studentsForAssessment(a).filter((u) => !tookIds.has(u.id));
  const first = list[0]?.b;
  const total = first?.max ?? 0;
  const release = async () => { if (await run(() => releaseResults(a.id), 'Results released to students')) onClose(); };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xl">
      <DialogTitle sx={{ fontWeight: 600 }}>
        Results preview · {a.title}
        <Typography color="text.secondary" fontSize={13.5}>
          {first ? `${first.total} questions · ${fmt(total)} marks` : 'No attempts yet'} · pass mark {a.pass_percentage ?? first?.passMark ?? 40}% · {Number(a.negative_marking) ? `negative marking ${a.negative_marking} of a question's marks` : 'no negative marking'} · {a.duration} min
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={1.5} mb={2}>
          <Grid size={{ xs: 6, md: 2 }}><Stat label="Took the exam" value={list.length} sub={`${absent.length} did not attempt`} /></Grid>
          <Grid size={{ xs: 6, md: 2 }}><Stat label="Graded" value={`${graded.length} / ${list.length}`} sub={pending ? `${pending} still to grade` : 'all graded'} color={pending ? '#E11D48' : '#16A34A'} /></Grid>
          <Grid size={{ xs: 6, md: 2 }}><Stat label="Class average" value={avg != null ? `${avg}%` : '—'} /></Grid>
          <Grid size={{ xs: 6, md: 2 }}><Stat label="Highest · Lowest" value={pcts.length ? `${Math.max(...pcts)}% · ${Math.min(...pcts)}%` : '—'} /></Grid>
          <Grid size={{ xs: 6, md: 2 }}><Stat label="Passed" value={passed} color="#16A34A" sub={`of ${graded.length} graded`} /></Grid>
          <Grid size={{ xs: 6, md: 2 }}><Stat label="Failed" value={graded.length - passed} color={graded.length - passed ? '#DC2626' : undefined} /></Grid>
        </Grid>
        {list.some((t) => !t.b.recorded) && <Alert severity="info" sx={{ mb: 2 }}>Some results were imported from the old data with the score only, so their answer counts and time show "—".</Alert>}
        {pending > 0 && <Alert severity="warning" sx={{ mb: 2 }}>{pending} attempt(s) have written answers still to grade (Manual evaluation tab). Results can be released once every attempt is graded.</Alert>}
        <DataTable dense rows={list} exportName={`results_${a.title}`} empty="No one has submitted this exam yet."
          columns={[
            { key: 'student', label: 'Student', value: (t) => `${userName(t.student_id)} ${roll(t.student_id)}`, render: (t) => <Box><Typography variant="body2" fontWeight={600}>{userName(t.student_id)}</Typography><Typography variant="caption" color="text.secondary">{roll(t.student_id)}</Typography></Box> },
            { key: 'attempted', label: 'Attempted', value: (t) => (t.b.recorded ? `${t.b.attempted}/${t.b.total}` : '—') },
            { key: 'right', label: 'Right', value: (t) => t.b.correct, render: (t) => <Typography variant="body2" color="#16A34A" fontWeight={600}>{dash(t.b.correct)}</Typography> },
            { key: 'wrong', label: 'Wrong', value: (t) => t.b.wrong, render: (t) => <Typography variant="body2" color={t.b.wrong ? '#DC2626' : 'text.secondary'} fontWeight={600}>{dash(t.b.wrong)}</Typography> },
            { key: 'skipped', label: 'Skipped', value: (t) => dash(t.b.skipped) },
            { key: 'written', label: 'Written', value: (t) => (t.b.written ? (t.b.writtenPending ? `${t.b.writtenPending} to grade` : `${t.b.written} graded`) : '—') },
            { key: 'time', label: 'Time taken', value: (t) => t.b.timeText || '—' },
            { key: 'score', label: 'Score', value: (t) => (t.b.score != null ? `${fmt(t.b.score)} / ${fmt(t.b.max)}` : `${fmt(t.b.autoScore)} + ?`) },
            { key: 'pct', label: '%', value: (t) => (t.b.pct != null ? `${t.b.pct}%` : '—') },
            { key: 'grade', label: 'Grade', value: (t) => t.b.grade || '—' },
            { key: 'result', label: 'Result', value: (t) => (t.b.passed == null ? 'pending' : t.b.passed ? 'Pass' : 'Fail'), render: (t) => (t.b.passed == null ? <Chip size="small" label="To grade" sx={{ bgcolor: 'rgba(245,158,11,.1)', color: '#E11D48' }} /> : <Chip size="small" label={t.b.passed ? 'Pass' : 'Fail'} sx={{ bgcolor: t.b.passed ? 'rgba(16,185,129,.12)' : '#FEF2F2', color: t.b.passed ? '#16A34A' : '#DC2626', fontWeight: 600 }} />) },
            { key: 'flags', label: 'Warnings', value: (t) => [t.b.autoSubmitted && 'auto-submitted', t.b.late && 'late', t.b.tabSwitches && `${t.b.tabSwitches} tab switches`].filter(Boolean).join(', '), render: (t) => { const w = [t.b.autoSubmitted && (t.b.reason === 'tab' ? 'Auto-submitted (tabs)' : 'Auto-submitted'), t.b.late && 'Late', t.b.tabSwitches && `${t.b.tabSwitches} tab switches`].filter(Boolean); return w.length ? <Tooltip title={w.join(' · ')}><Chip size="small" label={w[0]} sx={{ bgcolor: 'rgba(245,158,11,.1)', color: '#B45309' }} /></Tooltip> : <Typography variant="caption" color="text.secondary">—</Typography>; } },
          ]}
          actions={(t) => <Button size="small" onClick={() => setDetail(t)}>View answers</Button>} />
        {absent.length > 0 && (
          <Typography variant="body2" color="text.secondary" mt={1.5}>
            Did not attempt ({absent.length}): {absent.slice(0, 20).map((u) => `${u.full_name}${u.roll_number ? ` (${u.roll_number})` : ''}`).join(', ')}{absent.length > 20 ? ` and ${absent.length - 20} more` : ''}
          </Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        {a.results_released ? <Typography variant="body2" color="success.main" fontWeight={600}>These results were released to students.</Typography> : canRelease ? (
          <FormControlLabel control={<Checkbox checked={checked} onChange={(e) => setChecked(e.target.checked)} disabled={pending > 0 || !list.length} />}
            label={<Typography variant="body2">I have checked these results. Release them to the {list.length} student(s) who took the exam.</Typography>} />
        ) : <span />}
        <Box display="flex" gap={1}>
          <Button onClick={onClose}>Close</Button>
          {canRelease && !a.results_released && <Button variant="contained" disabled={!checked || pending > 0 || !list.length} onClick={release}>Confirm & release</Button>}
        </Box>
      </DialogActions>
      <AttemptDetail attempt={detail} onClose={() => setDetail(null)} />
    </Dialog>
  );
}
