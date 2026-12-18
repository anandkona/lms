/* Faculty / HOD own profile: photo, completion, and tabs to view and update personal,
   qualification and emergency details. Employment details are read-only (managed by the
   college admin). The last tab holds password, notification preferences and sessions. */
import React, { useState } from 'react';
import { Avatar, Box, Chip, IconButton, LinearProgress, Paper, Tab, Tabs, Tooltip, Typography } from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import { PageHeader } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { notify } from '../../ui/feedback';
import { rows } from '../../demo/db';
import { updateMyProfile } from '../../demo/lms';
import { ROLE_LABELS, useAuth } from '../../auth/AuthContext';
import { FACULTY_SECTIONS, OPTIONAL_FOR_COMPLETION, profileCompletion } from './studentFields';
import { SectionPanel, readPhoto } from './StudentProfile';
import Account from './Account';

const isEmpty = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);

export default function StaffProfile() {
  useStore();
  const { user } = useAuth();
  const depts = rows('departments').map((d) => d.code);
  const sections = FACULTY_SECTIONS(depts);
  const u = rows('users').find((x) => x.id === user.id) || user;
  const [tab, setTab] = useState('personal');
  const pct = profileCompletion(u, sections);
  const missing = sections.flatMap((s) => s.fields).filter((f) => isEmpty(u[f.name]) && !OPTIONAL_FOR_COMPLETION.includes(f.name)).slice(0, 4);
  const years = u.date_of_joining ? Math.max(0, Math.floor((Date.now() - new Date(u.date_of_joining)) / (365.25 * 864e5))) : null;

  const changePhoto = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try { const photo = await readPhoto(file); await updateMyProfile({ photo }); notify('Photo updated'); } catch (er) { notify(er.message, 'error'); }
  };

  return (
    <Box>
      <PageHeader icon={<PersonIcon />} title="My Profile" subtitle="View and update your details, password and notification settings" />

      <Paper sx={{ p: { xs: 2, md: 2.5 }, mb: 2, display: 'flex', alignItems: 'center', gap: { xs: 2, md: 3 }, flexWrap: 'wrap' }}>
        <Box position="relative">
          <Avatar src={u.photo || undefined} sx={{ width: 88, height: 88, fontSize: 34, bgcolor: 'primary.main' }}>{u.full_name?.replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/, '')[0]}</Avatar>
          <Tooltip title="Change photo">
            <IconButton component="label" size="small" aria-label="Change photo" sx={{ position: 'absolute', right: -4, bottom: -4, bgcolor: 'primary.main', color: '#fff', border: '3px solid #fff', '&:hover': { bgcolor: 'primary.dark' } }}>
              <PhotoCameraIcon sx={{ fontSize: 16 }} /><input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={changePhoto} />
            </IconButton>
          </Tooltip>
        </Box>
        <Box flexGrow={1} minWidth={220}>
          <Typography variant="h5" lineHeight={1.2}>{u.full_name}</Typography>
          <Box display="flex" alignItems="center" gap={0.75} mt={0.5} color="text.secondary"><BadgeOutlinedIcon sx={{ fontSize: 18 }} />
            <Typography variant="body2">Employee ID <b style={{ fontWeight: 600, color: 'text.primary' }}>{u.employee_id || '—'}</b> · {ROLE_LABELS[u.user_type]}</Typography></Box>
          <Typography variant="body2" color="text.secondary" mt={0.25}>{[u.designation, u.department, u.employment_type, years != null && `${years} yrs here`].filter(Boolean).join(' · ')}</Typography>
          <Box display="flex" gap={0.75} mt={1} flexWrap="wrap">
            {u.qualification && <Chip size="small" label={u.qualification} color="primary" variant="outlined" />}
            {u.experience_years != null && <Chip size="small" label={`${u.experience_years} yrs teaching`} variant="outlined" />}
            {(u.subjects || []).slice(0, 3).map((s) => <Chip key={s} size="small" label={s} variant="outlined" color="success" />)}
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
          : sections.filter((s) => s.key === tab).map((s) => <SectionPanel key={s.key} section={s} user={u} batches={[]} />)}
      </Paper>
    </Box>
  );
}
