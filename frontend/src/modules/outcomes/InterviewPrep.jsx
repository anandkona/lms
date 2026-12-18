/* AI Interview Prep (student): an AI interviewer agent asks one question at a time, adapts the difficulty to
   each answer, scores it out of 10 with feedback and a model answer, then gives a final report that is saved
   to placement readiness. Answers can be typed or spoken (browser speech recognition, where available). */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Avatar, Box, Button, Chip, Collapse, FormControlLabel, Grid2 as Grid, IconButton, LinearProgress, Paper, Switch, TextField, Tooltip, Typography } from '@mui/material';
import { motion } from 'framer-motion';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import MicIcon from '@mui/icons-material/Mic';
import StopCircleOutlinedIcon from '@mui/icons-material/StopCircleOutlined';
import SendIcon from '@mui/icons-material/Send';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import ReplayIcon from '@mui/icons-material/Replay';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import Groups2OutlinedIcon from '@mui/icons-material/Groups2Outlined';
import CoffeeOutlinedIcon from '@mui/icons-material/CoffeeOutlined';
import DataObjectIcon from '@mui/icons-material/DataObject';
import StorageOutlinedIcon from '@mui/icons-material/StorageOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import LanguageIcon from '@mui/icons-material/Language';
import HistoryIcon from '@mui/icons-material/History';
import { PageHeader, Ring, Section, Meter } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { run } from '../../ui/feedback';
import { COLORS } from '../../theme/theme';
import { aiLimit, aiUsageToday, evaluateInterviewAnswer, myAiInterviews, saveAiInterview, startAiInterview } from '../../demo/lms';
import { TRACKS, interviewReport, interviewerLine, nextQuestion } from '../../demo/aiEngine';
import { AI_GRADIENT, AiAvatar, Markdown, ThinkingDots } from '../../ui/ai';

const TRACK_ICON = { hr: <Groups2OutlinedIcon />, java: <CoffeeOutlinedIcon />, python: <DataObjectIcon />, dbms: <StorageOutlinedIcon />, dsa: <AccountTreeOutlinedIcon />, web: <LanguageIcon /> };
const TRACK_COLOR = { hr: '#EC4899', java: '#F97316', python: '#0EA5E9', dbms: '#22B573', dsa: '#4F46E5', web: '#818CF8' };
const LEVEL = { 1: 'Basic', 2: 'Intermediate', 3: 'Advanced' };
const scoreColor = (s) => (s >= 8 ? '#22B573' : s >= 6 ? COLORS.primary : s >= 4 ? '#F43F5E' : '#EF4444');
const Speech = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

function speak(text, on) {
  if (!on || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.rate = 1; u.lang = 'en-IN';
  window.speechSynthesis.speak(u);
}

/* The interviewer "types" a new message: dots first, then the text appears with a cursor (like a live AI) */
function Typewriter({ text, onDone }) {
  const [n, setN] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 650 + Math.random() * 400); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (!ready) return undefined;
    if (n >= text.length) { onDone?.(); return undefined; }
    const step = Math.max(1, Math.round(text.length / 140)) + Math.floor(Math.random() * 2);
    const t = setTimeout(() => setN((x) => Math.min(text.length, x + step)), 14 + Math.random() * 18);
    return () => clearTimeout(t);
  }, [ready, n, text]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ready) return <ThinkingDots label="Interviewer is typing" />;
  return <Markdown text={text.slice(0, n)} streaming={n < text.length} />;
}

function Bubble({ from, children, typing = false }) {
  const ai = from === 'ai';
  return (
    <Box component={motion.div} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
      sx={{ display: 'flex', gap: 1.25, mb: 2, flexDirection: ai ? 'row' : 'row-reverse', alignItems: 'flex-start' }}>
      {ai ? <AiAvatar size={34} active={typing} /> : <Avatar sx={{ width: 34, height: 34, bgcolor: 'rgba(99,102,241,.2)', color: COLORS.primary }}><PersonOutlineIcon fontSize="small" /></Avatar>}
      <Box sx={{ maxWidth: '82%', px: 1.75, py: 1.1, borderRadius: 3, borderTopLeftRadius: ai ? 4 : 14, borderTopRightRadius: ai ? 14 : 4,
        ...(ai ? { bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', boxShadow: '0 2px 10px rgba(30,27,75,.04)' } : { background: AI_GRADIENT, color: '#fff', whiteSpace: 'pre-line' }),
        fontSize: 14.5, lineHeight: 1.6 }}>{typeof children === 'string' && ai ? <Markdown text={children} /> : children}</Box>
    </Box>
  );
}

/* score that counts up from 0 */
function CountUp({ to }) {
  const [v, setV] = useState(0);
  useEffect(() => { let x = 0; const t = setInterval(() => { x += 1; setV(Math.min(to, x)); if (x >= to) clearInterval(t); }, 70); return () => clearInterval(t); }, [to]);
  return v;
}

/* moving bars while the microphone is listening */
const VoiceBars = () => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: '3px', height: 18 }}>
    {[0, 1, 2, 3, 4].map((i) => <Box key={i} component={motion.span} animate={{ height: [4, 16, 6, 12, 4] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.12 }} sx={{ width: 3, borderRadius: 2, bgcolor: '#EF4444', display: 'block' }} />)}
  </Box>
);

function FeedbackCard({ ev }) {
  const [open, setOpen] = useState(false);
  const c = scoreColor(ev.score);
  return (
    <Box component={motion.div} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }}
      sx={{ ml: { sm: 5.5 }, mb: 2.5, p: 2, borderRadius: 3, border: '1px solid', borderColor: `${c}55`, background: `linear-gradient(135deg, ${c}12, transparent 60%)` }}>
      <Box display="flex" alignItems="center" gap={1.5} mb={1.25} flexWrap="wrap">
        <Box component={motion.div} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} sx={{ width: 52, height: 52, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: c, color: '#fff', fontWeight: 600, fontSize: 18, boxShadow: `0 6px 16px ${c}55` }}><CountUp to={ev.score} /></Box>
        <Box flexGrow={1}><Typography fontWeight={700} sx={{ color: c }}>{ev.verdict}</Typography><Typography variant="caption" color="text.secondary">Score out of 10 · {ev.words} words</Typography></Box>
        <Tooltip title={ev.source === 'live' ? 'Scored by the live AI model' : 'The AI model was busy, so the built-in scorer was used'}><Chip size="small" icon={<AiAvatar size={16} />} label={ev.source === 'live' ? 'AI feedback' : 'AI feedback · built-in'} variant="outlined" sx={{ fontSize: 11.5, pl: 0.5 }} /></Tooltip>
      </Box>
      {ev.covered.length > 0 && <Box display="flex" gap={0.75} flexWrap="wrap" mb={1}>{ev.covered.map((p) => <Chip key={p} size="small" icon={<CheckCircleOutlineIcon />} label={p} sx={{ bgcolor: 'rgba(34,181,115,.16)', color: (t) => (t.palette.mode === 'dark' ? '#4ADE80' : '#15803D'), '& svg': { color: '#22B573' } }} />)}</Box>}
      {ev.missed.length > 0 && <Box display="flex" gap={0.75} flexWrap="wrap" mb={1}>{ev.missed.map((p) => <Chip key={p} size="small" icon={<ErrorOutlineIcon />} label={`Missed: ${p}`} sx={{ bgcolor: 'rgba(245,158,11,.16)', color: (t) => (t.palette.mode === 'dark' ? '#FBBF24' : '#B45309'), '& svg': { color: '#F43F5E' } }} />)}</Box>}
      {[...ev.strengths, ...ev.improve].map((t) => <Typography key={t} variant="body2" sx={{ display: 'flex', gap: 0.75, mt: 0.5 }}><LightbulbOutlinedIcon sx={{ fontSize: 17, color: COLORS.primary, mt: '2px' }} />{t}</Typography>)}
      <Button size="small" onClick={() => setOpen(!open)} sx={{ mt: 1, px: 0 }}>{open ? 'Hide model answer' : 'Show model answer'}</Button>
      <Collapse in={open}><Typography variant="body2" sx={{ mt: 0.5, p: 1.5, borderRadius: 2, bgcolor: 'action.hover', lineHeight: 1.7 }}>{ev.ideal}</Typography></Collapse>
    </Box>
  );
}

export default function InterviewPrep() {
  useStore();
  const [phase, setPhase] = useState('setup');
  const [track, setTrack] = useState('hr');
  const [total, setTotal] = useState(4);
  const [voice, setVoice] = useState(false);
  const [asked, setAsked] = useState([]);
  const [current, setCurrent] = useState(null);
  const [log, setLog] = useState([]);
  const [results, setResults] = useState([]);
  const [answer, setAnswer] = useState('');
  const [evaluated, setEvaluated] = useState(false);
  const [listening, setListening] = useState(false);
  const [report, setReport] = useState(null);
  const [thinking, setThinking] = useState(false);
  const [typed, setTyped] = useState(() => new Set()); // interviewer messages already typed out
  const recRef = useRef(null);
  const endRef = useRef(null);
  const history = myAiInterviews();
  const maxQ = TRACKS[track].questions.length;

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [log, evaluated, typed, thinking]);
  useEffect(() => () => { recRef.current?.stop(); window.speechSynthesis?.cancel(); }, []);

  const ask = (q, n, lastScore, prevLog) => {
    const line = `${interviewerLine(n, lastScore)}\n\n${q.q}`;
    setCurrent(q); setAsked((a) => [...a, q.idx]); setEvaluated(false); setAnswer('');
    setLog([...prevLog, { from: 'ai', text: line, level: q.level }]);
    speak(q.q, voice);
  };

  const start = async () => {
    const ok = await run(() => startAiInterview(TRACKS[track].label));
    if (!ok) return;
    setAsked([]); setResults([]); setReport(null); setTyped(new Set()); setPhase('live');
    const q = nextQuestion(track, [], null);
    setTimeout(() => ask(q, 0, null, []), 0);
  };

  const submit = async () => {
    if (!answer.trim() || thinking) return;
    recRef.current?.stop();
    const text = answer.trim();
    setLog((l) => [...l, { from: 'me', text }]);
    setAnswer(''); setThinking(true);
    const ev = await evaluateInterviewAnswer(current, text, TRACKS[track].label);
    setThinking(false);
    setResults((r) => [...r, { question: current, answer: text, eval: ev }]);
    setLog((l) => [...l, { from: 'eval', ev }]);
    setEvaluated(true);
  };

  const finish = async (all) => {
    if (!all.length) { setPhase('setup'); return; }
    const rep = interviewReport(track, all);
    const transcript = all.map((r) => ({ q: r.question.q, a: r.answer, score: r.eval.score }));
    await run(() => saveAiInterview(TRACKS[track].label, rep, transcript), 'Interview saved to your placement readiness');
    setReport({ ...rep, results: all }); setPhase('report'); window.speechSynthesis?.cancel();
  };

  const next = () => {
    const last = results[results.length - 1];
    if (results.length >= Math.min(total, maxQ)) { finish(results); return; }
    const q = nextQuestion(track, asked, last?.eval.score);
    if (!q) { finish(results); return; }
    ask(q, results.length, last?.eval.score, log);
  };

  const toggleMic = () => {
    if (listening) { recRef.current?.stop(); return; }
    const rec = new Speech(); rec.lang = 'en-IN'; rec.continuous = true; rec.interimResults = false;
    rec.onresult = (e) => { const t = Array.from(e.results).slice(e.resultIndex).filter((r) => r.isFinal).map((r) => r[0].transcript).join(' '); if (t) setAnswer((a) => `${a}${a && !a.endsWith(' ') ? ' ' : ''}${t.trim()}`); };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec; rec.start(); setListening(true);
  };

  const progress = useMemo(() => Math.round((results.length / Math.min(total, maxQ)) * 100), [results.length, total, maxQ]);
  const doneAll = results.length >= Math.min(total, maxQ);

  return (
    <Box>
      <PageHeader icon={<RecordVoiceOverIcon />} title="AI Interview Prep" subtitle="Practise with an AI interviewer that adapts to your answers and coaches you on each one" quote="Practice like it's real." art="chat" />

      {phase === 'setup' && (
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <Section title="1. Choose an interview">
              <Grid container spacing={1.5}>
                {Object.entries(TRACKS).map(([key, t]) => {
                  const on = key === track; const c = TRACK_COLOR[key];
                  return (
                    <Grid key={key} size={{ xs: 12, sm: 6, md: 4 }}>
                      <Box component="button" type="button" onClick={() => setTrack(key)} aria-pressed={on}
                        sx={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', width: '100%', height: '100%', p: 1.75, borderRadius: 3, border: '2px solid', borderColor: on ? c : 'divider',
                          bgcolor: on ? `${c}10` : 'background.paper', transition: 'border-color .2s, transform .2s, box-shadow .2s',
                          '&:hover': { transform: 'translateY(-2px)', boxShadow: `0 10px 22px ${c}22` }, '&:focus-visible': { outline: `2px solid ${c}`, outlineOffset: 2 } }}>
                        <Box sx={{ width: 40, height: 40, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: c, color: '#fff', mb: 1 }}>{TRACK_ICON[key]}</Box>
                        <Typography fontWeight={600}>{t.label}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{t.blurb}</Typography>
                      </Box>
                    </Grid>
                  );
                })}
              </Grid>
              <Typography variant="h6" sx={{ fontSize: 16, mt: 3, mb: 1.25 }}>2. Settings</Typography>
              <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                <Typography variant="body2" color="text.secondary" mr={0.5}>Questions:</Typography>
                {[3, 4, 5, 6].filter((n) => n <= maxQ).map((n) => <Chip key={n} label={n} clickable color="primary" variant={total === n ? 'filled' : 'outlined'} onClick={() => setTotal(n)} />)}
                <FormControlLabel sx={{ ml: { sm: 2 } }} control={<Switch checked={voice} onChange={(e) => setVoice(e.target.checked)} disabled={!window.speechSynthesis} />} label={<Typography variant="body2">Read questions aloud</Typography>} />
              </Box>
              <Box display="flex" alignItems="center" justifyContent="space-between" gap={2} mt={3} flexWrap="wrap">
                <Typography variant="caption" color="text.secondary">Uses 1 AI request · {aiUsageToday()} of {aiLimit()} used today</Typography>
                <Button variant="contained" size="large" startIcon={<PlayArrowIcon />} onClick={start}>Start interview</Button>
              </Box>
            </Section>
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Section title="How it works" icon={<LightbulbOutlinedIcon />}>
              {['The AI asks one question at a time, starting at a basic level.', 'A free AI model scores your answers; if it is busy, a built-in scorer takes over.', 'Answer by typing, or tap the mic and speak.', 'Each answer gets a score out of 10, the points you covered and missed, and a model answer.', 'Strong answers lead to harder questions; weak ones step back down.', 'Your final score is saved to Placement Readiness.'].map((t, i) => (
                <Box key={t} display="flex" gap={1.25} mb={1.25}><Box sx={{ width: 22, height: 22, flexShrink: 0, borderRadius: '50%', bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(79,70,229,.22)' : 'rgba(99,102,241,.2)'), color: COLORS.primary, fontSize: 12, fontWeight: 700, display: 'grid', placeItems: 'center' }}>{i + 1}</Box><Typography variant="body2">{t}</Typography></Box>
              ))}
            </Section>
            <Box mt={2.5}>
              <Section title="Past AI interviews" icon={<HistoryIcon />}>
                {history.length ? history.slice(0, 6).map((m) => (
                  <Box key={m.id} py={1} borderBottom="1px solid" borderColor="divider"><Box display="flex" justifyContent="space-between" gap={1}><Typography variant="body2" fontWeight={600}>{m.type.replace('AI · ', '')}</Typography><Typography variant="caption" color="text.secondary">{m.at}</Typography></Box><Meter value={m.score} color={scoreColor(m.score / 10)} label={`${m.score}`} /></Box>
                )) : <Typography variant="body2" color="text.secondary">No AI interviews yet. Your results will appear here.</Typography>}
              </Section>
            </Box>
          </Grid>
        </Grid>
      )}

      {phase === 'live' && (
        <Paper sx={{ borderRadius: 4, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: { xs: 'calc(100vh - 210px)', md: 'calc(100vh - 230px)' }, minHeight: 460 }}>
          <Box sx={{ px: 2.5, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', borderBottom: '1px solid', borderColor: 'divider', background: `linear-gradient(90deg, ${TRACK_COLOR[track]}14, transparent)` }}>
            <AiAvatar size={38} active={thinking} />
            <Box flexGrow={1} minWidth={160}>
              <Box display="flex" alignItems="center" gap={1}>
                <Typography fontWeight={600}>Agnes AI Interviewer</Typography>
                <Box component={motion.span} animate={{ opacity: [1, 0.35, 1] }} transition={{ duration: 1.6, repeat: Infinity }} sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#22B573', display: 'inline-block' }} />
                <Typography variant="caption" color="text.secondary">live</Typography>
                <Chip size="small" icon={TRACK_ICON[track]} label={TRACKS[track].label} sx={{ ml: 0.5, height: 22, bgcolor: `${TRACK_COLOR[track]}18`, color: TRACK_COLOR[track], fontWeight: 500, '& .MuiChip-icon': { color: TRACK_COLOR[track], fontSize: 15 } }} />
              </Box>
              <Box display="flex" alignItems="center" gap={1}><LinearProgress variant="determinate" value={progress} sx={{ flex: 1, maxWidth: 220, height: 6, borderRadius: 3 }} /><Typography variant="caption" color="text.secondary">{results.length} of {Math.min(total, maxQ)} answered</Typography></Box>
            </Box>
            {current && <Chip size="small" label={`${LEVEL[current.level]} level`} sx={{ bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(79,70,229,.22)' : 'rgba(99,102,241,.2)'), color: COLORS.primary, fontWeight: 600 }} />}
            <Button size="small" color="inherit" onClick={() => finish(results)}>End interview</Button>
          </Box>

          <Box sx={{ flexGrow: 1, overflowY: 'auto', px: { xs: 1.5, sm: 3 }, py: 2.5 }}>
            {log.map((m, i) => {
              if (m.from === 'eval') return <FeedbackCard key={i} ev={m.ev} />;
              const typing = m.from === 'ai' && !typed.has(i);
              return (
                <Bubble key={i} from={m.from} typing={typing}>
                  {typing ? <Typewriter text={m.text} onDone={() => setTyped((t) => new Set(t).add(i))} /> : m.text}
                </Bubble>
              );
            })}
            {thinking && <Bubble from="ai" typing><ThinkingDots label="Analysing your answer" /></Bubble>}
            <div ref={endRef} />
          </Box>

          <Box sx={{ p: { xs: 1.5, sm: 2 }, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}>
            {thinking ? (
              <Typography variant="body2" color="text.secondary" textAlign="center" py={1.5}>The AI interviewer is reading your answer…</Typography>
            ) : evaluated ? (
              <Box display="flex" justifyContent="flex-end"><Button variant="contained" endIcon={<SendIcon />} onClick={next}>{doneAll ? 'Finish and see report' : 'Next question'}</Button></Box>
            ) : (
              <Box display="flex" gap={1} alignItems="flex-end">
                <TextField fullWidth multiline minRows={2} maxRows={6} placeholder={listening ? 'Listening… speak your answer' : 'Type your answer as you would say it in the interview…'} value={answer} onChange={(e) => setAnswer(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(); }}
                  helperText={`${answer.trim() ? answer.trim().split(/\s+/).length : 0} words · Ctrl + Enter to submit`} />
                {listening && <Box sx={{ mb: 4.25 }}><VoiceBars /></Box>}
                {Speech && <Tooltip title={listening ? 'Stop listening' : 'Answer by voice'}><IconButton onClick={toggleMic} sx={{ mb: 3, bgcolor: listening ? 'rgba(239,68,68,.14)' : 'rgba(99,102,241,.2)', color: listening ? '#EF4444' : COLORS.primary, '&:hover': { bgcolor: listening ? '#FECACA' : '#C7D2FE' } }}>{listening ? <StopCircleOutlinedIcon /> : <MicIcon />}</IconButton></Tooltip>}
                <Button variant="contained" onClick={submit} disabled={!answer.trim() || thinking} sx={{ mb: 3, minHeight: 44 }} endIcon={<SendIcon />}>Submit</Button>
              </Box>
            )}
          </Box>
        </Paper>
      )}

      {phase === 'report' && report && (
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Section title="Your result">
              <Ring value={report.score} size={160} color={scoreColor(report.score / 10)} label="overall" />
              <Typography textAlign="center" fontWeight={700} fontSize={18} mt={2} sx={{ color: scoreColor(report.score / 10) }}>{report.tier}</Typography>
              <Typography textAlign="center" variant="body2" color="text.secondary">{report.track} · {report.results.length} questions</Typography>
              <Alert severity="success" sx={{ mt: 2 }}>Saved to Placement Readiness. It counts towards your communication score.</Alert>
              <Box display="flex" gap={1} mt={2} flexWrap="wrap">
                <Button variant="contained" startIcon={<ReplayIcon />} onClick={start}>Practise again</Button>
                <Button onClick={() => setPhase('setup')}>Choose another</Button>
              </Box>
            </Section>
          </Grid>
          <Grid size={{ xs: 12, md: 8 }}>
            <Section title="What to work on" icon={<LightbulbOutlinedIcon />}>
              {report.tips.map((t) => <Typography key={t} variant="body2" sx={{ display: 'flex', gap: 1, mb: 1 }}><CheckCircleOutlineIcon sx={{ fontSize: 18, color: COLORS.primary, mt: '1px' }} />{t}</Typography>)}
            </Section>
            <Box mt={2.5}>
              <Section title="Question by question">
                {report.results.map((r, i) => (
                  <Box key={i} py={1.25} borderBottom="1px solid" borderColor="divider">
                    <Box display="flex" justifyContent="space-between" gap={2} alignItems="center"><Typography variant="body2" fontWeight={600}>{i + 1}. {r.question.q}</Typography><Chip size="small" label={`${r.eval.score}/10`} sx={{ bgcolor: scoreColor(r.eval.score), color: '#fff', fontWeight: 700 }} /></Box>
                    <Typography variant="caption" color="text.secondary">{LEVEL[r.question.level]} · {r.eval.verdict}{r.eval.missed.length ? ` · Missed: ${r.eval.missed.join(', ')}` : ''}</Typography>
                  </Box>
                ))}
              </Section>
            </Box>
          </Grid>
        </Grid>
      )}
    </Box>
  );
}
