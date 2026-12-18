/* The link in a student's invitation opens this page: enter the one-time code and choose a password. */
import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, Paper, TextField, Typography } from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import api, { initCsrf } from '../services/api';
import { COLORS } from '../theme/theme';
import { useAuth } from '../auth/AuthContext';
import PasswordField from '../ui/PasswordField';

export default function Activate() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const token = params.get('token') || '';
  const [f, setF] = useState({ code: '', password: '', again: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [roll, setRoll] = useState(''); // the User ID or e-mail to sign in with
  const set = (k, v) => { setF({ ...f, [k]: v }); setError(''); };

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(f.code)) return setError('Enter the 6-digit code from your e-mail');
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) return setError('The password needs at least 8 characters, with letters and numbers');
    if (f.password !== f.again) return setError('The two passwords do not match');
    setBusy(true);
    try {
      await initCsrf();
      const { data } = await api.post('/auth/student/activate', { token, code: f.code, password: f.password });
      setRoll(data.login_id);
    } catch (er) { setError(er?.response?.data?.error || 'Cannot reach the server'); } finally { setBusy(false); }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'background.default', p: 2 }}>
      <Paper sx={{ p: { xs: 2.5, sm: 4 }, width: '100%', maxWidth: 420 }}>
        <Box textAlign="center" mb={2}><SchoolIcon color="primary" sx={{ fontSize: 40 }} /><Typography sx={{ fontSize: 22, fontWeight: 600, color: COLORS.greeting }}>Activate your account</Typography></Box>
        {!token ? <Alert severity="error">This link is not complete. Open the link from your e-mail again.</Alert>
          : roll ? (<>
            <Alert severity="success" sx={{ mb: 2 }}>Your password is set. Sign in with <b>{roll}</b>.</Alert>
            <Button fullWidth variant="contained" onClick={async () => { if (user) await logout(); navigate('/login', { replace: true, state: { loginId: roll } }); }}>Go to sign in</Button>
          </>) : (
            <Box component="form" onSubmit={submit} noValidate display="grid" gap={1.5}>
              <TextField size="small" label="6-digit code" value={f.code} onChange={(e) => set('code', e.target.value.replace(/\D/g, '').slice(0, 6))} slotProps={{ htmlInput: { inputMode: 'numeric', autoComplete: 'one-time-code' } }} />
              <PasswordField size="small" label="Create password" helperText="At least 8 characters, with letters and numbers" value={f.password} onChange={(e) => set('password', e.target.value)} autoComplete="new-password" />
              <PasswordField size="small" label="Confirm password" error={f.again !== '' && f.password !== f.again} helperText={f.again !== '' && f.password !== f.again ? 'The two passwords do not match' : (f.again !== '' ? 'Passwords match' : undefined)} value={f.again} onChange={(e) => set('again', e.target.value)} autoComplete="new-password" />
              {error && <Alert severity="error">{error}</Alert>}
              <Button type="submit" variant="contained" disabled={busy}>Activate account</Button>
            </Box>
          )}
      </Paper>
    </Box>
  );
}
