/* Notification centre: filters with counts, search, Today / Yesterday / Earlier groups,
   coloured type icons, and per-item read / unread / dismiss with animations. */
import React, { useMemo, useState } from 'react';
import { Box, Button, IconButton, InputAdornment, Paper, TextField, Tooltip, Typography } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import AlarmOutlinedIcon from '@mui/icons-material/AlarmOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import MarkEmailUnreadOutlinedIcon from '@mui/icons-material/MarkEmailUnreadOutlined';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import { AnimatePresence, motion } from 'framer-motion';
import { Empty, PageHeader, StatGrid } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { notify } from '../../ui/feedback';
import { dismissNotification, markAllRead, markRead, markUnread, myNotifications } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';

const TYPES = {
  announcement: { label: 'Announcement', plural: 'Announcements', icon: <CampaignOutlinedIcon />, c: '#6C47FF', bg: '#F3F0FF' },
  reminder: { label: 'Reminder', plural: 'Reminders', icon: <AlarmOutlinedIcon />, c: '#F97316', bg: '#FFF1E6' },
  system: { label: 'System', plural: 'System', icon: <InfoOutlinedIcon />, c: '#14B8A6', bg: '#E6FBF8' },
};
const typeOf = (n) => TYPES[n.type] || TYPES.system;

const toDate = (ts) => new Date(String(ts).replace(' ', 'T'));
function ago(ts) {
  const m = Math.round((Date.now() - toDate(ts).getTime()) / 60000);
  if (!Number.isFinite(m)) return '';
  if (m < 1) return 'just now'; if (m < 60) return `${m} min ago`; if (m < 1440) return `${Math.round(m / 60)} h ago`;
  if (m < 2880) return 'yesterday';
  return toDate(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
function groupOf(ts) {
  const d = toDate(ts); const t = new Date(); t.setHours(0, 0, 0, 0);
  const diff = Math.floor((t - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
  return diff <= 0 ? 'Today' : diff === 1 ? 'Yesterday' : diff < 7 ? 'This week' : 'Earlier';
}

export default function NotificationsCenter() {
  useStore();
  const { user } = useAuth();
  const all = myNotifications();
  const isNew = (n) => !n.read_by.includes(user.id);
  const unread = all.filter(isNew).length;
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');

  const filters = [
    ['all', 'All', all.length], ['unread', 'Unread', unread],
    ...Object.entries(TYPES).map(([k, t]) => [k, t.plural, all.filter((n) => (n.type || 'system') === k).length]),
  ];
  const shown = all.filter((n) => (filter === 'all' || (filter === 'unread' ? isNew(n) : (n.type || 'system') === filter))
    && (!q || `${n.title} ${n.body}`.toLowerCase().includes(q.toLowerCase())));
  const groups = useMemo(() => {
    const g = new Map();
    shown.forEach((n) => { const k = groupOf(n.created_at); if (!g.has(k)) g.set(k, []); g.get(k).push(n); });
    return [...g.entries()];
  }, [shown]);

  return (
    <Box>
      <PageHeader icon={<NotificationsIcon />} title="Notifications" subtitle="Alerts, reminders and announcements for you"
        actions={<Button variant="contained" startIcon={<DoneAllIcon />} disabled={!unread} onClick={async () => { await markAllRead(); notify('All marked as read'); }}>Mark all read</Button>} />

      <StatGrid items={[
        { label: 'Unread', value: unread, icon: <NotificationsActiveIcon />, sub: unread ? 'waiting for you' : 'all caught up' },
        { label: 'Announcements', value: all.filter((n) => n.type === 'announcement').length, icon: <CampaignOutlinedIcon /> },
        { label: 'Reminders', value: all.filter((n) => n.type === 'reminder').length, icon: <AlarmOutlinedIcon /> },
        { label: 'Total', value: all.length, icon: <NotificationsIcon /> },
      ]} />

      <Paper sx={{ p: { xs: 1.5, md: 2 } }}>
        {/* Filters + search */}
        <Box display="flex" alignItems="center" gap={1} flexWrap="wrap" mb={1.5}>
          <Box role="tablist" aria-label="Filter notifications" sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', p: 0.5, borderRadius: 3, bgcolor: '#F4F3F8' }}>
            {filters.map(([k, label, count]) => {
              const on = filter === k;
              return (
                <Box key={k} component="button" type="button" role="tab" aria-selected={on} onClick={() => setFilter(k)}
                  sx={{ all: 'unset', cursor: 'pointer', position: 'relative', px: 1.5, py: 0.6, borderRadius: 2.5, fontSize: 13.5, color: on ? '#fff' : 'text.secondary', fontWeight: on ? 500 : 400, display: 'flex', alignItems: 'center', gap: 0.75,
                    '&:hover': { color: on ? '#fff' : 'text.primary' }, '&:focus-visible': { outline: '2px solid #6C47FF' } }}>
                  {on && <motion.span layoutId="notif-filter" transition={{ type: 'spring', stiffness: 420, damping: 34 }} style={{ position: 'absolute', inset: 0, borderRadius: 10, background: '#6C47FF' }} />}
                  <span style={{ position: 'relative' }}>{label}</span>
                  <Box component="span" sx={{ position: 'relative', minWidth: 20, px: 0.6, borderRadius: 99, fontSize: 11.5, lineHeight: '18px', textAlign: 'center', bgcolor: on ? 'rgba(255,255,255,.25)' : '#fff', color: on ? '#fff' : 'text.secondary' }}>{count}</Box>
                </Box>
              );
            })}
          </Box>
          <TextField size="small" placeholder="Search notifications" value={q} onChange={(e) => setQ(e.target.value)} sx={{ ml: 'auto', width: { xs: '100%', sm: 260 } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} />
        </Box>

        {/* Grouped list */}
        {groups.length ? groups.map(([g, list]) => (
          <Box key={g} mb={1}>
            <Typography sx={{ fontSize: 12, fontWeight: 600, letterSpacing: '.06em', textTransform: 'uppercase', color: 'text.secondary', px: 1, py: 0.75 }}>{g}</Typography>
            <AnimatePresence initial={true}>
              {list.map((n, i) => {
                const t = typeOf(n); const fresh = isNew(n);
                return (
                  <Box key={n.id} component={motion.div} layout
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }} exit={{ opacity: 0, x: 60, height: 0, marginBottom: 0, transition: { duration: 0.25 } }}
                    onClick={() => fresh && markRead(n.id)}
                    sx={{ position: 'relative', display: 'flex', alignItems: 'flex-start', gap: 1.5, p: 1.5, mb: 0.75, borderRadius: 2.5, cursor: fresh ? 'pointer' : 'default', overflow: 'hidden',
                      bgcolor: fresh ? t.bg : 'transparent', border: '1px solid', borderColor: fresh ? 'transparent' : '#EEF0F5', transition: 'background-color .25s, box-shadow .2s, transform .2s',
                      '&:hover': { boxShadow: '0 8px 22px rgba(31,35,55,.08)', transform: 'translateY(-1px)', bgcolor: fresh ? t.bg : '#FAFAFD' },
                      '&:hover .n-actions': { opacity: 1 },
                      '&::before': fresh ? { content: '""', position: 'absolute', left: 0, top: 10, bottom: 10, width: 3, borderRadius: 3, bgcolor: t.c } : {} }}>
                    <Box sx={{ width: 40, height: 40, borderRadius: 2.5, flexShrink: 0, display: 'grid', placeItems: 'center', color: t.c, bgcolor: fresh ? '#fff' : t.bg, '& svg': { fontSize: 21 } }}>{t.icon}</Box>
                    <Box flexGrow={1} minWidth={0}>
                      <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                        <Typography sx={{ fontSize: 14.5, fontWeight: fresh ? 600 : 500 }}>{n.title}</Typography>
                        {fresh && <Box component={motion.span} initial={{ scale: 0 }} animate={{ scale: 1 }} sx={{ px: 0.8, borderRadius: 99, fontSize: 11, lineHeight: '18px', color: '#fff', bgcolor: t.c }}>New</Box>}
                      </Box>
                      <Typography sx={{ fontSize: 13.5, color: 'text.secondary', mt: 0.25, lineHeight: 1.5 }}>{n.body}</Typography>
                      <Typography sx={{ fontSize: 12, color: 'text.disabled', mt: 0.5 }}>{t.label} · {ago(n.created_at)}</Typography>
                    </Box>
                    <Box className="n-actions" sx={{ display: 'flex', gap: 0.25, opacity: { xs: 1, md: 0.35 }, transition: 'opacity .2s', flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                      <Tooltip title={fresh ? 'Mark as read' : 'Mark as unread'}>
                        <IconButton size="small" onClick={() => (fresh ? markRead(n.id) : markUnread(n.id))} aria-label={fresh ? 'Mark as read' : 'Mark as unread'}>
                          {fresh ? <MarkEmailReadOutlinedIcon fontSize="small" /> : <MarkEmailUnreadOutlinedIcon fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Dismiss">
                        <IconButton size="small" onClick={async () => { await dismissNotification(n.id); notify('Notification dismissed'); }} aria-label="Dismiss"><CloseIcon fontSize="small" /></IconButton>
                      </Tooltip>
                    </Box>
                  </Box>
                );
              })}
            </AnimatePresence>
          </Box>
        )) : <Empty text={q ? `Nothing matches “${q}”.` : filter === 'unread' ? 'No unread notifications. You are all caught up.' : 'No notifications here yet.'} art="chat" />}
      </Paper>
    </Box>
  );
}
