/* Student's own profile: photo, completion, and tabs to view and update personal, guardian and
   career details. Academic details are read-only (the college manages them; the student can ask
   for a correction). The Security tab holds password, notification preferences and sessions. */
import React, { useMemo, useState } from 'react';
import { Alert, Avatar, Box, Button, Chip, IconButton, LinearProgress, MenuItem, Paper, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import EditIcon from '@mui/icons-material/Edit';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import { AnimatePresence, motion } from 'framer-motion';
import Swal from 'sweetalert2';
import { PageHeader } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { rows } from '../../demo/db';
import { raiseTicket, updateMyProfile } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';
import { STUDENT_SECTIONS, checkStudent, profileCompletion } from './studentFields';
import { DetailGrid } from './StudentDetails';
import Account from './Account';

export function FieldInput({ fd, value, onChange }) {
  const common = { fullWidth: true, size: 'small', label: fd.label, required: fd.required, value: value ?? '', onChange: (e) => onChange(e.target.value) };
  const opts = (fd.options || []).map((o) => (typeof o === 'object' ? o : { value: o, label: o }));
  if (fd.type === 'select') return <TextField select {...common}><MenuItem value="">—</MenuItem>{opts.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}</TextField>;
  if (fd.type === 'textarea') return <TextField {...common} multiline minRows={3} />;
  if (fd.type === 'tags') return <TextField {...common} value={Array.isArray(value) ? value.join(', ') : value ?? ''} onChange={(e) => onChange(e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} helperText="Separate with commas" />;
  if (['date', 'number', 'email'].includes(fd.type)) return <TextField {...common} type={fd.type} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: fd.min, max: fd.max, step: fd.step } }} />;
  return <TextField {...common} />;
}

/* resize an uploaded photo to a small square so it stays light */
export function readPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) { reject(new Error('Use a PNG, JPG or WEBP image')); return; }
    if (file.size > 3 * 1024 * 1024) { reject(new Error('Image must be under 3 MB')); return; }
    const img = new Image();
    img.onload = () => {
      const size = 240; const c = document.createElement('canvas'); c.width = size; c.height = size;
      const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(img.src); resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('Could not read the image'));
    img.src = URL.createObjectURL(file);
  });
}

export function SectionPanel({ section, user, batches }) {
  const editable = section.edit === 'student' || section.edit === 'self';
  const fields = section.fields.filter((f) => !f.staffOnly);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [error, setError] = useState('');
  const start = () => { setForm(Object.fromEntries(fields.map((f) => [f.name, user[f.name] ?? (f.type === 'tags' ? [] : '')]))); setError(''); setEditing(true); };
  const save = async () => {
    const msg = checkStudent(form, [{ fields }]) || (fields.find((f) => f.required && !String(form[f.name] ?? '').trim()) ? 'Fill in the required fields' : '');
    if (msg) { setError(msg); return; }
    if (!await confirm({ title: `Save ${section.title.toLowerCase()}?`, ok: 'Save' })) return;
    if (await run(() => updateMyProfile(form), `${section.title} updated`)) setEditing(false);
  };

  return (
    <Box>
      <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} mb={2} flexWrap="wrap">
        <Typography variant="h6" fontSize={17}>{section.title}</Typography>
        {editable && !editing && <Button variant="contained" startIcon={<EditIcon />} onClick={start}>Edit</Button>}
        {!editable && <Button variant="outlined" startIcon={<ReportProblemOutlinedIcon />} onClick={async () => {
          const r = await Swal.fire({ title: 'Request a correction', input: 'textarea', inputLabel: 'What is wrong and what should it be?', inputPlaceholder: user.user_type === 'student' ? 'e.g. My CGPA shows 7.6, it should be 7.9 (Sem 6 result)' : 'e.g. My date of joining should be 12 June 2016', showCancelButton: true, confirmButtonText: 'Send request', inputValidator: (v) => (!v?.trim() ? 'Describe the correction' : undefined) });
          if (r.isConfirmed) await run(() => raiseTicket({ subject: `${section.title} correction · ${user.roll_number || user.employee_id || user.full_name}`, category: 'profile', priority: 'normal', message: r.value }), 'Request sent to your college office');
        }}>Request correction</Button>}
      </Box>
      {!editable && <Alert severity="info" sx={{ mb: 2 }}>{section.lockedNote || 'These details are managed by your college.'} If something is wrong, send a correction request.</Alert>}
      <AnimatePresence mode="wait" initial={false}>
        {editing ? (
          <motion.div key="edit" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '1fr 1fr' }, gap: 2 }}>
              {fields.map((fd) => <Box key={fd.name} sx={{ gridColumn: fd.half ? 'auto' : '1 / -1' }}><FieldInput fd={fd} value={form[fd.name]} onChange={(v) => setForm((f) => ({ ...f, [fd.name]: v }))} /></Box>)}
            </Box>
            {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
            <Box display="flex" justifyContent="flex-end" gap={1} mt={2.5}>
              <Button onClick={() => setEditing(false)}>Cancel</Button>
              <Button variant="contained" onClick={save}>Save changes</Button>
            </Box>
          </motion.div>
        ) : (
          <motion.div key="view" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <DetailGrid fields={section.fields} u={user} batches={batches} />
          </motion.div>
        )}
      </AnimatePresence>
    </Box>
  );
}

export default function StudentProfile({ initialTab = 'personal' }) {
  useStore();
  const { user } = useAuth();
  const batches = rows('batches');
  const depts = rows('departments').map((d) => d.code);
  const sections = useMemo(() => STUDENT_SECTIONS(batches, depts), [batches, depts]);
  const u = rows('users').find((x) => x.id === user.id) || user;
  const [tab, setTab] = useState(initialTab);
  const pct = profileCompletion(u, sections);
  const missing = sections.flatMap((s) => s.fields).filter((f) => s_isEmpty(u[f.name]) && !['diploma_percent', 'guardian_name', 'guardian_relation', 'portfolio', 'alt_phone'].includes(f.name)).slice(0, 4);
  const batch = batches.find((b) => b.id === u.batch_id)?.name;

  const changePhoto = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try { const photo = await readPhoto(file); await updateMyProfile({ photo }); notify('Photo updated'); } catch (er) { notify(er.message, 'error'); }
  };

  return (
    <Box>
      <PageHeader icon={<PersonIcon />} title={initialTab === 'security' ? 'Settings' : 'My Profile'} subtitle="View and update your details, password and notification settings" />

      {/* Summary card */}
      <Paper sx={{ p: { xs: 2, md: 2.5 }, mb: 2, display: 'flex', alignItems: 'center', gap: { xs: 2, md: 3 }, flexWrap: 'wrap' }}>
        <Box position="relative">
          <Avatar src={u.photo || undefined} sx={{ width: 88, height: 88, fontSize: 34, bgcolor: 'primary.main' }}>{u.full_name?.[0]}</Avatar>
          <Tooltip title="Change photo">
            <IconButton component="label" size="small" aria-label="Change photo" sx={{ position: 'absolute', right: -4, bottom: -4, bgcolor: 'primary.main', color: '#fff', border: '3px solid #fff', '&:hover': { bgcolor: 'primary.dark' } }}>
              <PhotoCameraIcon sx={{ fontSize: 16 }} /><input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={changePhoto} />
            </IconButton>
          </Tooltip>
        </Box>
        <Box flexGrow={1} minWidth={220}>
          <Typography variant="h5" lineHeight={1.2}>{u.full_name}</Typography>
          <Box display="flex" alignItems="center" gap={0.75} mt={0.5} color="text.secondary"><BadgeOutlinedIcon sx={{ fontSize: 18 }} /><Typography variant="body2">Student ID <b style={{ fontWeight: 600, color: 'text.primary' }}>{u.roll_number}</b>{u.admission_number ? ` · Adm. ${u.admission_number}` : ''}</Typography></Box>
          <Typography variant="body2" color="text.secondary" mt={0.25}>{[u.programme, u.department, batch, u.section && `Section ${u.section}`, u.semester && `Sem ${u.semester}`].filter(Boolean).join(' · ')}</Typography>
          <Box display="flex" gap={0.75} mt={1} flexWrap="wrap">
            {u.cgpa != null && <Chip size="small" label={`CGPA ${u.cgpa}`} color="primary" variant="outlined" />}
            <Chip size="small" label={`${u.backlogs || 0} backlogs`} color={u.backlogs ? 'warning' : 'success'} variant="outlined" />
            <Chip size="small" label={u.eligible === 'no' ? 'Not placement eligible' : 'Placement eligible'} color={u.eligible === 'no' ? 'default' : 'success'} variant="outlined" />
          </Box>
        </Box>
        <Box sx={{ minWidth: 220, flexBasis: { xs: '100%', md: 260 } }}>
          <Box display="flex" justifyContent="space-between"><Typography variant="body2" fontWeight={500}>Profile completion</Typography><Typography variant="body2" fontWeight={600} color="primary.main">{pct}%</Typography></Box>
          <LinearProgress variant="determinate" value={pct} sx={{ height: 8, borderRadius: 4, mt: 0.75 }} />
          {missing.length > 0 && <Typography variant="caption" color="text.secondary" display="block" mt={0.75}>Add: {missing.map((f) => f.label.replace(/ \(.*\)/, '')).join(', ')}</Typography>}
        </Box>
      </Paper>

      <Paper sx={{ p: { xs: 2, md: 2.5 } }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} variant="scrollable" allowScrollButtonsMobile sx={{ mb: 2.5, borderBottom: 1, borderColor: 'divider' }}>
          {sections.map((s) => <Tab key={s.key} value={s.key} label={s.title} />)}
          <Tab value="security" label="Password & notifications" />
        </Tabs>
        {tab === 'security'
          ? <Account embedded />
          : sections.filter((s) => s.key === tab).map((s) => <SectionPanel key={s.key} section={s} user={u} batches={batches} />)}
      </Paper>
    </Box>
  );
}

function s_isEmpty(v) { return v == null || v === '' || (Array.isArray(v) && !v.length); }
