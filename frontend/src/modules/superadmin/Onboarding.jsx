import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Grid2 as Grid, Paper, Step, StepLabel, Stepper, TextField, Typography } from '@mui/material';
import AddBusinessIcon from '@mui/icons-material/AddBusiness';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { PageHeader } from '../../ui/kit';
import { confirm, run } from '../../ui/feedback';
import { db, today } from '../../demo/db';
import { isEmail, isPhone, isUrl, RX } from '../../ui/validation';
import { FEATURES, FEATURE_LABEL, onboardCollege } from '../../demo/lms';
import { Checkbox, FormControlLabel } from '@mui/material';

const STEPS = ['College details', 'Plan selection', 'Licence quotas', 'Review & confirm'];

export default function Onboarding() {
  const navigate = useNavigate();
  const plans = db().plans;
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [f, setF] = useState({ name: '', code: '', location: '', email: '', phone: '', admin_name: '', admin_email: '', address: '', contact_person: '', logo_url: '', features: Object.fromEntries(FEATURES.map((x) => [x, true])), plan_id: 2, starts_at: today(), max_students: '', max_faculty: '', max_admins: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const plan = plans.find((p) => p.id === Number(f.plan_id));

  const next = () => {
    setError('');
    if (step === 0) {
      if (!f.name?.trim() || !f.code?.trim() || !f.location?.trim() || !f.email?.trim() || !f.admin_name?.trim() || !f.admin_email?.trim()) return setError('Fill in every required field');
      if (f.name.trim().length < 3) return setError('College name must be at least 3 characters');
      if (!RX.personName.test(f.admin_name.trim())) return setError('Enter a valid admin name (letters, spaces, . or -)');
      if (!isEmail(f.email) || !isEmail(f.admin_email)) return setError('Enter valid email addresses');
      /* checked here, not only at the last step, so the user fixes them before going through the wizard */
      const code = f.code.trim().toUpperCase();
      if (!/^[A-Z0-9]{3,10}$/.test(code)) return setError('College code must be 3–10 capital letters or digits');
      if (db().colleges.some((c) => c.code === code)) return setError('A college with this code already exists');
      if (db().users.some((u) => u.email.toLowerCase() === f.admin_email.trim().toLowerCase())) return setError('The admin email is already in use');
      if (f.phone?.trim() && !isPhone(f.phone)) return setError('Enter a valid 10-digit phone number (optional +91)');
      if (f.admin_phone?.trim() && !isPhone(f.admin_phone)) return setError('Enter a valid 10-digit admin phone number (optional +91)');
      if (f.logo_url?.trim() && !isUrl(f.logo_url)) return setError('Logo URL must start with http:// or https://');
    }
    if (step === 1) setF({ ...f, max_students: f.max_students || plan.max_students, max_faculty: f.max_faculty || plan.max_faculty, max_admins: f.max_admins || plan.max_admins });
    if (step === 2 && [f.max_students, f.max_faculty, f.max_admins].some((v) => !(Number(v) > 0))) return setError('Quotas must be above zero');
    setStep(step + 1);
  };
  const finish = async () => {
    if (!await confirm({ title: `Onboard ${f.name}?`, text: `Creates the tenant, a ${plan.name} subscription for 1 year and invites ${f.admin_email} as the first College Admin.`, ok: 'Create college' })) return;
    const c = await run(() => onboardCollege({ ...f, code: f.code.toUpperCase() }), 'College onboarded; invite sent to the admin');
    if (c) navigate('/super/colleges');
  };

  return (
    <Box>
      <PageHeader icon={<AddBusinessIcon />} title="College Onboarding" subtitle="Add a new college and set up its subscription" quote="Welcome aboard!" art="building" />
      <Paper sx={{ p: { xs: 2.5, md: 4 }, maxWidth: 880, mx: 'auto', borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
        <Stepper activeStep={step} alternativeLabel sx={{ mb: 4, pb: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}>{STEPS.map((s) => <Step key={s}><StepLabel>{s}</StepLabel></Step>)}</Stepper>
        {step === 0 && (
          <Grid container spacing={2}>
            <Grid size={12}><Typography variant="subtitle1">College information</Typography></Grid>
            <Grid size={{ xs: 12, md: 8 }}><TextField fullWidth size="small" required label="College name" value={f.name} onChange={set('name')} /></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" required label="College code" helperText="3–10 letters/digits, unique" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} /></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" required label="Location" value={f.location} onChange={set('location')} /></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" required type="email" label="Official email" value={f.email} onChange={set('email')} error={Boolean(f.email && !isEmail(f.email))} helperText={f.email && !isEmail(f.email) ? 'Enter a valid email' : undefined} /></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" label="Phone" value={f.phone} onChange={set('phone')} error={Boolean(f.phone && !isPhone(f.phone))} helperText={f.phone && !isPhone(f.phone) ? '10-digit mobile (optional +91)' : undefined} /></Grid>
            <Grid size={{ xs: 12, md: 8 }}><TextField fullWidth size="small" label="Address" value={f.address} onChange={set('address')} /></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" label="Contact person (principal / TPO)" value={f.contact_person} onChange={set('contact_person')} /></Grid>
            <Grid size={12}><TextField fullWidth size="small" label="Logo URL (optional)" value={f.logo_url} onChange={set('logo_url')} helperText="Shown on certificates and the college portal" /></Grid>
            <Grid size={12}><Typography variant="subtitle1" mt={1}>First College Admin</Typography></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField fullWidth size="small" required label="Full name" value={f.admin_name} onChange={set('admin_name')} /></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField fullWidth size="small" required type="email" label="Email (invite is sent here)" value={f.admin_email} onChange={set('admin_email')} /></Grid>
          </Grid>
        )}
        {step === 1 && (
          <Grid container spacing={2}>
            {plans.map((p) => (
              <Grid key={p.id} size={{ xs: 12, md: 4 }}>
                <Paper onClick={() => setF({ ...f, plan_id: p.id, max_students: '', max_faculty: '', max_admins: '' })} sx={{ p: 2.5, cursor: 'pointer', borderWidth: 2, borderColor: p.id === Number(f.plan_id) ? 'primary.main' : 'divider', position: 'relative' }}>
                  {p.id === Number(f.plan_id) && <CheckCircleIcon color="primary" sx={{ position: 'absolute', top: 12, right: 12 }} />}
                  <Typography variant="h6">{p.name}</Typography>
                  <Typography variant="h5" color="primary" my={1}>₹{p.price_year.toLocaleString('en-IN')}<Typography component="span" variant="body2" color="text.secondary"> / year</Typography></Typography>
                  <Typography variant="body2" color="text.secondary">Up to {p.max_students.toLocaleString('en-IN')} students · {p.max_faculty} faculty · {p.grace_days}-day grace</Typography>
                  <Typography variant="caption" color="text.secondary" display="block" mt={1}>{p.features}</Typography>
                </Paper>
              </Grid>
            ))}
            <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" type="date" label="Subscription starts" value={f.starts_at} onChange={set('starts_at')} slotProps={{ inputLabel: { shrink: true } }} /></Grid>
          </Grid>
        )}
        {step === 2 && (
          <Grid container spacing={2}>
            <Grid size={12}><Alert severity="info">Licence quotas are set only by the Super Admin. College Admins cannot create users beyond them.</Alert></Grid>
            <Grid size={12}><Typography variant="subtitle2">Enabled features</Typography>
              {FEATURES.map((x) => <FormControlLabel key={x} label={FEATURE_LABEL[x]} control={<Checkbox checked={f.features[x]} onChange={(e) => setF({ ...f, features: { ...f.features, [x]: e.target.checked } })} />} />)}</Grid>
            {[['max_students', 'Student seats'], ['max_faculty', 'Faculty seats'], ['max_admins', 'College Admin seats']].map(([k, l]) => (
              <Grid key={k} size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" type="number" label={l} value={f[k]} onChange={set(k)} slotProps={{ htmlInput: { min: 1 } }} /></Grid>
            ))}
          </Grid>
        )}
        {step === 3 && (
          <Box>
            {[['College', `${f.name} (${f.code})`], ['Location', f.location], ['Email', f.email], ['First admin', `${f.admin_name} · ${f.admin_email}`], ['Plan', `${plan.name} · ₹${plan.price_year.toLocaleString('en-IN')} / year`], ['Starts', f.starts_at], ['Quotas', `${f.max_students} students · ${f.max_faculty} faculty · ${f.max_admins} admins`], ['Address', f.address || '—'], ['Contact', f.contact_person || '—'], ['Features', FEATURES.filter((x) => f.features[x]).map((x) => FEATURE_LABEL[x]).join(', ')]].map(([k, v]) => (
              <Box key={k} display="flex" gap={2} py={1} borderBottom="1px solid" borderColor="divider"><Typography sx={{ width: 140 }} color="text.secondary" variant="body2">{k}</Typography><Typography variant="body2" fontWeight={500}>{v}</Typography></Box>
            ))}
          </Box>
        )}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        <Box display="flex" justifyContent="space-between" mt={4}>
          <Button onClick={() => (step ? setStep(step - 1) : navigate('/super/colleges'))}>{step ? 'Back' : 'Cancel'}</Button>
          {step < 3 ? <Button variant="contained" onClick={next}>Next</Button> : <Button variant="contained" onClick={finish}>Create college</Button>}
        </Box>
      </Paper>
    </Box>
  );
}
