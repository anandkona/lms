import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid2 as Grid, IconButton, MenuItem, Paper, Radio, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import LibraryBooksIcon from '@mui/icons-material/LibraryBooks';
import AddIcon from '@mui/icons-material/Add';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import EditIcon from '@mui/icons-material/Edit';
import ArchiveIcon from '@mui/icons-material/Archive';
import CheckIcon from '@mui/icons-material/Check';
import DeleteIcon from '@mui/icons-material/Delete';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import CheckBoxIcon from '@mui/icons-material/CheckBox';
import RuleIcon from '@mui/icons-material/Rule';
import ShortTextIcon from '@mui/icons-material/ShortText';
import CodeIcon from '@mui/icons-material/Code';
import { PageHeader, StatGrid, StatusChip } from '../../ui/kit';
import DataTable, { downloadCsv } from '../../ui/DataTable';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { rows } from '../../demo/db';
import { aiLimit, aiUsageToday, approveQuestion, archive, generateQuestions, saveQuestion, validateQuestion } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';
import { SUBJECTS } from '../../demo/aiEngine';
import { lastAiSource } from '../../demo/aiClient';
import { can } from '../../demo/rbac';

export const SKILLS = ['Aptitude', 'Reasoning', 'Verbal', 'Programming', 'Technical', 'Communication'];
export const QTYPES = { mcq: 'Multiple choice', multi: 'Multi-select', truefalse: 'True / False', fill: 'Fill in the blank', short: 'Short answer', long: 'Long answer', coding: 'Coding' };

function QuestionEditor({ open, initial, onClose }) {
  const [q, setQ] = useState(initial);
  const [error, setError] = useState('');
  useEffect(() => { if (open) { setQ(initial); setError(''); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!q) return null;
  const set = (k, v) => setQ({ ...q, [k]: v });
  const setType = (t) => setQ({ ...q, question_type: t, options: t === 'truefalse' ? ['True', 'False'] : ['mcq', 'multi'].includes(t) ? (q.options?.length ? q.options : ['', '', '', '']) : [], answer: [], test_cases: t === 'coding' ? (q.test_cases?.length ? q.test_cases : [{ input: '', output: '' }]) : undefined });
  const choice = ['mcq', 'multi', 'truefalse'].includes(q.question_type);
  const submit = async () => {
    try {
      const clean = { ...q, options: (q.options || []).map((o) => o.trim()).filter(Boolean) };
      validateQuestion(clean);
      if (!await confirm({ title: initial.id ? 'Save changes?' : 'Add this question?', ok: 'Save' })) return;
      const { id, ...data } = clean;
      await saveQuestion(data, initial.id); notify('Question saved'); onClose();
    } catch (e) { setError(e.message); }
  };
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle sx={{ fontWeight: 600 }}>{initial.id ? 'Edit question' : 'Add question'}</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}><TextField select fullWidth size="small" label="Type" value={q.question_type} onChange={(e) => setType(e.target.value)}>{Object.entries(QTYPES).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><TextField fullWidth size="small" label="Subject" value={q.subject || ''} onChange={(e) => set('subject', e.target.value)} /></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><TextField fullWidth size="small" label="Topic" value={q.topic || ''} onChange={(e) => set('topic', e.target.value)} /></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><TextField select fullWidth size="small" label="Skill" value={q.skill || ''} onChange={(e) => set('skill', e.target.value)}>{SKILLS.map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>)}</TextField></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><TextField select fullWidth size="small" label="Difficulty" value={q.difficulty} onChange={(e) => set('difficulty', e.target.value)}>{['easy', 'medium', 'hard'].map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}</TextField></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><TextField fullWidth size="small" type="number" label="Marks" value={q.marks} onChange={(e) => set('marks', e.target.value)} slotProps={{ htmlInput: { min: 1, max: 50 } }} /></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><TextField fullWidth size="small" type="number" label="Negative marks (optional)" value={q.negative_marks ?? ''} onChange={(e) => set('negative_marks', e.target.value)} slotProps={{ htmlInput: { min: 0, max: 10, step: 0.25 } }} /></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><TextField select fullWidth size="small" label="Collection" value={q.visibility || 'shared'} onChange={(e) => set('visibility', e.target.value)}><MenuItem value="shared">Shared with college</MenuItem><MenuItem value="private">Private (only me)</MenuItem></TextField></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth size="small" label="Tags (comma separated)" value={(q.tags || []).join(', ')} onChange={(e) => set('tags', e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} /></Grid>
          <Grid size={12}><TextField fullWidth multiline minRows={2} label="Question" value={q.prompt || ''} onChange={(e) => set('prompt', e.target.value)} /></Grid>
          {choice && (
            <Grid size={12}>
              <Typography variant="body2" color="text.secondary" mb={1}>Options · mark the correct {q.question_type === 'multi' ? 'answers' : 'answer'}</Typography>
              {q.options.map((o, i) => (
                <Box key={i} display="flex" alignItems="center" gap={1} mb={1}>
                  {q.question_type === 'multi'
                    ? <Checkbox checked={q.answer.includes(i)} onChange={(e) => set('answer', e.target.checked ? [...q.answer, i] : q.answer.filter((x) => x !== i))} />
                    : <Radio checked={q.answer[0] === i} onChange={() => set('answer', [i])} />}
                  <TextField fullWidth size="small" value={o} disabled={q.question_type === 'truefalse'} placeholder={`Option ${String.fromCharCode(65 + i)}`} onChange={(e) => { const op = [...q.options]; op[i] = e.target.value; set('options', op); }} />
                  {q.question_type !== 'truefalse' && q.options.length > 2 && <IconButton size="small" onClick={() => setQ({ ...q, options: q.options.filter((x, j) => j !== i), answer: q.answer.filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)) })}><DeleteIcon fontSize="small" /></IconButton>}
                </Box>
              ))}
              {q.question_type !== 'truefalse' && q.options.length < 6 && <Button size="small" onClick={() => set('options', [...q.options, ''])}>Add option</Button>}
            </Grid>
          )}
          {q.question_type === 'fill' && <Grid size={12}><TextField fullWidth size="small" label="Accepted answers (comma separated)" value={(q.answer || []).join(', ')} onChange={(e) => set('answer', e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} /></Grid>}
          {['short', 'long'].includes(q.question_type) && <Grid size={12}><TextField fullWidth multiline minRows={2} label="Model answer / marking scheme (never shown to students before release)" value={q.model_answer || ''} onChange={(e) => set('model_answer', e.target.value)} /></Grid>}
          {q.question_type === 'coding' && (
            <Grid size={12}>
              <TextField select size="small" label="Language" value={q.language || 'python'} onChange={(e) => set('language', e.target.value)} sx={{ mb: 2, minWidth: 160 }}>{['python', 'java', 'c', 'cpp', 'javascript'].map((l) => <MenuItem key={l} value={l}>{l}</MenuItem>)}</TextField>
              <Typography variant="body2" color="text.secondary" mb={1}>Test cases · the first one is shown to students as a sample; the rest stay hidden. Code runs only in the isolated sandbox.</Typography>
              {q.test_cases.map((t, i) => (
                <Box key={i} display="flex" gap={1} mb={1}>
                  <TextField size="small" fullWidth label="Input" value={t.input} onChange={(e) => { const tc = [...q.test_cases]; tc[i] = { ...t, input: e.target.value }; set('test_cases', tc); }} />
                  <TextField size="small" fullWidth label="Expected output" value={t.output} onChange={(e) => { const tc = [...q.test_cases]; tc[i] = { ...t, output: e.target.value }; set('test_cases', tc); }} />
                  <IconButton size="small" disabled={q.test_cases.length < 2} onClick={() => set('test_cases', q.test_cases.filter((x, j) => j !== i))}><DeleteIcon fontSize="small" /></IconButton>
                </Box>
              ))}
              <Button size="small" onClick={() => set('test_cases', [...q.test_cases, { input: '', output: '' }])}>Add test case</Button>
            </Grid>
          )}
        </Grid>
        <TextField fullWidth multiline minRows={2} sx={{ mt: 2 }} label="Explanation (shown with the answer after results are released)" value={q.explanation || ''} onChange={(e) => set('explanation', e.target.value)} />
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3 }}><Button onClick={onClose}>Cancel</Button><Button variant="contained" onClick={submit}>Save question</Button></DialogActions>
    </Dialog>
  );
}

function parseQuestionsCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim()); lines.shift();
  return lines.map((l, i) => {
    const c = l.split(',').map((x) => x.trim());
    const [subject, topic, difficulty, prompt, a, b, cc, d, correct, marks] = c;
    const q = { subject, topic, difficulty: (difficulty || 'easy').toLowerCase(), question_type: 'mcq', prompt, options: [a, b, cc, d].filter(Boolean), answer: ['A', 'B', 'C', 'D'].indexOf(String(correct).toUpperCase()) >= 0 ? [['A', 'B', 'C', 'D'].indexOf(String(correct).toUpperCase())] : [], marks: Number(marks) || 1 };
    let error = ''; try { validateQuestion(q); } catch (e) { error = e.message; }
    return { row: i + 2, q, error };
  });
}

export default function QuestionBank() {
  useStore();
  const { role } = useAuth();
  const write = can(role, 'questions.manage', 'write');
  const [edit, setEdit] = useState(null);
  const [gen, setGen] = useState(false);
  const [imp, setImp] = useState(null);
  const [subjTab, setSubjTab] = useState('all');
  const [searchQ, setSearchQ] = useState('');
  const [diffFilter, setDiffFilter] = useState('all');
  const [expandedQ, setExpandedQ] = useState({});
  const { user } = useAuth();
  const list = rows('questions').filter((q) => q.visibility !== 'private' || q.created_by === user.id);
  const counts = (t) => list.filter((q) => q.question_type === t).length;
  const subjects = ['all', ...new Set(list.map((q) => q.subject).filter(Boolean))];
  const filtered = list.filter((q) =>
    (subjTab === 'all' || q.subject === subjTab) &&
    (diffFilter === 'all' || q.difficulty === diffFilter) &&
    (!searchQ.trim() || `${q.prompt} ${q.topic} ${(q.tags || []).join(' ')}`.toLowerCase().includes(searchQ.trim().toLowerCase()))
  );

  return (
    <Box>
      <PageHeader icon={<LibraryBooksIcon />} title="Question Bank" subtitle="Subject, topic and difficulty · MCQ, multi-select, true/false, fill-in, short/long answer and coding" quote="Great questions build great minds." art="laptop"
        actions={write && (<Box display="flex" gap={1} flexWrap="wrap">
          <Button size="small" variant="outlined" component="label" startIcon={<UploadFileIcon />}>Import CSV<input hidden type="file" accept=".csv" onChange={async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) setImp(parseQuestionsCsv(await f.text())); }} /></Button>
          <Button size="small" variant="outlined" startIcon={<AutoAwesomeIcon />} onClick={() => setGen(true)}>Generate with AI</Button>
          <Button size="small" variant="contained" startIcon={<AddIcon />} onClick={() => setEdit({ question_type: 'mcq', difficulty: 'easy', marks: 1, options: ['', '', '', ''], answer: [], subject: '', topic: '' })}>Add question</Button>
        </Box>)} />
      <Grid container spacing={2} mb={2.5}>
        {[
          ['TOTAL QUESTIONS', list.length, 'All formats'],
          ['APPROVED', list.filter((q) => q.status === 'approved').length, 'Ready for exams'],
          ['AI DRAFTS PENDING', list.filter((q) => q.status === 'pending').length, 'Needs review'],
          ['CODING', counts('coding'), 'Hands-on problems'],
        ].map(([label, val, sub]) => (
          <Grid key={label} size={{ xs: 6, md: 3 }}>
            <Paper sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>{label}</Typography>
              <Typography variant="h5" fontWeight={700} mt={0.25}>{val}</Typography>
              <Typography variant="caption" color="text.secondary">{sub}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>
      {list.some((q) => q.status === 'pending') && <Alert severity="warning" icon={<RuleIcon />} sx={{ mb: 2 }}>{list.filter((q) => q.status === 'pending').length} AI-generated question(s) need faculty approval before they can be used in assessments.</Alert>}
      <DataTable exportName="question_bank" rows={list}
        filters={[{ key: 'subject', label: 'Subject', options: [...new Set(list.map((q) => q.subject))] }, { key: 'difficulty', label: 'Difficulty', options: ['easy', 'medium', 'hard'] }, { key: 'question_type', label: 'Type', options: Object.entries(QTYPES).map(([v, l]) => ({ value: v, label: l })) }, { key: 'status', label: 'Status', options: ['approved', 'pending'] }]}
        columns={[
          { key: 'prompt', label: 'Question', wrap: true, render: (q) => <Box sx={{ maxWidth: 420 }}><Typography variant="body2" fontWeight={500} noWrap title={q.prompt}>{q.prompt}</Typography>{q.source === 'ai' && <Chip size="small" icon={<AutoAwesomeIcon />} label="AI draft" sx={{ mt: 0.5, borderRadius: 1 }} />}</Box> },
          { key: 'subject', label: 'Subject', render: (q) => <Chip size="small" label={q.subject} sx={{ borderRadius: 1, bgcolor: 'rgba(108,71,255,.1)', color: '#6C47FF', fontWeight: 600 }} /> },
          { key: 'question_type', label: 'Type', value: (q) => QTYPES[q.question_type] },
          { key: 'difficulty', label: 'Difficulty', render: (q) => <Chip size="small" label={q.difficulty} color={{ easy: 'success', medium: 'warning', hard: 'error' }[q.difficulty]} sx={{ borderRadius: 1, fontWeight: 600 }} /> },
          { key: 'marks', label: 'Marks' },
          { key: 'status', label: 'Status', render: (q) => <StatusChip status={q.status} /> },
        ]}
        actions={write ? (q) => (
          <Box display="flex" justifyContent="flex-end">
            {q.status === 'pending' && <Tooltip title="Approve"><IconButton size="small" color="success" onClick={async () => { if (await confirm({ title: 'Approve this AI draft?', text: 'Check the question and answer key first. Approved questions can be used in assessments.', ok: 'Approve' })) await run(() => approveQuestion(q.id), 'Approved'); }}><CheckIcon fontSize="small" /></IconButton></Tooltip>}
            <Tooltip title="Edit"><IconButton size="small" color="primary" onClick={() => setEdit({ ...q, options: [...(q.options || [])], answer: [...(q.answer || [])], test_cases: q.test_cases ? q.test_cases.map((t) => ({ ...t })) : undefined })}><EditIcon fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Archive"><IconButton size="small" color="error" onClick={async () => { if (await confirm({ title: 'Archive this question?', text: 'Existing assessments keep it; it is hidden from new ones.', ok: 'Archive', danger: true })) await run(() => archive('questions', q.id), 'Archived'); }}><ArchiveIcon fontSize="small" /></IconButton></Tooltip>
          </Box>) : undefined} />
      {edit && <QuestionEditor open={Boolean(edit)} initial={edit} onClose={() => setEdit(null)} />}
      <FormDialog open={gen} title="Generate questions with AI" initial={{ count: 3, difficulty: 'mixed' }} onClose={() => setGen(false)} submitLabel="Generate drafts"
        fields={[
          { name: 'subject', label: 'Subject', required: true, half: true, help: `Built-in material: ${SUBJECTS.map((x) => x.label).join(', ')}` },
          { name: 'topic', label: 'Topic', required: true, half: true, help: 'For example: Joins, Collections, Time & work' },
          { name: 'difficulty', label: 'Difficulty', type: 'select', half: true, options: [{ value: 'mixed', label: 'Mixed' }, { value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }] },
          { name: 'source', label: 'Source material (optional)', type: 'textarea', help: 'Paste approved notes or a lesson extract; the AI writes questions only from it.' },
          { name: 'count', label: 'How many', type: 'number', min: 1, max: 10, required: true, half: true, help: `Drafts include options, answer and explanation, and need your approval. ${aiUsageToday()} of ${aiLimit()} AI requests used today.` },
        ]}
        onSubmit={async (f) => {
          const made = await generateQuestions(f.subject, f.topic, Number(f.count), f.difficulty || 'mixed', f.source || '');
          const templates = made.filter((q) => q.explanation?.startsWith('Template draft')).length;
          const how = lastAiSource() === 'live' ? 'written by the free AI model' : 'from the built-in library (AI model unavailable)';
          notify(templates ? `${made.length} drafts created. "${f.topic}" had no material, so ${templates} are templates for you to fill in.` : `${made.length} questions ${how}; review and approve them`);
          setGen(false);
        }} />
      <Dialog open={Boolean(imp)} onClose={() => setImp(null)} fullWidth maxWidth="md">
        <DialogTitle sx={{ fontWeight: 600 }}>Import check</DialogTitle>
        <DialogContent dividers>
          {imp?.map((r) => <Box key={r.row} display="flex" gap={2} py={0.6} borderBottom="1px solid" borderColor="divider"><Typography sx={{ width: 50 }}>Row {r.row}</Typography><Typography flexGrow={1} variant="body2">{r.q.prompt}</Typography><Typography variant="body2" color={r.error ? 'error' : 'success.main'}>{r.error || 'OK'}</Typography></Box>)}
          <Typography variant="caption" color="text.secondary" display="block" mt={2}>Columns: subject,topic,difficulty,question,option A,option B,option C,option D,correct (A–D),marks</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, justifyContent: 'space-between' }}>
          <Button onClick={() => downloadCsv('questions_template.csv', ['subject', 'topic', 'difficulty', 'question', 'option A', 'option B', 'option C', 'option D', 'correct', 'marks'], [['Aptitude', 'Profit', 'easy', 'Cost ₹100, sold ₹120. Profit %?', '10%', '20%', '25%', '12%', 'B', '1']])}>Download template</Button>
          <Box><Button onClick={() => setImp(null)}>Cancel</Button>
            <Button variant="contained" disabled={!imp?.some((r) => !r.error)} onClick={async () => { const ok = imp.filter((r) => !r.error); if (!await confirm({ title: `Import ${ok.length} questions?`, text: 'Rows with errors are skipped.', ok: 'Import' })) return; for (const r of ok) await saveQuestion(r.q); notify(`${ok.length} imported`); setImp(null); }}>Import valid rows</Button></Box>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
