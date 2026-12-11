import React from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { COLORS } from '../../theme/theme';

export default function WelcomeBanner() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
      <Box>
        <Typography variant="h4" fontWeight={800} color="text.primary">
          Good morning, Anand 👋
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Keep learning, achieve more!
        </Typography>
      </Box>

      <Paper
        sx={{
          px: 2.5,
          py: 1.5,
          borderRadius: 3,
          border: 'none',
          color: '#fff',
          background: `linear-gradient(135deg, ${COLORS.navy} 0%, ${COLORS.primary} 100%)`,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          maxWidth: 440,
        }}
      >
        <Box
          component="img"
          src="/images/banner-edu.jpg"
          alt="Education"
          sx={{ width: 96, height: 58, borderRadius: 2, objectFit: 'cover', flexShrink: 0 }}
        />
        <Typography variant="body2" fontWeight={600} lineHeight={1.4}>
          "Education is the key to unlock your potential."
        </Typography>
      </Paper>
    </Box>
  );
}
