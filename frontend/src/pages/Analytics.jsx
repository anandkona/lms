import React from 'react';
import { Box, Grid2 as Grid } from '@mui/material';
import InsightsIcon from '@mui/icons-material/Insights';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import QuizIcon from '@mui/icons-material/Quiz';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { PageHeader, StatGrid } from '../ui/kit';
import PerformanceChart from '../components/dashboard/PerformanceChart';
import SubjectPerformance from '../components/dashboard/SubjectPerformance';

export default function Analytics() {
  return (
    <Box>
      <PageHeader icon={<InsightsIcon />} title="Performance Analytics" />
      <StatGrid items={[
        { label: 'Overall average', value: '82%', trend: '+4%', icon: <TrendingUpIcon /> },
        { label: 'Courses active', value: 5, icon: <MenuBookIcon /> },
        { label: 'Tests completed', value: 14, icon: <QuizIcon /> },
        { label: 'Top subject', value: 'Java', icon: <EmojiEventsIcon /> },
      ]} />
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}><PerformanceChart /></Grid>
        <Grid size={{ xs: 12, lg: 5 }}><SubjectPerformance /></Grid>
      </Grid>
    </Box>
  );
}
