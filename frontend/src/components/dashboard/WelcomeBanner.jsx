import React from 'react';
import { Box, Paper, Typography } from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import { COLORS } from '../../theme/theme';

export default function WelcomeBanner() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
      <Box>
        <Typography variant="h4" fontWeight={600} color="text.primary">
          Good morning, Anand 👋
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Keep learning, achieve more!
        </Typography>
      </Box>

      <Paper
        sx={{
          px: 3,
          py: 2,
          borderRadius: 1.5,
          border: 'none',
          color: '#fff',
          background: `linear-gradient(135deg, ${COLORS.navy} 0%, ${COLORS.primary} 100%)`,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          maxWidth: 420,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, bgcolor: 'rgba(255,255,255,0.16)', p: 1.2, borderRadius: 2 }}>
          <SchoolIcon />
          <MenuBookIcon fontSize="small" />
        </Box>
        <Typography variant="body2" fontWeight={600} lineHeight={1.4}>
          "Education is the key to unlock your potential."
        </Typography>
      </Paper>
    </Box>
  );
}
