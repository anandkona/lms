import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, Checkbox, Divider, FormControlLabel, IconButton, InputAdornment,
  Link, Paper, TextField, Typography
} from '@mui/material';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import LoginIcon from '@mui/icons-material/Login';
import SchoolIcon from '@mui/icons-material/School';
import BarChartIcon from '@mui/icons-material/BarChart';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import GroupsIcon from '@mui/icons-material/Groups';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import CoPresentIcon from '@mui/icons-material/CoPresent';
import HeadsetMicIcon from '@mui/icons-material/HeadsetMic';
import Swal from 'sweetalert2';
import { useAdminControl } from '../context/AdminControlContext';

const features = [
  { label: 'Online Assessments', icon: <SchoolIcon /> },
  { label: 'Performance Analytics', icon: <BarChartIcon /> },
  { label: 'Digital Certificates', icon: <WorkspacePremiumIcon /> },
  { label: 'Placement Readiness', icon: <GroupsIcon /> },
];

const quickRoles = [
  { label: 'Super\nAdmin', role: 'Super Admin', bg: '#FFF7ED', color: '#EA580C', icon: <AdminPanelSettingsIcon sx={{ fontSize: 28 }} /> },
  { label: 'College\nAdmin', role: 'Admin', bg: '#EFF6FF', color: '#2563EB', icon: <AccountBalanceIcon sx={{ fontSize: 28 }} /> },
  { label: 'HOD /\nCoordinator', role: 'Admin', bg: '#EEF2FF', color: '#4F46E5', icon: <SupervisorAccountIcon sx={{ fontSize: 28 }} /> },
  { label: 'Faculty', role: 'Faculty', bg: '#ECFDF5', color: '#059669', icon: <CoPresentIcon sx={{ fontSize: 28 }} /> },
  { label: 'Student', role: 'Student', bg: '#F5F3FF', color: '#7C3AED', icon: <SchoolIcon sx={{ fontSize: 28 }} /> },
];

export default function Login() {
  const navigate = useNavigate();
  const { setRole } = useAdminControl();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [selectedRole, setSelectedRole] = useState('Student');

  const handleLogin = (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      Swal.fire({ icon: 'warning', title: 'Missing Credentials', text: 'Please enter your Email/Username and Password.' });
      return;
    }
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: 'Welcome back!',
      showConfirmButton: false,
      timer: 1400,
    });
    navigate('/dashboard');
  };

  const handleQuickRole = (item) => {
    setSelectedRole(item.label);
    setRole(item.role);
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: `Signed in as ${item.label.replace('\n', ' ')}`,
      showConfirmButton: false,
      timer: 1400,
    });
    navigate('/dashboard');
  };

  return (
    <Box
      sx={{
        width: '100vw',
        minHeight: '100vh',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        position: 'relative',
        bgcolor: '#F0F6FF',
        backgroundImage: 'url(/images/login-bg.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Left Branding Panel (52%) */}
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          width: '52%',
          minHeight: '100vh',
          position: 'relative',
          color: '#fff',
          flexDirection: 'column',
          justifyContent: 'space-between',
          pl: '48px',
          pt: '32px',
          pr: 6,
          pb: '24px',
          overflow: 'hidden',
          zIndex: 2,
        }}
      >
        {/* Curved Two-Tone Blue Wave Background */}
        <Box
          component="svg"
          viewBox="0 0 600 900"
          preserveAspectRatio="none"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            zIndex: 0,
            pointerEvents: 'none',
          }}
        >
          <defs>
            <linearGradient id="navyWave" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#062B7A" />
              <stop offset="60%" stopColor="#0757C9" />
              <stop offset="100%" stopColor="#0B63D6" />
            </linearGradient>
          </defs>
          <path d="M0,0 L510,0 C390,240 330,470 460,900 L0,900 Z" fill="#1683F5" opacity="0.9" />
          <path d="M0,0 L455,0 C335,250 280,480 405,900 L0,900 Z" fill="url(#navyWave)" />
        </Box>
        <Box sx={{ position: 'relative', zIndex: 2 }}>
          {/* Logo & Brand */}
          <Box display="flex" alignItems="center" gap={1.8}>
            <Box
              component="img"
              src="/images/university-logo.jpg"
              alt="Agnes LMS"
              sx={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                objectFit: 'cover',
                border: '2px solid rgba(255,255,255,0.45)',
                flexShrink: 0,
              }}
            />
            <Box>
              <Typography sx={{ fontSize: '22px', fontWeight: 800, lineHeight: 1.15, color: '#fff' }}>
                Agnes CRT Training &amp;<br />LMS Platform
              </Typography>
              <Typography sx={{ fontSize: '14px', fontWeight: 600, fontStyle: 'italic', color: 'rgba(255,255,255,0.85)', mt: 0.4 }}>
                Learn • Practice • Grow
              </Typography>
            </Box>
          </Box>

          {/* Cyan Divider */}
          <Box sx={{ width: '90px', height: '2.5px', bgcolor: '#20BFFF', mt: '24px', borderRadius: 2 }} />

          {/* Main Marketing Heading */}
          <Typography sx={{ fontSize: '30px', fontWeight: 700, lineHeight: 1.18, color: '#fff', mt: 2 }}>
            Empowering Education<br />
            with{' '}
            <Box
              component="span"
              sx={{
                background: 'linear-gradient(90deg, #67E8F9, #38BDF8)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Smart Learning
            </Box>
          </Typography>

          <Typography sx={{ fontSize: '15px', lineHeight: 1.45, color: 'rgba(255,255,255,0.9)', maxWidth: '380px', mt: 1.2, mb: 3 }}>
            A modern LMS platform for colleges,<br />
            trainers and students.
          </Typography>

          {/* Feature List */}
          <Box display="flex" flexDirection="column" gap="12px">
            {features.map((f) => (
              <Box key={f.label} display="flex" alignItems="center" gap="14px">
                <Box
                  sx={{
                    width: 38,
                    height: 38,
                    borderRadius: '50%',
                    bgcolor: '#fff',
                    color: '#0757C9',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                  }}
                >
                  {f.icon}
                </Box>
                <Typography sx={{ fontSize: '15px', fontWeight: 600, color: '#fff' }}>{f.label}</Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* Bottom Script Text */}
        <Box sx={{ position: 'relative', zIndex: 2, mt: 2, transform: 'rotate(-4deg)', transformOrigin: 'left center' }}>
          <Typography sx={{ fontSize: '24px', fontStyle: 'italic', fontFamily: 'Georgia, serif', color: '#fff', fontWeight: 500 }}>
            Build a Better Future...
          </Typography>
          <Box sx={{ width: 185, height: 2.5, bgcolor: '#FACC15', borderRadius: '50%', mt: 0.4, opacity: 0.9 }} />
        </Box>
      </Box>

      {/* Right Side — Login Card (48%) */}
      <Box
        sx={{
          width: { xs: '100%', md: '48%' },
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: 3,
          zIndex: 2,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            width: 'min(470px, calc(100% - 32px))',
            borderRadius: '22px',
            bgcolor: '#FFFFFF',
            boxShadow: '0 12px 40px rgba(0, 60, 150, 0.12)',
            pt: '20px',
            px: { xs: 2.5, sm: '28px' },
            pb: '18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <Box>
            {/* Header */}
            <Box display="flex" alignItems="center" justifyContent="center" gap={2}>
              <Box sx={{ flexGrow: 1, height: '1.5px', bgcolor: '#BFDBFE', maxWidth: 120 }} />
              <SchoolIcon sx={{ width: 46, height: 42, color: '#0868E8' }} />
              <Box sx={{ flexGrow: 1, height: '1.5px', bgcolor: '#BFDBFE', maxWidth: 120 }} />
            </Box>

            <Typography sx={{ fontSize: '28px', fontWeight: 700, color: '#102A72', textAlign: 'center', mt: '4px' }}>
              Welcome Back!
            </Typography>
            <Typography sx={{ fontSize: '14px', color: '#36558A', textAlign: 'center', mt: '2px' }}>
              Sign in to continue to your LMS account
            </Typography>

            {/* Form */}
            <Box component="form" onSubmit={handleLogin} sx={{ mt: '18px' }}>
              <TextField
                fullWidth
                placeholder="Email ID or Username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start" sx={{ pl: '10px', mr: 1.5 }}>
                      <PersonOutlineIcon sx={{ fontSize: 25, color: '#0868E8' }} />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    height: '44px',
                    borderRadius: '10px',
                    bgcolor: '#fff',
                    fontSize: '14px',
                    '& fieldset': { border: '1.5px solid #D7E4FA' },
                    '&:hover fieldset': { borderColor: '#0868E8' },
                  },
                }}
              />

              <TextField
                fullWidth
                type={showPass ? 'text' : 'password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start" sx={{ pl: '10px', mr: 1.5 }}>
                      <LockOutlinedIcon sx={{ fontSize: 25, color: '#0868E8' }} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end" sx={{ pr: '8px' }}>
                      <IconButton onClick={() => setShowPass((s) => !s)}>
                        {showPass ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={{
                  mt: '12px',
                  '& .MuiOutlinedInput-root': {
                    height: '44px',
                    borderRadius: '10px',
                    bgcolor: '#fff',
                    fontSize: '14px',
                    '& fieldset': { border: '1.5px solid #D7E4FA' },
                    '&:hover fieldset': { borderColor: '#0868E8' },
                  },
                }}
              />

              <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mt: '18px' }}>
                <FormControlLabel
                  control={<Checkbox checked={remember} onChange={(e) => setRemember(e.target.checked)} sx={{ color: '#0868E8' }} />}
                  label={<Typography sx={{ fontSize: '17px', color: '#1E293B' }}>Remember Me</Typography>}
                />
                <Link
                  component="button"
                  type="button"
                  underline="hover"
                  sx={{ fontSize: '17px', color: '#0069F5', fontWeight: 500 }}
                  onClick={() => Swal.fire({ icon: 'info', title: 'Reset Password', text: 'Password reset link will be sent to your registered email.' })}
                >
                  Forgot Password?
                </Link>
              </Box>

              <Button
                type="submit"
                fullWidth
                startIcon={<LoginIcon sx={{ fontSize: 20 }} />}
                sx={{
                  mt: '14px',
                  height: '46px',
                  borderRadius: '10px',
                  background: 'linear-gradient(90deg, #0868E8, #0878F9)',
                  color: '#fff',
                  fontSize: '16px',
                  fontWeight: 700,
                  textTransform: 'none',
                  boxShadow: '0 8px 20px rgba(8, 104, 232, 0.28)',
                  '&:hover': {
                    background: 'linear-gradient(90deg, #0657C7, #0769DF)',
                    boxShadow: '0 10px 24px rgba(8, 104, 232, 0.36)',
                  },
                }}
              >
                Login
              </Button>
            </Box>

            <Divider sx={{ my: '14px' }}>
              <Typography sx={{ fontSize: '13px', color: '#7185A7' }}>or</Typography>
            </Divider>

            <Typography sx={{ fontSize: '16px', fontWeight: 700, color: '#102A72', textAlign: 'center', mb: 1.2 }}>
              Login As
            </Typography>

            <Box display="grid" gridTemplateColumns="repeat(5, 1fr)" gap={1}>
              {quickRoles.map((item) => {
                const isSelected = selectedRole === item.label;
                return (
                  <Paper
                    key={item.label}
                    elevation={0}
                    onClick={() => handleQuickRole(item)}
                    sx={{
                      height: '76px',
                      borderRadius: '10px',
                      bgcolor: item.bg,
                      border: isSelected ? `2px solid ${item.color}` : '1px solid #E2E8F0',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 0.4,
                      cursor: 'pointer',
                      textAlign: 'center',
                      px: 0.5,
                      transition: 'transform 0.15s',
                      '&:hover': { transform: 'translateY(-2px)', borderColor: item.color },
                    }}
                  >
                    <Box sx={{ color: item.color }}>{item.icon}</Box>
                    <Typography sx={{ fontSize: '11px', fontWeight: 600, lineHeight: 1.15, color: '#1E293B', whiteSpace: 'pre-line' }}>
                      {item.label}
                    </Typography>
                  </Paper>
                );
              })}
            </Box>
          </Box>

          {/* Support Footer */}
          <Box
            sx={{
              height: '50px',
              borderRadius: '12px',
              bgcolor: '#EEF5FF',
              mt: '22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
            }}
          >
            <HeadsetMicIcon sx={{ color: '#0868E8', fontSize: 20 }} />
            <Typography sx={{ fontSize: '16px', color: '#163B87' }}>
              Need Help?{' '}
              <Link
                component="button"
                type="button"
                underline="hover"
                sx={{ fontSize: '16px', fontWeight: 700, color: '#0868E8' }}
                onClick={() => Swal.fire({ icon: 'info', title: 'Support', text: 'Contact support@agneslms.edu for assistance.' })}
              >
                Contact Support
              </Link>
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}
