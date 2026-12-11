import React from 'react';
import { Avatar, Box, Paper, Typography } from '@mui/material';
import { COLORS } from '../theme/theme';

export default function Profile() {
  return (
    <Paper sx={{ p: 3, maxWidth: 480 }}>
      <Box display="flex" alignItems="center" gap={2}>
        <Avatar sx={{ width: 56, height: 56, bgcolor: COLORS.navy }}>KA</Avatar>
        <Box>
          <Typography variant="h6" fontWeight={700}>Kona Anand</Typography>
          <Typography variant="body2" color="text.secondary">Student • University LMS</Typography>
        </Box>
      </Box>
    </Paper>
  );
}
