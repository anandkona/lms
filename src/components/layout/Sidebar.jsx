import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Box, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Typography
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import QuizIcon from '@mui/icons-material/Quiz';
import AssignmentIcon from '@mui/icons-material/Assignment';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import InsightsIcon from '@mui/icons-material/Insights';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import TrackChangesIcon from '@mui/icons-material/TrackChanges';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import SettingsIcon from '@mui/icons-material/Settings';
import LogoutIcon from '@mui/icons-material/Logout';
import { COLORS } from '../../theme/theme';
import { useAdminControl } from '../../context/AdminControlContext';

export const SIDEBAR_WIDTH = 250;

const navItems = [
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: <DashboardIcon fontSize="small" /> },
  { key: 'courses', label: 'Courses', path: '/courses', icon: <MenuBookIcon fontSize="small" /> },
  { key: 'exams', label: 'Exams', path: '/exams', icon: <QuizIcon fontSize="small" /> },
  { key: 'assignments', label: 'Assignments', path: '/assignments', icon: <AssignmentIcon fontSize="small" /> },
  { key: 'attendance', label: 'Attendance', path: '/attendance', icon: <EventAvailableIcon fontSize="small" /> },
  { key: 'results', label: 'Results', path: '/results', icon: <EmojiEventsIcon fontSize="small" /> },
  { key: 'analytics', label: 'Performance Analytics', path: '/analytics', icon: <InsightsIcon fontSize="small" /> },
  { key: 'messages', label: 'Messages', path: '/messages', icon: <MailOutlineIcon fontSize="small" />, badge: 3 },
  { key: 'certificates', label: 'Certificates', path: '/certificates', icon: <WorkspacePremiumIcon fontSize="small" /> },
  { key: 'readiness', label: 'Placement Readiness', path: '/readiness', icon: <TrackChangesIcon fontSize="small" /> },
  { key: 'crt', label: 'CRT Training', path: '/crt', icon: <SchoolOutlinedIcon fontSize="small" /> },
  { key: 'verify', label: 'Certificate Verification', path: '/verify', icon: <VerifiedUserIcon fontSize="small" /> },
  { key: 'settings', label: 'Settings', path: '/settings', icon: <SettingsIcon fontSize="small" /> },
];

export default function Sidebar({ mobileOpen, onClose, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { enabledModules } = useAdminControl();
  const visibleNavItems = navItems.filter((item) => item.key === 'admin-control' || enabledModules[item.key] !== false);

  const content = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        p: 2,
        bgcolor: COLORS.navy,
        color: '#fff',
        overflowY: 'auto',
      }}
    >
      <Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', py: 1, mb: 1.5 }}>
          <Box
            component="img"
            src="/images/university-logo.jpg"
            alt="University LMS"
            sx={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(255,255,255,0.35)', mb: 0.8 }}
          />
          <Typography variant="subtitle1" fontWeight={800} lineHeight={1.2}>University LMS</Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.68)' }}>Learn • Practice • Excel</Typography>
        </Box>

        <List dense sx={{ display: 'flex', flexDirection: 'column', gap: 0.15, py: 0 }}>
          {visibleNavItems.map((item) => {
            const active = location.pathname === item.path || (item.path === '/dashboard' && location.pathname === '/');
            return (
              <ListItemButton
                key={item.path}
                onClick={() => { navigate(item.path); onClose?.(); }}
                sx={{
                  borderRadius: 2,
                  py: 0.5,
                  bgcolor: active ? COLORS.primary : 'transparent',
                  color: active ? '#fff' : 'rgba(255,255,255,0.82)',
                  '&:hover': { bgcolor: active ? COLORS.primary : 'rgba(255,255,255,0.08)' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 34, color: active ? '#fff' : 'rgba(255,255,255,0.75)' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 13.5, fontWeight: active ? 600 : 500, noWrap: true }} />
                {item.badge && (
                  <Box sx={{ px: 0.9, py: 0.1, borderRadius: 99, bgcolor: '#ef4444', color: '#fff', fontSize: 11, fontWeight: 700 }}>
                    {item.badge}
                  </Box>
                )}
              </ListItemButton>
            );
          })}

          <ListItemButton onClick={onLogout} sx={{ borderRadius: 2, py: 0.5, color: 'rgba(255,255,255,0.85)', '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' } }}>
            <ListItemIcon sx={{ minWidth: 34, color: 'rgba(255,255,255,0.75)' }}>
              <LogoutIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Logout" primaryTypographyProps={{ fontSize: 13.5 }} />
          </ListItemButton>
        </List>
      </Box>

      <Box sx={{ p: 1.2, mt: 1, borderRadius: 2, bgcolor: COLORS.navyDark, border: '1px solid rgba(255,255,255,0.1)', textAlign: 'center' }}>
        <Typography variant="caption" display="block" sx={{ color: 'rgba(255,255,255,0.65)' }}>Academic Year</Typography>
        <Typography variant="body2" fontWeight={700}>2026 – 2027</Typography>
      </Box>
    </Box>
  );

  return (
    <Box component="nav" sx={{ width: { md: SIDEBAR_WIDTH }, flexShrink: { md: 0 } }}>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onClose}
        ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: SIDEBAR_WIDTH, border: 'none' } }}
      >
        {content}
      </Drawer>
      <Drawer
        variant="permanent"
        open
        sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': { width: SIDEBAR_WIDTH, border: 'none' } }}
      >
        {content}
      </Drawer>
    </Box>
  );
}
