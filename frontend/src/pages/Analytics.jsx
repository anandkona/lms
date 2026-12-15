import React from 'react';
import { Grid2 as Grid } from '@mui/material';
import PerformanceChart from '../components/dashboard/PerformanceChart';
import SubjectPerformance from '../components/dashboard/SubjectPerformance';

export default function Analytics() {
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, lg: 7 }}><PerformanceChart /></Grid>
      <Grid size={{ xs: 12, lg: 5 }}><SubjectPerformance /></Grid>
    </Grid>
  );
}
