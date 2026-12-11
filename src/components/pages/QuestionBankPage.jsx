import React, { useState } from 'react';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  MenuItem, Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { BRAND_ORANGE } from '../../theme';

export default function QuestionBankPage({ questions, canCreate, onRefresh, api, notify }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ question_type: 'mcq', difficulty: 'medium', prompt: '', marks: 1 });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/questions', 'POST', form);
      setForm({ question_type: 'mcq', difficulty: 'medium', prompt: '', marks: 1 });
      setOpen(false);
      notify('Question added', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" fontWeight={700}>Question Bank</Typography>
        {canCreate && (
          <Button startIcon={<AddIcon />} variant="contained" sx={{ bgcolor: BRAND_ORANGE }} onClick={() => setOpen(true)}>
            Add Question
          </Button>
        )}
      </Box>

      <Table size="small">
        <TableHead><TableRow><TableCell>S.No</TableCell><TableCell>Type</TableCell><TableCell>Difficulty</TableCell><TableCell>Prompt</TableCell><TableCell>Marks</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
        <TableBody>
          {questions.map((q, idx) => (
            <TableRow key={q.id} hover>
              <TableCell>{idx + 1}</TableCell><TableCell>{q.question_type}</TableCell><TableCell>{q.difficulty}</TableCell><TableCell>{q.prompt}</TableCell><TableCell>{q.marks}</TableCell>
              <TableCell align="right"><Button size="small" onClick={() => notify(q.prompt)}>Preview</Button></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Add Question</DialogTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField select label="Type" size="small" value={form.question_type} onChange={(e) => setForm({ ...form, question_type: e.target.value })}>
              {['mcq', 'multi_select', 'true_false', 'fill_in', 'short', 'long', 'coding'].map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
            </TextField>
            <TextField select label="Difficulty" size="small" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
              {['easy', 'medium', 'hard'].map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
            </TextField>
            <TextField label="Prompt" size="small" multiline rows={3} required value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} />
            <TextField label="Marks" size="small" type="number" required value={form.marks} onChange={(e) => setForm({ ...form, marks: Number(e.target.value) })} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" sx={{ bgcolor: BRAND_ORANGE }}>Add</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Paper>
  );
}
