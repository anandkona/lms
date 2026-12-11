import React, { useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { BRAND_ORANGE } from '../../theme';

export default function SubscriptionsPage({ colleges, onRefresh, api, notify }) {
  const [editQuota, setEditQuota] = useState(null);

  const saveQuota = async (e) => {
    e.preventDefault();
    try {
      await api(`/api/super-admin/colleges/${editQuota.id}/quota`, 'POST', {
        max_students: Number(editQuota.max_students),
        max_faculty: Number(editQuota.max_faculty),
        max_admins: Number(editQuota.max_admins),
      });
      notify('Quota updated', 'success');
      setEditQuota(null);
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" fontWeight={700} mb={2}>Subscriptions & Quota Allocation</Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>S.No</TableCell>
            <TableCell>College</TableCell>
            <TableCell>Subscription</TableCell>
            <TableCell>Ends At</TableCell>
            <TableCell>Students</TableCell>
            <TableCell>Faculty</TableCell>
            <TableCell>Admins</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {colleges.map((c, idx) => (
            <TableRow key={c.id} hover>
              <TableCell>{idx + 1}</TableCell>
              <TableCell><b>{c.name}</b> ({c.code})</TableCell>
              <TableCell>{c.subscription_status || 'active'}</TableCell>
              <TableCell>{c.ends_at || '-'}</TableCell>
              <TableCell>{c.max_students ?? 500}</TableCell>
              <TableCell>{c.max_faculty ?? 50}</TableCell>
              <TableCell>{c.max_admins ?? 5}</TableCell>
              <TableCell align="right">
                <Tooltip title="Edit Quotas">
                  <IconButton size="small" sx={{ color: BRAND_ORANGE }} onClick={() => setEditQuota({ ...c })}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={Boolean(editQuota)} onClose={() => setEditQuota(null)} fullWidth maxWidth="xs">
        <DialogTitle>Allocate Quotas — {editQuota?.code}</DialogTitle>
        <Box component="form" onSubmit={saveQuota}>
          <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Max Students" type="number" size="small" value={editQuota?.max_students ?? 500} onChange={(e) => setEditQuota({ ...editQuota, max_students: e.target.value })} />
            <TextField label="Max Faculty" type="number" size="small" value={editQuota?.max_faculty ?? 50} onChange={(e) => setEditQuota({ ...editQuota, max_faculty: e.target.value })} />
            <TextField label="Max Admins" type="number" size="small" value={editQuota?.max_admins ?? 5} onChange={(e) => setEditQuota({ ...editQuota, max_admins: e.target.value })} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditQuota(null)}>Cancel</Button>
            <Button type="submit" variant="contained" sx={{ bgcolor: BRAND_ORANGE }}>Save</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Paper>
  );
}
