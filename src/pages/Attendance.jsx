import React, { useState } from 'react';
import {
  Box, Button, Chip, CircularProgress, Grid2 as Grid, IconButton,
  LinearProgress, Paper, Typography
} from '@mui/material';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ClassIcon from '@mui/icons-material/Class';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { COLORS } from '../theme/theme';

const trendData = [
  { month: 'Jul', yours: 85, avg: 75 },
  { month: 'Aug', yours: 88, avg: 78 },
  { month: 'Sep', yours: 90, avg: 80 },
  { month: 'Oct', yours: 92, avg: 83 },
  { month: 'Nov', yours: 90, avg: 80 },
  { month: 'Dec', yours: 91, avg: 81 },
];

const subjectAttendance = [
  { name: 'Java Programming', pct: 95, color: COLORS.primary },
  { name: 'Database Systems', pct: 88, color: COLORS.purple },
  { name: 'Python for Data Science', pct: 92, color: COLORS.success },
  { name: 'Computer Networks', pct: 85, color: COLORS.warning },
];

const activities = [
  { text: 'Attendance marked for Java Programming (Dec 10, 2026)', time: '2 hours ago', color: COLORS.success },
  { text: 'Attendance updated for Database Systems (Dec 08, 2026)', time: '2 days ago', color: COLORS.primary },
  { text: 'Holiday on Dec 25, 2026 (Christmas)', time: '4 days ago', color: COLORS.purple },
];

export default function Attendance() {
  const [calDate, setCalDate] = useState(() => new Date(2026, 11, 1));
  const [selectedDay, setSelectedDay] = useState(12);
  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const monthLabel = calDate.toLocaleString('en-US', { month: 'short', year: 'numeric' });
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <EventAvailableIcon sx={{ fontSize: 36, color: COLORS.primary }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>Attendance</Typography>
            <Typography variant="body2" color="text.secondary">Track your attendance and view your attendance history</Typography>
          </Box>
        </Box>
        <Paper sx={{ px: 2.5, py: 1.2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
          <Box component="img" src="/images/banner-edu.jpg" alt="Attendance" sx={{ width: 72, height: 46, borderRadius: 1.5, objectFit: 'cover' }} />
          <Typography variant="body2" fontWeight={700} color={COLORS.navy}>"Attend today, Achieve tomorrow."</Typography>
        </Paper>
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Paper sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ position: 'relative', display: 'inline-flex' }}>
              <CircularProgress variant="determinate" value={91} size={56} thickness={5} sx={{ color: COLORS.primary }} />
              <Box sx={{ inset: 0, position: 'absolute', display: 'grid', placeItems: 'center' }}>
                <Typography variant="caption" fontWeight={800}>91%</Typography>
              </Box>
            </Box>
            <Box>
              <Typography variant="body2" fontWeight={700}>Overall Attendance</Typography>
              <Typography variant="caption" sx={{ color: COLORS.success, fontWeight: 700 }}>✓ Excellent!</Typography>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Paper sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 46, height: 46, borderRadius: '50%', bgcolor: '#EFF6FF', color: COLORS.primary, display: 'grid', placeItems: 'center' }}><ClassIcon /></Box>
            <Box>
              <Typography variant="body2" color="text.secondary">Classes Attended</Typography>
              <Typography variant="h4" fontWeight={800}>45 / 50</Typography>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Paper sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 46, height: 46, borderRadius: '50%', bgcolor: '#F3F0FF', color: COLORS.purple, display: 'grid', placeItems: 'center' }}><CalendarTodayIcon /></Box>
            <Box>
              <Typography variant="body2" color="text.secondary">Classes Missed</Typography>
              <Typography variant="h4" fontWeight={800}>5</Typography>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Paper sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ width: 46, height: 46, borderRadius: '50%', bgcolor: '#ECFDF5', color: COLORS.success, display: 'grid', placeItems: 'center' }}><CheckCircleIcon /></Box>
            <Box flexGrow={1}>
              <Typography variant="body2" color="text.secondary">Attendance</Typography>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h4" fontWeight={800}>91%</Typography>
                <Chip label="↑ +1%" size="small" sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: '#ECFDF5', color: COLORS.success }} />
              </Box>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>Attendance Calendar</Typography>
              <Box display="flex" alignItems="center" gap={0.5}>
                <IconButton size="small" onClick={() => setCalDate(new Date(year, month - 1, 1))}><ChevronLeftIcon fontSize="small" /></IconButton>
                <Typography variant="body2" fontWeight={700}>{monthLabel}</Typography>
                <IconButton size="small" onClick={() => setCalDate(new Date(year, month + 1, 1))}><ChevronRightIcon fontSize="small" /></IconButton>
              </Box>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.8, textAlign: 'center', mb: 2 }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <Typography key={d} variant="caption" fontWeight={700} color="text.secondary">{d}</Typography>
              ))}
              {Array.from({ length: firstDayOfWeek }, (_, i) => <Box key={`e-${i}`} />)}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const isPresent = day === 12 || day === 15;
                const isHoliday = day === 18 || day === 25;
                return (
                  <Box
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    sx={{
                      py: 0.7, borderRadius: '50%', fontSize: 13, cursor: 'pointer',
                      fontWeight: isPresent || isHoliday || selectedDay === day ? 700 : 500,
                      bgcolor: selectedDay === day ? COLORS.primary : isPresent ? '#dbeafe' : isHoliday ? '#dcfce7' : 'transparent',
                      color: selectedDay === day ? '#fff' : isPresent ? COLORS.primary : isHoliday ? '#16a34a' : 'text.primary',
                      transition: 'all 0.16s ease',
                      '&:hover': {
                        bgcolor: selectedDay === day ? COLORS.primary : '#eff6ff',
                        transform: 'scale(1.08)',
                      },
                    }}
                  >
                    {day}
                  </Box>
                );
              })}
            </Box>
            <Box display="flex" justifyContent="center" gap={3}>
              {[['Present', COLORS.primary], ['Absent', '#ef4444'], ['Holiday', COLORS.success]].map(([lbl, col]) => (
                <Box key={lbl} display="flex" alignItems="center" gap={0.6}>
                  <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: col }} />
                  <Typography variant="caption" color="text.secondary">{lbl}</Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Attendance Trend</Typography>
            <Box sx={{ width: '100%', height: 250 }}>
              <ResponsiveContainer>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5eaf2" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Legend />
                  <Line type="monotone" dataKey="yours" name="Your Attendance" stroke={COLORS.primary} strokeWidth={3} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="avg" name="Class Average" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2}>Subject-wise Attendance</Typography>
            <Box display="flex" flexDirection="column" gap={2}>
              {subjectAttendance.map((s) => (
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
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>Recent Activity</Typography>
              <Button size="small" onClick={() => navigate('/analytics')} sx={{ color: COLORS.primary }}>View All →</Button>
            </Box>
            <Box display="flex" flexDirection="column" gap={1.5}>
              {activities.map((a) => (
                <Box key={a.text} display="flex" justifyContent="space-between" alignItems="center" gap={2}>
                  <Box display="flex" alignItems="center" gap={1.2}>
                    <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: a.color, flexShrink: 0 }} />
                    <Typography variant="body2">{a.text}</Typography>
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
