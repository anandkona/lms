/* Shared building blocks used by every module page, in the app's existing style:
   page header with banner, stat cards, section cards, status chips, empty states. */
import React from 'react';
import { Box, Chip, LinearProgress, Paper, Typography } from '@mui/material';
import { motion } from 'framer-motion';
import Art from './Art';
import { CountUp, MPaper, ease, hoverLift, rise, stagger, useTween } from './motion';
import { COLORS } from '../theme/theme';

export const PALETTE = [
  { color: '#6C47FF', bg: '#F3F0FF' }, { color: '#10B981', bg: '#ECFDF5' }, { color: '#F97316', bg: '#FFF1E6' }, { color: '#EC4899', bg: '#FCE7F3' },
  { color: '#14B8A6', bg: '#E6FBF8' }, { color: '#F59E0B', bg: '#FEF3C7' },
];

/* Page accents: each page gets its own colour (picked from its title), so the app isn't one colour. */
export const ACCENTS = [
  { c: '#6C47FF', c2: '#A855F7', soft: 'linear-gradient(110deg,#F3F0FF 0%,#E9E1FF 50%,#D9CCFF 100%)' },
  { c: '#10B981', c2: '#14B8A6', soft: 'linear-gradient(110deg,#ECFDF5 0%,#D1FAE5 50%,#A7F3D0 100%)' },
  { c: '#F97316', c2: '#F59E0B', soft: 'linear-gradient(110deg,#FFF7ED 0%,#FFEDD5 50%,#FED7AA 100%)' },
  { c: '#EC4899', c2: '#F43F5E', soft: 'linear-gradient(110deg,#FDF2F8 0%,#FCE7F3 50%,#FBCFE8 100%)' },
  { c: '#14B8A6', c2: '#06B6D4', soft: 'linear-gradient(110deg,#F0FDFA 0%,#CCFBF1 50%,#99F6E4 100%)' },
  { c: '#F59E0B', c2: '#EAB308', soft: 'linear-gradient(110deg,#FFFBEB 0%,#FEF3C7 50%,#FDE68A 100%)' },
];
export const accentFor = (key = '') => ACCENTS[[...String(key)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % ACCENTS.length];

/* Title row with an icon tile on the left and a quote banner with an illustration on the right. */
export function PageHeader({ icon, title, subtitle, quote, art = 'books', actions }) {
  const a = accentFor(title);
  return (
    <Box component={motion.div} initial="hidden" animate="show" variants={stagger} sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, md: 2 }, mb: { xs: 2, md: 2.5 }, flexWrap: { xs: 'wrap', lg: 'nowrap' } }}>
      {icon && (
        <Box component={motion.div} variants={{ hidden: { opacity: 0, scale: 0.6, rotate: -12 }, show: { opacity: 1, scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 260, damping: 16 } } }} sx={{
            /* Basic 3D tile: lighter top, slightly darker bottom edge and a small raised base; no hover effect */
            width: { xs: 34, md: 38 }, height: { xs: 34, md: 38 }, borderRadius: 2, color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0, mb: '2px',
            background: `linear-gradient(180deg, ${a.c2} 0%, ${a.c} 100%)`,
            boxShadow: `inset 0 1px 0 rgba(255,255,255,.4), inset 0 -2px 0 rgba(0,0,0,.15), 0 3px 0 color-mix(in srgb, ${a.c} 65%, #000), 0 6px 10px rgba(0,0,0,.10)`,
            '& svg': { fontSize: 20, filter: 'drop-shadow(0 1px 1px rgba(0,0,0,.25))' },
          }}>{icon}</Box>
      )}
      <Box component={motion.div} variants={rise} sx={{ flexGrow: 1, minWidth: 220 }}>
        <Typography variant="h4" sx={{ fontSize: { xs: 21, sm: 24, md: 27 }, lineHeight: 1.2 }}>{title}</Typography>
      </Box>
      {actions && <Box component={motion.div} variants={rise} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', flexShrink: 0 }}>{actions}</Box>}
      {quote && (
        <MPaper variants={{ hidden: { opacity: 0, x: 40 }, show: { opacity: 1, x: 0, transition: { duration: 0.6, ease } } }} className="gradient-move shine" sx={{ display: { xs: 'none', xl: 'flex' }, alignItems: 'center', gap: 1.5, width: 430, height: 96, px: 2.5, flexShrink: 0, border: 'none', overflow: 'hidden', position: 'relative',
          background: a.soft }}>
          <Box className="float" sx={{ alignSelf: 'flex-end', display: 'flex' }}><Art name={art} height={86} /></Box>
          <Typography sx={{ fontWeight: 600, fontSize: 16, color: '#1F2337', lineHeight: 1.35 }}>“{quote}”</Typography>
          <Box sx={{ position: 'absolute', right: -40, top: -50, width: 150, height: 150, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.2)' }} />
        </MPaper>
      )}
    </Box>
  );
}

/* Moves the spotlight glow to the cursor (see .spotlight in effects.css). */
export const spot = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};

/* Row of stat cards with coloured round icons (blue, purple, green, orange…). */
export function StatGrid({ items }) {
  return (
    <Box component={motion.div} initial="hidden" animate="show" variants={stagger} sx={{ display: 'grid', gap: { xs: 1.25, md: 1.75 }, gridTemplateColumns: { xs: items.length > 1 ? 'repeat(2,minmax(0,1fr))' : '1fr', lg: `repeat(${Math.min(items.length, 4)},minmax(0,1fr))` }, mb: { xs: 2, md: 2.5 } }}>
      {items.map((s, i) => {
        const p = PALETTE[i % PALETTE.length];
        return (
          <MPaper key={s.label} variants={rise} {...hoverLift} className="spotlight" onMouseMove={spot} sx={{ p: { xs: 1.5, md: 2 }, display: 'flex', alignItems: 'center', gap: { xs: 1.25, md: 1.6 }, minWidth: 0, cursor: 'default', position: 'relative', overflow: 'hidden',
            '&:hover .stat-icon': { transform: 'scale(1.08)' } }}>
            <Box className="stat-icon" sx={{ transition: 'transform .35s cubic-bezier(.22,1,.36,1)', width: { xs: 40, md: 48 }, height: { xs: 40, md: 48 }, '& svg': { fontSize: { xs: 20, md: 24 } }, borderRadius: '50%', bgcolor: s.color || p.color, color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0, boxShadow: `0 8px 16px ${(s.color || p.color)}40` }}>{s.icon}</Box>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography variant="body2" color="text.secondary" fontWeight={500} title={s.label} sx={{ fontSize: { xs: 12.5, md: 14 }, lineHeight: 1.3, whiteSpace: { xs: 'normal', md: 'nowrap' }, overflow: 'hidden', textOverflow: 'ellipsis', display: { xs: '-webkit-box', md: 'block' }, WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{s.label}</Typography>
              <Box display="flex" alignItems="center" justifyContent="space-between" gap={1}>
                <Typography variant="h5" fontWeight={600} noWrap sx={{ fontSize: { xs: 19, md: 22 }, lineHeight: 1.25 }}>{typeof s.value === 'string' || typeof s.value === 'number' ? <CountUp value={s.value} /> : s.value}</Typography>
                {s.trend && <Chip label={s.trend} size="small" sx={{ height: 22, fontSize: 11, fontWeight: 600, bgcolor: p.bg, color: p.color }} />}
              </Box>
              {s.sub && <Typography variant="caption" color="text.secondary" noWrap display="block">{s.sub}</Typography>}
            </Box>
          </MPaper>
        );
      })}
    </Box>
  );
}

export function Section({ title, icon, action, children, sx }) {
  return (
    <MPaper initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-30px' }} transition={{ duration: 0.45, ease }}
      sx={{ p: { xs: 1.75, md: 2.25 }, height: '100%', minWidth: 0, '&:hover': { boxShadow: '0 12px 30px rgba(31,35,55,.08)' }, ...sx }}>
      {(title || action) && (
        <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} mb={1.5} flexWrap="wrap">
          <Box display="flex" alignItems="center" gap={1} sx={{ '& svg': { color: COLORS.primary } }}>{icon}<Typography variant="h6" sx={{ fontSize: { xs: 15.5, md: 16.5 }, lineHeight: 1.3 }}>{title}</Typography></Box>
          {action}
        </Box>
      )}
      {children}
    </MPaper>
  );
}

const STATUS = {
  active: 'success', published: 'success', approved: 'success', graded: 'success', valid: 'success', completed: 'success', present: 'success', released: 'success', resolved: 'success', submitted: 'info', verified: 'success',
  draft: 'default', scheduled: 'info', in_progress: 'info', closed: 'default', archived: 'default', inactive: 'default', upcoming: 'info', invited: 'info', open: 'info',
  pending: 'warning', grace: 'warning', expiring: 'warning', late: 'warning', leave: 'info', needs_grading: 'warning', not_submitted: 'warning', overdue: 'error',
  suspended: 'error', expired: 'error', rejected: 'error', absent: 'error', revoked: 'error', not_found: 'error', inactive_: 'default',
};
export function StatusChip({ status, label }) {
  const s = String(status || '').toLowerCase();
  return <Chip size="small" label={label || s.replace(/_/g, ' ')} color={STATUS[s] || 'default'} variant={STATUS[s] === 'default' ? 'outlined' : 'filled'} sx={{ textTransform: 'capitalize', fontWeight: 600, height: 24 }} />;
}

export function Empty({ text = 'Nothing here yet.', art = 'books' }) {
  return (
    <Box sx={{ textAlign: 'center', py: 5, color: 'text.secondary' }}>
      <Art name={art} height={70} />
      <Typography variant="body2" mt={1}>{text}</Typography>
    </Box>
  );
}

export function Meter({ value, max = 100, color, label }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const c = color || (pct >= 95 ? '#EF4444' : pct >= 85 ? '#F5A623' : COLORS.primary);
  return (
    <Box display="flex" alignItems="center" gap={1.2} minWidth={140}>
      <LinearProgress variant="determinate" value={pct} sx={{ flex: 1, height: 8, borderRadius: 4, bgcolor: '#E5EAF2', '& .MuiLinearProgress-bar': { bgcolor: c, borderRadius: 4 } }} />
      <Typography variant="caption" fontWeight={600} sx={{ minWidth: 34 }}>{label ?? `${pct}%`}</Typography>
    </Box>
  );
}

/* Big round percentage ring like the mockups (Course Progress, Readiness, Attendance). */
export function Ring({ value, size = 140, color = COLORS.primary, label }) {
  const v = useTween(Number(value) || 0, 1.2);
  return (
    <Box sx={{ width: size, height: size, borderRadius: '50%', mx: 'auto', display: 'grid', placeItems: 'center', background: `conic-gradient(${color} ${v * 3.6}deg, #E5EAF2 0)`, filter: `drop-shadow(0 6px 14px ${color}33)` }}>
      <Box sx={{ width: size - 26, height: size - 26, borderRadius: '50%', bgcolor: 'background.paper', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <Box><Typography variant="h4" fontWeight={600} lineHeight={1}>{Math.round(v)}%</Typography>{label && <Typography variant="caption" color="text.secondary">{label}</Typography>}</Box>
      </Box>
    </Box>
  );
}

/* Course card with image (or a coloured banner with the course code), like the mockups. */
export const courseColor = (course) => (!course?.color || /^#(6C47FF|2563EB|1E40AF|0F274D|1E1538|4C2BC9)$/i.test(course.color) ? PALETTE[(Number(course?.id) || 0) % PALETTE.length].color : course.color);
export function CourseBanner({ course, height = 120 }) {
  return course.image ? (
    <Box className="zoom-media" sx={{ height }}><Box component="img" src={course.image} alt="" sx={{ width: '100%', height, objectFit: 'cover', display: 'block' }} /></Box>
  ) : (
    <Box className="zoom-media shine" sx={{ height, display: 'grid', placeItems: 'center', color: '#fff', fontSize: 30, fontWeight: 700, letterSpacing: 1,
      background: `linear-gradient(135deg, ${courseColor(course)} 0%, ${courseColor(course)}CC 55%, #1F2337 140%)`, position: 'relative', overflow: 'hidden' }}>
      <Box className="zoom-target" sx={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,.15) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
      <span style={{ position: 'relative' }}>{(course.code || '').split('-').pop()}</span>
    </Box>
  );
}

export function greet(name = '') {
  const h = new Date().getHours();
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return name ? `${part}, ${name}` : part;
}

export function ShowMore({ children, limit = 5 }) {
  const [all, setAll] = React.useState(false);
  const list = React.Children.toArray(children);
  const shown = all ? list : list.slice(0, limit);
  return (
    <>
      {shown}
      {list.length > limit && (
        <Button size="small" onClick={() => setAll((a) => !a)} sx={{ mt: 1 }}>
          {all ? 'Show less' : `Show ${list.length - limit} more`}
        </Button>
      )}
    </>
  );
}
