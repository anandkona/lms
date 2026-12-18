import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { Avatar, Box, Button, Grid2 as Grid, Paper, TextField, Typography } from '@mui/material';
import { BRAND_NAVY, BRAND_ORANGE } from '../../theme';
import PasswordField from '../../ui/PasswordField';

export default function ProfilePage({ user, onUserUpdate, api, notify }) {
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [password, setPassword] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(() => localStorage.getItem('agnes_avatar') || '');
  const [collegeLogo, setCollegeLogo] = useState(() => localStorage.getItem('agnes_college_logo') || '');

  const handleFile = (setter, key) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const val = String(reader.result || '');
      setter(val);
      localStorage.setItem(key, val);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/auth/profile', 'POST', { full_name: fullName, password });
      if (res.user) onUserUpdate(res.user);
      setPassword('');
      notify('Profile updated', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" fontWeight={600} color={BRAND_NAVY} mb={2}>My Profile</Typography>
          <Box display="flex" alignItems="center" gap={2} mb={3}>
            <Avatar src={avatarUrl} sx={{ width: 64, height: 64, bgcolor: BRAND_ORANGE }}>
              {(user?.full_name || 'U')[0]}
            </Avatar>
            <Button variant="outlined" component="label" size="small">
              Upload Profile Pic
              <input hidden accept="image/*" type="file" onChange={handleFile(setAvatarUrl, 'agnes_avatar')} />
            </Button>
            {avatarUrl && (
              <Button color="error" size="small" onClick={async () => {
                const res = await Swal.fire({ title: 'Remove profile picture?', icon: 'warning', showCancelButton: true, confirmButtonColor: BRAND_ORANGE, confirmButtonText: 'Remove' });
                if (res.isConfirmed) { setAvatarUrl(''); localStorage.removeItem('agnes_avatar'); notify('Profile picture removed', 'success'); }
              }}>
                Remove
              </Button>
            )}
          </Box>
          <Box component="form" display="flex" flexDirection="column" gap={2} onSubmit={handleSave}>
            <TextField label="Full Name" size="small" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <PasswordField label="New Password (leave blank to keep)" size="small" value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button type="submit" variant="contained" sx={{ bgcolor: BRAND_ORANGE }}>Save Profile</Button>
          </Box>
        </Paper>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" fontWeight={600} color={BRAND_NAVY} mb={2}>College Logo</Typography>
          <Box display="flex" alignItems="center" gap={2} mb={2}>
            <Avatar variant="rounded" src={collegeLogo} sx={{ width: 72, height: 72, bgcolor: BRAND_NAVY }}>
              LOGO
            </Avatar>
            <Button variant="outlined" component="label" size="small">
              Upload College Logo
              <input hidden accept="image/*" type="file" onChange={handleFile(setCollegeLogo, 'agnes_college_logo')} />
            </Button>
            {collegeLogo && (
              <Button color="error" size="small" onClick={async () => {
                const res = await Swal.fire({ title: 'Remove college logo?', icon: 'warning', showCancelButton: true, confirmButtonColor: BRAND_ORANGE, confirmButtonText: 'Remove' });
                if (res.isConfirmed) { setCollegeLogo(''); localStorage.removeItem('agnes_college_logo'); notify('College logo removed', 'success'); }
              }}>
                Remove
              </Button>
            )}
          </Box>
          <Typography variant="body2" color="text.secondary">
            Upload your institution logo for dashboards and certificates.
          </Typography>
        </Paper>
      </Grid>
    </Grid>
  );
}
