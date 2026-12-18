import React, { useState } from 'react';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  MenuItem, Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { BRAND_ORANGE } from '../../theme';
import PasswordField from '../../ui/PasswordField';

export default function UsersPage({ users, onRefresh, api, notify }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', full_name: '', user_type: 'student' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/college/users', 'POST', form);
      setForm({ email: '', password: '', full_name: '', user_type: 'student' });
      setOpen(false);
      notify('User created', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" fontWeight={600}>Users (Quota-Checked)</Typography>
        <Button startIcon={<AddIcon />} variant="contained" sx={{ bgcolor: BRAND_ORANGE }} onClick={() => setOpen(true)}>
          Add User
        </Button>
      </Box>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>S.No</TableCell><TableCell>Name</TableCell><TableCell>Email</TableCell><TableCell>Role</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {users.map((u, idx) => (
            <TableRow key={u.id} hover>
              <TableCell>{idx + 1}</TableCell>
              <TableCell>{u.full_name}</TableCell>
              <TableCell>{u.email}</TableCell>
              <TableCell>{u.user_type}</TableCell>
              <TableCell>{u.status}</TableCell>
              <TableCell align="right"><Button size="small" onClick={() => notify(`${u.full_name} (${u.user_type})`)}>Preview</Button></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Create User</DialogTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Full Name" size="small" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            <TextField label="Email" size="small" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <PasswordField label="Password" size="small" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <TextField select label="Role" size="small" value={form.user_type} onChange={(e) => setForm({ ...form, user_type: e.target.value })}>
              {['student', 'faculty', 'hod', 'college_admin'].map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
            </TextField>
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


