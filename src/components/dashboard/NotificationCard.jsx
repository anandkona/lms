import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Paper, Typography } from '@mui/material';
import { notificationsData } from '../../data/dashboardData';
import { COLORS } from '../../theme/theme';

export default function NotificationCard() {
  const navigate = useNavigate();

  return (
    <Paper sx={{ p: 3, height: '100%' }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" fontWeight={700}>Notifications</Typography>
        <Button size="small" onClick={() => navigate('/messages')} sx={{ color: COLORS.primary }}>View All →</Button>
      </Box>
      <Box display="flex" flexDirection="column" gap={1.8}>
        {notificationsData.map((n) => (
          <Box key={n.id} display="flex" alignItems="flex-start" gap={1.5}>
            <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: n.color, mt: 0.7, flexShrink: 0 }} />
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
