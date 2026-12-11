import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Grid2 as Grid, LinearProgress, Paper, Typography } from '@mui/material';
import CodeIcon from '@mui/icons-material/Code';
import StorageIcon from '@mui/icons-material/Storage';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import MemoryIcon from '@mui/icons-material/Memory';
import { BRAND_BLUE, BRAND_NAVY } from '../../theme/theme';

const courses = [
  { title: 'Web Technologies', progress: 80, bg: '#1e40af', bar: '#10b981', icon: <CodeIcon /> },
  { title: 'Database Management Systems', progress: 65, bg: '#7c3aed', bar: '#7c3aed', icon: <StorageIcon /> },
  { title: 'Data Structures', progress: 70, bg: '#16a34a', bar: '#16a34a', icon: <AccountTreeIcon /> },
  { title: 'Computer Networks', progress: 50, bg: '#f59e0b', bar: '#f59e0b', icon: <MemoryIcon /> },
];

export default function CourseCards() {
  const navigate = useNavigate();

  return (
    <Paper sx={{ p: 3, height: '100%' }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" fontWeight={700} color={BRAND_NAVY}>My Courses</Typography>
        <Button size="small" onClick={() => navigate('/courses')} sx={{ color: BRAND_BLUE }}>View All →</Button>
      </Box>
      <Grid container spacing={2}>
        {courses.map((c) => (
          <Grid key={c.title} size={{ xs: 12, sm: 6, md: 3 }}>
            <Paper
              onClick={() => navigate('/courses')}
              sx={{
                overflow: 'hidden',
                cursor: 'pointer',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 8px 20px rgba(17,24,39,0.08)' },
              }}
            >
              <Box sx={{ height: 64, bgcolor: c.bg, color: '#fff', display: 'grid', placeItems: 'center' }}>
                {c.icon}
              </Box>
              <Box sx={{ p: 1.8 }}>
                <Typography variant="body2" fontWeight={700} color={BRAND_NAVY} mb={1} noWrap>{c.title}</Typography>
                <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>Progress: {c.progress}%</Typography>
                <LinearProgress variant="determinate" value={c.progress} sx={{ height: 6, borderRadius: 99, bgcolor: '#f3f4f6', '& .MuiLinearProgress-bar': { bgcolor: c.bar } }} />
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Paper>
  );
}
