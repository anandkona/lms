import React, { useState } from 'react';
import Swal from 'sweetalert2';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, Paper, Table, TableBody, TableCell,
  TableHead, TableRow, TextField, Tooltip, Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { BRAND_NAVY, BRAND_ORANGE } from '../../theme';

export default function CollegesPage({ colleges, onRefresh, api, notify }) {
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', email: '' });
  const [previewItem, setPreviewItem] = useState(null);
  const [editItem, setEditItem] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/super-admin/colleges', 'POST', form);
      setForm({ code: '', name: '', email: '' });
      setOpenAdd(false);
      notify('College onboarded', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await api(`/api/super-admin/colleges/${id}/status`, 'PATCH', { status });
      notify(`College ${status}`, 'success');
      setEditItem(null);
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" fontWeight={700}>Colleges</Typography>
        <Button startIcon={<AddIcon />} variant="contained" sx={{ bgcolor: BRAND_ORANGE }} onClick={() => setOpenAdd(true)}>
          Add College
        </Button>
      </Box>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>S.No</TableCell><TableCell>Code</TableCell><TableCell>Name</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {colleges.map((c, idx) => (
            <TableRow key={c.id} hover>
              <TableCell>{idx + 1}</TableCell>
              <TableCell>{c.code}</TableCell>
              <TableCell>{c.name}</TableCell>
              <TableCell>{c.status}</TableCell>
              <TableCell align="right">
                <Tooltip title="Preview">
                  <IconButton size="small" sx={{ color: BRAND_NAVY }} onClick={() => setPreviewItem(c)}><VisibilityIcon fontSize="small" /></IconButton>
                </Tooltip>
                <Tooltip title="Edit Status">
                  <IconButton size="small" sx={{ color: BRAND_ORANGE }} onClick={() => setEditItem({ ...c })}><EditIcon fontSize="small" /></IconButton>
                </Tooltip>
                <Tooltip title="Archive">
                  <IconButton size="small" color="error" onClick={async () => {
                    const res = await Swal.fire({ title: `Archive ${c.name}?`, icon: 'warning', showCancelButton: true, confirmButtonColor: BRAND_ORANGE, confirmButtonText: 'Yes, archive' });
                    if (res.isConfirmed) handleStatusChange(c.id, 'archived');
                  }}><DeleteIcon fontSize="small" /></IconButton>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={openAdd} onClose={() => setOpenAdd(false)} fullWidth maxWidth="xs">
        <DialogTitle>Onboard College</DialogTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Code" size="small" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <TextField label="Name" size="small" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <TextField label="Email" size="small" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit" variant="contained" sx={{ bgcolor: BRAND_ORANGE }}>Onboard</Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={Boolean(previewItem)} onClose={() => setPreviewItem(null)} fullWidth maxWidth="xs">
        <DialogTitle>College Preview</DialogTitle>
        <DialogContent dividers>
          {previewItem && (
            <Box display="flex" flexDirection="column" gap={1}>
              <Typography variant="body2"><b>ID:</b> {previewItem.id}</Typography>
              <Typography variant="body2"><b>Code:</b> {previewItem.code}</Typography>
              <Typography variant="body2"><b>Name:</b> {previewItem.name}</Typography>
              <Typography variant="body2"><b>Email:</b> {previewItem.email}</Typography>
              <Typography variant="body2"><b>Status:</b> {previewItem.status}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setPreviewItem(null)}>Close</Button></DialogActions>
      </Dialog>

      <Dialog open={Boolean(editItem)} onClose={() => setEditItem(null)} fullWidth maxWidth="xs">
        <DialogTitle>Edit College Status</DialogTitle>
        <DialogContent dividers>
          {editItem && (
            <Box display="flex" gap={1} flexWrap="wrap" pt={1}>
              {['active', 'suspended', 'expired', 'archived'].map((st) => (
                <Button key={st} variant={editItem.status === st ? 'contained' : 'outlined'} onClick={() => handleStatusChange(editItem.id, st)} sx={editItem.status === st ? { bgcolor: BRAND_ORANGE } : {}}>
                  {st}
                </Button>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setEditItem(null)}>Cancel</Button></DialogActions>
      </Dialog>
    </Paper>
  );
}
