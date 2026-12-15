import React, { useState } from 'react';
import { Box, Button, Grid2 as Grid, MenuItem, Paper, Select, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import BackupIcon from '@mui/icons-material/Backup';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { PageHeader, Section, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { audit, db, persist, resetDb, rows } from '../../demo/db';
import { canRestore, createBackup, restoreBackup, savePlatformSetting } from '../../demo/lms';
import { ROLES, buildRbac } from '../../demo/rbac';
import { useAuth } from '../../auth/AuthContext';

/* Module 20: platform settings, security and backups */
export function PlatformSettings() {
  useStore();
  const [vals, setVals] = useState({});
  const groups = [...new Set(db().platform_settings.map((s) => s.group))];
  return (
    <Box>
      <PageHeader icon={<SettingsIcon />} title="Platform Settings" subtitle="Security, subscriptions, AI and storage settings for the whole platform" quote="Your learning. Our priority." art="shield" />
      <Grid container spacing={2}>
        {groups.map((g) => (
          <Grid key={g} size={{ xs: 12, md: 6 }}>
            <Section title={g}>
              {db().platform_settings.filter((s) => s.group === g).map((s) => (
                <Box key={s.id} display="flex" alignItems="center" gap={1.5} py={1} borderBottom="1px solid" borderColor="divider">
                  <Box flexGrow={1}><Typography variant="body2" fontWeight={500}>{s.key.split('.').slice(1).join(' ').replace(/_/g, ' ')}</Typography><Typography variant="caption" color="text.secondary">Updated {s.updated_at}</Typography></Box>
                  <TextField size="small" value={vals[s.id] ?? s.value} onChange={(e) => setVals({ ...vals, [s.id]: e.target.value })} sx={{ width: 220 }} />
                  <Button size="small" disabled={vals[s.id] == null || vals[s.id] === s.value} onClick={async () => {
                    if (!await confirm({ title: 'Save this setting?', text: `${s.key} = ${vals[s.id]}`, ok: 'Save' })) return;
                    await run(() => savePlatformSetting(s.id, vals[s.id]), 'Setting saved'); setVals({ ...vals, [s.id]: undefined });
                  }}>Save</Button>
                </Box>
              ))}
            </Section>
          </Grid>
        ))}
        <Grid size={12}>
          <Section title="Backups" icon={<BackupIcon />} action={<Box display="flex" gap={1}>
            <Button variant="contained" onClick={async () => { if (await confirm({ title: 'Create a backup now?', ok: 'Create backup' })) await run(createBackup, (b) => `Backup ${b.file} created`); }}>Create backup</Button>
            <Button color="error" startIcon={<RestartAltIcon />} onClick={async () => { if (await confirm({ title: 'Reset all demo data?', text: 'Every change in this browser is replaced with fresh demo data.', ok: 'Reset', danger: true })) { resetDb(); notify('Demo data reset'); } }}>Reset demo data</Button>
          </Box>}>
            <Table size="small">
              <TableHead><TableRow>{['File', 'Size', 'Type', 'Created', 'Status', ''].map((h) => <TableCell key={h} sx={{ fontWeight: 600, color: 'text.secondary' }}>{h}</TableCell>)}</TableRow></TableHead>
              <TableBody>{db().backups.map((b) => <TableRow key={b.id}><TableCell>{b.file}</TableCell><TableCell>{b.size_mb} MB</TableCell><TableCell>{b.type}</TableCell><TableCell>{b.created_at}</TableCell><TableCell><StatusChip status={b.status} /></TableCell>
                <TableCell align="right">{canRestore(b) ? <Button size="small" onClick={async () => { if (await confirm({ title: `Restore ${b.file}?`, text: 'All current data is replaced with this backup. Changes made after it are lost.', ok: 'Restore', danger: true })) await run(() => restoreBackup(b.id), 'Backup restored'); }}>Restore</Button> : <Typography variant="caption" color="text.disabled" title="Only backups created in this browser can be restored in the demo">No copy</Typography>}</TableCell></TableRow>)}</TableBody>
            </Table>
          </Section>
        </Grid>
      </Grid>
    </Box>
  );
}

/* RBAC: the permission matrix stored as data and editable here */
export function RbacMatrix() {
  useStore();
  const m = db().rbac;
  const change = async (cap, role, lvl) => {
    if (!await confirm({ title: 'Change permission?', text: `${m[cap].label} for ${ROLES.find((r) => r.code === role).name}: ${m[cap].levels[role]} → ${lvl}`, ok: 'Change' })) return;
    m[cap].levels[role] = lvl; audit('rbac.update', `${cap}:${role}=${lvl}`); persist(); notify('Permission updated');
  };
  const LEVEL = { F: 'Full', S: 'Scoped', R: 'Read', '-': 'None' };
  return (
    <Box>
      <PageHeader icon={<AdminPanelSettingsIcon />} title="Roles & Permissions" subtitle="F = full · S = scoped (own college, batch or records) · R = read only · – = no access" quote="The right access for every role." art="shield"
        actions={<Button startIcon={<RestartAltIcon />} onClick={async () => { if (await confirm({ title: 'Restore the default matrix?', text: 'Every role goes back to the levels in the project documentation.', ok: 'Restore', danger: true })) { db().rbac = buildRbac(); audit('rbac.reset', 'defaults'); persist(); notify('Defaults restored'); } }}>Restore defaults</Button>} />
      <Paper sx={{ p: 2.5, overflowX: 'auto' }}>
        <Table size="small">
          <TableHead><TableRow><TableCell sx={{ fontWeight: 600 }}>Capability</TableCell>{ROLES.map((r) => <TableCell key={r.code} align="center" sx={{ fontWeight: 600 }}>{r.name}<Typography variant="caption" display="block" color="text.secondary">{r.scope}</Typography></TableCell>)}</TableRow></TableHead>
          <TableBody>
            {Object.entries(m).map(([cap, row]) => (
              <TableRow key={cap} hover>
                <TableCell><Typography variant="body2" fontWeight={500}>{row.label}</Typography><Typography variant="caption" color="text.secondary">{cap}</Typography></TableCell>
                {ROLES.map((r) => (
                  <TableCell key={r.code} align="center">
                    <Select size="small" value={row.levels[r.code]} onChange={(e) => change(cap, r.code, e.target.value)} sx={{ minWidth: 96, fontWeight: 600, color: { F: 'success.main', S: 'primary.main', R: 'warning.main', '-': 'text.disabled' }[row.levels[r.code]] }}>
                      {Object.entries(LEVEL).map(([k, l]) => <MenuItem key={k} value={k}>{k} · {l}</MenuItem>)}
                    </Select>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  );
}

/* Audit logs: platform-wide for Super Admin, own college for College Admin */
export function AuditLogs() {
  useStore();
  const { role } = useAuth();
  const list = role === 'super_admin' ? db().audit : rows('audit');
  return (
    <Box>
      <PageHeader icon={<ReceiptLongIcon />} title="Audit Logs" subtitle="Who did what, when and to which record. Passwords and secrets are never written here." quote="Verify. Trust. Validate." art="shield" />
      <DataTable exportName="audit_logs" rows={list} dense
        filters={[{ key: 'kind', label: 'Action type', options: [...new Set(list.map((a) => a.action.split('.')[0]))], value: (a) => a.action.split('.')[0] }]}
        columns={[{ key: 'at', label: 'When' }, { key: 'actor', label: 'Actor' }, ...(role === 'super_admin' ? [{ key: 'college_id', label: 'College', value: (a) => (a.college_id ? db().colleges.find((c) => c.id === a.college_id)?.code : 'Platform') }] : []),
          { key: 'action', label: 'Action', render: (a) => <Box component="code" sx={{ bgcolor: 'action.hover', px: 1, py: 0.3, borderRadius: 1, fontSize: 12 }}>{a.action}</Box> }, { key: 'target', label: 'Target record' }, { key: 'ip', label: 'IP address' }]} />
    </Box>
  );
}
