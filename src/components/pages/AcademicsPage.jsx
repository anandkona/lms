import React, { useState } from 'react';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { BRAND_ORANGE } from '../../theme';

export default function AcademicsPage({ years, batches, canCreate, onRefresh, api, notify }) {
  const [open, setOpen] = useState(false);
  const [yearForm, setYearForm] = useState({ name: '', starts_at: '', ends_at: '' });

  const handleYear = async (e) => {
    e.preventDefault();
    try {
      await api('/api/academics/years', 'POST', yearForm);
      setYearForm({ name: '', starts_at: '', ends_at: '' });
      setOpen(false);
      notify('Academic year created', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Paper sx={{ p: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6" fontWeight={700}>Academic Years</Typography>
          {canCreate && (
            <Button startIcon={<AddIcon />} variant="contained" sx={{ bgcolor: BRAND_ORANGE }} onClick={() => setOpen(true)}>
              Add Academic Year
            </Button>
          )}
        </Box>
        <Table size="small">
          <TableHead><TableRow><TableCell>S.No</TableCell><TableCell>Name</TableCell><TableCell>Start</TableCell><TableCell>End</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
          <TableBody>
            {years.map((y, idx) => (
              <TableRow key={y.id} hover>
                <TableCell>{idx + 1}</TableCell><TableCell>{y.name}</TableCell><TableCell>{y.starts_at}</TableCell><TableCell>{y.ends_at}</TableCell>
                <TableCell align="right"><Button size="small" onClick={() => notify(`${y.name} (${y.starts_at} - ${y.ends_at})`)}>Preview</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" fontWeight={700} mb={1}>Batches</Typography>
        <Table size="small">
          <TableHead><TableRow><TableCell>S.No</TableCell><TableCell>Name</TableCell><TableCell>Capacity</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
          <TableBody>
            {batches.map((b, idx) => (
              <TableRow key={b.id} hover>
                <TableCell>{idx + 1}</TableCell><TableCell>{b.name}</TableCell><TableCell>{b.capacity ?? '-'}</TableCell><TableCell>{b.status}</TableCell>
                <TableCell align="right"><Button size="small" onClick={() => notify(`Batch: ${b.name}`)}>Preview</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Create Academic Year</DialogTitle>
        <Box component="form" onSubmit={handleYear}>
          <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Name (e.g. 2026-27)" size="small" required value={yearForm.name} onChange={(e) => setYearForm({ ...yearForm, name: e.target.value })} />
            <TextField label="Starts At" type="date" size="small" InputLabelProps={{ shrink: true }} required value={yearForm.starts_at} onChange={(e) => setYearForm({ ...yearForm, starts_at: e.target.value })} />
            <TextField label="Ends At" type="date" size="small" InputLabelProps={{ shrink: true }} required value={yearForm.ends_at} onChange={(e) => setYearForm({ ...yearForm, ends_at: e.target.value })} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" sx={{ bgcolor: BRAND_ORANGE }}>Create</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
