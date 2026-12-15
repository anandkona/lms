import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Avatar, Badge, Box, Button, ClickAwayListener, Divider, Grow, IconButton, InputAdornment, MenuItem, Paper, Popper, Select, TextField, Toolbar, Tooltip, Typography
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import MenuOpenIcon from '@mui/icons-material/MenuOpen';
import SearchIcon from '@mui/icons-material/Search';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import AlarmOutlinedIcon from '@mui/icons-material/AlarmOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import TuneIcon from '@mui/icons-material/Tune';
import CloseIcon from '@mui/icons-material/Close';
import { AnimatePresence, motion } from 'framer-motion';
import { SIDEBAR_MINI, SIDEBAR_WIDTH } from './Sidebar';
import { ROLE_LABELS, useAuth } from '../../auth/AuthContext';
import { fullPath } from '../../portals/portals';
import { markAllRead, markRead, myNotifications } from '../../demo/lms';
import useStore from '../../ui/useStore';
import { currentSemester, rows, semesterChoice, semesterList, setSemester, viewSemester } from '../../demo/db';

const NOTE_ICON = { announcement: [<CampaignOutlinedIcon key="a" />, '#6C47FF'], reminder: [<AlarmOutlinedIcon key="r" />, '#F59E0B'], system: [<InfoOutlinedIcon key="s" />, '#8B5CF6'] };

/* Animated dropdown card used by every top-bar menu. */
function DropCard({ open, anchor, onClose, width = 340, children, placement = 'bottom-end' }) {
  return (
    <Popper open={open} anchorEl={anchor} placement={placement} transition sx={{ zIndex: 1300 }} modifiers={[{ name: 'offset', options: { offset: [0, 10] } }]}>
      {({ TransitionProps }) => (
        <Grow {...TransitionProps} style={{ transformOrigin: placement.endsWith('start') ? 'top left' : 'top right' }} timeout={220}>
          <Paper sx={{ width: { xs: 'calc(100vw - 24px)', sm: width }, maxWidth: width, borderRadius: 1.5, overflow: 'hidden', boxShadow: '0 24px 60px rgba(30,21,56,.18)', border: '1px solid #E5EAF2' }}>
            <ClickAwayListener onClickAway={onClose}><Box>{children}</Box></ClickAwayListener>
          </Paper>
        </Grow>
      )}
    </Popper>
  );
}

function ago(ts) {
  const m = Math.round((Date.now() - new Date(String(ts).replace(' ', 'T')).getTime()) / 60000);
  if (!Number.isFinite(m)) return '';
  if (m < 1) return 'just now'; if (m < 60) return `${m} min ago`; if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return `${Math.round(m / 1440)} d ago`;
}

export default function Topbar({ onMenuClick, onToggleSidebar, collapsed, search, onSearchChange, portal, onLogout }) {
  useStore();
  const navigate = useNavigate();
  const { user, role, demo } = useAuth();
  const base = portal?.base ?? '';
  const name = (user?.full_name || 'User').replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/, '');
  const [menu, setMenu] = useState(null); // 'profile' | 'notes'
  const profileRef = useRef(null);
  const notesRef = useRef(null);
  const searchBox = useRef(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const notes = myNotifications();
  const unread = notes.filter((n) => !n.read_by.includes(user.id)).length;

  /* Top-bar search: pages of this portal plus the records this role works with, with a filter
     (All / Pages / Students / Faculty / Courses / Exams / Assignments / Colleges, depending on the role) */
  const [filter, setFilter] = useState('all');
  const itemFor = (key) => (portal?.items || []).find((it) => it.path === key && !it.hidden);
  const link = (key, id) => { const it = itemFor(key); if (!it) return null; return id != null && (it.children || []).some((c) => c.endsWith('/:id')) ? `${fullPath(portal, it)}/${id}` : fullPath(portal, it); };
  const GROUPS = useMemo(() => {
    const g = [{ key: 'pages', label: 'Pages', color: '#6C47FF', items: () => (portal?.items || []).filter((it) => !it.hidden).map((it) => ({ label: it.label, sub: 'Page', path: fullPath(portal, it), icon: it.icon })) }];
    const add = (key, label, color, pageKey, make) => { const it = itemFor(pageKey); if (it) g.push({ key, label, color, icon: it.icon, items: make }); };
    add('colleges', 'Colleges', '#0EA5E9', 'colleges', () => rows('colleges').map((c) => ({ label: c.name, sub: `${c.code} · ${c.location || ''} · ${c.status}`, path: link('colleges') })));
    add('students', 'Students', '#22B573', 'students', () => rows('users').filter((u) => u.user_type === 'student').map((u) => ({ label: u.full_name, sub: [u.roll_number, u.department, u.email].filter(Boolean).join(' · '), path: link('students') })));
    add('faculty', 'Faculty', '#F97316', 'faculty', () => rows('users').filter((u) => ['faculty', 'hod'].includes(u.user_type)).map((u) => ({ label: u.full_name, sub: [u.employee_id, u.department, u.email].filter(Boolean).join(' · '), path: link('faculty') })));
    add('courses', 'Courses', '#A855F7', 'courses', () => rows('courses').map((c) => ({ label: c.title, sub: [c.code, c.track, c.status].filter(Boolean).join(' · '), path: link('courses', c.id) })));
    const examKey = itemFor('exams') ? 'exams' : 'assessments';
    add('exams', 'Exams', '#EC4899', examKey, () => rows('assessments', { all: true }).map((a) => ({ label: a.title, sub: [a.type, a.status, a.start_at && `opens ${a.start_at}`].filter(Boolean).join(' · '), path: link(examKey) })));
    add('assignments', 'Assignments', '#F59E0B', 'assignments', () => rows('assignments', { all: true }).map((a) => ({ label: a.title, sub: `due ${a.due_at}`, path: link('assignments') })));
    return g;
  }, [portal]); // eslint-disable-line react-hooks/exhaustive-deps
  const hitGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GROUPS.filter((g) => filter === 'all' || g.key === filter).map((g) => {
      const list = g.items().filter((h) => !q || `${h.label} ${h.sub || ''}`.toLowerCase().includes(q));
      return { ...g, hits: list.slice(0, filter === 'all' ? (q ? 4 : (g.key === 'pages' ? 6 : 0)) : 12).map((h) => ({ ...h, icon: h.icon || g.icon, color: g.color })) };
    }).filter((g) => g.hits.length);
  }, [GROUPS, filter, search]);
  const hits = hitGroups.flatMap((g) => g.hits);
  const go = (path) => { if (!path) return; setSearchOpen(false); onSearchChange?.(''); navigate(path); };
  const filterLabel = GROUPS.find((g) => g.key === filter)?.label || 'All';
  const searchInput = useRef(null);
  const [active, setActive] = useState(0);
  useEffect(() => setActive(0), [search, filter]);

  const width = collapsed ? SIDEBAR_MINI : SIDEBAR_WIDTH;
  const profilePath = `${base}/profile`;
  const settingsPath = role === 'student' ? '/settings' : `${base}/profile?tab=settings`;

  return (
    <AppBar position="fixed" elevation={0}
      sx={{
        bgcolor: 'rgba(255,255,255,.86)', backdropFilter: 'saturate(180%) blur(12px)', borderBottom: 1, borderColor: 'divider', color: 'text.primary',
        width: { md: `calc(100% - ${width}px)` }, ml: { md: `${width}px` }, transition: 'width .3s cubic-bezier(.22,1,.36,1), margin .3s cubic-bezier(.22,1,.36,1)',
      }}>
      <Toolbar sx={{ justifyContent: 'space-between', gap: { xs: 1, sm: 1.5 }, minHeight: { xs: 56, sm: 64 }, px: { xs: 1.5, sm: 2 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexGrow: 1, maxWidth: 480, minWidth: 0 }}>
          <IconButton onClick={onMenuClick} sx={{ display: { md: 'none' } }} aria-label="Open menu"><MenuIcon /></IconButton>
          <Tooltip title={collapsed ? 'Expand menu' : 'Collapse menu'}>
            <IconButton onClick={onToggleSidebar} sx={{ display: { xs: 'none', md: 'inline-flex' }, color: 'text.secondary' }} aria-label="Toggle menu">
              <MenuOpenIcon sx={{ transform: collapsed ? 'scaleX(-1)' : 'none', transition: 'transform .3s' }} />
            </IconButton>
          </Tooltip>
          <Box ref={searchBox} sx={{ flexGrow: 1, minWidth: 0 }}>
            <TextField
              size="small" fullWidth value={search}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => { onSearchChange?.(e.target.value); setSearchOpen(true); }}
              inputRef={searchInput}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setSearchOpen(true); setActive((a) => Math.min(a + 1, hits.length - 1)); }
                if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                if (e.key === 'Enter' && hits[active]) go(hits[active].path);
                if (e.key === 'Escape') { setSearchOpen(false); e.target.blur(); }
              }}
              placeholder={filter === 'all' ? 'Search pages, people, courses…' : `Search ${filterLabel.toLowerCase()}…`}
              InputProps={{
                startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} /></InputAdornment>,
                endAdornment: (
                  <InputAdornment position="end" sx={{ gap: 0.25 }}>
                    {search && <IconButton size="small" aria-label="Clear search" onClick={() => { onSearchChange?.(''); searchInput.current?.focus(); }}><CloseIcon sx={{ fontSize: 16 }} /></IconButton>}
                    <Tooltip title="Filter results">
                      <Button size="small" onClick={() => { setSearchOpen(true); searchInput.current?.focus(); }} startIcon={<TuneIcon sx={{ fontSize: '16px !important' }} />}
                        sx={{ minHeight: 26, height: 26, px: 1, borderRadius: 4, fontSize: 12, fontWeight: 500, color: filter === 'all' ? 'text.secondary' : '#6C47FF', bgcolor: filter === 'all' ? 'transparent' : 'rgba(108,71,255,.1)', display: { xs: 'none', sm: 'inline-flex' } }}>
                        {filterLabel === 'All' ? 'Filter' : filterLabel}
                      </Button>
                    </Tooltip>
                  </InputAdornment>
                )
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 6, bgcolor: '#F4F3F8', transition: 'box-shadow .2s, background-color .2s', '& fieldset': { borderColor: 'transparent' }, '&.Mui-focused': { bgcolor: '#fff', boxShadow: '0 0 0 4px rgba(108,71,255,.12)' } } }}
            />
          </Box>
          <DropCard open={searchOpen} anchor={searchBox.current} onClose={(e) => { if (!searchBox.current?.contains(e.target)) setSearchOpen(false); }} width={420} placement="bottom-start">
            {/* filter chips */}
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', px: 1.5, pt: 1.5, pb: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
              {[{ key: 'all', label: 'All' }, ...GROUPS].map((g) => {
                const on = filter === g.key;
                return (
                  <Box key={g.key} component="button" type="button" onClick={() => { setFilter(g.key); searchInput.current?.focus(); }}
                    sx={{
                      all: 'unset', cursor: 'pointer', fontSize: 12.5, fontWeight: 500, px: 1.25, py: 0.4, borderRadius: 4, border: '1px solid', transition: 'all .15s',
                      borderColor: on ? '#6C47FF' : 'divider', bgcolor: on ? '#6C47FF' : 'transparent', color: on ? '#fff' : 'text.secondary', '&:hover': { borderColor: '#6C47FF', color: on ? '#fff' : '#6C47FF' }
                    }}>
                    {g.label}
                  </Box>
                );
              })}
            </Box>
            <Box sx={{ p: 0.75, maxHeight: 420, overflowY: 'auto' }}>
              {hitGroups.length ? hitGroups.map((g) => (
                <Box key={g.key}>
                  <Typography sx={{ px: 1.25, pt: 1, pb: 0.25, fontSize: 11, fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '.06em' }}>{!search && filter === 'all' ? 'Quick jump' : g.label}</Typography>
                  {g.hits.map((h) => {
                    const i = hits.indexOf(h);
                    return (
                      <MenuItem key={`${g.key}-${h.label}-${i}`} selected={i === active} onMouseEnter={() => setActive(i)} onClick={() => go(h.path)} sx={{ borderRadius: 2, gap: 1.25, py: 0.8, '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'rgba(108,71,255,.08)' } }}>
                        <Box sx={{ width: 30, height: 30, flexShrink: 0, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: `${h.color}1f`, color: h.color, '& svg': { fontSize: 17 } }}>{h.icon}</Box>
                        <Box minWidth={0}>
                          <Typography fontSize={14} noWrap>{h.label}</Typography>
                          {h.sub && h.sub !== 'Page' && <Typography fontSize={12} color="text.secondary" noWrap>{h.sub}</Typography>}
                        </Box>
                      </MenuItem>
                    );
                  })}
                </Box>
              )) : <Typography sx={{ px: 1.5, py: 2, fontSize: 14, color: 'text.secondary' }}>{search ? `Nothing in ${filterLabel === 'All' ? 'any section' : filterLabel.toLowerCase()} matches “${search}”.` : `Type to search ${filterLabel.toLowerCase()}.`}</Typography>}
            </Box>
          </DropCard>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1.25 } }}>
          {/* Semester view: filters sessions, attendance, assessments and assignments on every page */}
          {role !== 'super_admin' && semesterList().length > 0 && (() => {
            const cur = currentSemester(); const sel = viewSemester(); const choice = semesterChoice();
            const isCurrent = choice === 'current' || (cur && sel && cur.id === sel.id);
            return (
              <Select size="small" value={isCurrent ? 'current' : String(choice)} onChange={(e) => setSemester(e.target.value)}
                renderValue={(v) => (v === 'current' ? `Current · ${cur?.name || 'Semester'}` : `Viewing ${sel?.name}`)}
                sx={{
                  display: { xs: 'none', md: 'inline-flex' }, borderRadius: 2.5, fontSize: 13, fontWeight: 500, '& .MuiSelect-select': { py: 0.8 },
                  ...(isCurrent ? {} : { bgcolor: '#FEF3C7', color: '#92400E', '& .MuiOutlinedInput-notchedOutline': { borderColor: '#F5A623' } })
                }}>
                <MenuItem value="current" sx={{ fontSize: 13.5, display: 'block' }}>Current semester{cur ? ` (${cur.name})` : ''}{cur?.starts_at && <Typography component="span" display="block" sx={{ fontSize: 11.5, color: 'text.secondary' }}>{cur.starts_at} to {cur.ends_at}</Typography>}</MenuItem>
                {semesterList().filter((s) => s.id !== cur?.id).map((s) => (
                  <MenuItem key={s.id} value={String(s.id)} sx={{ fontSize: 13.5, display: 'block' }}>{s.name}{s.status === 'upcoming' ? ' · upcoming' : s.status === 'closed' ? ' · past' : ''}{s.starts_at && <Typography component="span" display="block" sx={{ fontSize: 11.5, color: 'text.secondary' }}>{s.starts_at} to {s.ends_at}</Typography>}</MenuItem>
                ))}
              </Select>
            );
          })()}

          {demo && <Typography variant="caption" sx={{ display: { xs: 'none', lg: 'block' }, px: 1, py: 0.3, borderRadius: 99, bgcolor: '#FEF3C7', color: '#92400E', fontWeight: 600 }}>Demo mode</Typography>}

          <Tooltip title="Notifications">
            <IconButton ref={notesRef} onClick={() => setMenu(menu === 'notes' ? null : 'notes')} aria-label="Notifications"
              sx={{ bgcolor: menu === 'notes' ? 'rgba(108,71,255,.1)' : 'transparent' }}>
              <Badge badgeContent={unread} color="error" max={9}>
                <motion.span key={unread} animate={unread ? { rotate: [0, -14, 12, -8, 0] } : {}} transition={{ duration: 0.7 }} style={{ display: 'grid' }}><NotificationsNoneIcon /></motion.span>
              </Badge>
            </IconButton>
          </Tooltip>
          <DropCard open={menu === 'notes'} anchor={notesRef.current} onClose={(e) => { if (!notesRef.current?.contains(e.target)) setMenu(null); }} width={310}>
            <Box sx={{ px: 1.75, py: 1.1, display: 'flex', alignItems: 'center', gap: 1, background: 'linear-gradient(110deg,#F3F0FF,#F5F3FF)' }}>
              <Typography fontWeight={600} flexGrow={1}>Notifications</Typography>
              {unread > 0 && <Box sx={{ px: 1, borderRadius: 99, bgcolor: '#6C47FF', color: '#fff', fontSize: 12, fontWeight: 600 }}>{unread} new</Box>}
              <Tooltip title="Mark all as read"><span><IconButton size="small" disabled={!unread} onClick={() => markAllRead()}><DoneAllIcon fontSize="small" /></IconButton></span></Tooltip>
            </Box>
            <Box sx={{ maxHeight: 250, overflowY: 'auto' }}>
              <AnimatePresence initial={false}>
                {notes.slice(0, 6).map((n, i) => {
                  const [ic, c] = NOTE_ICON[n.type] || NOTE_ICON.system;
                  const isNew = !n.read_by.includes(user.id);
                  return (
                    <Box key={n.id} component={motion.div} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                      onClick={() => markRead(n.id)}
                      sx={{ display: 'flex', gap: 1, px: 1.75, py: 1, cursor: 'pointer', borderBottom: '1px solid #F1F4F9', bgcolor: isNew ? 'rgba(108,71,255,.04)' : 'transparent', '&:hover': { bgcolor: '#F7F7FB' } }}>
                      <Box sx={{ width: 30, height: 30, borderRadius: 1.75, flexShrink: 0, display: 'grid', placeItems: 'center', bgcolor: `${c}1a`, color: c, '& svg': { fontSize: 16 } }}>{ic}</Box>
                      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Typography noWrap fontSize={13.5} fontWeight={isNew ? 600 : 500}>{n.title}</Typography>
                        <Typography fontSize={12.5} color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4 }}>{n.body}</Typography>
                        <Typography fontSize={11.5} color="text.disabled" mt={0.25}>{ago(n.created_at)}</Typography>
                      </Box>
                      {isNew && <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#6C47FF', mt: 0.75, flexShrink: 0 }} />}
                    </Box>
                  );
                })}
              </AnimatePresence>
              {!notes.length && <Typography sx={{ p: 3, textAlign: 'center', color: 'text.secondary', fontSize: 14 }}>You're all caught up.</Typography>}
            </Box>
            <Button fullWidth onClick={() => { setMenu(null); navigate(`${base}/notifications`); }} sx={{ borderRadius: 0, py: 1.1 }}>View all notifications</Button>
          </DropCard>

          <Box ref={profileRef} onClick={() => setMenu(menu === 'profile' ? null : 'profile')} role="button" tabIndex={0} aria-label="Account menu"
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setMenu('profile'); }}
            sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer', pl: 0.5, pr: { xs: 0.5, sm: 1 }, py: 0.5, borderRadius: 99, border: '1px solid', borderColor: menu === 'profile' ? 'primary.light' : 'transparent', transition: 'all .2s', '&:hover': { bgcolor: 'action.hover' } }}>
            <Avatar src={user?.photo || undefined} sx={{ width: 34, height: 34, fontSize: 14, fontWeight: 600, background: 'linear-gradient(135deg,#6C47FF,#7C3AED)' }}>{name[0]}</Avatar>
            <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
              <Typography variant="body2" fontWeight={600} lineHeight={1.2}>{name.split(' ')[0]}</Typography>
              <Typography variant="caption" color="text.secondary" lineHeight={1.2} display="block">{ROLE_LABELS[role] || ''}</Typography>
            </Box>
            <KeyboardArrowDownIcon fontSize="small" sx={{ display: { xs: 'none', sm: 'block' }, color: 'text.secondary', transition: 'transform .25s', transform: menu === 'profile' ? 'rotate(180deg)' : 'none' }} />
          </Box>
          <DropCard open={menu === 'profile'} anchor={profileRef.current} onClose={(e) => { if (!profileRef.current?.contains(e.target)) setMenu(null); }} width={264}>
            <Box sx={{ px: 2, py: 1.75, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', gap: 1.5, alignItems: 'center' }}>
              <Avatar src={user?.photo || undefined} sx={{ width: 40, height: 40, bgcolor: '#6C47FF', color: '#fff', fontWeight: 700, fontSize: 16 }}>{name[0]}</Avatar>
              <Box minWidth={0} flex={1}>
                <Box display="flex" alignItems="center" justifyContent="space-between" gap={1}>
                  <Typography fontWeight={600} fontSize={14} color="text.primary" noWrap>{user?.full_name}</Typography>
                  <Box component="span" sx={{ px: 0.85, py: 0.15, borderRadius: 1, bgcolor: 'action.selected', color: 'text.secondary', fontWeight: 600, fontSize: 10.5, flexShrink: 0 }}>{ROLE_LABELS[role]}</Box>
                </Box>
                <Typography fontSize={12} color="text.secondary" noWrap sx={{ mt: 0.2 }}>{user?.email}</Typography>
              </Box>
            </Box>
            <Box sx={{ p: 0.75 }}>
              {[
                [<PersonOutlineIcon key="p" />, 'My profile', () => navigate(profilePath)],
                [<SettingsOutlinedIcon key="s" />, 'Settings', () => navigate(settingsPath)],
              ].map(([ic, label, fn], i) => (
                <MenuItem key={label} onClick={() => { setMenu(null); fn(); }} sx={{ borderRadius: 1.5, gap: 1.25, py: 0.85, px: 1.25, animation: `dropIn .25s ${i * 0.04}s both` }}>
                  <Box sx={{ display: 'flex', color: 'text.secondary', '& svg': { fontSize: 18 } }}>{ic}</Box>
                  <Typography fontSize={13.5} fontWeight={500}>{label}</Typography>
                </MenuItem>
              ))}
              <Divider sx={{ my: 0.5 }} />
              <MenuItem onClick={() => { setMenu(null); onLogout?.(); }} sx={{ borderRadius: 1.5, gap: 1.25, py: 0.85, px: 1.25, color: 'error.main' }}>
                <Box sx={{ display: 'flex', '& svg': { fontSize: 18 } }}><LogoutIcon /></Box>
                <Typography fontSize={13.5} fontWeight={500}>Log out</Typography>
              </MenuItem>
            </Box>
          </DropCard>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
