import React, { useState } from 'react';
import {
  Avatar, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Grid2 as Grid, IconButton, InputAdornment, List, ListItemButton, ListItemIcon, ListItemText,
  MenuItem, Paper, Select, Switch, TextField, Typography
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import Swal from 'sweetalert2';
import SettingsIcon from '@mui/icons-material/Settings';
import PersonIcon from '@mui/icons-material/Person';
import TuneIcon from '@mui/icons-material/Tune';
import SecurityIcon from '@mui/icons-material/Security';
import NotificationsIcon from '@mui/icons-material/Notifications';
import PaletteIcon from '@mui/icons-material/Palette';
import LockIcon from '@mui/icons-material/Lock';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import EditIcon from '@mui/icons-material/Edit';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import DevicesIcon from '@mui/icons-material/Devices';
import InfoIcon from '@mui/icons-material/Info';
import { COLORS } from '../theme/theme';

const menuItems = [
  { label: 'Profile', icon: <PersonIcon fontSize="small" /> },
  { label: 'Preferences', icon: <TuneIcon fontSize="small" /> },
  { label: 'Security', icon: <SecurityIcon fontSize="small" /> },
  { label: 'Notifications', icon: <NotificationsIcon fontSize="small" /> },
  { label: 'Appearance', icon: <PaletteIcon fontSize="small" /> },
  { label: 'Privacy', icon: <LockIcon fontSize="small" /> },
  { label: 'Billing & Plans', icon: <CreditCardIcon fontSize="small" /> },
  { label: 'Help & Support', icon: <HelpOutlineIcon fontSize="small" /> },
];

export default function Settings({ mode, onToggleMode, accent = COLORS.primary, onAccentChange }) {
  const [activeMenu, setActiveMenu] = useState('Profile');
  const [twoFactor, setTwoFactor] = useState(true);
  const [profile, setProfile] = useState({
    name: 'Kona Anand',
    role: 'Student • Computer Science',
    email: 'anand.kona@example.com',
    phone: '+91 98765 43210',
    degree: 'B.Tech, 2026',
  });
  const [openEdit, setOpenEdit] = useState(false);
  const [openPass, setOpenPass] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [showPass, setShowPass] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(() => localStorage.getItem('lms_avatar') || '');

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const val = String(reader.result || '');
      setAvatarUrl(val);
      localStorage.setItem('lms_avatar', val);
      window.dispatchEvent(new Event('lms-profile-updated'));
      Swal.fire({ icon: 'success', title: 'Profile picture updated', timer: 1400, showConfirmButton: false });
    };
    reader.readAsDataURL(file);
  };

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <SettingsIcon sx={{ fontSize: 36, color: COLORS.primary }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>Settings</Typography>
            <Typography variant="body2" color="text.secondary">Manage your profile, preferences and account settings</Typography>
          </Box>
        </Box>
        <Paper sx={{ px: 2.5, py: 1.2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
          <Box component="img" src="/images/banner-edu.jpg" alt="Settings" sx={{ width: 72, height: 46, borderRadius: 1.5, objectFit: 'cover' }} />
          <Typography variant="body2" fontWeight={700} color={COLORS.navy}>"Your Learning. Our Priority."</Typography>
        </Paper>
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 3 }}>
          <Paper sx={{ p: 1.5 }}>
            <List sx={{ display: 'flex', flexDirection: 'column', gap: 0.4 }}>
              {menuItems.map((m) => {
                const active = activeMenu === m.label;
                return (
                  <ListItemButton
                    key={m.label}
                    onClick={() => setActiveMenu(m.label)}
                    sx={{
                      borderRadius: 2,
                      bgcolor: active ? COLORS.primary : 'transparent',
                      color: active ? '#fff' : 'text.primary',
                      '&:hover': { bgcolor: active ? COLORS.primary : 'action.hover' },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 34, color: active ? '#fff' : 'text.secondary' }}>{m.icon}</ListItemIcon>
                    <ListItemText primary={m.label} primaryTypographyProps={{ fontSize: 14, fontWeight: active ? 600 : 500 }} />
                  </ListItemButton>
                );
              })}
            </List>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 9 }} display="flex" flexDirection="column" gap={2.5}>
          {activeMenu === 'Notifications' && (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} mb={2}>Notification Preferences</Typography>
              <Box display="flex" flexDirection="column" gap={1.5}>
                {['Email Notifications', 'In-App Alerts', 'Exam & Assignment Reminders'].map((lbl) => (
                  <Box key={lbl} display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={500}>{lbl}</Typography>
                    <Switch defaultChecked onChange={() => Swal.fire({ icon: 'success', title: 'Preference saved', timer: 1200, showConfirmButton: false })} />
                  </Box>
                ))}
              </Box>
            </Paper>
          )}

          {activeMenu === 'Privacy' && (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} mb={2}>Privacy Settings</Typography>
              <Box display="flex" flexDirection="column" gap={1.5}>
                {['Show profile to batchmates', 'Allow attendance & result summaries'].map((lbl) => (
                  <Box key={lbl} display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={500}>{lbl}</Typography>
                    <Switch defaultChecked onChange={() => Swal.fire({ icon: 'success', title: 'Privacy updated', timer: 1200, showConfirmButton: false })} />
                  </Box>
                ))}
              </Box>
            </Paper>
          )}

          {activeMenu === 'Billing & Plans' && (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} mb={1}>Billing & Plans</Typography>
              <Typography variant="body2" color="text.secondary" mb={2}>
                Your institution is on the <b>Growth Campus</b> plan (Academic Year 2026 – 2027).
              </Typography>
              <Button variant="outlined" onClick={() => Swal.fire({ icon: 'info', title: 'Managed by College Admin' })}>
                View Plan Details
              </Button>
            </Paper>
          )}

          {activeMenu === 'Help & Support' && (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} mb={1}>Help & Support</Typography>
              <Typography variant="body2" color="text.secondary" mb={2}>
                Need assistance with courses, exams, or attendance? Contact campus support.
              </Typography>
              <Button variant="contained" onClick={() => Swal.fire({ icon: 'success', title: 'Support ticket created', timer: 1500, showConfirmButton: false })}>
                Contact Support
              </Button>
            </Paper>
          )}

          {['Profile', 'Preferences', 'Security', 'Appearance'].includes(activeMenu) && (
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, lg: 6 }}>
              <Paper sx={{ p: 3, height: '100%' }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="subtitle1" fontWeight={700}>Profile Information</Typography>
                  <Button size="small" variant="outlined" startIcon={<EditIcon fontSize="small" />} onClick={() => setOpenEdit(true)}>Edit Profile</Button>
                </Box>
                <Box display="flex" alignItems="center" gap={2.5}>
                  <Box sx={{ position: 'relative' }}>
                    <Avatar src={avatarUrl} sx={{ width: 72, height: 72, bgcolor: COLORS.primary, fontSize: 24, fontWeight: 800 }}>
                      {profile.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                    </Avatar>
                    <IconButton
                      component="label"
                      size="small"
                      sx={{ position: 'absolute', bottom: -4, right: -4, bgcolor: '#fff', border: '1px solid #e5eaf2', '&:hover': { bgcolor: '#eff6ff' } }}
                    >
                      <PhotoCameraIcon sx={{ fontSize: 16, color: COLORS.primary }} />
                      <input hidden accept="image/*" type="file" onChange={handleAvatarUpload} />
                    </IconButton>
                  </Box>
                  <Box>
                    <Typography variant="h6" fontWeight={700}>{profile.name}</Typography>
                    <Typography variant="body2" color="text.secondary" mb={1}>{profile.role}</Typography>
                    <Typography variant="caption" display="block">{profile.email}</Typography>
                    <Typography variant="caption" display="block">{profile.phone}</Typography>
                    <Typography variant="caption" display="block">{profile.degree}</Typography>
                  </Box>
                </Box>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <Paper sx={{ p: 3, height: '100%' }}>
                <Typography variant="subtitle1" fontWeight={700} mb={2}>Preferences</Typography>
                <Box display="flex" flexDirection="column" gap={1.5}>
                  {[
                    ['Language', 'English', ['English', 'Hindi', 'Telugu']],
                    ['Time Zone', 'Asia/Kolkata', ['Asia/Kolkata', 'UTC']],
                    ['Date Format', 'DD MMM, YYYY', ['DD MMM, YYYY', 'YYYY-MM-DD']],
                    ['Week Starts On', 'Monday', ['Monday', 'Sunday']],
                  ].map(([label, def, opts]) => (
                    <Box key={label} display="flex" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" fontWeight={500}>{label}</Typography>
                      <Select size="small" defaultValue={def} sx={{ minWidth: 150, fontSize: 13 }}>
                        {opts.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                      </Select>
                    </Box>
                  ))}
                </Box>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <Paper sx={{ p: 3, height: '100%' }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="subtitle1" fontWeight={700}>Security</Typography>
                  <Button size="small" variant="outlined" startIcon={<EditIcon fontSize="small" />} onClick={() => setOpenPass(true)}>Change Password</Button>
                </Box>
                <Box display="flex" flexDirection="column" gap={1.5}>
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2">Password</Typography>
                    <Box display="flex" alignItems="center" gap={0.5}>
                      <Typography variant="body2" fontWeight={700}>{showPass ? 'Admin@123' : '••••••••••'}</Typography>
                      <IconButton size="small" onClick={() => setShowPass((s) => !s)}>
                        {showPass ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                      </IconButton>
                    </Box>
                  </Box>
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="body2" fontWeight={600}>Two-Factor Authentication</Typography>
                      <Typography variant="caption" color="text.secondary">Add an extra layer of security</Typography>
                    </Box>
                    <Switch checked={twoFactor} onChange={(e) => setTwoFactor(e.target.checked)} />
                  </Box>
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="body2" fontWeight={600}>Login Activity</Typography>
                      <Typography variant="caption" color="text.secondary">Last login: Dec 10, 2026 at 10:24 AM</Typography>
                    </Box>
                    <Button size="small" onClick={() => setActiveMenu('Security')} sx={{ color: COLORS.primary }}>View Details →</Button>
                  </Box>
                </Box>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <Paper sx={{ p: 3, height: '100%' }}>
                <Typography variant="subtitle1" fontWeight={700} mb={1.5}>Appearance</Typography>
                <Typography variant="caption" color="text.secondary" display="block" mb={1}>Theme Mode</Typography>
                <Grid container spacing={1.2} mb={2}>
                  {[
                    ['Light', <LightModeIcon fontSize="small" />, mode === 'light', () => mode !== 'light' && onToggleMode()],
                    ['Dark', <DarkModeIcon fontSize="small" />, mode === 'dark', () => mode !== 'dark' && onToggleMode()],
                    ['Auto', <DevicesIcon fontSize="small" />, false, () => {}],
                  ].map(([lbl, icon, active, onClick]) => (
                    <Grid key={lbl} size={4}>
                      <Button
                        fullWidth
                        variant={active ? 'outlined' : 'text'}
                        onClick={onClick}
                        sx={{
                          flexDirection: 'column', py: 1.2, gap: 0.4,
                          border: active ? `2px solid ${COLORS.primary}` : '1px solid #e5eaf2',
                          color: active ? COLORS.primary : 'text.primary',
                        }}
                      >
                        {icon}
                        <Typography variant="caption" fontWeight={600}>{lbl}</Typography>
                      </Button>
                    </Grid>
                  ))}
                </Grid>
                <Typography variant="caption" color="text.secondary" display="block" mb={1}>Accent Color</Typography>
                <Box display="flex" gap={1.2}>
                  {[COLORS.primary, COLORS.purple, '#3b82f6', COLORS.success, COLORS.warning, '#ec4899'].map((c) => (
                    <Box
                      key={c}
                      onClick={() => onAccentChange?.(c)}
                      sx={{
                        width: 24, height: 24, borderRadius: '50%', bgcolor: c, cursor: 'pointer',
                        outline: accent === c ? `2px solid ${c}` : 'none', outlineOffset: 2,
                      }}
                    />
                  ))}
                </Box>
              </Paper>
            </Grid>
          </Grid>
          )}

          <Box display="flex" justifyContent="flex-end">
            <Button
              variant="contained"
              sx={{ bgcolor: COLORS.primary, px: 3 }}
              onClick={() => Swal.fire({ icon: 'success', title: 'All settings saved', timer: 1500, showConfirmButton: false })}
            >
              Save Settings
            </Button>
          </Box>

          <Paper sx={{ p: 2, bgcolor: '#eff6ff', borderColor: '#bfdbfe', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Box display="flex" alignItems="center" gap={1.5}>
              <InfoIcon sx={{ color: COLORS.primary }} />
              <Typography variant="body2"><b>Need help?</b> Visit our Help Center or contact support for assistance.</Typography>
            </Box>
            <Button size="small" variant="outlined" onClick={() => setActiveMenu('Help & Support')}>Go to Help Center →</Button>
          </Paper>
        </Grid>
      </Grid>

      <Dialog open={openEdit} onClose={() => setOpenEdit(false)} fullWidth maxWidth="xs">
        <DialogTitle>Edit Profile</DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField label="Full Name" size="small" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          <TextField label="Email" size="small" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
          <TextField label="Phone" size="small" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
          <TextField label="Degree" size="small" value={profile.degree} onChange={(e) => setProfile({ ...profile, degree: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenEdit(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => {
            localStorage.setItem('lms_name', profile.name);
            window.dispatchEvent(new Event('lms-profile-updated'));
            setOpenEdit(false);
            Swal.fire({ icon: 'success', title: 'Profile updated', timer: 1500, showConfirmButton: false });
          }}>Save</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openPass} onClose={() => setOpenPass(false)} fullWidth maxWidth="xs">
        <DialogTitle>Change Password</DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {[
            ['Current Password', 'current'],
            ['New Password', 'next'],
            ['Confirm New Password', 'confirm'],
          ].map(([label, key]) => (
            <TextField
              key={key}
              label={label}
              type={showPass ? 'text' : 'password'}
              size="small"
              value={passwords[key]}
              onChange={(e) => setPasswords({ ...passwords, [key]: e.target.value })}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setShowPass((s) => !s)}>
                      {showPass ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenPass(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => {
              if (!passwords.next || passwords.next !== passwords.confirm) {
                Swal.fire({ icon: 'error', title: 'Passwords do not match' });
                return;
              }
              setOpenPass(false);
              setPasswords({ current: '', next: '', confirm: '' });
              Swal.fire({ icon: 'success', title: 'Password updated', timer: 1500, showConfirmButton: false });
            }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
