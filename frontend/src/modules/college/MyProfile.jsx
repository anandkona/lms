/* My Profile for every portal (student, faculty, HOD, college admin, super admin).
   Three tabs, kept in the URL as ?tab=details|account|settings:
   - Profile details: the role's detail groups, each with Edit / Save, plus a list of links (add, edit, delete)
   - Account: sign-in email (change), password (change); staff also see signed-in devices and account closure
     (students do not: removed at the college's request, 2026-12-14)
   - Settings: notification channels, topics and digest (save, or reset to defaults) */
import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert, Avatar, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, InputAdornment,
  LinearProgress, MenuItem, Paper, Switch, Tab, Tabs, TextField, Tooltip, Typography,
} from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import PersonIcon from '@mui/icons-material/Person';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import LinkIcon from '@mui/icons-material/Link';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import TuneIcon from '@mui/icons-material/Tune';
import LaptopIcon from '@mui/icons-material/Laptop';
import Swal from 'sweetalert2';
import { PageHeader } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { LIVE, audit, db, persist, rows } from '../../demo/db';
import api from '../../services/api';
import { changeMyEmail, endOtherSessions, endSession, myPrefs, raiseTicket, resetPrefs, savePrefs, updateMyProfile } from '../../demo/lms';
import { ROLE_LABELS, useAuth } from '../../auth/AuthContext';
import { ADMIN_SECTIONS, FACULTY_SECTIONS, OPTIONAL_FOR_COMPLETION, STUDENT_SECTIONS, profileCompletion } from './studentFields';
import { SectionPanel, readPhoto } from './StudentProfile';

const TABS = [
  { key: 'details', label: 'Profile details', icon: <PersonIcon fontSize="small" /> },
  { key: 'account', label: 'Account', icon: <ManageAccountsOutlinedIcon fontSize="small" /> },
  { key: 'settings', label: 'Settings', icon: <TuneIcon fontSize="small" /> },
];
const isEmpty = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);
const stripTitle = (n = '') => n.replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/, '');
const card = { p: { xs: 2, md: 2.5 }, mb: 2 };

function sectionsFor(u, batches, depts) {
  if (u.user_type === 'student') return STUDENT_SECTIONS(batches, depts);
  if (['faculty', 'hod'].includes(u.user_type)) return FACULTY_SECTIONS(depts);
  return ADMIN_SECTIONS();
}

/* ---------- Summary card ---------- */
function Summary({ u, sections, batches }) {
  const pct = profileCompletion(u, sections);
  const missing = sections.flatMap((s) => s.fields).filter((f) => !f.staffOnly && isEmpty(u[f.name]) && !OPTIONAL_FOR_COMPLETION.includes(f.name)).slice(0, 4);
  const college = db().colleges.find((c) => c.id === u.college_id);
  const idLine = u.user_type === 'student'
    ? <>Student ID <b style={{ fontWeight: 600, color: '#1F2337' }}>{u.roll_number}</b></>
    : u.employee_id ? <>Employee ID <b style={{ fontWeight: 600, color: '#1F2337' }}>{u.employee_id}</b></> : u.email;
  const detail = u.user_type === 'student'
    ? [u.programme, u.department, batches.find((b) => b.id === u.batch_id)?.name, u.semester && `Sem ${u.semester}`]
    : [u.designation, u.department, college?.name];

  const changePhoto = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try { const photo = await readPhoto(file); await updateMyProfile({ photo }); notify('Photo updated'); } catch (er) { notify(er.message, 'error'); }
  };
  const removePhoto = async () => {
    if (await confirm({ title: 'Remove your photo?', ok: 'Remove', danger: true })) await run(() => updateMyProfile({ photo: '' }), 'Photo removed');
  };

  return (
    <Paper sx={{ ...card, display: 'flex', alignItems: 'center', gap: { xs: 2, md: 3 }, flexWrap: 'wrap' }}>
      <Box position="relative">
        <Avatar src={u.photo || undefined} sx={{ width: 88, height: 88, fontSize: 34, bgcolor: 'primary.main' }}>{stripTitle(u.full_name)[0]}</Avatar>
        <Tooltip title={u.photo ? 'Change photo' : 'Add photo'}>
          <IconButton component="label" size="small" aria-label="Change photo" sx={{ position: 'absolute', right: -4, bottom: -4, bgcolor: 'primary.main', color: '#fff', border: '3px solid #fff', '&:hover': { bgcolor: 'primary.dark' } }}>
            <PhotoCameraIcon sx={{ fontSize: 16 }} /><input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={changePhoto} />
          </IconButton>
        </Tooltip>
        {u.photo && (
          <Tooltip title="Remove photo">
            <IconButton size="small" aria-label="Remove photo" onClick={removePhoto} sx={{ position: 'absolute', left: -4, bottom: -4, bgcolor: '#fff', color: 'error.main', border: '1px solid', borderColor: 'divider', '&:hover': { bgcolor: '#FEF2F2' } }}>
              <DeleteOutlineIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        )}
      </Box>
      <Box flexGrow={1} minWidth={220}>
        <Typography variant="h5" lineHeight={1.2}>{u.full_name}</Typography>
        <Box display="flex" alignItems="center" gap={0.75} mt={0.5} color="text.secondary"><BadgeOutlinedIcon sx={{ fontSize: 18 }} /><Typography variant="body2">{idLine}</Typography></Box>
        <Typography variant="body2" color="text.secondary" mt={0.25}>{detail.filter(Boolean).join(' · ')}</Typography>
        <Box display="flex" gap={0.75} mt={1} flexWrap="wrap">
          <Chip size="small" label={ROLE_LABELS[u.user_type]} color="primary" />
          <Chip size="small" label={u.status === 'active' ? 'Active' : u.status} color="success" variant="outlined" sx={{ textTransform: 'capitalize' }} />
          {u.user_type === 'student' && u.cgpa != null && <Chip size="small" label={`CGPA ${u.cgpa}`} variant="outlined" />}
        </Box>
      </Box>
      <Box sx={{ minWidth: 220, flexBasis: { xs: '100%', md: 260 } }}>
        <Box display="flex" justifyContent="space-between"><Typography variant="body2" fontWeight={500}>Profile completion</Typography><Typography variant="body2" fontWeight={600} color="primary.main">{pct}%</Typography></Box>
        <LinearProgress variant="determinate" value={pct} sx={{ height: 8, borderRadius: 4, mt: 0.75 }} />
        {missing.length > 0 && <Typography variant="caption" color="text.secondary" display="block" mt={0.75}>Add: {missing.map((f) => f.label.replace(/ \(.*\)/, '')).join(', ')}</Typography>}
      </Box>
    </Paper>
  );
}

/* ---------- Links: add, edit, delete ---------- */
function LinksPanel({ u }) {
  const links = Array.isArray(u.links) ? u.links : [];
  const [edit, setEdit] = useState(null); // null | { index, title, url }
  const [error, setError] = useState('');
  const open = (index = -1) => { setError(''); setEdit(index < 0 ? { index, title: '', url: '' } : { index, ...links[index] }); };
  const save = async () => {
    const title = edit.title.trim(); let url = edit.url.trim();
    if (!title) return setError('Enter a title');
    if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
    try { new URL(url); } catch { return setError('Enter a valid web address'); } // eslint-disable-line no-new
    const next = [...links];
    if (edit.index < 0) next.push({ title, url }); else next[edit.index] = { title, url };
    if (await run(() => updateMyProfile({ links: next }), edit.index < 0 ? 'Link added' : 'Link updated')) setEdit(null);
  };
  const remove = async (i) => {
    if (await confirm({ title: `Delete "${links[i].title}"?`, ok: 'Delete', danger: true })) await run(() => updateMyProfile({ links: links.filter((_, j) => j !== i) }), 'Link deleted');
  };

  return (
    <Paper sx={card}>
      <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} mb={1.5} flexWrap="wrap">
        <Typography variant="h6" fontSize={17}>Links & portfolio</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => open()}>Add link</Button>
      </Box>
      {links.length === 0 && <Typography variant="body2" color="text.secondary">No links yet. Add your portfolio, projects, certificates or social profiles.</Typography>}
      {links.map((l, i) => (
        <Box key={`${l.url}${i}`} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1, borderTop: i ? '1px solid' : 'none', borderColor: 'divider' }}>
          <Box sx={{ width: 34, height: 34, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: 'rgba(108,71,255,.1)', color: 'primary.main', flexShrink: 0 }}><LinkIcon fontSize="small" /></Box>
          <Box flexGrow={1} minWidth={0}>
            <Typography fontSize={14} fontWeight={500} noWrap>{l.title}</Typography>
            <Typography component="a" href={l.url} target="_blank" rel="noopener noreferrer" fontSize={13} color="primary.main" noWrap display="block" sx={{ textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>{l.url}</Typography>
          </Box>
          <Tooltip title="Edit"><IconButton size="small" onClick={() => open(i)} aria-label={`Edit ${l.title}`}><EditIcon fontSize="small" /></IconButton></Tooltip>
          <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => remove(i)} aria-label={`Delete ${l.title}`}><DeleteOutlineIcon fontSize="small" /></IconButton></Tooltip>
        </Box>
      ))}
      <Dialog open={!!edit} onClose={() => setEdit(null)} fullWidth maxWidth="xs">
        <DialogTitle>{edit?.index < 0 ? 'Add link' : 'Edit link'}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: '8px !important' }}>
          <TextField size="small" label="Title" placeholder="e.g. GitHub, Portfolio, Hackathon project" value={edit?.title || ''} onChange={(e) => setEdit({ ...edit, title: e.target.value })} autoFocus />
          <TextField size="small" label="Web address" placeholder="https://…" value={edit?.url || ''} onChange={(e) => setEdit({ ...edit, url: e.target.value })} />
          {error && <Alert severity="error">{error}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={() => setEdit(null)}>Cancel</Button><Button variant="contained" onClick={save}>Save</Button></DialogActions>
      </Dialog>
    </Paper>
  );
}

/* ---------- Account ---------- */
function AccountTab({ u }) {
  const [pw, setPw] = useState({ current: '', next: '', again: '' });
  const [showPw, setShowPw] = useState({ current: false, next: false, again: false });
  const minLen = Number(db().platform_settings.find((s) => s.key === 'security.password_min_length')?.value || 8);
  const sessId = Number(localStorage.getItem('agnes-crt-login-session'));
  const sessions = (db().login_sessions || []).filter((s) => s.user_id === u.id).sort((a, b) => b.id - a.id).slice(0, 8);
  const college = db().colleges.find((c) => c.id === u.college_id);
  const lastLogin = sessions.find((s) => s.id !== sessId)?.started_at;

  const changeEmail = async () => {
    const r = await Swal.fire({ title: 'Change sign-in email', input: 'email', inputValue: u.email, inputLabel: 'You will use this email to sign in from now on.', showCancelButton: true, confirmButtonText: 'Change email', reverseButtons: true,
      inputValidator: (v) => (!v ? 'Enter an email' : v.trim().toLowerCase() === u.email.toLowerCase() ? 'This is already your email' : undefined) });
    if (r.isConfirmed) await run(() => changeMyEmail(r.value), 'Sign-in email changed');
  };
  const changePw = async () => {
    if (!pw.current) return notify('Enter your current password', 'error');
    if (pw.next.length < minLen || !/[A-Za-z]/.test(pw.next) || !/\d/.test(pw.next)) return notify(`New password needs ${minLen}+ characters with letters and numbers`, 'error');
    if (pw.next !== pw.again) return notify('The new passwords do not match', 'error');
    if (!await confirm({ title: 'Change your password?', text: 'Use the new password the next time you sign in.', ok: 'Change password' })) return;
    if (LIVE) { // the server checks the current password and stores only a bcrypt hash
      try { await api.post('/auth/password', { current_password: pw.current, new_password: pw.next }); } catch (e) { return notify(e.response?.data?.error || 'Could not change the password', 'error'); }
    } else { audit('auth.password.change', `users#${u.id}`); persist(); } // demo: passwords are not stored
    await endOtherSessions(sessId); setPw({ current: '', next: '', again: '' }); notify('Password changed');
  };
  const closeAccount = async () => {
    const r = await Swal.fire({ title: 'Request account closure', input: 'textarea', inputLabel: 'Tell your admin why you want to close this account', showCancelButton: true, confirmButtonText: 'Send request', confirmButtonColor: '#DC2626', reverseButtons: true,
      inputValidator: (v) => (!v?.trim() ? 'Add a reason' : undefined) });
    if (r.isConfirmed) await run(() => raiseTicket({ subject: `Account closure · ${u.roll_number || u.employee_id || u.email}`, category: 'account', priority: 'normal', message: r.value }), 'Request sent to your admin');
  };

  const info = [
    ['Sign-in email', u.email], ['Role', ROLE_LABELS[u.user_type]], ['College', college?.name || 'All colleges (platform)'],
    ['Account status', u.status], ['Member since', u.created_at || '—'], ['Previous sign-in', lastLogin || '—'],
  ];

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2, alignItems: 'start' }}>
      <Paper sx={{ ...card, mb: 0 }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} mb={1.5}>
          <Typography variant="h6" fontSize={17}>Sign-in details</Typography>
          <Button variant="contained" startIcon={<EditIcon />} onClick={changeEmail}>Change email</Button>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 3, rowGap: 1.5 }}>
          {info.map(([l, v]) => (
            <Box key={l} minWidth={0}><Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{l}</Typography><Typography sx={{ fontSize: 14, mt: 0.25, textTransform: l === 'Account status' ? 'capitalize' : 'none', overflowWrap: 'anywhere' }}>{v}</Typography></Box>
          ))}
        </Box>
      </Paper>

      <Paper sx={{ ...card, mb: 0 }}>
        <Typography variant="h6" fontSize={17} mb={1.5}>Change password</Typography>
        <Box display="grid" gap={2}>
          <TextField size="small" type={showPw.current ? 'text' : 'password'} label="Current password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password"
            InputProps={{ endAdornment: <InputAdornment position="end"><IconButton size="small" onClick={() => setShowPw((s) => ({ ...s, current: !s.current }))} aria-label={showPw.current ? 'Hide password' : 'Show password'}>{showPw.current ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}</IconButton></InputAdornment> }} />
          <TextField size="small" type={showPw.next ? 'text' : 'password'} label="New password" helperText={`At least ${minLen} characters, letters and numbers`} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password"
            InputProps={{ endAdornment: <InputAdornment position="end"><IconButton size="small" onClick={() => setShowPw((s) => ({ ...s, next: !s.next }))} aria-label={showPw.next ? 'Hide password' : 'Show password'}>{showPw.next ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}</IconButton></InputAdornment> }} />
          <TextField size="small" type={showPw.again ? 'text' : 'password'} label="Confirm new password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} autoComplete="new-password"
            InputProps={{ endAdornment: <InputAdornment position="end"><IconButton size="small" onClick={() => setShowPw((s) => ({ ...s, again: !s.again }))} aria-label={showPw.again ? 'Hide password' : 'Show password'}>{showPw.again ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}</IconButton></InputAdornment> }} />
          <Box><Button variant="contained" onClick={changePw}>Update password</Button></Box>
        </Box>
      </Paper>

      {u.user_type !== 'student' && <Paper sx={{ ...card, mb: 0 }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} mb={1}>
          <Typography variant="h6" fontSize={17}>Signed-in devices</Typography>
          <Button size="small" color="error" onClick={async () => { if (await confirm({ title: 'Sign out all other devices?', ok: 'Sign out others', danger: true })) await run(() => endOtherSessions(sessId), 'Other devices signed out'); }}>Sign out others</Button>
        </Box>
        {sessions.length === 0 && <Typography variant="body2" color="text.secondary">No sessions recorded.</Typography>}
        {sessions.map((s) => (
          <Box key={s.id} display="flex" alignItems="center" gap={1.5} py={1} borderTop="1px solid" borderColor="divider">
            <LaptopIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            <Box flexGrow={1} minWidth={0}><Typography fontSize={14} noWrap>{s.device}</Typography><Typography fontSize={12.5} color="text.secondary">Since {s.started_at}{!s.active && s.ended_at ? ` · ended ${s.ended_at}` : ''}</Typography></Box>
            {s.id === sessId ? <Chip size="small" color="primary" label="This device" />
              : s.active ? <Button size="small" variant="outlined" color="error" onClick={async () => { if (await confirm({ title: 'Sign out this device?', ok: 'Sign out', danger: true })) await run(() => endSession(s.id), 'Device signed out'); }}>Sign out</Button>
                : <Chip size="small" variant="outlined" label="Signed out" />}
          </Box>
        ))}
      </Paper>}

      {!['super_admin', 'student'].includes(u.user_type) && (
        <Paper sx={{ ...card, mb: 0, border: '1px solid', borderColor: 'rgba(220,38,38,.25)' }}>
          <Typography variant="h6" fontSize={17} color="error.main">Close account</Typography>
          <Typography variant="body2" color="text.secondary" mt={0.75} mb={1.5}>Your admin reviews the request. Results and certificates stay on record after closure.</Typography>
          <Button variant="outlined" color="error" startIcon={<DeleteOutlineIcon />} onClick={closeAccount}>Request account closure</Button>
        </Paper>
      )}
    </Box>
  );
}

/* ---------- Settings ---------- */
const CHANNELS = [['in_app', 'In-app alerts', 'Always on, so you never miss exam and result updates', true], ['email', 'Email', 'Sent to your sign-in email'], ['sms', 'SMS', 'Sent to your mobile number'], ['whatsapp', 'WhatsApp', 'Sent to your mobile number']];
const TOPICS = [['t_exams', 'Exams & assessments'], ['t_results', 'Results & grades'], ['t_assignments', 'Assignments & deadlines'], ['t_attendance', 'Attendance'], ['t_announcements', 'Announcements'], ['t_certificates', 'Certificates']];
const DEFAULTS = { email: true, sms: true, whatsapp: false, in_app: true, digest: 'instant', ...Object.fromEntries(TOPICS.map(([k]) => [k, true])) };

function SettingsTab() {
  const [prefs, setPrefs] = useState(() => ({ ...DEFAULTS, ...myPrefs() }));
  const set = (k, v) => setPrefs((p) => ({ ...p, [k]: v }));
  const save = () => run(() => savePrefs(Object.fromEntries(Object.entries(prefs).filter(([k]) => k !== 'id' && k !== 'user_id'))), 'Settings saved');
  const reset = async () => {
    if (!await confirm({ title: 'Reset all settings to default?', ok: 'Reset', danger: true })) return;
    if (await run(() => resetPrefs(), 'Settings reset to default')) setPrefs({ ...DEFAULTS });
  };
  const row = (k, label, help, locked) => (
    <Box key={k} display="flex" alignItems="center" gap={1.5} py={0.75} borderTop="1px solid" borderColor="divider">
      <Box flexGrow={1} minWidth={0}><Typography fontSize={14}>{label}</Typography>{help && <Typography fontSize={12.5} color="text.secondary">{help}</Typography>}</Box>
      <Switch checked={Boolean(prefs[k])} disabled={locked} onChange={(e) => set(k, e.target.checked)} inputProps={{ 'aria-label': label }} />
    </Box>
  );

  return (
    <Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2, alignItems: 'start' }}>
        <Paper sx={{ ...card, mb: 0 }}>
          <Typography variant="h6" fontSize={17} mb={1}>Where to notify me</Typography>
          {CHANNELS.map(([k, l, h, locked]) => row(k, l, h, locked))}
        </Paper>
        <Paper sx={{ ...card, mb: 0 }}>
          <Typography variant="h6" fontSize={17} mb={1}>What to notify me about</Typography>
          {TOPICS.map(([k, l]) => row(k, l))}
          <Box pt={1.5} borderTop="1px solid" borderColor="divider">
            <TextField select size="small" label="Email & SMS frequency" value={prefs.digest} onChange={(e) => set('digest', e.target.value)} sx={{ minWidth: 240 }}>
              <MenuItem value="instant">As it happens</MenuItem><MenuItem value="daily">Daily summary</MenuItem><MenuItem value="weekly">Weekly summary</MenuItem>
            </TextField>
          </Box>
        </Paper>
      </Box>
      <Box display="flex" justifyContent="flex-end" gap={1} mt={2}>
        <Button color="error" onClick={reset}>Reset to default</Button>
        <Button variant="contained" onClick={save}>Save settings</Button>
      </Box>
    </Box>
  );
}

/* ---------- Page ---------- */
export default function MyProfile({ initialTab }) {
  useStore();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : (initialTab || 'details');
  const setTab = (v) => setParams(v === 'details' && !initialTab ? {} : { tab: v }, { replace: true });
  const batches = rows('batches');
  const depts = rows('departments').map((d) => d.code);
  const u = rows('users').find((x) => x.id === user.id) || user;
  const sections = useMemo(() => sectionsFor(u, batches, depts), [u.user_type, batches, depts]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Box>
      <PageHeader icon={<PersonIcon />} title="My Profile" subtitle="Your details, account and settings in one place" />
      <Summary u={u} sections={sections} batches={batches} />
      <Paper sx={{ mb: 2, px: { xs: 1, md: 1.5 } }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} variant="scrollable" allowScrollButtonsMobile>
          {TABS.map((t) => <Tab key={t.key} value={t.key} label={t.label} icon={t.icon} iconPosition="start" sx={{ minHeight: 52 }} />)}
        </Tabs>
      </Paper>
      {tab === 'details' && (
        <Box>
          {sections.map((s) => <Paper key={s.key} sx={card}><SectionPanel section={s} user={u} batches={batches} /></Paper>)}
          <LinksPanel u={u} />
        </Box>
      )}
      {tab === 'account' && <AccountTab u={u} />}
      {tab === 'settings' && <SettingsTab />}
    </Box>
  );
}
