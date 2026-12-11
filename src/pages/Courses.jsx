import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, Grid2 as Grid, IconButton, InputAdornment, LinearProgress, Paper, TextField, Typography
} from '@mui/material';
import Swal from 'sweetalert2';
import { useAdminControl } from '../context/AdminControlContext';
import SchoolIcon from '@mui/icons-material/School';
import SearchIcon from '@mui/icons-material/Search';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import DownloadIcon from '@mui/icons-material/Download';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { coursesData } from '../data/dashboardData';
import { COLORS } from '../theme/theme';

export default function Courses() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { courses, canManage } = useAdminControl();
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [activeLesson, setActiveLesson] = useState(0);
  const [completedLessons, setCompletedLessons] = useState([0, 1]);
  const [lessons, setLessons] = useState([
    { title: '1. Introduction & Course Overview', duration: '15 mins' },
    { title: '2. Core Architecture & Fundamentals', duration: '28 mins' },
    { title: '3. Hands-on Practical Implementation', duration: '35 mins' },
    { title: '4. Advanced Patterns & Optimization', duration: '40 mins' },
    { title: '5. Mini Project & Assessment', duration: '45 mins' },
  ]);

  if (id) {
    const course = coursesData.find((c) => String(c.id) === String(id)) || coursesData[0];
    const progressPct = Math.round((completedLessons.length / lessons.length) * 100);

    const handleMarkComplete = () => {
      if (!completedLessons.includes(activeLesson)) {
        setCompletedLessons((prev) => [...prev, activeLesson]);
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Lesson marked as completed!',
          showConfirmButton: false,
          timer: 1500,
        });
      }
    };

    return (
      <Box display="flex" flexDirection="column" gap={2.5}>
        <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
          <Box display="flex" alignItems="center" gap={1.5}>
            <IconButton onClick={() => navigate('/courses')} sx={{ bgcolor: '#eff6ff', color: COLORS.primary }}>
              <ArrowBackIcon />
            </IconButton>
            <Box>
              <Typography variant="h5" fontWeight={800}>{course.title}</Typography>
              <Typography variant="body2" color="text.secondary">{course.instructor} • {course.dept}</Typography>
            </Box>
          </Box>
          <Box display="flex" alignItems="center" gap={1}>
            <Chip label={course.status} color="primary" variant="outlined" sx={{ fontWeight: 700 }} />
            <Chip label={`${progressPct}% Completed`} color="success" sx={{ fontWeight: 700 }} />
          </Box>
        </Box>

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <Paper sx={{ overflow: 'hidden', mb: 2.5 }}>
              <Box
                sx={{
                  height: 240,
                  bgcolor: COLORS.navy,
                  backgroundImage: `linear-gradient(rgba(15,39,77,0.72), rgba(15,39,77,0.85)), url(${course.image || '/images/banner-edu.jpg'})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  color: '#fff',
                  p: 3,
                  textAlign: 'center',
                }}
              >
                <Typography variant="overline" sx={{ opacity: 0.85, letterSpacing: 1.2 }}>Now Playing</Typography>
                <Typography variant="h5" fontWeight={800} mb={1}>{lessons[activeLesson].title}</Typography>
                <Typography variant="body2" sx={{ opacity: 0.85, mb: 2 }}>Duration: {lessons[activeLesson].duration}</Typography>
                <Box display="flex" gap={1.5}>
                  <Button variant="contained" startIcon={<PlayArrowIcon />} onClick={handleMarkComplete}>
                    {completedLessons.includes(activeLesson) ? 'Completed' : 'Mark Lesson Complete'}
                  </Button>
                </Box>
              </Box>
            </Paper>

            <Paper sx={{ p: 2.5 }}>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5}>
                <Typography variant="h6" fontWeight={700}>Course Modules</Typography>
                {canManage && (
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<AddIcon />}
                    onClick={async () => {
                      const { value: title } = await Swal.fire({
                        title: 'Add Module',
                        input: 'text',
                        inputPlaceholder: 'Module title...',
                        showCancelButton: true,
                      });
                      if (title) {
                        setLessons((prev) => [...prev, { title: `${prev.length + 1}. ${title}`, duration: '30 mins' }]);
                        Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Module added', showConfirmButton: false, timer: 1400 });
                      }
                    }}
                  >
                    Add Module
                  </Button>
                )}
              </Box>
              <Box display="flex" flexDirection="column" gap={1}>
                {lessons.map((lesson, idx) => {
                  const isDone = completedLessons.includes(idx);
                  const isActive = activeLesson === idx;
                  return (
                    <Paper
                      key={lesson.title}
                      variant="outlined"
                      onClick={() => setActiveLesson(idx)}
                      sx={{
                        p: 1.5,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: 'pointer',
                        borderColor: isActive ? COLORS.primary : 'divider',
                        bgcolor: isActive ? '#eff6ff' : 'transparent',
                        '&:hover': { borderColor: COLORS.primary },
                      }}
                    >
                      <Box display="flex" alignItems="center" gap={1.5}>
                        {isDone ? <CheckCircleIcon color="success" fontSize="small" /> : <RadioButtonUncheckedIcon color="action" fontSize="small" />}
                        <Typography variant="body2" fontWeight={isActive ? 700 : 600}>{lesson.title}</Typography>
                      </Box>
                      <Box display="flex" alignItems="center" gap={1}>
                        <AccessTimeIcon fontSize="inherit" color="action" />
                        <Typography variant="caption" color="text.secondary">{lesson.duration}</Typography>
                        {canManage && lessons.length > 1 && (
                          <IconButton
                            size="small"
                            color="error"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLessons((prev) => prev.filter((_, i) => i !== idx));
                              if (activeLesson >= idx && activeLesson > 0) setActiveLesson(activeLesson - 1);
                            }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        )}
                      </Box>
                    </Paper>
                  );
                })}
              </Box>
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, lg: 4 }}>
            <Paper sx={{ p: 2.5, mb: 2.5 }}>
              <Typography variant="h6" fontWeight={700} mb={1.5}>Course Progress</Typography>
              <Box display="flex" justifyContent="space-between" mb={1}>
                <Typography variant="body2" color="text.secondary">Lessons Completed</Typography>
                <Typography variant="body2" fontWeight={700}>{completedLessons.length} / {lessons.length}</Typography>
              </Box>
              <LinearProgress variant="determinate" value={progressPct} sx={{ height: 8, borderRadius: 4, mb: 1.5 }} />
              <Typography variant="caption" color="text.secondary">
                Keep going! Complete all modules to unlock your course certificate.
              </Typography>
            </Paper>

            <Paper sx={{ p: 2.5 }}>
              <Typography variant="h6" fontWeight={700} mb={1.5}>Course Resources</Typography>
              <Box display="flex" flexDirection="column" gap={1.2}>
                {['Lecture Notes (PDF)', 'Lab Manual & Exercises', 'Source Code Archive'].map((res) => (
                  <Box key={res} display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={500}>{res}</Typography>
                    <Button
                      size="small"
                      startIcon={<DownloadIcon />}
                      onClick={() => Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: `Downloading ${res}`, showConfirmButton: false, timer: 1400 })}
                    >
                      Get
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

  const filtered = courses.filter((c) => {
    const matchStatus = filter === 'All' || c.status === filter;
    const matchSearch = c.title.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const tabs = [
    { key: 'All', label: `All Courses (${courses.length})` },
    { key: 'Ongoing', label: `Ongoing (${courses.filter((c) => c.status === 'Ongoing').length})` },
    { key: 'Completed', label: `Completed (${courses.filter((c) => c.status === 'Completed').length})` },
    { key: 'Upcoming', label: `Upcoming (${courses.filter((c) => c.status === 'Upcoming').length})` },
  ];

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <SchoolIcon sx={{ fontSize: 36, color: COLORS.primary }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>My Courses</Typography>
            <Typography variant="body2" color="text.secondary">Access your enrolled courses and track progress</Typography>
          </Box>
        </Box>
        <Paper sx={{ px: 2.5, py: 1.2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
          <Box component="img" src="/images/banner-edu.jpg" alt="Quote" sx={{ width: 72, height: 46, borderRadius: 1.5, objectFit: 'cover' }} />
          <Typography variant="body2" fontWeight={700} color={COLORS.navy}>"Learn today, Lead tomorrow."</Typography>
        </Paper>
      </Box>

      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" gap={1} flexWrap="wrap">
          {tabs.map((t) => (
            <Button
              key={t.key}
              size="small"
              variant={filter === t.key ? 'contained' : 'outlined'}
              onClick={() => setFilter(t.key)}
              sx={filter === t.key ? { bgcolor: COLORS.primary } : {}}
            >
              {t.label}
            </Button>
          ))}
        </Box>
        <TextField
          size="small"
          placeholder="Search your courses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
          sx={{ minWidth: 240, bgcolor: 'background.paper' }}
        />
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 9 }}>
          <Grid container spacing={2.5}>
            {filtered.map((c) => (
              <Grid key={c.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <Paper sx={{ overflow: 'hidden', borderRadius: 1.5, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <Box>
                    <Box sx={{ position: 'relative' }}>
                      <Box component="img" src={c.image} alt={c.title} sx={{ width: '100%', height: 110, objectFit: 'cover', display: 'block' }} />
                      <Chip
                        label={c.status}
                        size="small"
                        sx={{
                          position: 'absolute', bottom: 8, left: 10, height: 22, fontSize: 11, fontWeight: 700,
                          bgcolor: c.status === 'Completed' ? '#ecfdf5' : c.status === 'Upcoming' ? '#fef3c7' : '#eff6ff',
                          color: c.status === 'Completed' ? '#059669' : c.status === 'Upcoming' ? '#d97706' : COLORS.primary,
                        }}
                      />
                    </Box>
                    <Box sx={{ p: 2 }}>
                      <Typography variant="subtitle1" fontWeight={700}>{c.title}</Typography>
                      <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>{c.instructor} • {c.dept}</Typography>
                      <Box display="flex" justifyContent="space-between" mb={0.5}>
                        <LinearProgress variant="determinate" value={c.progress} sx={{ flexGrow: 1, mr: 1.5, mt: 0.7, height: 6, borderRadius: 99 }} />
                        <Typography variant="caption" fontWeight={700}>{c.progress}%</Typography>
                      </Box>
                    </Box>
                  </Box>
                  <Box sx={{ px: 2, pb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="caption" color="text.secondary" display="flex" alignItems="center" gap={0.5}>
                      {c.lectures ? <><MenuBookIcon sx={{ fontSize: 14 }} /> {c.lectures} Lectures • <AccessTimeIcon sx={{ fontSize: 14 }} /> {c.duration}</> : c.starts ? `Starts: ${c.starts}` : `Score: ${c.score}`}
                    </Typography>
                    <Button
                      size="small"
                      variant={c.status === 'Ongoing' ? 'contained' : 'outlined'}
                      endIcon={c.status === 'Ongoing' ? <PlayArrowIcon /> : null}
                      onClick={() => navigate(`/courses/${c.id}`)}
                      sx={c.status === 'Ongoing' ? { bgcolor: COLORS.primary } : {}}
                    >
                      {c.status === 'Ongoing' ? 'Continue' : c.status === 'Completed' ? 'View Result' : 'View Details'}
                    </Button>
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Grid>

        <Grid size={{ xs: 12, lg: 3 }} display="flex" flexDirection="column" gap={2.5}>
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle1" fontWeight={700} mb={2} textAlign="left">Course Progress</Typography>
            <Box sx={{ position: 'relative', display: 'inline-flex', mb: 2 }}>
              <CircularProgress variant="determinate" value={73} size={110} thickness={5} sx={{ color: COLORS.primary }} />
              <Box sx={{ inset: 0, position: 'absolute', display: 'grid', placeItems: 'center' }}>
                <Typography variant="h5" fontWeight={800}>73%</Typography>
              </Box>
            </Box>
            <Box display="flex" flexDirection="column" gap={0.8} textAlign="left">
              <Box display="flex" justifyContent="space-between"><Typography variant="body2">Completed</Typography><b>1</b></Box>
              <Box display="flex" justifyContent="space-between"><Typography variant="body2">In Progress</Typography><b>4</b></Box>
              <Box display="flex" justifyContent="space-between"><Typography variant="body2">Not Started</Typography><b>1</b></Box>
            </Box>
          </Paper>

          <Paper sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" fontWeight={700} mb={1.5}>Quick Actions</Typography>
            <Box display="flex" flexDirection="column" gap={1}>
              {[
                ['Browse Courses', <MenuBookIcon fontSize="small" />, '/courses'],
                ['View Schedule', <CalendarTodayIcon fontSize="small" />, '/attendance'],
                ['My Certificates', <EmojiEventsIcon fontSize="small" />, '/results'],
                ['Download Notes', <DownloadIcon fontSize="small" />, '/assignments'],
              ].map(([label, icon, path]) => (
                <Button
                  key={label}
                  fullWidth
                  onClick={() => navigate(path)}
                  sx={{
                    justifyContent: 'space-between',
                    px: 1.5,
                    py: 1.1,
                    color: '#172B4D',
                    bgcolor: '#f8fafc',
                    border: '1px solid #e5eaf2',
                    borderRadius: 2,
                    '&:hover': { bgcolor: '#eff6ff', borderColor: '#bfdbfe' },
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1.2}>
                    <Box sx={{ width: 30, height: 30, borderRadius: 1.5, bgcolor: '#eff6ff', color: COLORS.primary, display: 'grid', placeItems: 'center' }}>
                      {icon}
                    </Box>
                    <Typography variant="body2" fontWeight={600}>{label}</Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary">→</Typography>
                </Button>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
