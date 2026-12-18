import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, LinearProgress, Paper, Typography } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import { COLORS } from '../../theme/theme';

export default function CourseCard({ course }) {
  const navigate = useNavigate();

  return (
    <Paper
      sx={{
        overflow: 'hidden',
        borderRadius: 1.5,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 10px 24px rgba(30,27,75, 0.12)',
        },
      }}
    >
      <Box>
        {course.image ? (
          <Box
            component="img"
            src={course.image}
            alt={course.title}
            sx={{ width: '100%', height: 84, objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <Box sx={{ height: 84, bgcolor: course.bg, color: '#fff', display: 'grid', placeItems: 'center', fontSize: 26, fontWeight: 600 }}>
            {course.code}
          </Box>
        )}
        <Box sx={{ p: 1.5 }}>
          <Typography variant="subtitle2" fontWeight={600} mb={1}>{course.title}</Typography>
          <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
            Progress: {course.progress}%
          </Typography>
          <LinearProgress
            variant="determinate"
            value={course.progress}
            sx={{ height: 6, borderRadius: 99, bgcolor: '#e5e7eb', '& .MuiLinearProgress-bar': { bgcolor: COLORS.primary, borderRadius: 99 } }}
          />
        </Box>
      </Box>
      <Box sx={{ px: 1.5, pb: 1.5 }}>
        <Button
          fullWidth
          size="small"
          variant="contained"
          startIcon={<PlayArrowIcon />}
          onClick={() => navigate(`/courses/${course.id}`)}
          sx={{ bgcolor: COLORS.primary }}
        >
          Continue
        </Button>
      </Box>
    </Paper>
  );
}
