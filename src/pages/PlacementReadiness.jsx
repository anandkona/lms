import React from 'react';
import {
  Box, Button, Chip, CircularProgress, Grid2 as Grid, LinearProgress, Paper, Typography
} from '@mui/material';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import WorkIcon from '@mui/icons-material/Work';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import DescriptionIcon from '@mui/icons-material/Description';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import {
  Area, AreaChart, CartesianGrid, PolarAngleAxis, PolarGrid, Radar, RadarChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import Swal from 'sweetalert2';
import { COLORS } from '../theme/theme';

const radarData = [
  { skill: 'Aptitude', score: 85 },
  { skill: 'Reasoning', score: 78 },
  { skill: 'Verbal', score: 72 },
  { skill: 'Programming', score: 88 },
  { skill: 'Core CS', score: 80 },
];

const skillsProgress = [
  { name: 'Aptitude', pct: 85, tag: 'Strong' },
  { name: 'Reasoning', pct: 78, tag: 'Good' },
  { name: 'Verbal Ability', pct: 72, tag: 'Good' },
  { name: 'Programming', pct: 88, tag: 'Excellent' },
  { name: 'Core CS', pct: 80, tag: 'Good' },
];

const mockTests = [
  { name: 'Test 1', score: 65 },
  { name: 'Test 2', score: 70 },
  { name: 'Test 3', score: 75 },
  { name: 'Test 4', score: 78 },
  { name: 'Test 5', score: 82 },
];

const jobs = [
  { role: 'Software Engineer', company: 'Google', badge: 'G', color: '#2563EB' },
  { role: 'Trainee Developer', company: 'TCS', badge: 'tcs', color: '#F5A623' },
  { role: 'System Engineer', company: 'Infosys', badge: 'In', color: '#0284c7' },
];

export default function PlacementReadiness() {
  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <RocketLaunchIcon sx={{ fontSize: 36, color: COLORS.primary }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>Placement Readiness</Typography>
            <Typography variant="body2" color="text.secondary">Track your placement preparation progress and improve your skills</Typography>
          </Box>
        </Box>
        <Paper sx={{ px: 2.5, py: 1.2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
          <Box component="img" src="/images/banner-edu.jpg" alt="Placement" sx={{ width: 72, height: 46, borderRadius: 1.5, objectFit: 'cover' }} />
          <Typography variant="body2" fontWeight={700} color={COLORS.navy}>"Dream Big. Get Placed."</Typography>
        </Paper>
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Paper sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2, height: '100%' }}>
            <Box sx={{ position: 'relative', display: 'inline-flex' }}>
              <CircularProgress variant="determinate" value={78} size={58} thickness={5} sx={{ color: COLORS.primary }} />
              <Box sx={{ inset: 0, position: 'absolute', display: 'grid', placeItems: 'center' }}>
                <Typography variant="caption" fontWeight={800}>78%</Typography>
              </Box>
            </Box>
            <Box>
              <Typography variant="body2" fontWeight={700}>Readiness Score</Typography>
              <Chip label="↑ +5%" size="small" sx={{ height: 20, fontSize: 11, fontWeight: 700, bgcolor: '#ECFDF5', color: COLORS.success, my: 0.3 }} />
              <Typography variant="caption" display="block" color="text.secondary">Good Performance</Typography>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Paper sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2, height: '100%' }}>
            <Box sx={{ width: 46, height: 46, borderRadius: '50%', bgcolor: '#F3F0FF', color: COLORS.purple, display: 'grid', placeItems: 'center' }}><WorkIcon /></Box>
            <Box flexGrow={1}>
              <Typography variant="body2" color="text.secondary">Skills Completed</Typography>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h5" fontWeight={800}>6 / 8</Typography>
                <Chip label="75%" size="small" sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: '#F3F0FF', color: COLORS.purple }} />
              </Box>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Paper sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2, height: '100%' }}>
            <Box sx={{ width: 46, height: 46, borderRadius: '50%', bgcolor: '#ECFDF5', color: COLORS.success, display: 'grid', placeItems: 'center' }}><EmojiEventsIcon /></Box>
            <Box flexGrow={1}>
              <Typography variant="body2" color="text.secondary">Mock Interviews</Typography>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h5" fontWeight={800}>3</Typography>
                <Chip label="↑ +1" size="small" sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: '#ECFDF5', color: COLORS.success }} />
              </Box>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Paper sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2, height: '100%' }}>
            <Box sx={{ width: 46, height: 46, borderRadius: '50%', bgcolor: '#FEF3C7', color: COLORS.warning, display: 'grid', placeItems: 'center' }}><DescriptionIcon /></Box>
            <Box flexGrow={1}>
              <Typography variant="body2" color="text.secondary">Resume Score</Typography>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h5" fontWeight={800}>87 / 100</Typography>
                <Chip label="↑ +3" size="small" sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: '#FEF3C7', color: COLORS.warning }} />
              </Box>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} mb={1}>Skill Readiness Overview</Typography>
            <Box sx={{ width: '100%', height: 240 }}>
              <ResponsiveContainer>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="skill" tick={{ fontSize: 12 }} />
                  <Radar dataKey="score" stroke={COLORS.primary} fill={COLORS.primary} fillOpacity={0.25} />
                </RadarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Skills Progress</Typography>
            <Box display="flex" flexDirection="column" gap={1.8}>
              {skillsProgress.map((s) => (
                <Box key={s.name} display="flex" alignItems="center" gap={1.5}>
                  <Typography variant="body2" fontWeight={600} sx={{ width: 110 }}>{s.name}</Typography>
                  <LinearProgress variant="determinate" value={s.pct} sx={{ flexGrow: 1, height: 7, borderRadius: 99, bgcolor: '#e5eaf2' }} />
                  <Typography variant="caption" fontWeight={700}>{s.pct}%</Typography>
                  <Chip label={s.tag} size="small" sx={{ height: 20, fontSize: 11, bgcolor: '#ECFDF5', color: COLORS.success, fontWeight: 700 }} />
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 3 }}>
          <Paper sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <Box>
              <Typography variant="h6" fontWeight={700} mb={2}>Placement Checklist</Typography>
              <Box display="flex" flexDirection="column" gap={1.2}>
                {[
                  'Complete all CRT training modules',
                  'Score above 70% in mock tests',
                  'Update your resume',
                  'Practice coding problems',
                  'Attend placement drives',
                ].map((c) => (
                  <Box key={c} display="flex" alignItems="center" gap={1}>
                    <CheckCircleIcon fontSize="small" sx={{ color: COLORS.success }} />
                    <Typography variant="caption" fontWeight={500}>{c}</Typography>
                  </Box>
                ))}
              </Box>
            </Box>
            <Button size="small" variant="outlined" onClick={() => navigate('/crt')} sx={{ mt: 2 }}>View Full Checklist →</Button>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Mock Test Performance</Typography>
            <Box sx={{ width: '100%', height: 180 }}>
              <ResponsiveContainer>
                <AreaChart data={mockTests}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5eaf2" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Area type="monotone" dataKey="score" stroke={COLORS.primary} fill="#dbeafe" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Recent Activity</Typography>
            <Box display="flex" flexDirection="column" gap={1.5}>
              {[
                ['Mock Test 5 Completed', 'Score: 82% • 2 hours ago'],
                ['Resume Updated', '2 days ago'],
                ['Completed Programming Module', '3 days ago'],
              ].map(([t, sub]) => (
                <Box key={t}>
                  <Typography variant="body2" fontWeight={700}>{t}</Typography>
                  <Typography variant="caption" color="text.secondary">{sub}</Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Top Job Opportunities</Typography>
            <Box display="flex" flexDirection="column" gap={1.5}>
              {jobs.map((j) => (
                <Box key={j.company} display="flex" justifyContent="space-between" alignItems="center">
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <Box sx={{ width: 34, height: 34, borderRadius: 1.5, bgcolor: '#f8fafc', border: '1px solid #e5eaf2', color: j.color, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 12 }}>
                      {j.badge}
                    </Box>
                    <Box>
                      <Typography variant="body2" fontWeight={700}>{j.role}</Typography>
                      <Typography variant="caption" color="text.secondary">{j.company}</Typography>
                    </Box>
                  </Box>
                  <Button size="small" variant="outlined" onClick={() => Swal.fire({ icon: 'success', title: `Applied to ${j.company}`, timer: 1400, showConfirmButton: false })}>
                    Apply →
                  </Button>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
