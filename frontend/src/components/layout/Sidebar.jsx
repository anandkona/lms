import React, { memo, startTransition, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Avatar, Box, Collapse, Drawer, Tooltip, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import SchoolIcon from '@mui/icons-material/School';
import { fullPath } from '../../portals/portals';
import { ROLE_LABELS, useAuth } from '../../auth/AuthContext';
import { COLORS } from '../../theme/theme';

import { db } from '../../demo/db';

/* Only the menu icons are multicolour; everything else uses the theme colours. */
/* Platform branding set by the Super Admin (Platform Settings → Branding) */
/* College monogram when no logo is set: first letters of the main words (Agnes Institute of Technology → AIT) */
const monogram = (name = '') => name.split(/\s+/).filter((w) => w && !/^(of|and|&|the|for)$/i.test(w)).map((w) => w[0].toUpperCase()).join('').slice(0, 3);
const brand = (key, fallback) => (db().platform_settings || []).find((s) => s.key === key)?.value || fallback;
export const ICON_COLORS = ['#60A5FA', '#A78BFA', '#34D399', '#FBBF24', '#F472B6', '#22D3EE', '#FB923C', '#818CF8', '#4ADE80', '#F87171', '#2DD4BF', '#E879F9'];

export const SIDEBAR_WIDTH = 264;
export const SIDEBAR_MINI = 76;

/* Simple list menu in the app's own colours; collapses to icons from the top bar button. */
/* Active item: icon and text turn light violet (theme primary, lightened to read on navy) on a plain violet rectangle
   whose left and right ends fade slightly. No underline, glow or animation. */
const ACTIVE = '#C9B8FF';
const ACTIVE_BG = 'linear-gradient(90deg, rgba(108,71,255,.10) 0%, rgba(108,71,255,.26) 18%, rgba(108,71,255,.26) 82%, rgba(108,71,255,.10) 100%)';

function NavItem({ item, active, mini, drawer, onClick }) {
  const btn = (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      aria-label={item.label}
      aria-current={active ? 'page' : undefined}
      sx={{
        all: 'unset', boxSizing: 'border-box', cursor: 'pointer', position: 'relative', width: '100%',
        display: 'flex', alignItems: 'center', gap: 1.5, px: mini ? 0 : 1.5, py: 0.85, minHeight: 42, justifyContent: mini ? 'center' : 'flex-start',
        borderRadius: 0, color: active ? ACTIVE : 'rgba(255,255,255,.75)', transition: 'color .15s, background-color .15s',
        /* Active row: plain rectangle with dimmer ends. Hover: the row lightens and the label slides a little right */
        background: active ? ACTIVE_BG : 'transparent',
        '&:hover': { bgcolor: active ? undefined : 'rgba(255,255,255,.06)', color: active ? ACTIVE : '#fff' },
        '& .nav-label': { transition: 'transform .2s ease' },
        '&:hover .nav-label': { transform: 'translateX(3px)' },
        '&:hover .nav-icon': { transform: 'scale(1.12)' },
        '&:focus-visible': { outline: '2px solid #C4B5FD', outlineOffset: 2 },
      }}
    >
      <Box className="nav-icon" sx={{ position: 'relative', display: 'grid', placeItems: 'center', color: active ? ACTIVE : item.color, transition: 'transform .2s, color .15s', '& svg': { fontSize: 21 } }}>{item.icon}</Box>
      {!mini && (
        <Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex' }}>
          <Typography component="span" noWrap className="nav-label" sx={{ position: 'relative', fontSize: 14.5, fontWeight: active ? 500 : 400, maxWidth: '100%' }}>{item.label}</Typography>
        </Box>
      )}
      {!mini && item.badge ? <Box sx={{ position: 'relative', px: 0.8, borderRadius: 99, bgcolor: '#EF4444', color: '#fff', fontSize: 11, fontWeight: 600, lineHeight: '18px' }}>{item.badge}</Box> : null}
    </Box>
  );
  return mini ? <Tooltip title={item.label} placement="right" arrow>{btn}</Tooltip> : btn;
}

function Sidebar({ mobileOpen, onClose, onLogout, portal, collapsed }) {
  const navigate = useNavigate();
  const location = useLocation();
  // highlight the clicked item immediately; the page itself renders as a background transition
  const [pending, setPending] = useState(null);
  const [openGroups, setOpenGroups] = useState({});
  useEffect(() => { setPending(null); }, [location.pathname]);
  const { user, role } = useAuth();
  const items = (portal?.items || []).filter((it) => !it.hidden).map((it, i) => ({ label: it.label, group: it.group, path: fullPath(portal, it), icon: it.icon, badge: it.badge, color: ICON_COLORS[i % ICON_COLORS.length] }));
  const home = items[0]?.path;
  const cur = pending || location.pathname;
  /* College branding: the signed-in user's college (Super Admin has none and shows the AGNES platform brand) */
  const college = user?.college_id != null ? (db().colleges || []).find((c) => c.id === user.college_id) : null;
  const platform = brand('branding.logo_text', 'Agnes CRT & LMS');
  // Browser tab title: page · college · platform
  const activeItem = items.find((it) => location.pathname === it.path || (it.path !== home && location.pathname.startsWith(`${it.path}/`)));
  useEffect(() => { document.title = [activeItem?.label, college?.name, platform].filter(Boolean).join(' · '); }, [activeItem?.label, college?.name, platform]);
  const isActive = (p) => cur === p || (p !== home && cur.startsWith(p + '/')) || (p === '/dashboard' && cur === '/');

  const content = (drawer, mini) => (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', color: '#fff', bgcolor: COLORS.navy }}>
      {/* Brand */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: mini ? 0 : 2, minHeight: 64, justifyContent: mini ? 'center' : 'flex-start', borderBottom: '1px solid rgba(255,255,255,.08)' }}>
        {college?.logo_url
          ? <Box component="img" src={college.logo_url} alt={`${college.name} logo`} sx={{ width: 38, height: 38, borderRadius: 2, flexShrink: 0, objectFit: 'contain', bgcolor: '#fff', p: 0.4 }} />
          : <Box title={college?.name || platform} sx={{ width: 38, height: 38, borderRadius: 2, flexShrink: 0, display: 'grid', placeItems: 'center', bgcolor: COLORS.primary, fontSize: 13, fontWeight: 700, letterSpacing: '.02em', '& svg': { fontSize: 20 } }}>{college ? monogram(college.name) : <SchoolIcon />}</Box>}
        {!mini && (
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap title={college?.name || platform} sx={{ fontSize: 15, fontWeight: 600, lineHeight: 1.25 }}>{college?.name || platform}</Typography>
            <Typography noWrap sx={{ fontSize: 12, color: 'rgba(255,255,255,.6)' }}>{portal?.subtitle || brand('branding.tagline', 'Learn • Practice • Excel')}</Typography>
          </Box>
        )}
      </Box>

      {/* Menu */}
      <Box className="side-scroll" sx={{ flexGrow: 1, overflowY: 'auto', overflowX: 'hidden', px: mini ? 1 : 1.25, py: 0.75, display: 'flex', flexDirection: 'column', gap: 0.2 }}>
        {(() => {
          const go = (item) => { if (item.path === location.pathname) { onClose?.(); return; } setPending(item.path); onClose?.(); startTransition(() => navigate(item.path)); };
          const nodes = [];
          for (let idx = 0; idx < items.length; idx++) {
            const item = items[idx];
            if (!item.group || mini) {
              nodes.push(<NavItem key={item.path} item={item} active={isActive(item.path)} mini={mini} drawer={drawer} onClick={() => go(item)} />);
              continue;
            }
            const g = item.group;
            const groupItems = [item];
            while (idx + 1 < items.length && items[idx + 1].group === g) groupItems.push(items[++idx]);
            const hasActive = groupItems.some((it) => isActive(it.path));
            const open = openGroups[g] ?? hasActive;
            nodes.push(
              <Box key={`grp-${g}`} sx={{ mt: 0.25 }}>
                <Box onClick={() => setOpenGroups((s) => ({ ...s, [g]: !open }))}
                  sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1.25, py: 0.8, borderRadius: 1.5, cursor: 'pointer', color: hasActive ? '#fff' : 'rgba(255,255,255,.55)', '&:hover': { bgcolor: 'rgba(255,255,255,.06)', color: '#fff' } }}>
                  <Typography sx={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.6 }}>{g}</Typography>
                  {open ? <ExpandMoreIcon sx={{ fontSize: 16 }} /> : <ChevronRightIcon sx={{ fontSize: 16 }} />}
                </Box>
                <Collapse in={open} timeout="auto">
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.2, pl: 0.75, mt: 0.2 }}>
                    {groupItems.map((it) => <NavItem key={it.path} item={it} active={isActive(it.path)} mini={mini} drawer={drawer} onClick={() => go(it)} />)}
                  </Box>
                </Collapse>
              </Box>
            );
          }
          return nodes;
        })()}
      </Box>

      {/* Signed-in user (log out is in the top bar's account menu) */}
      <Box sx={{ p: 1.5, borderTop: '1px solid rgba(255,255,255,.08)', display: 'flex', alignItems: 'center', gap: 1.25, justifyContent: mini ? 'center' : 'flex-start', flexDirection: mini ? 'column' : 'row' }}>
        <Avatar sx={{ width: 32, height: 32, fontSize: 13, fontWeight: 600, bgcolor: COLORS.primary }}>{(user?.full_name || 'U').replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/, '')[0]}</Avatar>
        {!mini && (
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography noWrap sx={{ fontSize: 13, fontWeight: 500, lineHeight: 1.2 }}>{user?.full_name}</Typography>
            <Typography noWrap sx={{ fontSize: 11.5, color: 'rgba(255,255,255,.6)' }}>{role === 'student' && user?.roll_number ? `Roll No. ${user.roll_number}` : ROLE_LABELS[role]}</Typography>
          </Box>
        )}
      </Box>
    </Box>
  );

  const width = collapsed ? SIDEBAR_MINI : SIDEBAR_WIDTH;
  return (
    <Box component="nav" aria-label="Main menu" sx={{ width: { md: width }, flexShrink: { md: 0 }, transition: 'width .25s ease' }}>
      <Drawer variant="temporary" open={mobileOpen} onClose={onClose} ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: SIDEBAR_WIDTH, border: 'none' } }}>
        {content('mobile', false)}
      </Drawer>
      <Drawer variant="permanent" open
        sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': { width, border: 'none', overflowX: 'hidden', transition: 'width .25s ease' } }}>
        {content('desktop', collapsed)}
      </Drawer>
    </Box>
  );
}

export default memo(Sidebar);
