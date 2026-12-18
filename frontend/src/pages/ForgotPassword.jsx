/* "Forgot password?" opens this page: a card on the same violet background as sign-in. The steps live in ui/PasswordRecovery.jsx. */
import React from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Box, Paper } from '@mui/material';
import { motion } from 'framer-motion';
import PasswordRecovery from '../ui/PasswordRecovery';
import ParticlesBg from '../ui/ParticlesBg';
import { ease } from '../ui/motion';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { code } = useParams(); // /c/CODE/forgot-password: the college portal's own link
  const { state } = useLocation();
  const back = (extra = {}) => navigate(code ? `/c/${code}` : '/login', { replace: true, state: extra });
  return (
    <Box sx={{ minHeight: '100dvh', position: 'relative', overflow: 'hidden', display: 'grid', placeItems: 'center', px: { xs: 1.5, sm: 3 }, py: 4,
      background: 'radial-gradient(ellipse at 15% 10%, rgba(129,140,248,.5), transparent 55%), linear-gradient(160deg, #4338CA 0%, #312E81 50%, #13113A 100%)' }}>
      <Box aria-hidden sx={{ position: 'absolute', inset: 0 }}><ParticlesBg /></Box>
      <Paper component={motion.div} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease }}
        sx={{ position: 'relative', width: '100%', maxWidth: 440, borderRadius: { xs: 3.5, sm: 4 }, px: { xs: 2.5, sm: 4 }, py: { xs: 3, sm: 4 }, border: '1px solid', borderColor: 'divider', boxShadow: '0 2px 6px rgba(30,27,75,.08), 0 28px 70px rgba(19,17,58,.35)' }}>
        <Box component="img" src="/images/agnes-logo.png" alt="Agnes CRT and LMS" sx={{ display: 'block', mx: 'auto', mb: 1.5, width: 56, height: 56, objectFit: 'contain' }} />
        <PasswordRecovery loginId={state?.id || ''} collegeCode={code || state?.college || ''} onClose={() => back()} onDone={(id) => back({ loginId: id, passwordChanged: true })} />
      </Paper>
    </Box>
  );
}
