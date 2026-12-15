import React, { useState } from 'react';
import { Box, Button, Grid2 as Grid, IconButton, Paper, Tooltip, Typography } from '@mui/material';
import CardMembershipIcon from '@mui/icons-material/CardMembership';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom';
import TuneIcon from '@mui/icons-material/Tune';
import EditIcon from '@mui/icons-material/Edit';
import { Meter, PageHeader, StatGrid, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { audit, db, nextId, persist } from '../../demo/db';
import { collegeUsage, extendGrace, renewSubscription, setQuotas, subscriptionState } from '../../demo/lms';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningIcon from '@mui/icons-material/Warning';
import ErrorIcon from '@mui/icons-material/Error';

export function Subscriptions() {
  useStore();
  const [renew, setRenew] = useState(null);
  const [grace, setGrace] = useState(null);
  const plans = db().plans;
  const list = db().colleges.map((c) => ({ ...c, state: subscriptionState(c), plan: plans.find((p) => p.id === c.plan_id)?.name }));
  const count = (s) => list.filter((c) => s.includes(c.state)).length;

  return (
    <Box>
      <PageHeader icon={<CardMembershipIcon />} title="Subscriptions" subtitle="Plans, expiry, grace periods and renewals" quote="Plans that grow with you." art="shield" />
      <StatGrid items={[
        { label: 'Active', value: count(['active']), icon: <CheckCircleIcon /> },
        { label: 'Expiring in 30 days', value: count(['expiring']), icon: <HourglassBottomIcon /> },
        { label: 'In grace period', value: count(['grace']), icon: <WarningIcon /> },
        { label: 'Expired or suspended', value: count(['expired', 'suspended']), icon: <ErrorIcon /> },
      ]} />
      <DataTable title="All subscriptions" exportName="subscriptions" rows={list} filters={[{ key: 'state', label: 'Status', options: ['active', 'expiring', 'grace', 'expired', 'suspended'] }]}
        columns={[
          { key: 'name', label: 'College', render: (c) => <Typography variant="body2" fontWeight={600}>{c.name}</Typography> },
          { key: 'plan', label: 'Plan' }, { key: 'starts_at', label: 'Starts' }, { key: 'ends_at', label: 'Ends' },
          { key: 'grace_until', label: 'Grace until', render: (c) => c.grace_until || '—' },
          { key: 'state', label: 'Status', render: (c) => <StatusChip status={c.state} /> },
        ]}
        actions={(c) => (
          <Box display="flex" gap={1} justifyContent="flex-end">
            <Button size="small" variant="outlined" startIcon={<AutorenewIcon />} onClick={() => setRenew(c)}>Renew</Button>
            {['expired', 'grace'].includes(c.state) && <Button size="small" color="warning" variant="outlined" onClick={() => setGrace(c)}>Grace</Button>}
          </Box>
        )} />
      <FormDialog open={Boolean(renew)} title={`Renew · ${renew?.name}`} onClose={() => setRenew(null)} submitLabel="Renew subscription"
        initial={{ plan_id: renew?.plan_id, months: 12 }}
        fields={[{ name: 'plan_id', label: 'Plan', type: 'select', options: plans.map((p) => ({ value: p.id, label: `${p.name} · ₹${p.price_year.toLocaleString('en-IN')}/yr` })), required: true },
          { name: 'months', label: 'Months', type: 'select', options: [6, 12, 24].map((m) => ({ value: m, label: `${m} months` })), required: true }]}
        onSubmit={async (f) => { if (!await confirm({ title: 'Renew subscription?', text: `${renew.name} will be active for ${f.months} more months. Access is restored if it was locked.`, ok: 'Renew' })) return; await renewSubscription(renew.id, f); notify('Subscription renewed'); setRenew(null); }} />
      <FormDialog open={Boolean(grace)} title={`Grace period · ${grace?.name}`} onClose={() => setGrace(null)} submitLabel="Extend grace"
        initial={{ days: 15 }} fields={[{ name: 'days', label: 'Extra days', type: 'number', min: 1, max: 60, required: true, help: 'Users keep access during grace. Nothing is deleted when it ends; access is locked.' }]}
        onSubmit={async (f) => { await extendGrace(grace.id, f.days); notify('Grace period extended'); setGrace(null); }} />
    </Box>
  );
}

export function Quotas() {
  useStore();
  const [edit, setEdit] = useState(null);
  const [activePlan, setActivePlan] = useState(1);
  const list = db().colleges.filter((c) => c.status !== 'archived').map((c) => ({ ...c, usage: collegeUsage(c) }));
  return (
    <Box>
      <PageHeader icon={<TuneIcon />} title="Licence Quotas" subtitle="Seat limits per college. Only the Super Admin can change them." quote="Fair seats for every campus." art="chart" />
      <StatGrid items={[
        { label: 'Total colleges', value: list.length, icon: <TuneIcon /> },
        { label: 'Student seats used', value: `${list.reduce((a, c) => a + c.usage.students, 0).toLocaleString('en-IN')} / ${list.reduce((a, c) => a + c.max_students, 0).toLocaleString('en-IN')}`, icon: <TuneIcon /> },
        { label: 'Faculty seats used', value: `${list.reduce((a, c) => a + c.usage.faculty, 0).toLocaleString('en-IN')} / ${list.reduce((a, c) => a + c.max_faculty, 0).toLocaleString('en-IN')}`, icon: <TuneIcon /> },
        { label: 'Near limit (>90%)', value: list.filter((c) => c.usage.students / Math.max(1, c.max_students) >= 0.9).length, icon: <TuneIcon /> },
      ]} />
      <DataTable title="College licence quotas" rows={list} exportName="college_quotas"
        columns={[
          { key: 'name', label: 'College', render: (c) => <Typography variant="body2" fontWeight={600}>{c.name}</Typography> },
          { key: 'code', label: 'Code' },
          { key: 'students', label: 'Students', value: (c) => `${c.usage.students}/${c.max_students}`, render: (c) => <Box sx={{ minWidth: 140 }}><Typography variant="caption" color="text.secondary">{c.usage.students.toLocaleString('en-IN')} / {c.max_students.toLocaleString('en-IN')}</Typography><Meter value={c.usage.students} max={c.max_students} /></Box> },
          { key: 'faculty', label: 'Faculty', value: (c) => `${c.usage.faculty}/${c.max_faculty}`, render: (c) => <Box sx={{ minWidth: 130 }}><Typography variant="caption" color="text.secondary">{c.usage.faculty.toLocaleString('en-IN')} / {c.max_faculty.toLocaleString('en-IN')}</Typography><Meter value={c.usage.faculty} max={c.max_faculty} /></Box> },
          { key: 'admins', label: 'Admins', value: (c) => `${c.usage.admins}/${c.max_admins}`, render: (c) => <Box sx={{ minWidth: 110 }}><Typography variant="caption" color="text.secondary">{c.usage.admins} / {c.max_admins}</Typography><Meter value={c.usage.admins} max={c.max_admins} /></Box> },
        ]}
        actions={(c) => <Tooltip title="Edit quotas"><IconButton size="small" color="primary" onClick={() => setEdit(c)}><EditIcon fontSize="small" /></IconButton></Tooltip>} />
      <Box mt={2.5}><DataTable title="Quota & subscription history" rows={db().license_history || []} exportName="license_history"
        columns={[{ key: 'at', label: 'When', nowrap: true }, { key: 'college', label: 'College', value: (h) => db().colleges.find((c) => c.id === h.college_id)?.name }, { key: 'change', label: 'Change', render: (h) => <Typography variant="body2" noWrap title={h.change} sx={{ maxWidth: 320 }}>{h.change}</Typography> }, { key: 'by', label: 'By', nowrap: true }]} /></Box>
      <Typography variant="caption" color="text.secondary" display="block" mt={1}>Deactivated users {db().platform_settings.find((x) => x.key === 'licenses.release_on_deactivate')?.value === 'false' ? 'keep' : 'free'} their licence seat. Change this in Platform Settings (licenses.release_on_deactivate).</Typography>
      <FormDialog open={Boolean(edit)} title={`Quotas · ${edit?.name}`} onClose={() => setEdit(null)} submitLabel="Save quotas"
        initial={{ max_students: edit?.max_students, max_faculty: edit?.max_faculty, max_admins: edit?.max_admins }}
        fields={[{ name: 'max_students', label: `Student seats (in use: ${edit?.usage.students})`, type: 'number', min: 1, required: true },
          { name: 'max_faculty', label: `Faculty seats (in use: ${edit?.usage.faculty})`, type: 'number', min: 1, required: true, half: true },
          { name: 'max_admins', label: `Admin seats (in use: ${edit?.usage.admins})`, type: 'number', min: 1, required: true, half: true }]}
        onSubmit={async (f) => { if (!await confirm({ title: 'Save new quotas?', text: 'The college can create users up to these limits.', ok: 'Save' })) return; await setQuotas(edit.id, { max_students: +f.max_students, max_faculty: +f.max_faculty, max_admins: +f.max_admins }); notify('Quotas updated'); setEdit(null); }} />
    </Box>
  );
}

export function Plans() {
  useStore();
  const [edit, setEdit] = useState(null);
  const [activePlan, setActivePlan] = useState(1);
  const plans = db().plans;
  const save = async (f) => {
    if (!await confirm({ title: edit.id ? `Save the ${f.name} plan?` : 'Create this plan?', text: 'Existing colleges keep their current quotas.', ok: 'Save' })) return;
    await run(async () => {
      const data = { name: f.name, price_year: +f.price_year, max_students: +f.max_students, max_faculty: +f.max_faculty, max_admins: +f.max_admins, grace_days: +f.grace_days, features: f.features };
      if (edit.id) Object.assign(plans.find((p) => p.id === edit.id), data); else plans.push({ id: nextId('plans'), ...data });
      audit('plans.save', data.name); persist();
    }, 'Plan saved');
    setEdit(null);
  };
  return (
    <Box>
      <PageHeader icon={<CardMembershipIcon />} title="Plans & Pricing" subtitle="Default limits and yearly price for each plan" quote="Simple, fair pricing." art="chart"
        actions={<Button variant="contained" onClick={() => setEdit({ grace_days: 15 })}>Add plan</Button>} />
      <Grid container spacing={2.5}>
        {plans.map((p, i) => {
          const active = activePlan === i;
          return (
          <Grid key={p.id} size={{ xs: 12, md: 4 }}>
            <Paper onMouseEnter={() => setActivePlan(i)} sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 2.5, border: '1px solid', borderWidth: active ? 2 : 1, borderColor: active ? 'primary.main' : 'divider', boxShadow: active ? '0 10px 30px rgba(108,71,255,.12)' : 'none', transition: 'all .2s ease' }}>
              <Box display="flex" alignItems="center" justifyContent="space-between" gap={1}>
                <Typography variant="overline" color="primary" fontWeight={700} letterSpacing={1}>{p.name}</Typography>
                {i === 1 && <Box component="span" sx={{ px: 1, py: 0.25, borderRadius: 1, bgcolor: 'rgba(108,71,255,.12)', color: 'primary.main', fontSize: 11, fontWeight: 700 }}>Popular</Box>}
              </Box>
              <Typography variant="h4" fontWeight={700} my={1.25}>₹{p.price_year.toLocaleString('en-IN')}<Typography component="span" variant="body2" color="text.secondary" fontWeight={500}> / year</Typography></Typography>
              <Box mb={1.5}>
                {[['Students', p.max_students.toLocaleString('en-IN')], ['Faculty', p.max_faculty], ['Admins', p.max_admins], ['Grace period', `${p.grace_days} days`], ['Colleges on plan', db().colleges.filter((c) => c.plan_id === p.id).length]].map(([k, v]) => (
                  <Box key={k} display="flex" justifyContent="space-between" py={0.75} borderBottom="1px solid" borderColor="divider"><Typography variant="body2" color="text.secondary">{k}</Typography><Typography variant="body2" fontWeight={600}>{v}</Typography></Box>
                ))}
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flexGrow: 1 }}>{p.features}</Typography>
              <Button fullWidth variant={active ? 'contained' : 'outlined'} onClick={() => setEdit(p)}>Edit plan</Button>
            </Paper>
          </Grid>
          );
        })}
      </Grid>
      <FormDialog open={Boolean(edit)} title={edit?.id ? `Edit ${edit.name}` : 'New plan'} onClose={() => setEdit(null)} initial={edit || {}} onSubmit={save}
        fields={[{ name: 'name', label: 'Name', required: true, half: true }, { name: 'price_year', label: 'Price per year (₹)', type: 'number', min: 0, required: true, half: true },
          { name: 'max_students', label: 'Students', type: 'number', min: 1, required: true, half: true }, { name: 'max_faculty', label: 'Faculty', type: 'number', min: 1, required: true, half: true },
          { name: 'max_admins', label: 'Admins', type: 'number', min: 1, required: true, half: true }, { name: 'grace_days', label: 'Grace days', type: 'number', min: 0, max: 90, required: true, half: true },
          { name: 'features', label: 'Features', type: 'textarea' }]} />
    </Box>
  );
}
