import React, { useState } from 'react';
import { Avatar, Box, Button, Chip, FormControlLabel, Grid2 as Grid, IconButton, InputAdornment, Switch, TextField, Typography } from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { PageHeader, Section, StatusChip } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { audit, db, persist } from '../../demo/db';
import { endOtherSessions, myPrefs, savePrefs } from '../../demo/lms';
import { ROLE_LABELS, useAuth } from '../../auth/AuthContext';

/* Profile, password, notification preferences and active sessions (modules 16 and 20) */
export default function Account({ embedded = false }) {
  useStore();
  const { user, updateUser } = useAuth();
  const [p, setP] = useState({ full_name: user.full_name, phone: user.phone || '' });
  const [pw, setPw] = useState({ current: '', next: '', again: '' });
  const [showPw, setShowPw] = useState({ current: false, next: false, again: false });
  const [prefs, setPrefs] = useState(myPrefs());
  const minLen = Number(db().platform_settings.find((s) => s.key === 'security.password_min_length')?.value || 8);
  const sessId = Number(localStorage.getItem('agnes-crt-login-session'));
  const sessions = (db().login_sessions || []).filter((s) => s.user_id === user.id).sort((a, b) => b.id - a.id).slice(0, 8);
  const college = db().colleges.find((c) => c.id === user.college_id);

  const changePw = async () => {
    if (!pw.current) return notify('Enter your current password', 'error');
    if (pw.next.length < minLen || !/[A-Za-z]/.test(pw.next) || !/\d/.test(pw.next)) return notify(`New password needs ${minLen}+ characters with letters and numbers`, 'error');
    if (pw.next !== pw.again) return notify('The new passwords do not match', 'error');
    if (!await confirm({ title: 'Change your password?', text: 'Other signed-in devices will be signed out.', ok: 'Change password' })) return;
    // the real backend stores password_hash() only; the demo never stores passwords
    audit('auth.password.change', `users#${user.id}`); persist();
    await endOtherSessions(sessId); setPw({ current: '', next: '', again: '' }); notify('Password changed');
  };

  return (
    <Box>
      {!embedded && <PageHeader icon={<PersonIcon />} title="My Account" subtitle="Profile, security and notification preferences" quote="Your learning. Our priority." art="shield" />}
      <Grid container spacing={2}>
        {!embedded && <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Profile information">
            <Box display="flex" alignItems="center" gap={2} mb={2}>
              <Avatar sx={{ width: 72, height: 72, bgcolor: 'primary.main', fontSize: 28 }}>{user.full_name.replace(/^(Dr|Mr|Ms)\.?\s+/, '')[0]}</Avatar>
              <Box><Typography variant="h6">{user.full_name}</Typography><Typography variant="body2" color="text.secondary">{ROLE_LABELS[user.user_type]}{college ? ` · ${college.name}` : ''}</Typography>
                <Typography variant="body2" color="text.secondary">{user.email}{user.roll_number ? ` · ${user.roll_number}` : ''}{user.employee_id ? ` · ${user.employee_id}` : ''}</Typography></Box>
            </Box>
            <Box display="grid" gap={2}>
              <TextField size="small" label="Full name" value={p.full_name} onChange={(e) => setP({ ...p, full_name: e.target.value })} />
              <TextField size="small" label="Phone" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} />
              <Button variant="contained" onClick={async () => { if (p.full_name.trim().length < 3) return notify('Enter your name', 'error'); if (await confirm({ title: 'Save profile?', ok: 'Save' })) { updateUser({ full_name: p.full_name.trim(), phone: p.phone }); notify('Profile saved'); } }}>Save profile</Button>
            </Box>
          </Section>
        </Grid>}
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Change password">
            <Box display="grid" gap={2}>
              <TextField size="small" type={showPw.current ? 'text' : 'password'} label="Current password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password"
                InputProps={{ endAdornment: <InputAdornment position="end"><IconButton size="small" onClick={() => setShowPw((s) => ({ ...s, current: !s.current }))} aria-label={showPw.current ? 'Hide password' : 'Show password'}>{showPw.current ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}</IconButton></InputAdornment> }} />
              <TextField size="small" type={showPw.next ? 'text' : 'password'} label="New password" helperText={`At least ${minLen} characters, letters and numbers`} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password"
                InputProps={{ endAdornment: <InputAdornment position="end"><IconButton size="small" onClick={() => setShowPw((s) => ({ ...s, next: !s.next }))} aria-label={showPw.next ? 'Hide password' : 'Show password'}>{showPw.next ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}</IconButton></InputAdornment> }} />
              <TextField size="small" type={showPw.again ? 'text' : 'password'} label="Confirm new password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} autoComplete="new-password"
                InputProps={{ endAdornment: <InputAdornment position="end"><IconButton size="small" onClick={() => setShowPw((s) => ({ ...s, again: !s.again }))} aria-label={showPw.again ? 'Hide password' : 'Show password'}>{showPw.again ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}</IconButton></InputAdornment> }} />
              <Button variant="outlined" onClick={changePw}>Change password</Button>
            </Box>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Notification preferences">
            {[['in_app', 'In-app alerts', true], ['email', 'Email'], ['sms', 'SMS'], ['whatsapp', 'WhatsApp']].map(([k, l, locked]) => (
              <FormControlLabel key={k} sx={{ display: 'flex' }} control={<Switch checked={Boolean(prefs[k])} disabled={locked} onChange={(e) => setPrefs({ ...prefs, [k]: e.target.checked })} />} label={`${l}${locked ? ' (always on)' : ''}`} />
            ))}
            <Button variant="contained" sx={{ mt: 1 }} onClick={() => run(() => savePrefs(prefs), 'Preferences saved')}>Save preferences</Button>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Active sessions" action={<Button size="small" color="error" onClick={async () => { if (await confirm({ title: 'Sign out other devices?', ok: 'Sign out others', danger: true })) await run(() => endOtherSessions(sessId), 'Other sessions signed out'); }}>Sign out others</Button>}>
            {sessions.map((s) => (
              <Box key={s.id} display="flex" alignItems="center" gap={1.5} py={0.8} borderBottom="1px solid" borderColor="divider">
                <Typography variant="body2" flexGrow={1}>{s.device} · since {s.started_at}</Typography>
                {s.id === sessId ? <Chip size="small" color="primary" label="This device" /> : <StatusChip status={s.active ? 'active' : 'closed'} label={s.active ? 'Active' : 'Signed out'} />}
              </Box>))}
          </Section>
        </Grid>
      </Grid>
    </Box>
  );
}
