import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Paper, Typography } from '@mui/material';
import CodeIcon from '@mui/icons-material/Code';
import StorageIcon from '@mui/icons-material/Storage';
import { BRAND_BLUE, BRAND_NAVY } from '../../theme/theme';

const exams = [
  { title: 'Data Structures', meta: 'Dec 15, 2026 • 10:00 AM', icon: <CodeIcon fontSize="small" /> },
  { title: 'Database Management Systems', meta: 'Dec 18, 2026 • 02:00 PM', icon: <StorageIcon fontSize="small" /> },
];

export default function UpcomingExams() {
  const navigate = useNavigate();

  return (
    <Paper sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" fontWeight={600} color={BRAND_NAVY}>Upcoming Exams</Typography>
        <Button size="small" onClick={() => navigate('/examinations')} sx={{ color: BRAND_BLUE }}>View All →</Button>
      </Box>
      <Box display="flex" flexDirection="column" gap={1.5}>
        {exams.map((ex) => (
          <Box key={ex.title} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 1.5, borderRadius: 2, bgcolor: '#f9fafb' }}>
            <Box display="flex" alignItems="center" gap={1.5}>
              <Box sx={{ width: 36, height: 36, borderRadius: 2, bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(79,70,229,.14)' : 'rgba(99,102,241,.12)'), color: BRAND_BLUE, display: 'grid', placeItems: 'center' }}>
                {ex.icon}
              </Box>
              <Box>
                <Typography variant="body2" fontWeight={600}>{ex.title}</Typography>
                <Typography variant="caption" color="text.secondary">{ex.meta}</Typography>
              </Box>
            </Box>
            <Button size="small" variant="outlined" onClick={() => navigate('/examinations')}>View</Button>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
