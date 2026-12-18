import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Tooltip, Typography } from '@mui/material';
import ApartmentIcon from '@mui/icons-material/Apartment';
import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';
import BlockIcon from '@mui/icons-material/Block';
import PlayCircleIcon from '@mui/icons-material/PlayCircle';
import ArchiveIcon from '@mui/icons-material/Archive';
import { Meter, PageHeader, StatGrid, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import useStore from '../../ui/useStore';
import { confirm, run } from '../../ui/feedback';
import { LIVE, db } from '../../demo/db';
import api from '../../services/api';
import { FEATURES, FEATURE_LABEL, accessText, fmtDate, collegeFeatures, collegeUsage, onboardingChecklist, setCollegeStatus, subscriptionState, updateCollege } from '../../demo/lms';
import { FormControlLabel, Switch } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import GroupsIcon from '@mui/icons-material/Groups';
import SchoolIcon from '@mui/icons-material/School';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';

export default function Colleges() {
  useStore();
  const navigate = useNavigate();
  const [view, setView] = useState(null);
  /* the dashboard cards open this list already filtered (?state=active) or sorted by head count (?show=students | faculty) */
  const [params] = useSearchParams();
  const state = params.get('state'), show = params.get('show');
  const list = db().colleges.map((c) => ({ ...c, usage: collegeUsage(c), state: subscriptionState(c) }));
  const meter = (used, max) => <Meter value={used} max={max} label={`${used.toLocaleString('en-IN')}/${Number(max || 0).toLocaleString('en-IN')}`} />;

  const changeStatus = async (c, status) => {
    const verb = { suspended: 'Suspend', active: 'Reactivate', archived: 'Archive' }[status];
    if (!await confirm({ title: `${verb} ${c.name}?`, text: status === 'active' ? 'Users of this college can sign in again.' : 'Users lose access immediately. No data is deleted.', ok: verb, danger: status !== 'active' })) return;
    await run(() => setCollegeStatus(c.id, status), `${c.name}: ${status}`);
  };

  return (
    <Box>
      <PageHeader icon={<ApartmentIcon />} title="College Management" subtitle="Onboard new institutions and manage their access" quote="Every campus, one platform." art="building"
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/super/onboarding')}>Add college</Button>} />
      <StatGrid items={[
        { label: 'Total colleges', value: list.length, icon: <ApartmentIcon /> },
        { label: 'Total students', value: list.reduce((a, c) => a + c.usage.students, 0).toLocaleString('en-IN'), icon: <GroupsIcon /> },
        { label: 'Total faculty', value: list.reduce((a, c) => a + c.usage.faculty, 0).toLocaleString('en-IN'), icon: <SchoolIcon /> },
        { label: 'Needs attention', value: list.filter((c) => ['grace', 'expired', 'suspended', 'expiring'].includes(c.state)).length, sub: 'ending soon, on hold or suspended', icon: <WorkspacePremiumIcon /> },
      ]} />
      <DataTable key={params.toString()} title="Colleges list" exportName="colleges" rows={list}
        initialFilters={state === 'active' ? { live: 'yes' } : state ? { state } : {}} initialSort={show === 'students' || show === 'faculty' ? { key: show, dir: 'desc' } : undefined}
        filters={[{ key: 'state', label: 'Status', options: [{ value: 'active', label: 'Active' }, { value: 'expiring', label: 'Ending soon' }, { value: 'grace', label: 'Grace' }, { value: 'expired', label: 'On hold' }, { value: 'suspended', label: 'Suspended' }, { value: 'archived', label: 'Archived' }] },
          { key: 'live', label: 'Access', options: [{ value: 'yes', label: 'Running' }, { value: 'no', label: 'Stopped' }], value: (c) => (['active', 'expiring', 'grace'].includes(c.state) ? 'yes' : 'no') }]}
        columns={[
          { key: 'name', label: 'College name', render: (c) => <Typography variant="body2" fontWeight={600}>{c.name}</Typography> },
          { key: 'code', label: 'Code', nowrap: true },
          { key: 'location', label: 'Location' },
          { key: 'students', label: 'Students', value: (c) => c.usage.students, render: (c) => meter(c.usage.students, c.max_students) },
          { key: 'faculty', label: 'Faculty', value: (c) => c.usage.faculty, render: (c) => meter(c.usage.faculty, c.max_faculty) },
          { key: 'ends_at', label: 'Valid until', render: (c) => fmtDate(c.ends_at) },
          { key: 'state', label: 'Status', render: (c) => <StatusChip status={c.state} /> },
        ]}
        actions={(c) => (
          <Box display="flex" justifyContent="flex-end">
            <Tooltip title="View"><IconButton size="small" color="primary" onClick={() => setView(c)}><VisibilityIcon fontSize="small" /></IconButton></Tooltip>
            {c.status === 'suspended' || c.status === 'archived'
              ? <Tooltip title="Reactivate"><IconButton size="small" color="success" onClick={() => changeStatus(c, 'active')}><PlayCircleIcon fontSize="small" /></IconButton></Tooltip>
              : <Tooltip title="Suspend"><IconButton size="small" color="warning" onClick={() => changeStatus(c, 'suspended')}><BlockIcon fontSize="small" /></IconButton></Tooltip>}
            {c.status !== 'archived' && <Tooltip title="Archive (data kept)"><IconButton size="small" color="error" onClick={() => changeStatus(c, 'archived')}><ArchiveIcon fontSize="small" /></IconButton></Tooltip>}
          </Box>
        )} />
      <Dialog open={Boolean(view)} onClose={() => setView(null)} fullWidth maxWidth="sm">
        {view && (<>
          <DialogTitle sx={{ fontWeight: 600 }}>{view.name}</DialogTitle>
          <DialogContent dividers>
            {[['Code', view.code], ['Portal link', <a key="l" href={`/c/${view.code}`} target="_blank" rel="noreferrer">{`${window.location.origin}/c/${view.code}`}</a>], ['Location', view.location], ['Email', view.email], ['Phone', view.phone], ['Access period', accessText(view.starts_at, view.ends_at)], ['Status', <StatusChip status={view.state} />]].map(([k, v]) => (
              <Box key={k} display="flex" justifyContent="space-between" py={0.8} borderBottom="1px solid" borderColor="divider"><Typography variant="body2" color="text.secondary">{k}</Typography><Typography variant="body2" fontWeight={500}>{v}</Typography></Box>
            ))}
            {LIVE && <Button size="small" variant="outlined" sx={{ mt: 1.5 }} onClick={async () => {
              if (!await confirm({ title: 'Send sign-in invitation?', text: `The College Admin of ${view.name} gets a link and a code to choose a password.`, ok: 'Send' })) return;
              await run(async () => { try { return (await api.post(`/colleges/${view.id}/invite-admin`)).data; } catch (e) { throw new Error(e?.response?.data?.error || 'Could not send'); } },
                (d) => (d.delivery === 'accepted' ? `Brevo accepted the e-mail for ${d.to}` : 'The email could not be sent right now'));
            }}>Email invitation to College Admin</Button>}
            <Typography variant="subtitle2" mt={2} mb={1}>Seats in use</Typography>
            {[['Students', view.usage.students, view.max_students], ['Faculty', view.usage.faculty, view.max_faculty], ['Admins', view.usage.admins, view.max_admins]].map(([k, u, m]) => (
              <Box key={k} mb={1}><Typography variant="caption">{k}</Typography><Meter value={u} max={m} label={`${u}/${m}`} /></Box>
            ))}
            <Typography variant="subtitle2" mt={2} mb={0.5}>Onboarding checklist</Typography>
            {onboardingChecklist(view).map(([k, ok]) => <Box key={k} display="flex" gap={1} alignItems="center" py={0.3}>{ok ? <CheckCircleIcon color="success" fontSize="small" /> : <RadioButtonUncheckedIcon color="disabled" fontSize="small" />}<Typography variant="body2">{k}</Typography></Box>)}
            <Typography variant="subtitle2" mt={2} mb={0.5}>Enabled features</Typography>
            {FEATURES.map((x) => <FormControlLabel key={x} sx={{ display: 'flex' }} label={FEATURE_LABEL[x]} control={<Switch size="small" checked={collegeFeatures(view)[x]} onChange={async (e) => {
              const on = e.target.checked; if (!await confirm({ title: `${on ? 'Enable' : 'Disable'} ${FEATURE_LABEL[x]}?`, text: on ? 'College users get the feature straight away.' : 'Menus for this feature disappear for the college. No data is deleted.', ok: on ? 'Enable' : 'Disable', danger: !on })) return;
              const c = await run(() => updateCollege(view.id, { features: { ...collegeFeatures(view), [x]: on } }), 'Features updated'); if (c) setView({ ...view, features: c.features });
            }} />} />)}
          </DialogContent>
        </>)}
      </Dialog>
    </Box>
  );
}
