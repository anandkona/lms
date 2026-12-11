import React, { useState } from 'react';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { BRAND_ORANGE } from '../../theme';

export default function AssessmentsPage({ assessments, canCreate, onRefresh, api, notify }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', duration_minutes: 60 });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/assessments', 'POST', form);
      setForm({ title: '', duration_minutes: 60 });
      setOpen(false);
      notify('Assessment created', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" fontWeight={700}>Assessments</Typography>
        {canCreate && (
          <Button startIcon={<AddIcon />} variant="contained" sx={{ bgcolor: BRAND_ORANGE }} onClick={() => setOpen(true)}>
            Add Assessment
          </Button>
        )}
      </Box>

      <Table size="small">
        <TableHead><TableRow><TableCell>S.No</TableCell><TableCell>Title</TableCell><TableCell>Duration</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
        <TableBody>
          {assessments.map((a, idx) => (
            <TableRow key={a.id} hover>
              <TableCell>{idx + 1}</TableCell><TableCell>{a.title}</TableCell><TableCell>{a.duration_minutes}m</TableCell><TableCell>{a.status}</TableCell>
              <TableCell align="right"><Button size="small" onClick={() => notify(`${a.title} (${a.status})`)}>Preview</Button></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Create Assessment</DialogTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Title" size="small" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <TextField label="Duration (min)" size="small" type="number" required value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" sx={{ bgcolor: BRAND_ORANGE }}>Create</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Paper>
  );
}
