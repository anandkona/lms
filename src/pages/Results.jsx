import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, Chip, CircularProgress, Grid2 as Grid, LinearProgress,
  Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BarChartIcon from '@mui/icons-material/BarChart';
import StarIcon from '@mui/icons-material/Star';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { COLORS } from '../theme/theme';

const stats = [
  { title: 'Total Exams', value: '6', trend: '↑ +1', color: COLORS.primary, bg: '#EFF6FF', icon: <EmojiEventsIcon /> },
  { title: 'Passed Exams', value: '5', trend: '↑ +0', color: COLORS.purple, bg: '#F3F0FF', icon: <CheckCircleIcon /> },
  { title: 'Average Score', value: '82%', trend: '↑ +2%', color: COLORS.success, bg: '#ECFDF5', icon: <BarChartIcon /> },
  { title: 'Overall Grade', value: 'A+', trend: '↑ +1', color: COLORS.warning, bg: '#FEF3C7', icon: <StarIcon /> },
];

const results = [
  { subject: 'Java Programming', exam: 'Mid Term Exam', date: 'Dec 05, 2026', score: '88 / 100', grade: 'A+' },
  { subject: 'Database Systems', exam: 'Unit Test - II', date: 'Nov 20, 2026', score: '76 / 100', grade: 'A' },
  { subject: 'Python for Data Science', exam: 'Unit Test - I', date: 'Nov 10, 2026', score: '92 / 100', grade: 'A+' },
  { subject: 'Computer Networks', exam: 'Assignment Evaluation', date: 'Oct 28, 2026', score: '85 / 100', grade: 'A+' },
  { subject: 'Web Technologies', exam: 'Internal Exam', date: 'Oct 15, 2026', score: '78 / 100', grade: 'A' },
];

const subjectPerf = [
  { name: 'Java Programming', pct: 88, color: COLORS.primary },
  { name: 'Database Systems', pct: 79, color: COLORS.purple },
  { name: 'Python for Data Science', pct: 92, color: COLORS.success },
  { name: 'Computer Networks', pct: 72, color: COLORS.warning },
];

const gradeDist = [
  { grade: 'A+', pct: 40, color: COLORS.success },
  { grade: 'A', pct: 40, color: COLORS.primary },
  { grade: 'B+', pct: 20, color: COLORS.purple },
  { grade: 'B', pct: 0, color: COLORS.warning },
];

export default function Results() {
  const navigate = useNavigate();

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <EmojiEventsIcon sx={{ fontSize: 36, color: COLORS.primary }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>Results</Typography>
            <Typography variant="body2" color="text.secondary">View your exam results and performance</Typography>
          </Box>
        </Box>
        <Paper sx={{ px: 2.5, py: 1.2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
          <Box component="img" src="/images/banner-edu.jpg" alt="Results" sx={{ width: 72, height: 46, borderRadius: 1.5, objectFit: 'cover' }} />
          <Typography variant="body2" fontWeight={700} color={COLORS.navy}>"Aim high, Achieve more."</Typography>
        </Paper>
      </Box>

      <Grid container spacing={2.5}>
        {stats.map((s) => (
          <Grid key={s.title} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Paper sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ width: 46, height: 46, borderRadius: '50%', bgcolor: s.bg, color: s.color, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                {s.icon}
              </Box>
              <Box flexGrow={1}>
                <Typography variant="body2" color="text.secondary">{s.title}</Typography>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Typography variant="h4" fontWeight={800}>{s.value}</Typography>
                  <Chip label={s.trend} size="small" sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: s.bg, color: s.color }} />
                </Box>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>My Results</Typography>
              <Button size="small" variant="outlined" onClick={() => navigate('/analytics')}>Filter ▾</Button>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Subject</TableCell><TableCell>Exam</TableCell><TableCell>Date</TableCell><TableCell>Score</TableCell><TableCell>Grade</TableCell><TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {results.map((r) => (
                    <TableRow key={r.subject} hover>
                      <TableCell><b>{r.subject}</b></TableCell>
                      <TableCell>{r.exam}</TableCell>
                      <TableCell>{r.date}</TableCell>
                      <TableCell>{r.score}</TableCell>
                      <TableCell>
                        <Chip label={r.grade} size="small" sx={{ height: 22, fontWeight: 700, bgcolor: r.grade === 'A+' ? '#ECFDF5' : '#EFF6FF', color: r.grade === 'A+' ? COLORS.success : COLORS.primary }} />
                      </TableCell>
                      <TableCell>
                        <Chip label="Pass" size="small" sx={{ height: 22, fontWeight: 700, bgcolor: '#ECFDF5', color: COLORS.success }} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper sx={{ p: 3, height: '100%', textAlign: 'center' }}>
            <Typography variant="h6" fontWeight={700} mb={2} textAlign="left">Performance Summary</Typography>
            <Box sx={{ position: 'relative', display: 'inline-flex', mb: 2.5 }}>
              <CircularProgress variant="determinate" value={82} size={120} thickness={5} sx={{ color: COLORS.primary }} />
              <Box sx={{ inset: 0, position: 'absolute', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
                <Box>
                  <Typography variant="h5" fontWeight={800} lineHeight={1}>82%</Typography>
                  <Typography variant="caption" color="text.secondary">Overall Score</Typography>
                </Box>
              </Box>
            </Box>
            <Box display="flex" flexDirection="column" gap={1.2} textAlign="left">
              {[
                ['Excellent (90-100)', '40%', COLORS.primary],
                ['Good (75-89)', '40%', COLORS.success],
                ['Average (60-74)', '20%', COLORS.warning],
              ].map(([lbl, val, col]) => (
                <Box key={lbl} display="flex" justifyContent="space-between" alignItems="center">
                  <Box display="flex" alignItems="center" gap={1}>
                    <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: col }} />
                    <Typography variant="body2">{lbl}</Typography>
                  </Box>
                  <Typography variant="body2" fontWeight={700}>{val}</Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>Subject-wise Performance</Typography>
              <Button size="small" onClick={() => navigate('/analytics')} sx={{ color: COLORS.primary }}>View Details →</Button>
            </Box>
            <Box display="flex" flexDirection="column" gap={2}>
              {subjectPerf.map((s) => (
                <Box key={s.name} display="flex" alignItems="center" gap={2}>
                  <Typography variant="body2" fontWeight={600} sx={{ width: 170 }}>{s.name}</Typography>
                  <LinearProgress variant="determinate" value={s.pct} sx={{ flexGrow: 1, height: 8, borderRadius: 99, bgcolor: '#e5eaf2', '& .MuiLinearProgress-bar': { bgcolor: s.color, borderRadius: 99 } }} />
                  <Typography variant="body2" fontWeight={700} sx={{ width: 40, textAlign: 'right' }}>{s.pct}%</Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Grade Distribution</Typography>
            <Box sx={{ width: '100%', height: 190 }}>
              <ResponsiveContainer>
                <BarChart data={gradeDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5eaf2" />
                  <XAxis dataKey="grade" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Bar dataKey="pct" radius={[6, 6, 0, 0]}>
                    {gradeDist.map((entry) => <Cell key={entry.grade} fill={entry.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
