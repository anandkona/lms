import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Button, Checkbox, Chip, FormControlLabel, Grid2 as Grid, IconButton, LinearProgress, Paper, Radio, RadioGroup, Tab, Tabs, TextField, Typography } from '@mui/material';
import QuizIcon from '@mui/icons-material/Quiz';
import TimerIcon from '@mui/icons-material/Timer';
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom';
import LaptopIcon from '@mui/icons-material/Laptop';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CheckBoxIcon from '@mui/icons-material/CheckBox';
import ShieldIcon from '@mui/icons-material/Shield';
import EventIcon from '@mui/icons-material/Event';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import Swal from 'sweetalert2';
import { Empty, PageHeader, Section, StatGrid, StatusChip } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { confirm } from '../../ui/feedback';
import { find, rows } from '../../demo/db';
import { confetti } from '../../ui/confetti';
import { assessmentsForStudent, autosave, extraAttempts, myAttempts, paperForStudent, startAttempt, submitAttempt } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';
import { dateTime12, time12 } from '../../ui/time';

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function DateTile({ when }) {
  const d = new Date(when.replace(' ', 'T'));
  return <Box className="date-tile" sx={{ minWidth: 60, textAlign: 'center', borderRadius: 2, py: 0.8 }}><Typography variant="caption" color="primary" fontWeight={600}>{d.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase()}</Typography><Typography variant="h6" lineHeight={1}>{d.getDate()}</Typography></Box>;
}

/* Student exam centre */
export function ExamCenter() {
  useStore();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState('upcoming');
  const now = new Date();
  const list = assessmentsForStudent(user).map((a) => {
    const used = myAttempts(a.id, user.id).filter((t) => t.status !== 'in_progress').length;
    const open = ['scheduled', 'published', 'in_progress'].includes(a.status); // a scheduled exam opens by itself when its window starts
    const inWindow = new Date(a.start_at.replace(' ', 'T')) <= now && now <= new Date(a.end_at.replace(' ', 'T'));
    const allowed = a.attempts_allowed + extraAttempts(a.id, user.id);
    return { ...a, attempts_allowed: allowed, used, left: allowed - used, canStart: open && inWindow && allowed - used > 0, notYet: open && new Date(a.start_at.replace(' ', 'T')) > now };
  });
  const upcoming = list.filter((a) => (a.canStart || a.notYet || myAttempts(a.id, user.id).some((t) => t.status === 'in_progress')));
  const past = list.filter((a) => !upcoming.includes(a));
  const results = rows('attempts').filter((t) => t.student_id === user.id && t.status !== 'in_progress');
  const released = results.filter((t) => find('assessments', t.assessment_id)?.results_released);
  const avg = released.length ? Math.round(released.reduce((s, t) => s + t.score / t.max_score, 0) / released.length * 100) : 0;
  const shown = tab === 'upcoming' ? upcoming : past;

  const begin = async (a) => {
    const warn = (rows('college_settings')[0] || {}).tab_switch_warnings ?? 3;
    const r = await Swal.fire({ title: `Start ${a.title}?`, icon: 'info', showCancelButton: true, confirmButtonText: 'Start exam', confirmButtonColor: '#6C47FF', reverseButtons: true,
      html: `<div style="text-align:left;line-height:1.7"><b>${a.duration} minutes</b>, ${a.question_ids.length} questions. The timer does not pause.<br/>Answers save automatically.<br/><b>Do not switch tabs.</b> You get ${warn} warnings; the next switch submits your exam.<br/>Attempt ${a.used + 1} of ${a.attempts_allowed}.</div>` });
    if (r.isConfirmed) navigate(`/exams/${a.id}/take`);
  };

  return (
    <Box>
      <PageHeader icon={<QuizIcon />} title="Exams" subtitle="Take exams, view results and track your performance" quote="Give your best, achieve more." art="laptop" />
      <StatGrid items={[
        { label: 'Total exams', value: list.length, icon: <EventIcon /> }, { label: 'Upcoming / open', value: upcoming.length, icon: <EmojiEventsIcon /> },
        { label: 'Completed exams', value: new Set(results.map((t) => t.assessment_id)).size, icon: <DoneAllIcon /> }, { label: 'Average score', value: released.length ? `${avg}%` : '—', sub: 'released results only', icon: <QuizIcon /> },
      ]} />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Paper sx={{ mb: 2, px: 1 }}><Tabs value={tab} onChange={(e, v) => setTab(v)}><Tab value="upcoming" label={`Upcoming exams (${upcoming.length})`} /><Tab value="past" label={`Past exams (${past.length})`} /><Tab value="results" label="Results" onClick={() => navigate('/results')} /></Tabs></Paper>
          <Paper sx={{ p: 1 }}>
            {shown.length ? shown.map((a) => (
              <Box key={a.id} display="flex" alignItems="center" gap={2} p={1.5} borderBottom="1px solid" borderColor="divider" flexWrap="wrap">
                <DateTile when={a.start_at} />
                <Box flexGrow={1} minWidth={200}>
                  <Typography fontWeight={600}>{a.title}</Typography>
                  <Typography variant="body2" color="text.secondary" display="flex" gap={2} flexWrap="wrap"><span>⏱ {time12(a.start_at.slice(11))} – {dateTime12(a.end_at)}</span><span>⌛ {a.duration} min</span><span>{a.question_ids.length} questions</span><span>Attempts {a.used}/{a.attempts_allowed}</span></Typography>
                </Box>
                <Chip icon={<LaptopIcon />} label="Online exam" size="small" color="primary" variant="outlined" />
                {a.canStart ? <Button variant="contained" onClick={() => begin(a)}>{myAttempts(a.id, user.id).some((t) => t.status === 'in_progress') ? 'Resume exam' : '▶ Start exam'}</Button>
                  : a.notYet ? <Button variant="outlined" disabled>Opens {dateTime12(a.start_at)}</Button>
                    : a.results_released ? <Button variant="outlined" onClick={() => navigate('/results')}>View result</Button> : <StatusChip status={a.used ? 'submitted' : a.status} label={a.used ? 'Submitted · result pending' : undefined} />}
              </Box>
            )) : <Empty text={tab === 'upcoming' ? 'No upcoming exams.' : 'No past exams.'} art="laptop" />}
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Section title="Exam instructions" icon={<ShieldIcon />}>
            {['Read all questions carefully before answering.', 'Do not switch tabs during the exam.', 'Answers save automatically every few seconds.', 'Submit before time runs out to avoid loss of marks.'].map((t) => (
              <Box key={t} display="flex" gap={1} py={0.6}><CheckBoxIcon color="primary" fontSize="small" /><Typography variant="body2">{t}</Typography></Box>
            ))}
          </Section>
        </Grid>
      </Grid>
    </Box>
  );
}

/* The exam runner */
export function ExamRunner() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const a = find('assessments', id);
  const maxWarn = (rows('college_settings')[0] || {}).tab_switch_warnings ?? 3;
  const [attempt, setAttempt] = useState(null);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState({});
  const [cur, setCur] = useState(0);
  const [left, setLeft] = useState(null);
  const [switches, setSwitches] = useState(0);
  const [saved, setSaved] = useState('');
  const done = useRef(false);
  const lastAway = useRef(0);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const paper = useMemo(() => (a && attempt ? paperForStudent(a, attempt.seed) : []), [a, attempt]);

  useEffect(() => {
    if (!a) return;
    startAttempt(a).then((t) => {
      setAttempt((cur) => cur || t);
      setAnswers((cur) => ({ ...(t.answers || {}), ...cur })); // never drop an answer given while the server was replying
      setSwitches((cur) => Math.max(cur, t.tab_switches || 0));
    }).catch((e) => setError(e.message));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = useCallback(async (reason) => {
    if (done.current || !attempt) return;
    done.current = true;
    try { await submitAttempt(attempt.id, answersRef.current, reason); } catch (e) {
      done.current = false; // let the student (or the timer) try again; the answers stay on screen
      await Swal.fire({ icon: 'error', title: 'Not submitted yet', text: `${e.message} Your answers are still here; press Submit again.`, confirmButtonText: 'OK' });
      return;
    }
    if (reason === 'manual') confetti();
    await Swal.fire({ icon: reason === 'manual' ? 'success' : 'warning', title: { manual: 'Exam submitted', time: 'Time is up', tab: 'Exam submitted automatically' }[reason],
      text: { manual: 'Your answers are saved.', time: 'Your answers were submitted when the timer ran out.', tab: `You switched away from the exam more than ${maxWarn} times.` }[reason] + ' Results appear once your college releases them.', confirmButtonText: 'Go to exams' });
    navigate('/exams', { replace: true });
  }, [attempt, maxWarn, navigate]);

  // countdown from the attempt start; auto-submit when it reaches zero
  useEffect(() => {
    if (!attempt) return undefined;
    const end = new Date(attempt.started_at).getTime() + a.duration * 60000;
    const tick = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); setLeft(s); if (!s) finish('time'); };
    tick(); const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [attempt, a, finish]);

  // autosave whenever answers change, and every 10 seconds
  useEffect(() => {
    if (!attempt || done.current) return undefined;
    const save = () => { autosave(attempt.id, answers, switches); setSaved(new Date().toLocaleTimeString('en-GB')); };
    const t = setTimeout(save, 400), iv = setInterval(save, 10000);
    return () => { clearTimeout(t); clearInterval(iv); };
  }, [answers, switches, attempt]);

  // tab-switch protection: warnings, then auto-submit
  useEffect(() => {
    if (!attempt) return undefined;
    let pending = false;
    const away = () => {
      if (done.current || Date.now() - lastAway.current < 1500) return;
      lastAway.current = Date.now();
      setSwitches((n) => { const k = n + 1; if (k > maxWarn) finish('tab'); else pending = k; return k; });
    };
    const back = () => {
      if (!pending || done.current) return;
      const k = pending; pending = false;
      Swal.fire({ icon: 'warning', title: `Warning ${k} of ${maxWarn}: you left the exam`, confirmButtonText: 'Back to my exam',
        text: k < maxWarn ? `Switching tabs or windows is not allowed. ${maxWarn - k} warning(s) left before your exam is submitted automatically.` : 'This was your last warning. If you switch again, your exam is submitted.' });
    };
    const vis = () => (document.hidden ? away() : back());
    const unload = (e) => { e.preventDefault(); e.returnValue = ''; };
    document.addEventListener('visibilitychange', vis); window.addEventListener('blur', away); window.addEventListener('focus', back); window.addEventListener('beforeunload', unload);
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('blur', away); window.removeEventListener('focus', back); window.removeEventListener('beforeunload', unload); };
  }, [attempt, maxWarn, finish]);

  if (!a) return <Alert severity="error">Exam not found.</Alert>;
  if (error) return <Alert severity="error" action={<Button onClick={() => navigate('/exams')}>Back</Button>}>{error}</Alert>;
  if (!attempt || left == null) return <LinearProgress />;
  const q = paper[cur];
  const answered = paper.filter((x) => { const v = answers[x.id]; return v != null && v !== '' && !(Array.isArray(v) && !v.length); }).length;
  const setAns = (v) => setAnswers({ ...answers, [q.id]: v });
  const submit = async () => {
    const un = paper.length - answered;
    if (await confirm({ title: 'Submit your exam?', text: `You answered ${answered} of ${paper.length} questions.${un ? ` ${un} unanswered.` : ''} You cannot change answers after submitting.`, ok: 'Submit exam' })) finish('manual');
  };

  return (
    <Box>
      <Paper sx={{ p: 2, mb: 2, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', position: 'sticky', top: 72, zIndex: 5 }}>
        <Box flexGrow={1}><Typography variant="h6">{a.title}</Typography><Typography variant="caption" color="text.secondary">Autosaved {saved || '—'} · Attempt {myAttempts(a.id, user.id).length} of {a.attempts_allowed}</Typography></Box>
        <Chip icon={<ShieldIcon />} color={switches ? (switches >= maxWarn ? 'error' : 'warning') : 'default'} label={`Tab switches ${switches}/${maxWarn}`} />
        <Chip icon={<TimerIcon />} color={left < 60 ? 'error' : 'primary'} sx={{ fontSize: 18, height: 38, px: 1, fontWeight: 600 }} label={fmt(left)} />
        <Button variant="contained" onClick={submit}>Submit exam</Button>
      </Paper>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 3 }}>
            {q.section && <Chip size="small" color="primary" label={`Section ${[...new Set(paper.map((x) => x.section))].indexOf(q.section) + 1}: ${q.section}`} sx={{ mb: 1 }} />}
            <Typography variant="body2" color="text.secondary">Question {cur + 1} of {paper.length} · {q.marks} mark{q.marks > 1 ? 's' : ''}</Typography>
            <Typography variant="h6" my={1.5}>{q.prompt}</Typography>
            {['mcq', 'truefalse'].includes(q.question_type) && (
              <RadioGroup value={answers[q.id]?.[0] ?? ''} onChange={(e) => setAns([Number(e.target.value)])}>
                {q.options.map((o, i) => <FormControlLabel key={i} value={i} control={<Radio />} label={o} sx={{ border: '1px solid', borderColor: answers[q.id]?.[0] === i ? 'primary.main' : 'divider', borderRadius: 2, mx: 0, mb: 1, pr: 2, bgcolor: answers[q.id]?.[0] === i ? '#F3F0FF' : 'transparent' }} />)}
              </RadioGroup>
            )}
            {q.question_type === 'multi' && q.options.map((o, i) => {
              const v = answers[q.id] || [];
              return <FormControlLabel key={i} control={<Checkbox checked={v.includes(i)} onChange={(e) => setAns(e.target.checked ? [...v, i] : v.filter((x) => x !== i))} />} label={o} sx={{ display: 'flex', border: '1px solid', borderColor: v.includes(i) ? 'primary.main' : 'divider', borderRadius: 2, mx: 0, mb: 1 }} />;
            })}
            {q.question_type === 'fill' && <TextField fullWidth label="Your answer" value={answers[q.id] || ''} onChange={(e) => setAns(e.target.value)} />}
            {['short', 'long'].includes(q.question_type) && <TextField fullWidth multiline minRows={q.question_type === 'long' ? 8 : 3} label="Your answer" value={answers[q.id] || ''} onChange={(e) => setAns(e.target.value)} />}
            {q.question_type === 'coding' && (
              <Box>
                {q.test_cases?.[0] && <Alert severity="info" sx={{ mb: 1.5 }}>Sample: input <code>{q.test_cases[0].input}</code> → output <code>{q.test_cases[0].output}</code>. Hidden test cases run in the isolated sandbox after you submit.</Alert>}
                <TextField fullWidth multiline minRows={12} value={answers[q.id] || ''} onChange={(e) => setAns(e.target.value)} placeholder={`# ${q.language || 'python'}\n`} sx={{ '& textarea': { fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 14 } }} />
              </Box>
            )}
            <Box display="flex" justifyContent="space-between" mt={3}>
              <Button startIcon={<ChevronLeftIcon />} disabled={cur === 0} onClick={() => setCur(cur - 1)}>Previous</Button>
              {cur < paper.length - 1 ? <Button variant="contained" endIcon={<ChevronRightIcon />} onClick={() => setCur(cur + 1)}>Next</Button> : <Button variant="contained" onClick={submit}>Submit exam</Button>}
            </Box>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Section title="Questions" icon={<HourglassBottomIcon />}>
            <Box display="grid" gridTemplateColumns="repeat(5,1fr)" gap={1}>
              {paper.map((x, i) => { const v = answers[x.id]; const ok = v != null && v !== '' && !(Array.isArray(v) && !v.length);
                const head = x.section && (i === 0 || paper[i - 1].section !== x.section) ? <Typography key={`h${i}`} variant="caption" fontWeight={600} color="primary" sx={{ gridColumn: '1 / -1', mt: i ? 1 : 0 }}>{x.section}</Typography> : null;
                if (head) return [head, <IconButton key={x.id} onClick={() => setCur(i)} sx={{ borderRadius: 2, fontSize: 14, fontWeight: 600, border: '1px solid', borderColor: i === cur ? 'primary.main' : 'divider', bgcolor: i === cur ? 'primary.main' : ok ? '#ECFDF5' : 'transparent', color: i === cur ? '#fff' : ok ? 'success.main' : 'text.secondary' }}>{i + 1}</IconButton>];
                return <IconButton key={x.id} onClick={() => setCur(i)} sx={{ borderRadius: 2, fontSize: 14, fontWeight: 600, border: '1px solid', borderColor: i === cur ? 'primary.main' : 'divider', bgcolor: i === cur ? 'primary.main' : ok ? '#ECFDF5' : 'transparent', color: i === cur ? '#fff' : ok ? 'success.main' : 'text.secondary', '&:hover': { bgcolor: i === cur ? 'primary.dark' : 'action.hover' } }}>{i + 1}</IconButton>; })}
            </Box>
            <Typography variant="body2" color="text.secondary" mt={2}>{answered} of {paper.length} answered</Typography>
            <LinearProgress variant="determinate" value={(answered / paper.length) * 100} sx={{ mt: 1, height: 6, borderRadius: 3 }} />
          </Section>
        </Grid>
      </Grid>
    </Box>
  );
}
