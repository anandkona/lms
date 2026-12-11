import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Paper, Typography } from '@mui/material';
import { BRAND_BLUE, BRAND_NAVY } from '../../theme/theme';

const items = [
  { text: 'New result published for Database Management Systems', time: '2 hours ago', color: '#10b981' },
  { text: 'Exam schedule updated for Data Structures', time: '5 hours ago', color: '#f59e0b' },
  { text: 'New study material available for Web Technologies', time: '1 day ago', color: '#2563eb' },
];

export default function Notifications() {
  const navigate = useNavigate();

  return (
    <Paper sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" fontWeight={700} color={BRAND_NAVY}>Notifications</Typography>
        <Button size="small" onClick={() => navigate('/notifications')} sx={{ color: BRAND_BLUE }}>View All →</Button>
      </Box>
      <Box display="flex" flexDirection="column" gap={1.5}>
        {items.map((n) => (
          <Box key={n.text} display="flex" alignItems="flex-start" gap={1.5}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: n.color, mt: 0.7, flexShrink: 0 }} />
            <Box>
              <Typography variant="body2" fontWeight={500}>{n.text}</Typography>
              <Typography variant="caption" color="text.secondary">{n.time}</Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
