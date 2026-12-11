import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Chip, Grid2 as Grid, Paper, Typography } from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import DescriptionIcon from '@mui/icons-material/Description';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import StarIcon from '@mui/icons-material/Star';
import CodeIcon from '@mui/icons-material/Code';
import StorageIcon from '@mui/icons-material/Storage';
import TerminalIcon from '@mui/icons-material/Terminal';
import HubIcon from '@mui/icons-material/Hub';
import { COLORS } from '../theme/theme';

const stats = [
  { title: 'Total Assignments', value: '8', trend: '↑ +1', color: COLORS.primary, bg: '#EFF6FF', icon: <DescriptionIcon /> },
  { title: 'Pending', value: '3', trend: '↑ +0', color: COLORS.purple, bg: '#F3F0FF', icon: <AccessTimeIcon /> },
  { title: 'Submitted', value: '5', trend: '↑ +1', color: COLORS.success, bg: '#ECFDF5', icon: <CheckCircleIcon /> },
  { title: 'Average Score', value: '85%', trend: '↑ +3%', color: COLORS.warning, bg: '#FEF3C7', icon: <StarIcon /> },
];

const assignments = [
  { id: 1, title: 'Web Technologies – Assignment 1', desc: 'Build a responsive landing page using HTML, CSS and JavaScript.', course: 'Web Technologies', date: 'Dec 10, 2026', time: '11:59 PM', status: 'Overdue', btn: 'View Details →', icon: <CodeIcon />, iconBg: '#F3F0FF', iconColor: COLORS.purple },
  { id: 2, title: 'Database Systems – Assignment 1', desc: 'Design ER diagram for a Library Management System.', course: 'Database Systems', date: 'Dec 15, 2026', time: '11:59 PM', status: 'Pending', btn: 'Submit Now →', icon: <StorageIcon />, iconBg: '#EFF6FF', iconColor: COLORS.primary },
  { id: 3, title: 'Python for Data Science – Assignment 1', desc: 'Implement data analysis on given dataset.', course: 'Python for Data Science', date: 'Dec 18, 2026', time: '11:59 PM', status: 'Submitted', btn: 'View Result →', icon: <TerminalIcon />, iconBg: '#ECFDF5', iconColor: COLORS.success },
  { id: 4, title: 'Computer Networks – Assignment 1', desc: 'Explain the OSI model with neat diagram.', course: 'Computer Networks', date: 'Dec 20, 2026', time: '11:59 PM', status: 'Submitted', btn: 'View Result →', icon: <HubIcon />, iconBg: '#F3F0FF', iconColor: COLORS.purple },
];

const deadlines = [
  { month: 'DEC', day: '10', title: 'Web Technologies', sub: 'Assignment 1', tag: 'Overdue', color: '#ef4444', bg: '#fef2f2' },
  { month: 'DEC', day: '15', title: 'Database Systems', sub: 'Assignment 1', tag: 'Today', color: '#d97706', bg: '#fef3c7' },
  { month: 'DEC', day: '18', title: 'Python for Data Science', sub: 'Assignment 1', tag: 'In 3 days', color: COLORS.primary, bg: '#eff6ff' },
];

export default function Assignments() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('All');

  const filtered = filter === 'All' ? assignments : assignments.filter((a) => a.status === filter);

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <AssignmentIcon sx={{ fontSize: 36, color: COLORS.primary }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>Assignments</Typography>
            <Typography variant="body2" color="text.secondary">View and manage your assignments</Typography>
          </Box>
        </Box>
        <Paper sx={{ px: 2.5, py: 1.2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
          <Box component="img" src="/images/banner-edu.jpg" alt="Assignments" sx={{ width: 72, height: 46, borderRadius: 1.5, objectFit: 'cover' }} />
          <Typography variant="body2" fontWeight={700} color={COLORS.navy}>"Plan well, submit on time!"</Typography>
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

      <Box display="flex" gap={1} flexWrap="wrap">
        {[
          ['All', 'All Assignments (8)'],
          ['Pending', 'Pending (3)'],
          ['Submitted', 'Submitted (5)'],
          ['Overdue', 'Overdue (1)'],
        ].map(([key, label]) => (
          <Button
            key={key}
            size="small"
            variant={filter === key ? 'contained' : 'outlined'}
            onClick={() => setFilter(key)}
            sx={filter === key ? { bgcolor: COLORS.primary } : {}}
          >
            {label}
          </Button>
        ))}
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Paper sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {filtered.map((a) => (
              <Box
                key={a.id}
                sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, p: 2, borderRadius: 2, border: '1px solid #e5eaf2' }}
              >
                <Box display="flex" alignItems="center" gap={2}>
                  <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: a.iconBg, color: a.iconColor, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    {a.icon}
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700}>{a.title}</Typography>
                    <Typography variant="caption" color="text.secondary" display="block">{a.desc}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {a.course} • {a.date} • {a.time}
                    </Typography>
                  </Box>
                </Box>
                <Box display="flex" alignItems="center" gap={1.5}>
                  <Chip
                    label={a.status}
                    size="small"
                    sx={{
                      fontWeight: 700,
                      bgcolor: a.status === 'Submitted' ? '#ecfdf5' : a.status === 'Pending' ? '#fef3c7' : '#fef2f2',
                      color: a.status === 'Submitted' ? '#059669' : a.status === 'Pending' ? '#d97706' : '#ef4444',
                    }}
                  />
                  <Button size="small" variant="outlined" onClick={() => navigate('/courses')}>
                    {a.btn}
                  </Button>
                </Box>
              </Box>
            ))}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }} display="flex" flexDirection="column" gap={2.5}>
          <Paper sx={{ p: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>Upcoming Deadlines</Typography>
              <Button size="small" onClick={() => setTab('All')} sx={{ color: COLORS.primary }}>View All →</Button>
            </Box>
            <Box display="flex" flexDirection="column" gap={1.5}>
              {deadlines.map((d) => (
                <Box key={d.title} display="flex" alignItems="center" justifyContent="space-between">
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <Paper elevation={0} sx={{ width: 44, py: 0.5, textAlign: 'center', bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
                      <Typography variant="caption" display="block" fontWeight={700} color={COLORS.primary} lineHeight={1}>{d.month}</Typography>
                      <Typography variant="subtitle2" fontWeight={800} color={COLORS.navy} lineHeight={1.2}>{d.day}</Typography>
                    </Paper>
                    <Box>
                      <Typography variant="body2" fontWeight={700}>{d.title}</Typography>
                      <Typography variant="caption" color="text.secondary">{d.sub}</Typography>
                    </Box>
                  </Box>
                  <Chip label={d.tag} size="small" sx={{ bgcolor: d.bg, color: d.color, fontWeight: 700, height: 22 }} />
                </Box>
              ))}
            </Box>
          </Paper>

          <Paper sx={{ p: 3, bgcolor: '#eff6ff', borderColor: '#bfdbfe', display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box component="img" src="/images/banner-edu.jpg" alt="Courses" sx={{ width: 84, height: 84, borderRadius: 2, objectFit: 'cover', flexShrink: 0 }} />
            <Box>
              <Typography variant="body2" fontWeight={600} color={COLORS.navy} mb={1.5}>
                Submit your assignments on time and keep your progress on track!
              </Typography>
              <Button size="small" variant="contained" onClick={() => navigate('/courses')} sx={{ bgcolor: COLORS.primary }}>
                Go to Courses →
              </Button>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
