import React from 'react';
import { Box, Chip, Paper, Typography } from '@mui/material';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import GroupsIcon from '@mui/icons-material/Groups';

const ICONS = {
  courses: <MenuBookIcon />,
  exams: <CalendarTodayIcon />,
  score: <EmojiEventsIcon />,
  attendance: <GroupsIcon />,
};

export default function StatCard({ item }) {
  return (
    <Paper
      sx={{
        p: 2,
        borderRadius: 1.5,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        '&:hover': {
          transform: 'translateY(-3px)',
          boxShadow: '0 10px 24px rgba(15, 39, 77, 0.1)',
        },
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          borderRadius: '50%',
          bgcolor: item.bg,
          color: item.color,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        }}
      >
        {ICONS[item.id]}
      </Box>
      <Box sx={{ flexGrow: 1 }}>
        <Typography variant="body2" color="text.secondary" fontWeight={500}>{item.title}</Typography>
        <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} mt={0.3}>
          <Typography variant="h4" fontWeight={800}>{item.value}</Typography>
          <Chip label={item.trend} size="small" sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: item.bg, color: item.color }} />
        </Box>
      </Box>
    </Paper>
  );
}
