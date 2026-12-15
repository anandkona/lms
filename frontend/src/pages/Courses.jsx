import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Box, Button, Grid2 as Grid, LinearProgress, Paper, Typography } from '@mui/material';
import CourseCard from '../components/dashboard/CourseCard';
import { coursesData } from '../data/dashboardData';

export default function Courses() {
  const { id } = useParams();
  const navigate = useNavigate();

  if (id) {
    const course = coursesData.find((c) => String(c.id) === String(id)) || coursesData[0];
    return (
      <Paper sx={{ p: 3 }}>
        <Button size="small" onClick={() => navigate('/courses')} sx={{ mb: 2 }}>← All courses</Button>
        <Typography variant="h5" fontWeight={600} mb={0.5}>{course.title}</Typography>
        <Typography variant="body2" color="text.secondary" mb={2}>
          {course.instructor} • {course.modules} modules
        </Typography>
        <Box display="flex" alignItems="center" gap={2} maxWidth={420}>
          <LinearProgress variant="determinate" value={course.progress} sx={{ flex: 1, height: 8, borderRadius: 4 }} />
          <Typography variant="body2" fontWeight={600}>{course.progress}%</Typography>
        </Box>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" fontWeight={600} mb={2}>My Courses</Typography>
      <Grid container spacing={2}>
        {coursesData.map((course) => (
          <Grid key={course.id} size={{ xs: 12, sm: 6, md: 4 }}>
            <CourseCard course={course} />
          </Grid>
        ))}
      </Grid>
    </Paper>
  );
}
