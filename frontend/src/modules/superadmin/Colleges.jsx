import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { db } from '../../demo/db';
import { FEATURES, FEATURE_LABEL, collegeFeatures, collegeUsage, onboardingChecklist, setCollegeStatus, subscriptionState, updateCollege } from '../../demo/lms';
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
  const plans = Object.fromEntries(db().plans.map((p) => [p.id, p.name]));
  const list = db().colleges.map((c) => ({ ...c, usage: collegeUsage(c), state: subscriptionState(c), plan: plans[c.plan_id] }));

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
        { label: 'Needs attention', value: list.filter((c) => ['grace', 'expired', 'suspended', 'expiring'].includes(c.state)).length, sub: 'expiring, grace, expired or suspended', icon: <WorkspacePremiumIcon /> },
      ]} />
      <DataTable title="Colleges list" exportName="colleges" rows={list}
        filters={[{ key: 'state', label: 'Status', options: ['active', 'expiring', 'grace', 'expired', 'suspended', 'archived'] }, { key: 'plan', label: 'Plan', options: db().plans.map((p) => p.name) }]}
        columns={[
          { key: 'name', label: 'College name', render: (c) => <Box><Typography variant="body2" fontWeight={600}>{c.name}</Typography><Typography variant="caption" color="text.secondary">{c.code}</Typography></Box> },
          { key: 'location', label: 'Location' },
          { key: 'students', label: 'Students', value: (c) => c.usage.students, render: (c) => <Meter value={c.usage.students} max={c.max_students} label={`${c.usage.students.toLocaleString('en-IN')}/${c.max_students.toLocaleString('en-IN')}`} /> },
          { key: 'faculty', label: 'Faculty', value: (c) => c.usage.faculty },
          { key: 'plan', label: 'Plan' },
          { key: 'ends_at', label: 'Subscription ends' },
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
            {[['Code', view.code], ['Portal link', <a key="l" href={`/c/${view.code}`} target="_blank" rel="noreferrer">{`${window.location.origin}/c/${view.code}`}</a>], ['Location', view.location], ['Email', view.email], ['Phone', view.phone], ['Plan', view.plan], ['Subscription', `${view.starts_at} → ${view.ends_at}`], ['Grace until', view.grace_until || '—'], ['Status', <StatusChip status={view.state} />]].map(([k, v]) => (
              <Box key={k} display="flex" justifyContent="space-between" py={0.8} borderBottom="1px solid" borderColor="divider"><Typography variant="body2" color="text.secondary">{k}</Typography><Typography variant="body2" fontWeight={500}>{v}</Typography></Box>
            ))}
            <Typography variant="subtitle2" mt={2} mb={1}>Licence usage</Typography>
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
