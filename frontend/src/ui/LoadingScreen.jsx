/* "Loading your data…" screen: a spinning ring with LMS icons changing in the centre
   (CRT training, faculty, scholarship/certificates, courses, exams, results, students). */
import React, { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import SchoolIcon from '@mui/icons-material/School';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import QuizIcon from '@mui/icons-material/Quiz';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import GroupsIcon from '@mui/icons-material/Groups';
import { COLORS } from '../theme/theme';

const STEPS = [
  { icon: <RocketLaunchIcon />, color: '#F97316', label: 'CRT training' },
  { icon: <SchoolIcon />, color: COLORS.primary, label: 'Faculty' },
  { icon: <WorkspacePremiumIcon />, color: '#E11D48', label: 'Scholarships & certificates' },
  { icon: <MenuBookIcon />, color: '#0EA5E9', label: 'Courses' },
  { icon: <QuizIcon />, color: '#EC4899', label: 'Exams' },
  { icon: <EmojiEventsIcon />, color: '#22B573', label: 'Results' },
  { icon: <GroupsIcon />, color: '#818CF8', label: 'Students' },
];

export default function LoadingScreen({ text = 'Loading your data…' }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % STEPS.length), 750);
    return () => clearInterval(t);
  }, []);
  const s = STEPS[i];
  const size = 96;
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'background.default' }} role="status" aria-live="polite">
      <Box textAlign="center">
        <Box sx={{ position: 'relative', width: size, height: size, mx: 'auto' }}>
          {/* soft track + spinning arc */}
          <Box sx={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '4px solid', borderColor: 'rgba(79,70,229,.12)' }} />
          <Box component={motion.div} animate={reduce ? {} : { rotate: 360 }} transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}
            sx={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '4px solid transparent', borderTopColor: s.color, borderRightColor: s.color, transition: 'border-color .4s' }} />
          {/* the changing icon */}
          <Box sx={{ position: 'absolute', inset: 14, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: `${s.color}14`, transition: 'background-color .4s' }}>
            <AnimatePresence mode="wait">
              <Box key={i} component={motion.div}
                initial={reduce ? false : { opacity: 0, scale: 0.4, rotate: -30 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={reduce ? {} : { opacity: 0, scale: 0.4, rotate: 30 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                sx={{ color: s.color, display: 'grid', placeItems: 'center', '& svg': { fontSize: 34 } }}>
                {s.icon}
              </Box>
            </AnimatePresence>
          </Box>
        </Box>
        <Typography sx={{ mt: 2, fontSize: 15, fontWeight: 500, color: 'text.primary' }}>{text}</Typography>
        <AnimatePresence mode="wait">
          <Typography key={i} component={motion.p} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2 }}
            sx={{ m: 0, mt: 0.5, fontSize: 12.5, color: s.color, fontWeight: 500, minHeight: 18 }}>
            {s.label}
          </Typography>
        </AnimatePresence>
      </Box>
    </Box>
  );
}
