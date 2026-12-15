import React, { useState } from 'react';
import { Box, Button, Checkbox, Chip, Grid2 as Grid, MenuItem, Paper, Select, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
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
      <Grid container spacing={2.5}>
        {groups.map((g) => (
          <Grid key={g} size={{ xs: 12, md: 6 }}>
            <Section title={g}>
              <Box display="flex" flexDirection="column" gap={1.5}>
              {db().platform_settings.filter((s) => s.group === g).map((s) => {
                const dirty = vals[s.id] != null && vals[s.id] !== s.value;
                return (
                <Box key={s.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.25, borderRadius: 1.5, border: '1px solid', borderColor: dirty ? 'primary.light' : 'divider', bgcolor: dirty ? 'rgba(108,71,255,.03)' : 'transparent' }}>
                  <Box flexGrow={1} minWidth={0}>
                    <Typography variant="body2" fontWeight={600} sx={{ textTransform: 'capitalize' }}>{s.key.split('.').slice(1).join(' ').replace(/_/g, ' ')}</Typography>
                    <Typography variant="caption" color="text.secondary">Updated {s.updated_at}</Typography>
                  </Box>
                  <TextField size="small" value={vals[s.id] ?? s.value} onChange={(e) => setVals({ ...vals, [s.id]: e.target.value })} sx={{ width: 190, '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }} />
                  <Button size="small" variant={dirty ? 'contained' : 'outlined'} disabled={!dirty} onClick={async () => {
                    if (!await confirm({ title: 'Save this setting?', text: `${s.key} = ${vals[s.id]}`, ok: 'Save' })) return;
                    await run(() => savePlatformSetting(s.id, vals[s.id]), 'Setting saved'); setVals({ ...vals, [s.id]: undefined });
                  }}>Save</Button>
                </Box>
                );
              })}
              </Box>
            </Section>
          </Grid>
        ))}
        <Grid size={12}>
          <Section title="Backups" icon={<BackupIcon />} action={<Box display="flex" gap={1}>
            <Button size="small" variant="contained" onClick={async () => { if (await confirm({ title: 'Create a backup now?', ok: 'Create backup' })) await run(createBackup, (b) => `Backup ${b.file} created`); }}>Create backup</Button>
            <Button size="small" variant="outlined" color="error" startIcon={<RestartAltIcon />} onClick={async () => { if (await confirm({ title: 'Reset all demo data?', text: 'Every change in this browser is replaced with fresh demo data.', ok: 'Reset', danger: true })) { resetDb(); notify('Demo data reset'); } }}>Reset demo data</Button>
          </Box>}>
            <Box sx={{ overflowX: 'auto' }}>
            <Table size="small">
              <TableHead><TableRow>{['S.No', 'File', 'Size', 'Type', 'Created', 'Status', ''].map((h) => <TableCell key={h} sx={{ fontWeight: 700, color: 'text.secondary' }}>{h}</TableCell>)}</TableRow></TableHead>
              <TableBody>{db().backups.map((b, i) => <TableRow key={b.id} hover><TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>{i + 1}</TableCell><TableCell sx={{ fontWeight: 500 }}>{b.file}</TableCell><TableCell>{b.size_mb} MB</TableCell><TableCell>{b.type}</TableCell><TableCell>{b.created_at}</TableCell><TableCell><StatusChip status={b.status} /></TableCell>
                <TableCell align="right">{canRestore(b) ? <Button size="small" variant="outlined" onClick={async () => { if (await confirm({ title: `Restore ${b.file}?`, text: 'All current data is replaced with this backup. Changes made after it are lost.', ok: 'Restore', danger: true })) await run(() => restoreBackup(b.id), 'Backup restored'); }}>Restore</Button> : <Typography variant="caption" color="text.disabled" title="Only backups created in this browser can be restored in the demo">No copy</Typography>}</TableCell></TableRow>)}</TableBody>
            </Table>
            </Box>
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
      <Paper sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        <Box sx={{ overflowX: 'auto', overflowY: 'auto', maxHeight: 540, scrollbarWidth: 'thin', '&::-webkit-scrollbar': { width: 7, height: 7 }, '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(108,71,255,.35)', borderRadius: 4 }, '&::-webkit-scrollbar-track': { bgcolor: 'action.hover' } }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper', width: 56 }}>S.No</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'background.paper', minWidth: 220 }}>Capability</TableCell>
              {ROLES.map((r) => (
                <TableCell key={r.code} align="center" sx={{ fontWeight: 700, bgcolor: 'background.paper', minWidth: 120 }}>
                  {r.name}
                  <Typography variant="caption" display="block" color="text.secondary" fontWeight={400}>{r.scope}</Typography>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {Object.entries(m).map(([cap, row], idx) => (
              <TableRow key={cap} hover>
                <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>{idx + 1}</TableCell>
                <TableCell><Typography variant="body2" fontWeight={600}>{row.label}</Typography><Typography variant="caption" color="text.secondary">{cap}</Typography></TableCell>
                {ROLES.map((r) => {
                  const lvl = row.levels[r.code];
                  const enabled = lvl !== '-';
                  const nextLvl = { F: 'S', S: 'R', R: 'F' }[lvl] || 'F';
                  const clr = { F: '#22B573', S: '#6C47FF', R: '#F5A623' }[lvl] || '#94A3B8';
                  return (
                    <TableCell key={r.code} align="center">
                      <Box display="inline-flex" alignItems="center" gap={0.5}>
                        <Checkbox size="small" checked={enabled}
                          onChange={() => change(cap, r.code, enabled ? '-' : 'F')}
                          sx={{ color: 'text.disabled', '&.Mui-checked': { color: clr } }} />
                        {enabled && (
                          <Chip size="small" label={lvl} title={`${LEVEL[lvl]} (click to cycle)`}
                            onClick={() => change(cap, r.code, nextLvl)}
                            sx={{ height: 20, fontSize: 11, fontWeight: 700, borderRadius: 1, cursor: 'pointer', bgcolor: `${clr}18`, color: clr }} />
                        )}
                      </Box>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </Box>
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
      <DataTable exportName="audit_logs" rows={list}
        filters={[{ key: 'kind', label: 'Action type', options: [...new Set(list.map((a) => a.action.split('.')[0]))], value: (a) => a.action.split('.')[0] }]}
        columns={[{ key: 'at', label: 'When', nowrap: true }, { key: 'actor', label: 'Actor' }, ...(role === 'super_admin' ? [{ key: 'college_id', label: 'College', nowrap: true, value: (a) => (a.college_id ? db().colleges.find((c) => c.id === a.college_id)?.code : 'Platform') }] : []),
          { key: 'action', label: 'Action', render: (a) => <Chip size="small" label={a.action} sx={{ borderRadius: 1, bgcolor: 'rgba(108,71,255,.1)', color: '#6C47FF', fontWeight: 600, fontFamily: 'monospace', fontSize: 12 }} /> }, { key: 'target', label: 'Target record' }, { key: 'ip', label: 'IP address', nowrap: true }]} />
    </Box>
  );
}
