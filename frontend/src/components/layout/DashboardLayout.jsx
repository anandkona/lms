import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Box, Button, Toolbar, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { motion } from 'framer-motion';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { PageTransition } from '../../ui/motion';
import { fullPath } from '../../portals/portals';
import { useAuth } from '../../auth/AuthContext';
import { db } from '../../demo/db';

const KEY = 'agnes-sidebar-collapsed';

/* Back button + breadcrumb shown on every page except the portal's home. */
function BackBar({ portal }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const items = portal?.items || [];
  const home = items[0] ? fullPath(portal, items[0]) : '/';
  if (pathname === home || pathname === '/' || pathname === `${home}/`) return null;

  // Longest menu path that matches the current page
  const match = items.map((it) => ({ it, p: fullPath(portal, it) })).filter(({ p }) => p !== home && (pathname === p || pathname.startsWith(p + '/')))
    .sort((a, b) => b.p.length - a.p.length)[0];
  const crumbs = [{ label: items[0]?.label || 'Home', path: home }];
  if (match) crumbs.push({ label: match.it.label, path: match.p });
  if (match && pathname !== match.p) crumbs.push({ label: 'Details', path: pathname });

  const back = () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate(crumbs.length > 2 ? crumbs[1].path : home);
  };

  return (
    <Box component={motion.div} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
      sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1.5, flexWrap: 'wrap' }}>
      <Button size="small" startIcon={<ArrowBackIcon sx={{ transition: 'transform .2s' }} />} onClick={back} aria-label="Go back"
        sx={{ borderRadius: 99, px: 1.5, py: 0.4, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', color: 'text.primary', fontWeight: 500,
          '&:hover': { bgcolor: 'background.paper', borderColor: 'primary.main', color: 'primary.main', '& svg': { transform: 'translateX(-3px)' } } }}>
        Back
      </Button>
      <Box component="nav" aria-label="Breadcrumb" sx={{ display: 'flex', alignItems: 'center', gap: 0.25, minWidth: 0, flexWrap: 'wrap' }}>
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <React.Fragment key={c.path + i}>
              {i > 0 && <ChevronRightIcon sx={{ fontSize: 16, color: 'text.disabled' }} />}
              <Typography component={last ? 'span' : 'button'} onClick={last ? undefined : () => navigate(c.path)}
                sx={{ all: last ? undefined : 'unset', display: 'inline-flex', alignItems: 'center', gap: 0.4, fontSize: 13, cursor: last ? 'default' : 'pointer',
                  color: last ? 'text.primary' : 'text.secondary', fontWeight: last ? 500 : 400, '&:hover': last ? {} : { color: 'primary.main' } }}>
                {i === 0 && <HomeOutlinedIcon sx={{ fontSize: 16 }} />}{c.label}
              </Typography>
            </React.Fragment>
          );
        })}
      </Box>
    </Box>
  );
}

export default function DashboardLayout({ children, onLogout, portal }) {
  const { user } = useAuth();
  const college = user?.college_id != null ? (db().colleges || []).find((c) => c.id === user.college_id) : null;
  const platform = (db().platform_settings || []).find((x) => x.key === 'branding.logo_text')?.value || 'Agnes CRT & LMS';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');
  // Remembered across pages and visits
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(KEY) === '1');
  const toggle = () => setCollapsed((c) => { localStorage.setItem(KEY, c ? '0' : '1'); return !c; });
  const location = useLocation();

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default', overflowX: 'hidden' }}>
      {/* Thin progress bar that sweeps across the top on every page change */}
      <Box key={location.pathname} className="route-progress" aria-hidden />
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} onLogout={onLogout} portal={portal} collapsed={collapsed} />
      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Topbar onMenuClick={() => setMobileOpen(true)} onToggleSidebar={toggle} collapsed={collapsed} search={search} onSearchChange={setSearch} portal={portal} onLogout={onLogout} />
        <Toolbar sx={{ minHeight: { xs: 56, sm: 64 } }} />
        <Box component="main" sx={{ px: { xs: 1.5, sm: 2, md: 2.5 }, py: { xs: 1.5, md: 2 }, flexGrow: 1, width: '100%', maxWidth: 1680, mx: 'auto' }}>
          {/* Keyed by route so every page animates in */}
          <PageTransition key={location.pathname}>{children}</PageTransition>
        </Box>
        {/* Footer: the college on the left, the AGNES platform credit on the right */}
        <Box component="footer" sx={{ width: '100%', maxWidth: 1680, mx: 'auto', px: { xs: 1.5, sm: 2, md: 2.5 }, py: 1.5, mt: 1, borderTop: '1px solid', borderColor: 'divider',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap', color: 'text.secondary', fontSize: 12.5 }}>
          <Typography variant="caption" color="text.secondary">© {new Date().getFullYear()} {college?.name || 'Agnes IT Solutions'}</Typography>
          <Typography variant="caption" color="text.secondary">{platform} · Powered by <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>Agnes IT Solutions</Box></Typography>
        </Box>
      </Box>
    </Box>
  );
}
