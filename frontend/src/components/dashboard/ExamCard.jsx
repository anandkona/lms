import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Paper, Typography } from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom';
import { COLORS } from '../../theme/theme';

export default function ExamCard({ exam }) {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
        p: 1.5,
        borderRadius: 1.5,
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 8px 20px rgba(30,27,75, 0.1)',
        },
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box display="flex" alignItems="center" gap={1.5}>
        <Paper
          elevation={0}
          sx={{ width: 48, py: 0.7, textAlign: 'center', bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(79,70,229,.14)' : 'rgba(99,102,241,.12)'), borderColor: '#DCD0FF', borderRadius: 2 }}
        >
          <Typography variant="caption" display="block" fontWeight={600} color={COLORS.primary} lineHeight={1}>{exam.month}</Typography>
          <Typography variant="subtitle1" fontWeight={600} color={COLORS.navy} lineHeight={1.2}>{exam.day}</Typography>
        </Paper>
        <Box>
          <Typography variant="body2" fontWeight={600}>{exam.title}</Typography>
          <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap">
            <Typography variant="caption" color="text.secondary" display="flex" alignItems="center" gap={0.4}>
              <AccessTimeIcon sx={{ fontSize: 13 }} /> {exam.time}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="flex" alignItems="center" gap={0.4}>
              <HourglassBottomIcon sx={{ fontSize: 13 }} /> {exam.duration}
            </Typography>
          </Box>
        </Box>
      </Box>

      <Button
        size="small"
        variant={exam.primary ? 'contained' : 'outlined'}
        onClick={() => navigate(`/exams/${exam.id}`)}
        sx={exam.primary ? { bgcolor: COLORS.primary, whiteSpace: 'nowrap' } : { whiteSpace: 'nowrap' }}
      >
        {exam.primary ? 'Start Exam' : 'Details'}
      </Button>
    </Box>
  );
}
