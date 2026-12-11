import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Paper, TextField, Typography } from '@mui/material';
import Swal from 'sweetalert2';
import api, { initCsrf } from '../services/api';
import { BRAND_BLUE, BRAND_NAVY } from '../theme/theme';

export default function Login({ onLoginSuccess }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await initCsrf();
      const { data } = await api.post('/auth/login', { email, password });
      onLoginSuccess?.(data.user);
      Swal.fire({ icon: 'success', title: 'Signed in', timer: 1600, showConfirmButton: false });
      navigate('/');
    } catch (err) {
      Swal.fire({ icon: 'error', title: err.response?.data?.error || 'Login failed' });
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: '#f4f6f9', p: 2 }}>
      <Paper sx={{ maxWidth: 420, width: '100%', p: 4 }}>
        <Typography variant="h5" fontWeight={800} color={BRAND_NAVY} mb={0.5}>University LMS</Typography>
        <Typography variant="body2" color="text.secondary" mb={3}>Learn • Evaluate • Excel</Typography>
        <Box component="form" onSubmit={handleSubmit} display="flex" flexDirection="column" gap={2}>
          <TextField label="Email" type="email" required fullWidth value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField label="Password" type="password" required fullWidth value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" variant="contained" sx={{ bgcolor: BRAND_BLUE, py: 1.2 }}>Sign In</Button>
        </Box>
      </Paper>
    </Box>
  );
}
