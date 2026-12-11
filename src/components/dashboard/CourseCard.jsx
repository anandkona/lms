import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, LinearProgress, Paper, Typography } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import { COLORS } from '../../theme/theme';

export default function CourseCard({ course }) {
  const navigate = useNavigate();

  return (
    <Paper sx={{ overflow: 'hidden', borderRadius: 1.5, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <Box>
        <Box
          component="img"
          src={course.image || '/images/course-java.jpg'}
          alt={course.title}
          sx={{ width: '100%', height: 96, objectFit: 'cover', display: 'block' }}
        />
        <Box sx={{ p: 2 }}>
          <Typography variant="subtitle2" fontWeight={700} mb={1}>{course.title}</Typography>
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
      <Box sx={{ px: 2, pb: 2 }}>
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
