import React from 'react';
import { Box, Grid2 as Grid, Paper, Typography } from '@mui/material';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import PeopleIcon from '@mui/icons-material/People';

const stats = [
  { title: 'My Courses', value: '6', sub: '↑ 2 new', icon: <MenuBookIcon />, bg: 'rgba(99,102,241,.12)', color: '#4F46E5' },
  { title: 'Upcoming Exams', value: '2', sub: 'Next: Dec 15, 2026', icon: <CalendarTodayIcon />, bg: 'rgba(244,63,94,.12)', color: '#E11D48' },
  { title: 'Completed Exams', value: '8', sub: '↑ 100% Success', icon: <EmojiEventsIcon />, bg: 'rgba(16,185,129,.12)', color: '#059669' },
  { title: 'Attendance', value: '92%', sub: '↑ +2%', icon: <PeopleIcon />, bg: '#f3e8ff', color: '#4338CA' },
];

export default function StatCards() {
  return (
    <Grid container spacing={2}>
      {stats.map((s) => (
        <Grid key={s.title} size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 48, height: 48, borderRadius: 2.5, bgcolor: s.bg, color: s.color, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              {s.icon}
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary" fontWeight={500}>{s.title}</Typography>
              <Typography variant="h4" fontWeight={600} color="#111827">{s.value}</Typography>
              <Typography variant="caption" sx={{ color: s.color, fontWeight: 600 }}>{s.sub}</Typography>
            </Box>
          </Paper>
        </Grid>
      ))}
    </Grid>
  );
}
