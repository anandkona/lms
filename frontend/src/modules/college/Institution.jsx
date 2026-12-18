import React, { useState } from 'react';
import { Alert, Box, Button, Chip, Grid2 as Grid, IconButton, MenuItem, TextField, Typography } from '@mui/material';
import ApartmentIcon from '@mui/icons-material/Apartment';
import DeleteIcon from '@mui/icons-material/Delete';
import { PageHeader, Section } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { confirm, run } from '../../ui/feedback';
import { rows, update } from '../../demo/db';
import { collegeHours, collegePeriods, saveCollegeSettings, subscriptionState } from '../../demo/lms';
import { phoneError } from '../../ui/validation';
import SubscriptionCard from './SubscriptionCard';

import { TIME_OPTIONS, timeRange } from '../../ui/time';
import AddIcon from '@mui/icons-material/Add';
import { useAuth } from '../../auth/AuthContext';

/* Module 3: institution profile, grading rules, exam and attendance rules */
export default function Institution() {
  useStore();
  const { role } = useAuth();
  const write = role === 'college_admin';
  const college = rows('colleges')[0];
  const settings = rows('college_settings')[0];
  const [p, setP] = useState({ name: college.name, location: college.location, email: college.email, phone: college.phone, address: college.address || '', contact_person: college.contact_person || '', logo_url: college.logo_url || '' });
  const [s, setS] = useState({ ...settings, readiness_weights: { ...(settings.readiness_weights || { aptitude: 30, technical: 25, coding: 25, communication: 20 }) }, grade_bands: settings.grade_bands.map((b) => ({ ...b })) });
  const num = (k) => (e) => setS({ ...s, [k]: e.target.value });

  const saveProfile = async () => {
    if (!p.name || !/^\S+@\S+\.\S+$/.test(p.email)) return run(() => { throw new Error('Name and a valid email are required'); });
    const phoneProblem = phoneError(p.phone); if (phoneProblem) return run(() => { throw new Error(phoneProblem); });
    if (!await confirm({ title: 'Save institution profile?', ok: 'Save' })) return;
    await run(async () => update('colleges', college.id, p, 'college.profile.update'), 'Profile saved');
  };
  const hours0 = collegeHours();
  const [hrs, setHrs] = useState({ day_start: hours0.start, day_end: hours0.end, lunch_start: hours0.lunchStart || '', lunch_end: hours0.lunchEnd || '', period_minutes: hours0.period, breaks: hours0.breaks.map((b) => ({ ...b })) });
  const setBreak = (i, k, v) => setHrs({ ...hrs, breaks: hrs.breaks.map((b, j) => (j === i ? { ...b, [k]: v } : b)) });
  const saveTimings = async () => {
    if (!await confirm({ title: 'Save college timings?', text: `Classes can be scheduled from ${timeRange(hrs.day_start, hrs.day_end)}. Timetables show every ${hrs.period_minutes}-minute period in this window.`, ok: 'Save timings' })) return;
    await run(() => saveCollegeSettings({ ...hrs, period_minutes: Number(hrs.period_minutes), lunch_start: hrs.lunch_start || null, lunch_end: hrs.lunch_end || null, breaks: hrs.breaks.filter((b) => b.start).map((b) => ({ start: b.start, minutes: Number(b.minutes) })) }), 'College timings saved');
  };
  const saveRules = async () => {
    const bands = [...s.grade_bands].map((b) => ({ grade: b.grade.trim(), min: Number(b.min) })).sort((a, b) => b.min - a.min);
    const err = bands.some((b) => !b.grade || b.min < 0 || b.min > 100) ? 'Each grade needs a name and a minimum between 0 and 100'
      : new Set(bands.map((b) => b.min)).size !== bands.length ? 'Two grades have the same minimum'
      : bands[bands.length - 1].min !== 0 ? 'The lowest grade must start at 0' : '';
    if (err) return run(() => { throw new Error(err); });
    const nums = ['pass_percentage', 'attendance_min', 'tab_switch_warnings', 'late_penalty_pct', 'ai_daily_limit'];
    if (nums.some((k) => !(Number(s[k]) >= 0))) return run(() => { throw new Error('Enter valid numbers'); });
    if (!await confirm({ title: 'Save academic rules?', text: 'New rules apply to assessments started and results released from now on.', ok: 'Save rules' })) return;
    const w = Object.fromEntries(Object.entries(s.readiness_weights).map(([k, v]) => [k, Number(v)]));
    if (Object.values(w).reduce((a, b) => a + b, 0) !== 100) return run(() => { throw new Error('Readiness weights must add up to 100'); });
    await run(() => saveCollegeSettings({ ...Object.fromEntries(nums.map((k) => [k, Number(s[k])])), grade_bands: bands, readiness_weights: w }), 'Rules saved');
  };

  return (
    <Box>
      <PageHeader icon={<ApartmentIcon />} title="Institution & Settings" subtitle="Profile, grading rules, exam integrity and attendance rules" quote="Your campus, your rules." art="building" />
      <SubscriptionCard />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Section title="Institution profile">
            <Box display="grid" gap={2}>
              <TextField size="small" label="College name" value={p.name ?? ''} onChange={(e) => setP({ ...p, name: e.target.value })} disabled={!write} />
              <TextField size="small" label="Location" value={p.location ?? ''} onChange={(e) => setP({ ...p, location: e.target.value })} disabled={!write} />
              <TextField size="small" label="Official email" value={p.email ?? ''} onChange={(e) => setP({ ...p, email: e.target.value })} disabled={!write} />
              <TextField size="small" label="Phone" value={p.phone ?? ''} onChange={(e) => setP({ ...p, phone: e.target.value })} disabled={!write} />
              <TextField size="small" label="Address" value={p.address ?? ''} onChange={(e) => setP({ ...p, address: e.target.value })} disabled={!write} />
              <TextField size="small" label="Contact person (Principal / TPO)" value={p.contact_person ?? ''} onChange={(e) => setP({ ...p, contact_person: e.target.value })} disabled={!write} />
              <TextField size="small" label="Logo URL" value={p.logo_url ?? ''} onChange={(e) => setP({ ...p, logo_url: e.target.value })} disabled={!write} helperText="Used on certificates and the college portal" />
              {p.logo_url && <Box component="img" src={p.logo_url} alt="College logo" sx={{ height: 56, objectFit: 'contain', alignSelf: 'flex-start' }} />}
              <TextField size="small" label="College code" value={college.code} disabled helperText="Set by Agnes IT Solutions" />
              <Typography variant="caption" color="text.secondary">Seats and access dates are shown at the top of this page and on the dashboard.</Typography>
              {write && <Button variant="contained" onClick={saveProfile}>Save profile</Button>}
            </Box>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Section title="College timings" sx={{ mb: 2, height: 'auto' }}>
            <Typography variant="body2" color="text.secondary" mb={2}>When classes can run. Timetables show every period in this window, and sessions outside it cannot be scheduled. To add evening classes, extend "Day ends".</Typography>
            <Grid container spacing={2}>
              {[['day_start', 'Day starts'], ['day_end', 'Day ends'], ['lunch_start', 'Lunch break from'], ['lunch_end', 'Lunch break to']].map(([k, l]) => (
                <Grid key={k} size={{ xs: 6, sm: 3 }}>
                  <TextField select fullWidth size="small" label={l} value={hrs[k] || ''} disabled={!write} onChange={(e) => setHrs({ ...hrs, [k]: e.target.value })} slotProps={{ select: { MenuProps: { PaperProps: { sx: { maxHeight: 300 } } } } }}>
                    {k.startsWith('lunch') && <MenuItem value="">No lunch break</MenuItem>}
                    {TIME_OPTIONS.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
                  </TextField>
                </Grid>
              ))}
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField select fullWidth size="small" label="Period length" value={hrs.period_minutes} disabled={!write} onChange={(e) => setHrs({ ...hrs, period_minutes: Number(e.target.value) })}>
                  {[40, 45, 50, 60, 90, 120].map((m) => <MenuItem key={m} value={m}>{m} minutes</MenuItem>)}
                </TextField>
              </Grid>
            </Grid>
            {/* optional short breaks (e.g. 5 minutes between periods) */}
            <Typography variant="subtitle2" mt={2.5} mb={1}>Short breaks <Typography component="span" variant="caption" color="text.secondary">(optional · 5 to 30 minutes each)</Typography></Typography>
            {hrs.breaks.map((b, i) => (
              <Box key={i} display="flex" alignItems="center" gap={1.5} mb={1.25}>
                <TextField select size="small" label={`Break ${i + 1} starts`} value={b.start || ''} disabled={!write} onChange={(e) => setBreak(i, 'start', e.target.value)} sx={{ width: 170 }} slotProps={{ select: { MenuProps: { PaperProps: { sx: { maxHeight: 300 } } } } }}>
                  {TIME_OPTIONS.filter((o) => o.value >= hrs.day_start && o.value < hrs.day_end).map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
                </TextField>
                <TextField select size="small" label="Length" value={b.minutes} disabled={!write} onChange={(e) => setBreak(i, 'minutes', Number(e.target.value))} sx={{ width: 130 }}>
                  {[5, 10, 15, 20, 30].map((m) => <MenuItem key={m} value={m}>{m} minutes</MenuItem>)}
                </TextField>
                {write && <Button color="error" size="small" onClick={() => setHrs({ ...hrs, breaks: hrs.breaks.filter((_, j) => j !== i) })}>Remove</Button>}
              </Box>
            ))}
            {write && <Button size="small" startIcon={<AddIcon />} onClick={() => setHrs({ ...hrs, breaks: [...hrs.breaks, { start: '', minutes: 5 }] })}>Add a short break</Button>}
            {!hrs.breaks.length && !write && <Typography variant="body2" color="text.secondary">No short breaks.</Typography>}
            <Typography variant="caption" color="text.secondary" display="block" mt={2}>Timetable periods with these settings (preview):</Typography>
            <Box display="flex" gap={0.75} flexWrap="wrap" mt={0.75}>
              {collegePeriods({ start: hrs.day_start, end: hrs.day_end, lunchStart: hrs.lunch_start || null, lunchEnd: hrs.lunch_end || null, period: Number(hrs.period_minutes) || 60, breaks: hrs.breaks.filter((b) => b.start).map((b) => ({ start: b.start, minutes: Number(b.minutes) })).sort((a, b) => a.start.localeCompare(b.start)) }).map((pd) => <Chip key={pd.start} size="small" variant={pd.lunch || pd.brk ? 'filled' : 'outlined'} color={pd.brk ? 'warning' : 'default'} label={`${pd.lunch ? 'Lunch · ' : pd.brk ? 'Break · ' : ''}${timeRange(pd.start, pd.end)}`} />)}
            </Box>
            {write && <Box mt={2}><Button variant="contained" onClick={saveTimings}>Save timings</Button></Box>}
          </Section>
          <Section title="Academic rules" sx={{ height: 'auto' }}>
            <Grid container spacing={2}>
              {[['pass_percentage', 'Pass mark (%)'], ['attendance_min', 'Minimum attendance (%)'], ['tab_switch_warnings', 'Tab-switch warnings before auto-submit'], ['late_penalty_pct', 'Late assignment penalty (%)'], ['ai_daily_limit', 'AI requests per user per day']].map(([k, l]) => (
                <Grid key={k} size={{ xs: 12, sm: 6 }}><TextField fullWidth size="small" type="number" label={l} value={s[k]} onChange={num(k)} disabled={!write} slotProps={{ htmlInput: { min: 0, max: k.endsWith('warnings') ? 10 : 100 } }} /></Grid>
              ))}
            </Grid>
            <Typography variant="subtitle2" mt={3} mb={1}>Readiness weights (%) · the criteria students see</Typography>
            <Grid container spacing={2}>
              {['aptitude', 'technical', 'coding', 'communication'].map((k) => <Grid key={k} size={{ xs: 6, sm: 3 }}><TextField fullWidth size="small" type="number" label={k} value={s.readiness_weights[k]} disabled={!write}
                onChange={(e) => setS({ ...s, readiness_weights: { ...s.readiness_weights, [k]: e.target.value } })} slotProps={{ htmlInput: { min: 0, max: 100 } }} /></Grid>)}
            </Grid>
            <Typography variant="subtitle2" mt={3} mb={1}>Grade bands</Typography>
            {s.grade_bands.map((b, i) => (
              <Box key={i} display="flex" gap={1.5} alignItems="center" mb={1}>
                <TextField size="small" label="Grade" value={b.grade} onChange={(e) => { const g = [...s.grade_bands]; g[i] = { ...b, grade: e.target.value }; setS({ ...s, grade_bands: g }); }} sx={{ width: 110 }} disabled={!write} />
                <TextField size="small" type="number" label="Minimum %" value={b.min} onChange={(e) => { const g = [...s.grade_bands]; g[i] = { ...b, min: e.target.value }; setS({ ...s, grade_bands: g }); }} sx={{ width: 140 }} disabled={!write} />
                {write && <IconButton size="small" onClick={() => setS({ ...s, grade_bands: s.grade_bands.filter((x, j) => j !== i) })} disabled={s.grade_bands.length < 3}><DeleteIcon fontSize="small" /></IconButton>}
              </Box>
            ))}
            {write && <Box display="flex" gap={1} mt={2}><Button onClick={() => setS({ ...s, grade_bands: [...s.grade_bands, { grade: '', min: '' }] })}>Add grade</Button><Button variant="contained" onClick={saveRules}>Save rules</Button></Box>}
          </Section>
        </Grid>
      </Grid>
    </Box>
  );
}
