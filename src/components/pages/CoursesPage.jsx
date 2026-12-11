import React, { useState } from 'react';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { BRAND_ORANGE } from '../../theme';

export default function CoursesPage({ courses, canCreate, onRefresh, api, notify }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', title: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/courses', 'POST', form);
      setForm({ code: '', title: '' });
      setOpen(false);
      notify('Course created', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" fontWeight={700}>Courses</Typography>
        {canCreate && (
          <Button startIcon={<AddIcon />} variant="contained" sx={{ bgcolor: BRAND_ORANGE }} onClick={() => setOpen(true)}>
            Add Course
          </Button>
        )}
      </Box>

      <Table size="small">
        <TableHead><TableRow><TableCell>S.No</TableCell><TableCell>Code</TableCell><TableCell>Title</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
        <TableBody>
          {courses.map((c, idx) => (
            <TableRow key={c.id} hover>
              <TableCell>{idx + 1}</TableCell>
              <TableCell>{c.code}</TableCell>
              <TableCell>{c.title}</TableCell>
              <TableCell>{c.status}</TableCell>
              <TableCell align="right"><Button size="small" onClick={() => notify(`${c.code}: ${c.title}`)}>Preview</Button></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Create Course</DialogTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Code" size="small" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <TextField label="Title" size="small" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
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
