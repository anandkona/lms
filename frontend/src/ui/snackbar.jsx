/* Snackbars: bottom-left stack with type colour, icon, optional message, countdown bar,
   pause on hover, swipe or click × to dismiss. Call snack('Saved') or snack({ type, title, message }). */
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Box, IconButton, Typography } from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import PriorityHighRoundedIcon from '@mui/icons-material/PriorityHighRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import CloseIcon from '@mui/icons-material/Close';

const TONES = {
  success: { c: '#16A34A', bg: '#ECFDF5', icon: <CheckRoundedIcon />, label: 'Success' },
  error: { c: '#DC2626', bg: '#FEF2F2', icon: <PriorityHighRoundedIcon />, label: 'Error' },
  warning: { c: '#D97706', bg: '#FFFBEB', icon: <WarningAmberRoundedIcon />, label: 'Warning' },
  info: { c: '#6C47FF', bg: '#F3F0FF', icon: <InfoOutlinedIcon />, label: 'Info' },
};
TONES.question = TONES.info;

/* tiny store */
let items = [];
let seq = 0;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const getItems = () => items;

export function snack(input, type) {
  const o = typeof input === 'string' ? { title: input, type } : { ...input };
  const item = { id: ++seq, type: TONES[o.type] ? o.type : 'success', title: o.title || '', message: o.message || '', duration: o.duration ?? (o.type === 'error' ? 5000 : 3800) };
  items = [...items, item].slice(-4); // at most 4 on screen
  emit();
  return item.id;
}
export function closeSnack(id) { items = items.filter((x) => x.id !== id); emit(); }

function Snack({ item }) {
  const t = TONES[item.type];
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const left = useRef(item.duration);
  const started = useRef(Date.now());

  useEffect(() => {
    if (paused) { left.current -= Date.now() - started.current; return undefined; }
    started.current = Date.now();
    const timer = setTimeout(() => closeSnack(item.id), Math.max(0, left.current));
    return () => clearTimeout(timer);
  }, [paused, item.id]);

  return (
    <Box component={motion.div} role={item.type === 'error' ? 'alert' : 'status'} aria-live={item.type === 'error' ? 'assertive' : 'polite'}
      initial={reduce ? false : { opacity: 0, x: -60, scale: 0.96 }} animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, x: -80, scale: 0.95, transition: { duration: 0.22 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={{ left: 0.9, right: 0.1 }}
      onDragEnd={(e, info) => { if (info.offset.x < -90 || info.velocity.x < -500) closeSnack(item.id); }}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      sx={{
        pointerEvents: 'auto', position: 'relative', overflow: 'hidden', width: { xs: 'calc(100vw - 24px)', sm: 400 }, cursor: 'grab',
        display: 'flex', alignItems: 'center', gap: 1.5, pl: 1.5, pr: 1, py: 1.25, borderRadius: 3,
        bgcolor: '#fff', border: '1px solid #ECEAF3', boxShadow: '0 16px 40px rgba(31,35,55,.16), 0 2px 6px rgba(31,35,55,.06)',
        '&:active': { cursor: 'grabbing' },
      }}>
      <Box sx={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, bgcolor: t.c }} />
      <Box component={motion.div} initial={reduce ? false : { scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 18, delay: 0.05 }}
        sx={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center', bgcolor: t.bg, color: t.c, '& svg': { fontSize: 20 } }}>
        {t.icon}
      </Box>
      <Box flexGrow={1} minWidth={0}>
        <Typography sx={{ fontSize: 14, fontWeight: 600, color: '#1F2337', lineHeight: 1.35 }}>{item.title}</Typography>
        {item.message && <Typography sx={{ fontSize: 13, color: 'text.secondary', lineHeight: 1.4, mt: 0.25 }}>{item.message}</Typography>}
      </Box>
      <IconButton size="small" onClick={() => closeSnack(item.id)} aria-label="Dismiss" sx={{ color: 'text.secondary', flexShrink: 0 }}><CloseIcon sx={{ fontSize: 18 }} /></IconButton>
      {/* countdown bar (pauses on hover) */}
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, bgcolor: `${t.c}14` }}>
        <Box sx={{ height: '100%', bgcolor: t.c, transformOrigin: 'left', animation: `snackBar ${item.duration}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' }} />
      </Box>
    </Box>
  );
}

export function SnackbarHost() {
  const list = useSyncExternalStore(subscribe, getItems);
  return (
    <Box aria-label="Notifications" sx={{ position: 'fixed', right: { xs: 12, sm: 20 }, bottom: { xs: 12, sm: 20 }, zIndex: 2100, display: 'flex', flexDirection: 'column-reverse', gap: 1, pointerEvents: 'none' }}>
      <AnimatePresence initial={false}>
        {[...list].reverse().map((it) => <Snack key={it.id} item={it} />)}
      </AnimatePresence>
    </Box>
  );
}
