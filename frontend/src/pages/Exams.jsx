import React from 'react';
import { useParams } from 'react-router-dom';
import { Box, Paper, Typography } from '@mui/material';
import ExamCard from '../components/dashboard/ExamCard';
import { examsData } from '../data/dashboardData';

export default function Exams() {
  const { id } = useParams();
  if (id) {
    const exam = examsData.find((e) => String(e.id) === String(id)) || examsData[0];
    return (
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" fontWeight={600} mb={1}>{exam.title}</Typography>
        <Typography variant="body2" color="text.secondary">{exam.month} {exam.day} • {exam.time} • {exam.duration}</Typography>
      </Paper>
    );
  }
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" fontWeight={600} mb={2}>Upcoming Exams</Typography>
      <Box display="flex" flexDirection="column" gap={1.5}>
        {examsData.map((exam) => <ExamCard key={exam.id} exam={exam} />)}
      </Box>
    </Paper>
  );
}
