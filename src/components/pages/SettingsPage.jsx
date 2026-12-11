import React, { useState } from 'react';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { BRAND_ORANGE } from '../../theme';

export default function SettingsPage({ settings, onRefresh, api, notify }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ setting_key: '', setting_value: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/api/super-admin/settings', 'POST', form);
      setForm({ setting_key: '', setting_value: '' });
      setOpen(false);
      notify('Setting saved', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" fontWeight={700}>Platform Settings</Typography>
        <Button startIcon={<AddIcon />} variant="contained" sx={{ bgcolor: BRAND_ORANGE }} onClick={() => setOpen(true)}>
          Add Setting
        </Button>
      </Box>

      <Table size="small">
        <TableHead><TableRow><TableCell>S.No</TableCell><TableCell>Key</TableCell><TableCell>Value</TableCell><TableCell>Updated</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
        <TableBody>
          {settings.map((s, idx) => (
            <TableRow key={s.setting_key} hover>
              <TableCell>{idx + 1}</TableCell><TableCell><b>{s.setting_key}</b></TableCell><TableCell>{s.setting_value}</TableCell><TableCell>{s.updated_at}</TableCell>
              <TableCell align="right"><Button size="small" onClick={() => notify(`${s.setting_key} = ${s.setting_value}`)}>Preview</Button></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Save Platform Setting</DialogTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Key" size="small" required value={form.setting_key} onChange={(e) => setForm({ ...form, setting_key: e.target.value })} />
            <TextField label="Value" size="small" required value={form.setting_value} onChange={(e) => setForm({ ...form, setting_value: e.target.value })} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" sx={{ bgcolor: BRAND_ORANGE }}>Save</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Paper>
  );
}
