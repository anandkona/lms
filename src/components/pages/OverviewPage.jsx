import React from 'react';
import { Box, Chip, Grid2 as Grid, LinearProgress, Paper, Typography } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import SchoolIcon from '@mui/icons-material/School';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import { BRAND_NAVY, BRAND_ORANGE } from '../../theme';

export default function OverviewPage({ stats, user, perms }) {
  const cards = [
    { label: 'Total Students', val: stats.students, sub: 'Active enrolled learners', badge: '+100%', icon: <PeopleIcon fontSize="small" /> },
    { label: 'Active Faculty', val: stats.faculty, sub: 'Assigned trainers & HODs', badge: '+100%', icon: <SchoolIcon fontSize="small" /> },
    { label: 'Published Courses', val: stats.courses, sub: 'CRT & academic tracks', badge: '+12.5%', icon: <MenuBookIcon fontSize="small" /> },
    { label: 'Assessments', val: stats.assessments, sub: 'Scheduled & active', badge: '+8.4%', icon: <AssignmentTurnedInIcon fontSize="small" /> },
  ];

  const bars = [65, 78, 52, 84, 70, 90, 62, 88, 74, 95, 80, 68];
  const permList = Object.entries(perms || {});

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Box>
        <Typography variant="h4" fontWeight={800} color={BRAND_NAVY}>
          Good afternoon, {user?.full_name}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Agnes CRT Training & LMS Platform • Multi-Tenant Workspace
        </Typography>
      </Box>

      <Grid container spacing={2.5}>
        {cards.map((c) => (
          <Grid key={c.label} size={{ xs: 12, sm: 6, md: 3 }}>
            <Paper sx={{ p: 2.5 }}>
              <Box display="flex" alignItems="center" gap={1.5} mb={1.5}>
                <Box sx={{ width: 38, height: 38, borderRadius: '50%', bgcolor: '#f2f4f7', display: 'grid', placeItems: 'center', color: BRAND_NAVY }}>
                  {c.icon}
                </Box>
                <Typography variant="body2" color="text.secondary" fontWeight={600}>{c.label}</Typography>
              </Box>
              <Box display="flex" alignItems="baseline" gap={1}>
                <Typography variant="h4" fontWeight={800} color={BRAND_NAVY}>{c.val}</Typography>
                <Chip label={c.badge} size="small" sx={{ height: 20, fontSize: 11, fontWeight: 700, bgcolor: 'rgba(242,88,34,0.12)', color: BRAND_ORANGE }} />
              </Box>
              <Typography variant="caption" color="text.secondary">{c.sub}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
              <Box>
                <Typography variant="subtitle1" fontWeight={700} color={BRAND_NAVY}>Training & Assessment Activity</Typography>
                <Typography variant="caption" color="text.secondary">Last 12 sessions across active batches</Typography>
              </Box>
              <Chip label="Live" size="small" sx={{ bgcolor: BRAND_NAVY, color: '#fff', fontWeight: 700 }} />
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1.5, height: 170, pt: 2 }}>
              {bars.map((h, i) => (
                <Box key={i} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, height: '100%', justifyContent: 'flex-end' }}>
                  <Box sx={{ width: '100%', height: `${h}%`, borderRadius: 1.5, bgcolor: i % 3 === 0 ? BRAND_ORANGE : BRAND_NAVY, opacity: 0.9 }} />
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }} display="flex" flexDirection="column" gap={2.5}>
          <Paper sx={{ p: 3, bgcolor: BRAND_NAVY, color: '#fff', border: 'none' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>Active Role</Typography>
            <Typography variant="h5" fontWeight={800} mt={0.5} mb={1}>
              {(user?.user_type || '').toUpperCase()}
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
              {permList.length} RBAC permissions active • Tenant-isolated session
            </Typography>
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="subtitle1" fontWeight={700} color={BRAND_NAVY} mb={1.5}>Platform Readiness</Typography>
            <Box mb={1}>
              <Box display="flex" justifyContent="space-between" mb={0.5}>
                <Typography variant="caption" fontWeight={600}>RBAC & Tenant Security</Typography>
                <Typography variant="caption" fontWeight={700} color={BRAND_ORANGE}>100%</Typography>
              </Box>
              <LinearProgress variant="determinate" value={100} sx={{ height: 7, borderRadius: 99, bgcolor: '#f2f4f7', '& .MuiLinearProgress-bar': { bgcolor: BRAND_NAVY } }} />
            </Box>
            <Box>
              <Box display="flex" justifyContent="space-between" mb={0.5}>
                <Typography variant="caption" fontWeight={600}>Modules Connected</Typography>
                <Typography variant="caption" fontWeight={700} color={BRAND_ORANGE}>100%</Typography>
              </Box>
              <LinearProgress variant="determinate" value={100} sx={{ height: 7, borderRadius: 99, bgcolor: '#f2f4f7', '& .MuiLinearProgress-bar': { bgcolor: BRAND_ORANGE } }} />
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
