import React, { useState } from 'react';
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, MenuItem, Paper, Select, Table, TableBody, TableCell,
  TableHead, TableRow, Tooltip, Typography
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import { BRAND_NAVY, BRAND_ORANGE } from '../../theme';

export default function RbacPage({ rbac, onRefresh, api, notify }) {
  const { roles = [], permissions = [], mappings = [] } = rbac || {};
  const [previewRole, setPreviewRole] = useState(null);
  const [editRole, setEditRole] = useState(null);

  const getLevel = (roleId, permId) => {
    const found = mappings.find((m) => Number(m.role_id) === Number(roleId) && Number(m.permission_id) === Number(permId));
    return found ? found.access_level : 'NONE';
  };

  const countPerms = (roleId) => mappings.filter((m) => Number(m.role_id) === Number(roleId)).length;

  const handleChange = async (roleId, permId, level) => {
    try {
      await api('/api/super-admin/rbac', 'POST', { role_id: roleId, permission_id: permId, access_level: level });
      notify('Permission updated', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" fontWeight={700} mb={2}>Roles & Permissions</Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>Role</TableCell>
            <TableCell>Scope</TableCell>
            <TableCell>Permissions</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {roles.map((r) => (
            <TableRow key={r.id} hover>
              <TableCell>{r.id}</TableCell>
              <TableCell><b>{r.name}</b> ({r.code})</TableCell>
              <TableCell><Chip label={r.scope} size="small" /></TableCell>
              <TableCell>{countPerms(r.id)} assigned</TableCell>
              <TableCell align="right">
                <Tooltip title="Preview Permissions">
                  <IconButton size="small" sx={{ color: BRAND_NAVY }} onClick={() => setPreviewRole(r)}>
                    <VisibilityIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Edit Permissions">
                  <IconButton size="small" sx={{ color: BRAND_ORANGE }} onClick={() => setEditRole(r)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={Boolean(previewRole)} onClose={() => setPreviewRole(null)} fullWidth maxWidth="sm">
        <DialogTitle>{previewRole?.name} — Assigned Permissions</DialogTitle>
        <DialogContent dividers>
          <Box display="flex" flexWrap="wrap" gap={1}>
            {previewRole && permissions.map((p) => {
              const lvl = getLevel(previewRole.id, p.id);
              if (lvl === 'NONE') return null;
              return <Chip key={p.id} label={`${p.code} (${lvl})`} size="small" />;
            })}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPreviewRole(null)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(editRole)} onClose={() => setEditRole(null)} fullWidth maxWidth="sm">
        <DialogTitle>Edit Permissions — {editRole?.name}</DialogTitle>
        <DialogContent dividers>
          <Box display="flex" flexDirection="column" gap={1.5}>
            {editRole && permissions.map((p) => (
              <Box key={p.id} display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="body2"><b>{p.code}</b> — {p.description}</Typography>
                <Select
                  size="small"
                  value={getLevel(editRole.id, p.id)}
                  onChange={(e) => handleChange(editRole.id, p.id, e.target.value)}
                  sx={{ minWidth: 100, fontSize: 13 }}
                >
                  <MenuItem value="F">F (Full)</MenuItem>
                  <MenuItem value="S">S (Scoped)</MenuItem>
                  <MenuItem value="R">R (Read)</MenuItem>
                  <MenuItem value="NONE">– (None)</MenuItem>
                </Select>
              </Box>
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditRole(null)}>Done</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
