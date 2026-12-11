import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Paper, Typography } from '@mui/material';
import { scheduleData } from '../../data/dashboardData';
import { COLORS } from '../../theme/theme';

export default function ScheduleCard() {
  const navigate = useNavigate();

  return (
    <Paper sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <Box>
        <Typography variant="h6" fontWeight={700} mb={2}>Today's Schedule</Typography>
        <Box display="flex" flexDirection="column" gap={1.5}>
          {scheduleData.map((item) => (
            <Box key={item.time} display="flex" alignItems="flex-start" gap={1.5}>
              <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: item.color, mt: 0.7, flexShrink: 0 }} />
              <Box>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>{item.time}</Typography>
                <Typography variant="body2" fontWeight={600}>{item.title}</Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
      <Button size="small" onClick={() => navigate('/attendance')} sx={{ alignSelf: 'flex-start', mt: 2, color: COLORS.primary }}>
        View Calendar →
      </Button>
    </Paper>
  );
}
