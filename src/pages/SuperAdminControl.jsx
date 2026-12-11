import React from 'react';
import {
  Box, Chip, FormControl, Grid2 as Grid, MenuItem, Paper, Select, Switch, Table, TableBody,
  TableCell, TableHead, TableRow, Typography,
} from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SecurityIcon from '@mui/icons-material/Security';
import WidgetsIcon from '@mui/icons-material/Widgets';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import Swal from 'sweetalert2';
import { ROLES, useAdminControl } from '../context/AdminControlContext';
import { COLORS } from '../theme/theme';

const moduleLabels = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'courses', label: 'Courses' },
  { key: 'exams', label: 'Exams' },
  { key: 'assignments', label: 'Assignments' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'results', label: 'Results' },
  { key: 'analytics', label: 'Performance Analytics' },
  { key: 'messages', label: 'Messages' },
  { key: 'certificates', label: 'Certificates' },
  { key: 'readiness', label: 'Placement Readiness' },
  { key: 'crt', label: 'CRT Training' },
  { key: 'verify', label: 'Certificate Verification' },
  { key: 'settings', label: 'Settings' },
];

export default function SuperAdminControl() {
  const { role, setRole, isSuperAdmin, enabledModules, toggleModule } = useAdminControl();

  const handleToggle = (key, label) => {
    if (!isSuperAdmin) {
      Swal.fire({ icon: 'error', title: 'Access Denied', text: 'Only Super Admin can toggle modules.' });
      return;
    }
    toggleModule(key);
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: `${label} ${enabledModules[key] ? 'disabled' : 'enabled'}`,
      showConfirmButton: false,
      timer: 1500,
    });
  };

  return (
    <Box display="flex" flexDirection="column" gap={2.5}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <AdminPanelSettingsIcon sx={{ fontSize: 36, color: COLORS.primary }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>Super Admin Control</Typography>
            <Typography variant="body2" color="text.secondary">
              Dynamically control role permissions and active LMS modules
            </Typography>
          </Box>
        </Box>
        <Box display="flex" alignItems="center" gap={1.5}>
          <Typography variant="body2" fontWeight={700}>Active Role:</Typography>
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <Select value={role} onChange={(e) => setRole(e.target.value)} sx={{ bgcolor: 'background.paper', fontWeight: 700 }}>
              {ROLES.map((r) => (
                <MenuItem key={r} value={r}>{r}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper sx={{ p: 2.5 }}>
            <Box display="flex" alignItems="center" gap={1} mb={2}>
              <WidgetsIcon color="primary" />
              <Typography variant="h6" fontWeight={700}>Sidebar Module Control</Typography>
            </Box>
            <Grid container spacing={1.5}>
              {moduleLabels.map((m) => (
                <Grid key={m.key} size={{ xs: 12, sm: 6 }}>
                  <Paper
                    variant="outlined"
                    sx={{
                      px: 2,
                      py: 1,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderColor: enabledModules[m.key] ? COLORS.primary : 'divider',
                    }}
                  >
                    <Typography variant="body2" fontWeight={600}>{m.label}</Typography>
                    <Switch
                      checked={!!enabledModules[m.key]}
                      onChange={() => handleToggle(m.key, m.label)}
                      disabled={m.key === 'dashboard' || !isSuperAdmin}
                      color="primary"
                    />
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper sx={{ p: 2.5 }}>
            <Box display="flex" alignItems="center" gap={1} mb={2}>
              <SecurityIcon color="primary" />
              <Typography variant="h6" fontWeight={700}>Role Permissions</Typography>
            </Box>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Role</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Create/Edit</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Delete</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Modules</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {[
                  { r: 'Super Admin', ce: true, del: true, mod: true },
                  { r: 'Admin', ce: true, del: true, mod: false },
                  { r: 'Faculty', ce: true, del: false, mod: false },
                  { r: 'Student', ce: false, del: false, mod: false },
                ].map((row) => (
                  <TableRow key={row.r} selected={role === row.r}>
                    <TableCell>
                      <Chip label={row.r} size="small" color={role === row.r ? 'primary' : 'default'} sx={{ fontWeight: 700 }} />
                    </TableCell>
                    <TableCell>{row.ce ? <CheckCircleIcon fontSize="small" color="success" /> : '—'}</TableCell>
                    <TableCell>{row.del ? <CheckCircleIcon fontSize="small" color="success" /> : '—'}</TableCell>
                    <TableCell>{row.mod ? <CheckCircleIcon fontSize="small" color="success" /> : '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
