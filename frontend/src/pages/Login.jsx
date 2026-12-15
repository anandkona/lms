/* Sign-in page: full violet background with a particle constellation; brand message on the left,
   compact sign-in card on the right. */
import React, { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LIVE, db } from '../demo/db';
import { Box, Button, Checkbox, Chip, CircularProgress, FormControlLabel, IconButton, InputAdornment, Link, TextField, Typography } from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { motion } from 'framer-motion';
import Swal from 'sweetalert2';
import { ROLE_HOME, ROLE_LABELS, useAuth } from '../auth/AuthContext';
import { requestPasswordReset } from '../demo/lms';
import { ease } from '../ui/motion';
import ParticlesBg from '../ui/ParticlesBg';
import { snack } from '../ui/snackbar';
import { isEmail } from '../ui/validation';

/* Demo accounts: the same emails as database/seed_users_pgsql.php */
const DEMO = [['student', 'student@agnes.edu'], ['faculty', 'faculty@agnes.edu'], ['hod', 'hod@agnes.edu'], ['college_admin', 'collegeadmin@agnes.edu'], ['super_admin', 'superadmin@agnes.com']];
const POINTS = ['CRT tracks, courses and practice tests', 'Proctored exams with instant results', 'Readiness scores and QR certificates'];

export default function Login() {
  const navigate = useNavigate();
  const { login, logout } = useAuth();
  /* College portal entry (/c/CODE): shows the college and only lets that college's users in */
  const { code } = useParams();
  const college = code ? (db().colleges || []).find((c) => c.code.toUpperCase() === code.toUpperCase()) : null;
  const [email, setEmail] = useState(() => localStorage.getItem('agnes-remember-email') || '');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(() => Boolean(localStorage.getItem('agnes-remember-email')));
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const signInRef = useRef(null);

  const signIn = async (em = email, pw = password) => {
    em = String(em).trim();
    if (!em) return setError('Enter your email address');
    if (!isEmail(em)) return setError('Enter a valid email address (like name@college.edu)');
    if (!pw) return setError('Enter your password');
    setError(''); setBusy(true);
    try {
      const u = await login(em, pw);
      if (college && u.user_type !== 'super_admin' && u.college_id !== college.id) { await logout(); throw new Error(`This account does not belong to ${college.name}. Use your own college's portal link.`); }
      if (code && !college) { await logout(); throw new Error('Unknown college portal link. Check the link with your college.'); }
      if (remember) localStorage.setItem('agnes-remember-email', em); else localStorage.removeItem('agnes-remember-email');
      snack({ type: 'success', title: `Welcome, ${u.full_name}`, message: 'You are signed in.' });
      navigate(ROLE_HOME[u.user_type], { replace: true });
    } catch (e) {
      setError(e.message || 'Sign-in failed');
    } finally { setBusy(false); }
  };

  const forgot = async () => {
    const r = await Swal.fire({ title: 'Reset your password', input: 'email', inputLabel: 'Your account email', inputValue: email, showCancelButton: true, confirmButtonText: 'Send reset link', inputValidator: (v) => (!isEmail(v) ? 'Enter a valid email address' : undefined) });
    if (r.isConfirmed) Swal.fire({ icon: 'info', title: 'Check your email', text: await requestPasswordReset(r.value) });
  };

  const field = { '& .MuiOutlinedInput-root': { borderRadius: 2.5, minHeight: 50 }, '& .MuiInputAdornment-root svg': { color: '#9A96B0', fontSize: 20 } };

  return (
    <Box sx={{ minHeight: '100dvh', position: 'relative', overflowX: 'hidden', overflowY: 'auto', color: '#fff',
      /* Wide screens: light page behind the card. Phones: the photo fills the page under a violet tint. */
      bgcolor: { xs: '#2E1C78', lg: '#F4F2FF' },
      backgroundImage: { xs: 'linear-gradient(rgba(46,28,120,.82), rgba(26,16,64,.9)), url(/images/graduates-caps-bg.jpg)', lg: 'none' },
      backgroundSize: 'cover', backgroundPosition: 'center 60%' }}>
      {/* Photo of graduates throwing their caps, filling the right side behind the whole card */}
      <Box aria-hidden sx={{ display: { xs: 'none', lg: 'block' }, position: 'absolute', top: 0, bottom: 0, left: '38%', right: 0,
        backgroundImage: 'linear-gradient(rgba(46,28,120,.10), rgba(46,28,120,.28)), url(/images/graduates-caps-bg.jpg)',
        backgroundSize: 'cover', backgroundPosition: '18% center', backgroundRepeat: 'no-repeat' }} />
      {/* Violet brand panel with particles; a large oval masked out of it gives the curved right edge */}
      <Box aria-hidden sx={{ display: { xs: 'none', lg: 'block' }, position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse at 15% 10%, rgba(139,92,246,.5), transparent 55%), linear-gradient(160deg, #5B3BE0 0%, #3A23A0 50%, #1F1350 100%)',
        WebkitMaskImage: 'radial-gradient(45vw 75vh at 85vw 50%, transparent 99.7%, #000 100%)',
        maskImage: 'radial-gradient(45vw 75vh at 85vw 50%, transparent 99.7%, #000 100%)' }}>
        <ParticlesBg />
      </Box>
      {/* Glowing violet ring along the curve */}
      <Box aria-hidden sx={{ display: { xs: 'none', lg: 'block' }, position: 'absolute', pointerEvents: 'none', left: '40vw', width: '90vw', top: '-25vh', height: '150vh', borderRadius: '50%',
        border: '8px solid rgba(139,92,246,.6)', boxShadow: 'inset 24px 0 36px rgba(31,19,80,.35)' }} />
      {/* Phones: particles over the tinted photo */}
      <Box aria-hidden sx={{ display: { xs: 'block', lg: 'none' }, position: 'absolute', inset: 0 }}><ParticlesBg /></Box>

      <Box sx={{ position: 'relative', zIndex: 1, minHeight: '100dvh', maxWidth: 1360, mx: 'auto', display: 'grid', alignItems: 'center', columnGap: { lg: 6, xl: 10 },
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(400px, 470px)' }, px: { xs: 1.5, sm: 3, md: 4, lg: 6 }, py: { xs: 2, sm: 3, md: 4 } }}>

        {/* Left: brand message over the background */}
        <Box component={motion.div} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease }}
          sx={{ display: { xs: 'none', lg: 'flex' }, flexDirection: 'column', alignItems: 'flex-start', maxWidth: 460, pointerEvents: 'none' }}>
          <Box display="flex" alignItems="center" gap={1.25} mb={3.5}>
            <Box sx={{ width: 44, height: 44, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: 'rgba(255,255,255,.14)', border: '1px solid rgba(255,255,255,.22)' }}><SchoolIcon /></Box>
            <Box><Typography sx={{ fontSize: 17, fontWeight: 600, lineHeight: 1.2 }}>{college ? college.name : 'Agnes CRT & LMS'}</Typography><Typography sx={{ fontSize: 13, opacity: 0.75 }}>{college ? `College portal · ${college.code}` : 'Agnes IT Solutions'}</Typography></Box>
          </Box>
          <Typography component="h1" sx={{ fontSize: { lg: 42, xl: 48 }, fontWeight: 600, lineHeight: 1.1, letterSpacing: '-.015em', m: 0 }}>Train today.<br />Get placed tomorrow.</Typography>
          <Typography sx={{ fontSize: 16, opacity: 0.82, mt: 2, maxWidth: 480, lineHeight: 1.6 }}>One platform for courses, CRT training, proctored exams, attendance, certificates and placement readiness.</Typography>
          <Box mt={3} display="flex" flexDirection="column" gap={1.25}>
            {POINTS.map((p) => (
              <Box key={p} display="flex" alignItems="center" gap={1.25}><CheckCircleOutlineIcon sx={{ fontSize: 20, color: '#C4B5FD' }} /><Typography sx={{ fontSize: 15, opacity: 0.92 }}>{p}</Typography></Box>
            ))}
          </Box>
        </Box>

        {/* Right: sign-in card */}
        <Box sx={{ position: 'relative', width: '100%', maxWidth: { xs: '100%', sm: 450, md: 470 }, mx: { xs: 'auto', lg: 0 }, justifySelf: { lg: 'end' }, minWidth: 0 }}>
        <Box component={motion.div} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease }}
          sx={{ position: 'relative', overflow: 'hidden', bgcolor: '#fff', color: 'text.primary', borderRadius: { xs: 3, sm: 4 }, px: { xs: 2, sm: 4, md: 5 }, py: { xs: 2.5, sm: 3.5, md: 4 }, width: '100%',
            border: '1px solid #ECE8FF',
            boxShadow: '0 2px 6px rgba(46,28,120,.06), 0 24px 60px rgba(46,28,120,.16)' }}>
          {/* Header: graduation cap between two thin lines, then a centred welcome */}
          <Box aria-hidden sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, mb: 1.5 }}>
            <Box sx={{ flex: 1, maxWidth: 110, height: 2, borderRadius: 1, background: 'linear-gradient(90deg, transparent, #8B5CF6)' }} />
            <Box sx={{ width: 56, height: 56, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: '#6C47FF', color: '#fff', boxShadow: '0 10px 22px rgba(108,71,255,.35)' }}><SchoolIcon sx={{ fontSize: 30 }} /></Box>
            <Box sx={{ flex: 1, maxWidth: 110, height: 2, borderRadius: 1, background: 'linear-gradient(90deg, #8B5CF6, transparent)' }} />
          </Box>
          <Typography sx={{ display: { xs: 'block', lg: 'none' }, textAlign: 'center', fontSize: 14, fontWeight: 600, color: '#6C47FF', mb: 0.5 }}>Agnes CRT & LMS</Typography>
          <Typography sx={{ fontSize: { xs: 23, sm: 26 }, fontWeight: 700, color: '#1F2337', lineHeight: 1.25, textAlign: 'center' }}>Welcome back!</Typography>
          <Typography sx={{ fontSize: 14.5, color: 'text.secondary', mt: 0.5, mb: { xs: 2.5, sm: 3 }, textAlign: 'center' }}>Sign in to continue to your LMS account.</Typography>

          <Box component="form" noValidate onSubmit={(e) => { e.preventDefault(); signIn(); }} display="flex" flexDirection="column" gap={2.25}>
            <TextField label="Email address" type="email" required fullWidth value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" sx={field}
              InputProps={{ startAdornment: <InputAdornment position="start"><MailOutlineIcon /></InputAdornment> }} />
            <TextField label="Password" type={show ? 'text' : 'password'} required fullWidth value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" sx={field}
              onKeyUp={(e) => setCaps(e.getModifierState?.('CapsLock'))}
              helperText={caps ? 'Caps Lock is on' : undefined} FormHelperTextProps={{ sx: { color: '#B45309', mx: 0.5, mt: 0.5 } }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><LockOutlinedIcon /></InputAdornment>,
                endAdornment: <InputAdornment position="end"><IconButton size="small" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}</IconButton></InputAdornment>,
              }} />

            {error && (
              <Box role="alert" sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.25, py: 1, borderRadius: 2, bgcolor: '#FEF2F2', color: '#B91C1C', fontSize: 13.5 }}><ErrorOutlineIcon sx={{ fontSize: 18 }} />{error}</Box>
            )}

            <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" columnGap={1} mt={-1} mb={-0.5}>
              <FormControlLabel control={<Checkbox size="small" checked={remember} onChange={(e) => setRemember(e.target.checked)} />} label={<Typography fontSize={13.5}>Remember me</Typography>} sx={{ ml: -0.75 }} />
              <Link component="button" type="button" onClick={forgot} underline="hover" sx={{ fontSize: 13.5 }}>Forgot password?</Link>
            </Box>

            <Button ref={signInRef} type="submit" variant="contained" disabled={busy} sx={{ minHeight: 48, borderRadius: 2.5, fontSize: 15.5, boxShadow: '0 10px 22px rgba(108,71,255,.35)', '&:hover': { boxShadow: '0 14px 28px rgba(108,71,255,.45)' } }}>
              {busy ? <CircularProgress size={22} sx={{ color: '#fff' }} /> : 'Sign in'}
            </Button>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mt: 2.5, mb: 1.75 }}>
            <Box sx={{ flex: 1, minWidth: 12, height: '1px', bgcolor: 'divider' }} />
            <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', whiteSpace: { sm: 'nowrap' } }}>{LIVE ? 'Test accounts · tap one, then Sign in' : 'Demo accounts · tap one, then Sign in'}</Typography>
            <Box sx={{ flex: 1, minWidth: 12, height: '1px', bgcolor: 'divider' }} />
          </Box>
          <Box display="flex" flexWrap="wrap" gap={{ xs: 0.75, sm: 1 }} justifyContent="center">
            {DEMO.map(([role, em]) => (
              <Chip key={role} label={ROLE_LABELS[role]} color="primary" clickable disabled={busy}
                sx={{ fontSize: { xs: 12, sm: 13 }, height: { xs: 28, sm: 32 } }}
                variant={email === em ? 'filled' : 'outlined'}
                onClick={() => { setEmail(em); setPassword(LIVE ? 'Admin@123' : 'demo1234'); setError(''); signInRef.current?.focus(); }} />
            ))}
          </Box>

          <Typography sx={{ fontSize: 13.5, color: 'text.secondary', textAlign: 'center', mt: 2.5 }}>
            Have a certificate to check? <Link component="button" type="button" underline="hover" onClick={() => navigate('/verify')} sx={{ fontSize: 13, verticalAlign: 'baseline' }}>Verify a certificate</Link>
          </Typography>
        </Box>
        </Box>
      </Box>
    </Box>
  );
}
