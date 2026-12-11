import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Grid2 as Grid, Paper, Typography } from '@mui/material';
import WelcomeBanner from '../components/dashboard/WelcomeBanner';
import StatCard from '../components/dashboard/StatCard';
import CourseCard from '../components/dashboard/CourseCard';
import ExamCard from '../components/dashboard/ExamCard';
import PerformanceChart from '../components/dashboard/PerformanceChart';
import SubjectPerformance from '../components/dashboard/SubjectPerformance';
import ScheduleCard from '../components/dashboard/ScheduleCard';
import NotificationCard from '../components/dashboard/NotificationCard';
import RecentResults from '../components/dashboard/RecentResults';
import { coursesData, examsData, statsData } from '../data/dashboardData';
import { COLORS } from '../theme/theme';

export default function Dashboard() {
  const navigate = useNavigate();

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <WelcomeBanner />

      <Grid container spacing={2.5}>
        {statsData.map((item) => (
          <Grid key={item.id} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard item={item} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>Continue Learning</Typography>
              <Button size="small" onClick={() => navigate('/courses')} sx={{ color: COLORS.primary }}>View All →</Button>
            </Box>
            <Grid container spacing={2}>
              {coursesData.map((course) => (
                <Grid key={course.id} size={{ xs: 12, sm: 4 }}>
                  <CourseCard course={course} />
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>Upcoming Exams</Typography>
              <Button size="small" onClick={() => navigate('/exams')} sx={{ color: COLORS.primary }}>View All →</Button>
            </Box>
            <Box display="flex" flexDirection="column" gap={1.5}>
              {examsData.map((exam) => (
                <ExamCard key={exam.id} exam={exam} />
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <PerformanceChart />
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <SubjectPerformance />
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 3 }}>
          <ScheduleCard />
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <NotificationCard />
        </Grid>
        <Grid size={{ xs: 12, lg: 7 }}>
          <RecentResults />
        </Grid>
      </Grid>
    </Box>
  );
}
