import React from 'react';
import {
  Box, Button, Chip, CircularProgress, Grid2 as Grid, LinearProgress, Paper, Typography
} from '@mui/material';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import TrackChangesIcon from '@mui/icons-material/TrackChanges';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import CalculateIcon from '@mui/icons-material/Calculate';
import PsychologyIcon from '@mui/icons-material/Psychology';
import SpellcheckIcon from '@mui/icons-material/Spellcheck';
import CodeIcon from '@mui/icons-material/Code';
import ComputerIcon from '@mui/icons-material/Computer';
import GroupsIcon from '@mui/icons-material/Groups';
import DescriptionIcon from '@mui/icons-material/Description';
import WorkIcon from '@mui/icons-material/Work';
import Swal from 'sweetalert2';
import { COLORS } from '../theme/theme';

const modules = [
  { name: 'Aptitude', sub: 'Quantitative & Logical Ability', status: 'Completed', icon: <CalculateIcon fontSize="small" />, bg: '#EFF6FF', col: COLORS.primary },
  { name: 'Reasoning', sub: 'Logical & Analytical Reasoning', status: 'In Progress', icon: <PsychologyIcon fontSize="small" />, bg: '#F3F0FF', col: COLORS.purple },
  { name: 'Verbal Ability', sub: 'English Grammar & Comprehension', status: 'Not Started', icon: <SpellcheckIcon fontSize="small" />, bg: '#EFF6FF', col: COLORS.primary },
  { name: 'Programming', sub: 'Coding & Problem Solving', status: 'Not Started', icon: <CodeIcon fontSize="small" />, bg: '#EFF6FF', col: COLORS.primary },
  { name: 'Core CS', sub: 'Computer Science Fundamentals', status: 'Not Started', icon: <ComputerIcon fontSize="small" />, bg: '#EFF6FF', col: COLORS.primary },
  { name: 'Soft Skills', sub: 'Communication & Personality', status: 'Not Started', icon: <GroupsIcon fontSize="small" />, bg: '#EFF6FF', col: COLORS.primary },
  { name: 'Resume Preparation', sub: 'Build a Strong Resume', status: 'Not Started', icon: <DescriptionIcon fontSize="small" />, bg: '#EFF6FF', col: COLORS.primary },
  { name: 'Interview Preparation', sub: 'Crack Your Interviews', status: 'Not Started', icon: <WorkIcon fontSize="small" />, bg: '#EFF6FF', col: COLORS.primary },
];

const sessions = [
  { month: 'DEC', day: '12', title: 'Aptitude Mock Test', time: '10:00 AM – 11:00 AM' },
  { month: 'DEC', day: '14', title: 'Coding Practice Session', time: '02:00 PM – 03:00 PM' },
  { month: 'DEC', day: '16', title: 'Interview Preparation', time: '11:00 AM – 12:00 PM' },
];

export default function CrtTraining() {
  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <RocketLaunchIcon sx={{ fontSize: 36, color: COLORS.primary }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>CRT Training</Typography>
            <Typography variant="body2" color="text.secondary">Prepare for campus recruitment with industry-relevant training</Typography>
          </Box>
        </Box>
        <Paper sx={{ px: 2.5, py: 1.2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
          <Box component="img" src="/images/banner-edu.jpg" alt="CRT" sx={{ width: 72, height: 46, borderRadius: 1.5, objectFit: 'cover' }} />
          <Typography variant="body2" fontWeight={700} color={COLORS.navy}>"Learn. Practice. Get Placed."</Typography>
        </Paper>
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Paper sx={{ p: 2.5, height: '100%' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>Training Modules</Typography>
              <Button size="small" onClick={() => navigate('/readiness')} sx={{ color: COLORS.primary }}>View All →</Button>
            </Box>
            <Box display="flex" flexDirection="column" gap={1.2}>
              {modules.map((m) => (
                <Box key={m.name} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.2, borderRadius: 2, border: '1px solid #e5eaf2' }}>
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <Box sx={{ width: 34, height: 34, borderRadius: 1.5, bgcolor: m.bg, color: m.col, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      {m.icon}
                    </Box>
                    <Box>
                      <Typography variant="body2" fontWeight={700}>{m.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{m.sub}</Typography>
                    </Box>
                  </Box>
                  <Chip
                    label={m.status}
                    size="small"
                    sx={{
                      height: 22, fontSize: 11, fontWeight: 700,
                      bgcolor: m.status === 'Completed' ? '#ECFDF5' : m.status === 'In Progress' ? '#EFF6FF' : '#f1f5f9',
                      color: m.status === 'Completed' ? COLORS.success : m.status === 'In Progress' ? COLORS.primary : '#64748b',
                    }}
                  />
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }} display="flex" flexDirection="column" gap={2.5}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Current Practice Session</Typography>
            <Paper elevation={0} sx={{ p: 2.5, bgcolor: '#eff6ff', borderColor: '#bfdbfe', textAlign: 'center' }}>
              <TrackChangesIcon sx={{ fontSize: 44, color: COLORS.primary, mb: 1 }} />
              <Typography variant="subtitle1" fontWeight={700}>Aptitude Practice Test</Typography>
              <Typography variant="caption" color="text.secondary" display="block" mb={2}>Time: 30 mins • Questions: 30</Typography>
              <Button
                fullWidth
                variant="contained"
                startIcon={<PlayArrowIcon />}
                onClick={() => Swal.fire({ icon: 'info', title: 'Starting Aptitude Practice Test...' })}
                sx={{ bgcolor: COLORS.primary }}
              >
                Start Test
              </Button>
            </Paper>
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Your CRT Progress</Typography>
            <Box display="flex" alignItems="center" gap={3}>
              <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                <CircularProgress variant="determinate" value={75} size={90} thickness={5} sx={{ color: COLORS.primary }} />
                <Box sx={{ inset: 0, position: 'absolute', display: 'grid', placeItems: 'center' }}>
                  <Typography variant="h6" fontWeight={800}>75%</Typography>
                </Box>
              </Box>
              <Box flexGrow={1}>
                <Typography variant="body2" fontWeight={700}>Overall Readiness</Typography>
                <Chip label="✓ Good" size="small" sx={{ bgcolor: '#ECFDF5', color: COLORS.success, fontWeight: 700, height: 20, my: 0.5 }} />
                <Typography variant="caption" display="block" color="text.secondary">Completed Modules: <b>6 / 8</b></Typography>
                <LinearProgress variant="determinate" value={75} sx={{ mt: 0.5, height: 6, borderRadius: 99 }} />
              </Box>
            </Box>
          </Paper>

          <Paper sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" fontWeight={700} mb={1.5}>Top Skills</Typography>
            <Grid container spacing={1} textAlign="center">
              {[
                ['Reasoning', '92%', '#F3F0FF', COLORS.purple],
                ['Aptitude', '90%', '#EFF6FF', COLORS.primary],
                ['Verbal', '88%', '#ECFDF5', COLORS.success],
                ['Coding', '85%', '#FEF3C7', COLORS.warning],
              ].map(([lbl, val, bg, col]) => (
                <Grid key={lbl} size={3}>
                  <Box sx={{ p: 1, borderRadius: 2, bgcolor: bg }}>
                    <Typography variant="caption" display="block" fontWeight={600}>{lbl}</Typography>
                    <Typography variant="subtitle2" fontWeight={800} color={col}>{val}</Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }} display="flex" flexDirection="column" gap={2.5}>
          <Paper sx={{ p: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>Upcoming CRT Sessions</Typography>
              <Button size="small" onClick={() => navigate('/readiness')} sx={{ color: COLORS.primary }}>View All →</Button>
            </Box>
            <Box display="flex" flexDirection="column" gap={1.5}>
              {sessions.map((s) => (
                <Box key={s.title} display="flex" justifyContent="space-between" alignItems="center">
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <Paper elevation={0} sx={{ width: 44, py: 0.5, textAlign: 'center', bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
                      <Typography variant="caption" display="block" fontWeight={700} color={COLORS.primary} lineHeight={1}>{s.month}</Typography>
                      <Typography variant="subtitle2" fontWeight={800} color={COLORS.navy} lineHeight={1.2}>{s.day}</Typography>
                    </Paper>
                    <Box>
                      <Typography variant="body2" fontWeight={700}>{s.title}</Typography>
                      <Typography variant="caption" color="text.secondary">{s.time}</Typography>
                    </Box>
                  </Box>
                  <Button size="small" variant="outlined" onClick={() => Swal.fire({ icon: 'success', title: `Joined ${s.title}`, timer: 1400, showConfirmButton: false })}>Join</Button>
                </Box>
              ))}
            </Box>
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={1.5}>Study Tips</Typography>
            <Box display="flex" flexDirection="column" gap={1}>
              {[
                'Practice daily to improve speed and accuracy.',
                'Focus on weak topics like Reasoning and Verbal Ability.',
                'Take mock tests regularly.',
              ].map((tip) => (
                <Box key={tip} display="flex" alignItems="center" gap={1}>
                  <CheckCircleIcon fontSize="small" sx={{ color: COLORS.success }} />
                  <Typography variant="caption">{tip}</Typography>
                </Box>
              ))}
            </Box>
          </Paper>

          <Paper sx={{ p: 2.5, bgcolor: '#fef3c7', borderColor: '#fde68a', display: 'flex', alignItems: 'center', gap: 2 }}>
            <EmojiEventsIcon sx={{ fontSize: 40, color: COLORS.warning }} />
            <Box>
              <Typography variant="subtitle2" fontWeight={800}>You're on the right track!</Typography>
              <Typography variant="caption" color="text.secondary">Keep going towards your dream job.</Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
