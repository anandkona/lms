import React from 'react';
import { Box, LinearProgress, Paper, Typography } from '@mui/material';
import { subjectPerformanceData } from '../../data/dashboardData';

export default function SubjectPerformance() {
  return (
    <Paper sx={{ p: 3, height: '100%' }}>
      <Typography variant="h6" fontWeight={700} mb={2.5}>Subject Performance</Typography>
      <Box display="flex" flexDirection="column" gap={2}>
        {subjectPerformanceData.map((s) => (
          <Box key={s.subject} display="flex" alignItems="center" gap={2}>
            <Typography variant="body2" fontWeight={600} sx={{ width: 80 }}>{s.subject}</Typography>
            <LinearProgress
              variant="determinate"
              value={s.percentage}
              sx={{
                flexGrow: 1,
                height: 8,
                borderRadius: 99,
                bgcolor: '#e5eaf2',
                '& .MuiLinearProgress-bar': { bgcolor: s.color, borderRadius: 99 },
              }}
            />
            <Typography variant="body2" fontWeight={700} sx={{ width: 40, textAlign: 'right' }}>
              {s.percentage}%
            </Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
