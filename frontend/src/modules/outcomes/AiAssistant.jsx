/* Module 19: AI Assistant. A chat in the style of modern AI assistants: answers stream in word by word from the
   free live model (built-in answers are typed out the same way when it is unavailable), Markdown with code blocks,
   follow-up questions keep the conversation, suggestion cards, stop / regenerate / copy, and the daily usage limit. */
import React, { useEffect, useRef, useState } from 'react';
import { Box, Button, Chip, Grid2 as Grid, IconButton, Paper, TextField, Tooltip, Typography } from '@mui/material';
import { AnimatePresence, motion } from 'framer-motion';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import StopIcon from '@mui/icons-material/Stop';
import RefreshIcon from '@mui/icons-material/Refresh';
import ThumbUpOutlinedIcon from '@mui/icons-material/ThumbUpOutlined';
import ThumbDownOutlinedIcon from '@mui/icons-material/ThumbDownOutlined';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbDownIcon from '@mui/icons-material/ThumbDown';
import AddCommentOutlinedIcon from '@mui/icons-material/AddCommentOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import QuizOutlinedIcon from '@mui/icons-material/QuizOutlined';
import RecordVoiceOverOutlinedIcon from '@mui/icons-material/RecordVoiceOverOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { PageHeader } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import useStore from '../../ui/useStore';
import { snack } from '../../ui/snackbar';
import { AI_GRADIENT, AiAvatar, CopyButton, Markdown, ThinkingDots } from '../../ui/ai';
import { COLORS } from '../../theme/theme';
import { rows } from '../../demo/db';
import { aiLimit, aiUsageToday, streamAi, userName } from '../../demo/lms';
import { aiConfig } from '../../demo/aiClient';
import { useAuth } from '../../auth/AuthContext';

const MODES = [
  { id: 'concept_explainer', label: 'Explain', icon: <LightbulbOutlinedIcon />, hint: 'Ask about any topic…',
    ideas: [['Explain normalization', 'with a simple student table example'], ['How does a HashMap work', 'in Java, step by step'], ['What is a deadlock?', 'and how do we prevent it'], ['Time vs space complexity', 'with Big-O examples']] },
  { id: 'study_tips', label: 'Study plan', icon: <CalendarMonthOutlinedIcon />, hint: 'What do you want to prepare for?',
    ideas: [['Aptitude in 2 weeks', 'a day-by-day plan'], ['Crack a TCS NQT', 'what to study first'], ['DSA from zero', 'for placements in 3 months'], ['Improve communication', 'for group discussions']] },
  { id: 'practice_set', label: 'Practice set', icon: <QuizOutlinedIcon />, hint: 'Subject, e.g. Java, DBMS, Aptitude…',
    ideas: [['Java', 'questions from the question bank'], ['DBMS', 'practice questions'], ['Aptitude', 'quick practice'], ['Python', 'basics practice']] },
  { id: 'mock_interview', label: 'Mock interview', icon: <RecordVoiceOverOutlinedIcon />, hint: 'Role or topic for the interview…',
    ideas: [['Java developer', 'fresher interview questions'], ['HR round', 'common questions with hints'], ['SQL & databases', 'technical round'], ['Web developer', 'HTML, CSS, JavaScript']] },
  { id: 'resume_feedback', label: 'Resume review', icon: <DescriptionOutlinedIcon />, hint: 'Paste a resume section (objective, project, skills)…',
    ideas: [['Review my objective', 'Seeking a challenging role in a reputed company…'], ['Review a project line', 'Made a website for library using PHP'], ['Review my skills', 'C, Java, HTML, MS Office, teamwork'], ['Make it ATS friendly', 'tips for a fresher resume']] },
];
const modeOf = (id) => MODES.find((m) => m.id === id) || MODES[0];
let msgSeq = 0;

function Message({ m, last, busy, onRegenerate, onRate }) {
  const user = m.role === 'user';
  return (
    <Box component={motion.div} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
      sx={{ display: 'flex', gap: 1.5, mb: 2.5, justifyContent: user ? 'flex-end' : 'flex-start' }}>
      {!user && <AiAvatar size={32} active={m.streaming} />}
      <Box sx={{ maxWidth: user ? '78%' : 'calc(100% - 48px)', minWidth: 0 }}>
        {user ? (
          <Box sx={{ px: 2, py: 1.25, borderRadius: '18px 18px 4px 18px', background: AI_GRADIENT, color: '#fff', fontSize: 14.5, lineHeight: 1.6, whiteSpace: 'pre-line', boxShadow: '0 4px 14px rgba(79,70,229,.18)' }}>{m.content}</Box>
        ) : (
          <>
            <Box sx={{ pt: 0.4 }}>
              {m.error ? <Typography sx={{ color: 'error.main', fontSize: 14.5 }}>{m.error}</Typography>
                : m.streaming && !m.content ? <ThinkingDots label={m.feature === 'practice_set' ? 'Searching the question bank' : 'Thinking'} />
                  : <Markdown text={m.content} streaming={m.streaming} />}
            </Box>
            {!m.streaming && !m.error && (
              <Box component={motion.div} initial={{ opacity: 0 }} animate={{ opacity: 1 }} sx={{ display: 'flex', alignItems: 'center', gap: 0.25, mt: 0.5, color: 'text.secondary' }}>
                <CopyButton text={m.content} />
                {last && <Tooltip title="Regenerate"><span><IconButton size="small" disabled={busy} onClick={onRegenerate} sx={{ color: 'inherit' }}><RefreshIcon sx={{ fontSize: 17 }} /></IconButton></span></Tooltip>}
                <Tooltip title="Good answer"><IconButton size="small" onClick={() => onRate(m.id, 'up')} sx={{ color: m.rating === 'up' ? COLORS.primary : 'inherit' }}>{m.rating === 'up' ? <ThumbUpIcon sx={{ fontSize: 15 }} /> : <ThumbUpOutlinedIcon sx={{ fontSize: 15 }} />}</IconButton></Tooltip>
                <Tooltip title="Not helpful"><IconButton size="small" onClick={() => onRate(m.id, 'down')} sx={{ color: m.rating === 'down' ? '#EF4444' : 'inherit' }}>{m.rating === 'down' ? <ThumbDownIcon sx={{ fontSize: 15 }} /> : <ThumbDownOutlinedIcon sx={{ fontSize: 15 }} />}</IconButton></Tooltip>
                <Typography sx={{ fontSize: 11.5, ml: 1 }}>{m.source === 'live' ? `${modeOf(m.feature).label} · live AI` : `${modeOf(m.feature).label} · built-in answer (live AI busy)`}</Typography>
              </Box>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}

export default function AiAssistant() {
  useStore();
  const { role, user } = useAuth();
  const [mode, setMode] = useState('concept_explainer');
  const [q, setQ] = useState('');
  const [msgs, setMsgs] = useState([]);
  const [busy, setBusy] = useState(false);
  const abortRef = useRef(null);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const stick = useRef(true); // keep scrolled to the newest message unless the user scrolls up
  const live = aiConfig().enabled;
  const first = String(user?.full_name || '').replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/i, '').split(' ').filter((w) => w.length > 2)[0] || 'there';

  useEffect(() => {
    const el = scrollRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  const patch = (id, p) => setMsgs((list) => list.map((m) => (m.id === id ? { ...m, ...p } : m)));

  const send = async (text, feature = mode, base = msgs) => {
    const prompt = String(text || '').trim();
    if (!prompt || busy) return;
    const history = base.filter((m) => !m.error && m.content).map((m) => ({ role: m.role, content: m.content }));
    const userMsg = { id: ++msgSeq, role: 'user', content: prompt };
    const aiMsg = { id: ++msgSeq, role: 'assistant', content: '', feature, streaming: true };
    setMsgs([...base, userMsg, aiMsg]);
    setQ(''); setBusy(true); stick.current = true;
    const ctrl = new AbortController(); abortRef.current = ctrl;
    try {
      const { text: answer, source } = await streamAi(feature, prompt, history, { onToken: (t) => patch(aiMsg.id, { content: t }), signal: ctrl.signal });
      patch(aiMsg.id, { content: answer || '(stopped)', streaming: false, source });
    } catch (e) {
      patch(aiMsg.id, { streaming: false, error: e.message || 'Something went wrong. Try again.' });
      snack({ type: 'error', title: 'AI Assistant', message: e.message });
    } finally {
      setBusy(false); abortRef.current = null;
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };
  const stop = () => abortRef.current?.abort();
  const regenerate = () => {
    const lastUser = [...msgs].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    const idx = msgs.lastIndexOf(lastUser);
    const lastAi = msgs[idx + 1];
    send(lastUser.content, lastAi?.feature || mode, msgs.slice(0, idx));
  };
  const rate = (id, r) => setMsgs((list) => list.map((m) => (m.id === id ? { ...m, rating: m.rating === r ? null : r } : m)));
  const newChat = () => { stop(); setMsgs([]); setQ(''); inputRef.current?.focus(); };
  const onKey = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(q); } };

  const cur = modeOf(mode);
  const used = aiUsageToday(); const limit = aiLimit();
  const usage = rows('ai_usage');
  const lastAiIdx = msgs.map((m) => m.role).lastIndexOf('assistant');

  const chat = (
    <Paper sx={{ height: { xs: 'calc(100vh - 230px)', md: 'calc(100vh - 250px)' }, minHeight: 520, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: 3 }}>
      {/* header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
        <AiAvatar size={36} active={busy} />
        <Box flexGrow={1} minWidth={0}>
          <Typography sx={{ fontWeight: 600, fontSize: 15.5, lineHeight: 1.2 }}>Agnes AI</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box component={motion.span} animate={busy ? { opacity: [1, 0.3, 1] } : { opacity: 1 }} transition={{ duration: 1, repeat: busy ? Infinity : 0 }}
              sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: live ? '#22B573' : '#94A3B8', display: 'inline-block' }} />
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{busy ? 'Writing…' : live ? 'Online · study & placement assistant' : 'Offline answers only (AI is switched off by the admin)'}</Typography>
          </Box>
        </Box>
        <Tooltip title="Requests used today (limit set by your college)">
          <Chip size="small" label={`${used} / ${limit} today`} variant="outlined" sx={{ fontWeight: 500, display: { xs: 'none', sm: 'flex' } }} />
        </Tooltip>
        <Button size="small" startIcon={<AddCommentOutlinedIcon />} onClick={newChat} disabled={!msgs.length}>New chat</Button>
      </Box>

      {/* messages */}
      <Box ref={scrollRef} onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}
        sx={{ flexGrow: 1, overflowY: 'auto', px: { xs: 2, md: 4 }, py: 3, background: 'radial-gradient(ellipse at top, rgba(79,70,229,.05), transparent 60%)' }}>
        <Box sx={{ maxWidth: 820, mx: 'auto' }}>
          <AnimatePresence mode="wait">
            {!msgs.length ? (
              <Box key="empty" component={motion.div} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} sx={{ textAlign: 'center', pt: { xs: 2, md: 5 } }}>
                <Box sx={{ display: 'inline-block', mb: 2 }}><AiAvatar size={58} active /></Box>
                <Typography sx={{ fontSize: { xs: 22, md: 27 }, fontWeight: 600, background: AI_GRADIENT, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Hi {first}, how can I help today?</Typography>
                <Typography color="text.secondary" sx={{ mt: 0.75, mb: 3.5, fontSize: 14.5 }}>Concepts, study plans, practice questions, mock interviews and resume reviews.</Typography>
                <Grid container spacing={1.5} sx={{ maxWidth: 680, mx: 'auto', textAlign: 'left' }}>
                  {cur.ideas.map(([title, sub], i) => (
                    <Grid key={title} size={{ xs: 12, sm: 6 }}>
                      <Box component={motion.button} type="button" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }} whileHover={{ y: -2 }}
                        onClick={() => send(mode === 'practice_set' ? title : `${title} ${sub}`)}
                        sx={{ width: '100%', textAlign: 'left', cursor: 'pointer', color: 'text.primary', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', borderRadius: 2.5, px: 2, py: 1.5, font: 'inherit', transition: 'border-color .2s, box-shadow .2s', '&:hover': { borderColor: COLORS.primary, boxShadow: '0 6px 18px rgba(79,70,229,.12)' } }}>
                        <Typography sx={{ fontSize: 14, fontWeight: 500 }}>{title}</Typography>
                        <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }} noWrap>{sub}</Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            ) : (
              <Box key="list">
                {msgs.map((m, i) => <Message key={m.id} m={m} last={i === lastAiIdx} busy={busy} onRegenerate={regenerate} onRate={rate} />)}
              </Box>
            )}
          </AnimatePresence>
        </Box>
      </Box>

      {/* composer */}
      <Box sx={{ px: { xs: 1.5, md: 4 }, pb: 1.5, pt: 1 }}>
        <Box sx={{ maxWidth: 820, mx: 'auto' }}>
          <Box sx={{ display: 'flex', gap: 0.75, mb: 1, flexWrap: 'wrap' }}>
            {MODES.map((m) => (
              <Chip key={m.id} icon={m.icon} label={m.label} size="small" onClick={() => setMode(m.id)} variant={mode === m.id ? 'filled' : 'outlined'}
                sx={{ fontWeight: 500, '& .MuiChip-icon': { fontSize: 16 }, ...(mode === m.id ? { background: AI_GRADIENT, color: '#fff', '& .MuiChip-icon': { color: '#fff', fontSize: 16 } } : {}) }} />
            ))}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1, border: '1.5px solid', borderColor: busy ? 'rgba(79,70,229,.45)' : 'divider', borderRadius: 3.5, pl: 2, pr: 0.75, py: 0.75, bgcolor: 'background.paper', transition: 'border-color .2s, box-shadow .2s', '&:focus-within': { borderColor: COLORS.primary, boxShadow: '0 0 0 4px rgba(79,70,229,.10)' } }}>
            <TextField inputRef={inputRef} variant="standard" fullWidth multiline maxRows={6} placeholder={`${cur.hint}  (Enter to send, Shift+Enter for a new line)`}
              value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} slotProps={{ input: { disableUnderline: true, sx: { fontSize: 14.5, py: 0.75 } } }} />
            {busy ? (
              <Tooltip title="Stop"><IconButton onClick={stop} sx={{ width: 38, height: 38, bgcolor: 'text.primary', color: '#fff', '&:hover': { bgcolor: '#000' } }}><StopIcon sx={{ fontSize: 18 }} /></IconButton></Tooltip>
            ) : (
              <Tooltip title="Send"><span><IconButton onClick={() => send(q)} disabled={!q.trim()} sx={{ width: 38, height: 38, background: q.trim() ? AI_GRADIENT : undefined, bgcolor: q.trim() ? undefined : 'action.disabledBackground', color: '#fff !important' }}><ArrowUpwardIcon sx={{ fontSize: 19 }} /></IconButton></span></Tooltip>
            )}
          </Box>
          <Typography sx={{ fontSize: 11.5, color: 'text.secondary', textAlign: 'center', mt: 0.75 }}>
            <AutoAwesomeIcon sx={{ fontSize: 12, verticalAlign: '-2px', mr: 0.4, color: COLORS.primary }} />
            Agnes AI can make mistakes. Check important answers with your trainer.
          </Typography>
        </Box>
      </Box>
    </Paper>
  );

  return (
    <Box>
      <PageHeader icon={<AutoAwesomeIcon />} title="AI Assistant" subtitle="Your study and placement assistant: concepts, plans, practice, mock interviews and resume reviews." quote="Ask anything, learn faster." art="chat" />
      {role === 'college_admin' ? (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 8 }}>{chat}</Grid>
          <Grid size={{ xs: 12, lg: 4 }}><DataTable title="AI usage log" dense rows={usage} columns={[{ key: 'created_at', label: 'When' }, { key: 'user', label: 'User', value: (u) => userName(u.user_id) }, { key: 'feature', label: 'Feature' }]} /></Grid>
        </Grid>
      ) : chat}
    </Box>
  );
}
