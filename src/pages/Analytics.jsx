import React, { useState } from 'react';
import {
  Box, Button, Chip, CircularProgress, Grid2 as Grid, LinearProgress,
  MenuItem, Paper, Select, Typography
} from '@mui/material';
import InsightsIcon from '@mui/icons-material/Insights';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import BarChartIcon from '@mui/icons-material/BarChart';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { COLORS } from '../theme/theme';

const stats = [
  { title: 'Overall Performance', value: '82%', trend: '↑ +2%', color: COLORS.primary, bg: '#EFF6FF', icon: <WorkspacePremiumIcon /> },
  { title: 'Highest Score', value: '95%', trend: '↑ +5%', color: COLORS.purple, bg: '#F3F0FF', icon: <BarChartIcon /> },
  { title: 'Total Exams', value: '8', trend: '↑ +1', color: COLORS.success, bg: '#ECFDF5', icon: <CheckCircleIcon /> },
  { title: 'Average Time', value: '1h 45m', trend: '↑ +10%', color: COLORS.warning, bg: '#FEF3C7', icon: <AccessTimeIcon /> },
];

const trendData = [
  { month: 'Jul', yours: 70, avg: 60 },
  { month: 'Aug', yours: 74, avg: 64 },
  { month: 'Sep', yours: 78, avg: 68 },
  { month: 'Oct', yours: 82, avg: 72 },
  { month: 'Nov', yours: 80, avg: 70 },
  { month: 'Dec', yours: 82, avg: 72 },
];

const subjects = [
  { name: 'Java Programming', pct: 88, color: COLORS.primary },
  { name: 'Database Systems', pct: 79, color: COLORS.purple },
  { name: 'Python for Data Science', pct: 92, color: COLORS.success },
  { name: 'Computer Networks', pct: 72, color: COLORS.warning },
];

const activities = [
  { text: 'Scored 92% in Python for Data Science (Unit Test - I)', time: '2 days ago', color: COLORS.warning },
  { text: 'Attended Web Technologies Lecture', time: '3 days ago', color: COLORS.primary },
  { text: 'Completed Database Systems Assignment', time: '4 days ago', color: COLORS.success },
];

export default function Analytics() {
  const [tab, setTab] = useState('Overview');
  const [range, setRange] = useState('Last 6 Months');

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <InsightsIcon sx={{ fontSize: 36, color: COLORS.primary }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>Performance Analytics</Typography>
            <Typography variant="body2" color="text.secondary">Track your academic performance and get insights</Typography>
          </Box>
        </Box>
        <Paper sx={{ px: 2.5, py: 1.2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
          <Box component="img" src="/images/banner-edu.jpg" alt="Analytics" sx={{ width: 72, height: 46, borderRadius: 1.5, objectFit: 'cover' }} />
          <Typography variant="body2" fontWeight={700} color={COLORS.navy}>"Aim higher, Achieve more."</Typography>
        </Paper>
      </Box>

      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" gap={1} flexWrap="wrap">
          {['Overview', 'Subject-wise', 'Exam-wise', 'Trend Analysis'].map((t) => (
            <Button key={t} size="small" variant={tab === t ? 'contained' : 'outlined'} onClick={() => setTab(t)} sx={tab === t ? { bgcolor: COLORS.primary } : {}}>
              {t}
            </Button>
          ))}
        </Box>
        <Select size="small" value={range} onChange={(e) => setRange(e.target.value)} sx={{ fontSize: 13 }}>
          <MenuItem value="Last 6 Months">Last 6 Months</MenuItem>
          <MenuItem value="This Year">This Year</MenuItem>
        </Select>
      </Box>

      <Grid container spacing={2.5}>
        {stats.map((s) => (
          <Grid key={s.title} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Paper sx={{ p: 2.5, height: '100%', display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ width: 46, height: 46, borderRadius: '50%', bgcolor: s.bg, color: s.color, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                {s.icon}
              </Box>
              <Box flexGrow={1} minWidth={0}>
                <Typography variant="body2" color="text.secondary" noWrap>{s.title}</Typography>
                <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
                  <Typography variant="h5" fontWeight={800} sx={{ whiteSpace: 'nowrap' }}>{s.value}</Typography>
                  <Chip label={s.trend} size="small" sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: s.bg, color: s.color }} />
                </Box>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Performance Trend</Typography>
            <Box sx={{ width: '100%', height: 240 }}>
              <ResponsiveContainer>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5eaf2" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Legend />
                  <Line type="monotone" dataKey="yours" name="Your Score" stroke={COLORS.primary} strokeWidth={3} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="avg" name="Class Average" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} mb={2.5}>Subject Performance</Typography>
            <Box display="flex" flexDirection="column" gap={2}>
              {subjects.map((s) => (
                <Box key={s.name} display="flex" alignItems="center" gap={2}>
                  <Typography variant="body2" fontWeight={600} sx={{ width: 170 }}>{s.name}</Typography>
                  <LinearProgress variant="determinate" value={s.pct} sx={{ flexGrow: 1, height: 8, borderRadius: 99, bgcolor: '#e5eaf2', '& .MuiLinearProgress-bar': { bgcolor: s.color, borderRadius: 99 } }} />
                  <Typography variant="body2" fontWeight={700} sx={{ width: 40, textAlign: 'right' }}>{s.pct}%</Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box display="flex" alignItems="center" gap={1} mb={2}>
              <LightbulbIcon fontSize="small" sx={{ color: COLORS.primary }} />
              <Typography variant="h6" fontWeight={700}>Learning Insights</Typography>
            </Box>
            <Box display="flex" flexDirection="column" gap={1.5}>
              {[
                'Your performance is 12% higher than class average.',
                'Keep up the great work in Python!',
                'Focus more on Database Systems.',
              ].map((tip) => (
                <Box key={tip} display="flex" alignItems="center" gap={1}>
                  <CheckCircleIcon fontSize="small" sx={{ color: COLORS.success }} />
                  <Typography variant="body2">{tip}</Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Performance by Exam Type</Typography>
            <Box display="flex" alignItems="center" gap={3}>
              <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                <CircularProgress variant="determinate" value={82} size={96} thickness={5} sx={{ color: COLORS.primary }} />
                <Box sx={{ inset: 0, position: 'absolute', display: 'grid', placeItems: 'center' }}>
                  <Typography variant="h6" fontWeight={800}>82%</Typography>
                </Box>
              </Box>
              <Box flexGrow={1} display="flex" flexDirection="column" gap={1}>
                {[
                  ['Mid Term', '85%', COLORS.primary],
                  ['Unit Test', '78%', COLORS.purple],
                  ['Final Exam', '88%', COLORS.success],
                ].map(([lbl, val, col]) => (
                  <Box key={lbl} display="flex" justifyContent="space-between" alignItems="center">
                    <Box display="flex" alignItems="center" gap={1}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: col }} />
                      <Typography variant="body2">{lbl}</Typography>
                    </Box>
                    <Typography variant="body2" fontWeight={700}>{val}</Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>Recent Activity</Typography>
              <Button size="small" onClick={() => navigate('/results')} sx={{ color: COLORS.primary }}>View All →</Button>
            </Box>
            <Box display="flex" flexDirection="column" gap={1.5}>
              {activities.map((a) => (
                <Box key={a.text} display="flex" justifyContent="space-between" alignItems="center" gap={1}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: a.color, flexShrink: 0 }} />
                    <Typography variant="caption">{a.text}</Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>{a.time}</Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
