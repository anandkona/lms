import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Box, Button, Chip, Divider, Grid2 as Grid, IconButton, LinearProgress, Paper, Radio, RadioGroup, FormControlLabel, Typography } from '@mui/material';
import Swal from 'sweetalert2';
import QuizIcon from '@mui/icons-material/Quiz';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BarChartIcon from '@mui/icons-material/BarChart';
import LaptopMacIcon from '@mui/icons-material/LaptopMac';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import StorageIcon from '@mui/icons-material/Storage';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { examsData } from '../data/dashboardData';
import { COLORS } from '../theme/theme';

const examStats = [
  { title: 'Total Exams', value: '8', trend: '↑ +1', color: COLORS.primary, bg: '#EFF6FF', icon: <CalendarTodayIcon /> },
  { title: 'Upcoming Exams', value: '3', trend: '↑ +0', color: COLORS.purple, bg: '#F3F0FF', icon: <EmojiEventsIcon /> },
  { title: 'Completed Exams', value: '5', trend: '↑ +1', color: COLORS.success, bg: '#ECFDF5', icon: <CheckCircleIcon /> },
  { title: 'Average Score', value: '82%', trend: '↑ +2%', color: COLORS.warning, bg: '#FEF3C7', icon: <BarChartIcon /> },
];

const highlightedDays = new Set([12, 15, 18]);

const sampleQuestions = [
  {
    q: 'Which of the following best describes polymorphism in Object-Oriented Programming?',
    options: [
      'Binding data and methods into a single unit',
      'Ability of an object to take on many forms',
      'Hiding internal implementation details',
      'Deriving a new class from an existing class',
    ],
    answer: 1,
  },
  {
    q: 'What is the time complexity of binary search on a sorted array of size n?',
    options: ['O(n)', 'O(n log n)', 'O(log n)', 'O(1)'],
    answer: 2,
  },
  {
    q: 'Which SQL command is used to remove all rows from a table without logging individual row deletions?',
    options: ['DELETE', 'DROP', 'TRUNCATE', 'REMOVE'],
    answer: 2,
  },
  {
    q: 'In Python, which data structure is immutable?',
    options: ['List', 'Dictionary', 'Set', 'Tuple'],
    answer: 3,
  },
  {
    q: 'Which layer of the OSI model is responsible for routing packets across networks?',
    options: ['Data Link Layer', 'Network Layer', 'Transport Layer', 'Session Layer'],
    answer: 1,
  },
];

export default function Exams() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('Upcoming Exams');
  const [calDate, setCalDate] = useState(() => new Date(2026, 11, 1));
  const [selectedDay, setSelectedDay] = useState(12);

  const [examStarted, setExamStarted] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  const monthLabel = calDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  if (id) {
    const exam = examsData.find((e) => String(e.id) === String(id)) || examsData[0];
    const totalQ = sampleQuestions.length;
    const answeredCount = Object.keys(answers).length;
    const correctCount = sampleQuestions.reduce((acc, item, idx) => (answers[idx] === item.answer ? acc + 1 : acc), 0);
    const scorePct = Math.round((correctCount / totalQ) * 100);

    const handleSubmitExam = async () => {
      const res = await Swal.fire({
        title: 'Submit Exam?',
        text: `You have answered ${answeredCount} of ${totalQ} questions.`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: COLORS.primary,
        confirmButtonText: 'Yes, Submit',
      });
      if (res.isConfirmed) {
        setSubmitted(true);
        Swal.fire({
          icon: 'success',
          title: 'Exam Submitted!',
          text: `You scored ${scorePct}% (${correctCount}/${totalQ} correct).`,
          confirmButtonColor: COLORS.primary,
        });
      }
    };

    return (
      <Box display="flex" flexDirection="column" gap={2.5}>
        <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
          <Box display="flex" alignItems="center" gap={1.5}>
            <IconButton onClick={() => navigate('/exams')} sx={{ bgcolor: '#eff6ff', color: COLORS.primary }}>
              <ArrowBackIcon />
            </IconButton>
            <Box>
              <Typography variant="h5" fontWeight={800}>{exam.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {exam.month} {exam.day}, 2026 • {exam.time} • Duration: {exam.duration}
              </Typography>
            </Box>
          </Box>
          <Box display="flex" alignItems="center" gap={1}>
            <Chip icon={<AccessTimeIcon />} label={exam.duration} color="primary" variant="outlined" sx={{ fontWeight: 700 }} />
            <Chip label={submitted ? 'Completed' : examStarted ? 'In Progress' : 'Ready to Start'} color={submitted ? 'success' : 'primary'} sx={{ fontWeight: 700 }} />
          </Box>
        </Box>

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, lg: 8 }}>
            {!examStarted ? (
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" fontWeight={700} mb={1.5}>Exam Instructions</Typography>
                <Box component="ul" sx={{ pl: 2.5, m: 0, color: 'text.secondary', '& li': { mb: 1 } }}>
                  <li>Total Questions: <strong>{totalQ} Multiple Choice Questions</strong> (100 Marks).</li>
                  <li>Duration: <strong>{exam.duration}</strong>. Ensure a stable internet connection.</li>
                  <li>No negative marking for incorrect answers.</li>
                  <li>You can navigate between questions using the Question Palette before submitting.</li>
                </Box>
                <Divider sx={{ my: 2.5 }} />
                <Typography variant="subtitle2" fontWeight={700} mb={1}>Topics Covered</Typography>
                <Box display="flex" gap={1} flexWrap="wrap" mb={3}>
                  {['Core Concepts', 'Problem Solving', 'Data Structures', 'Algorithms', 'System Design'].map((topic) => (
                    <Chip key={topic} label={topic} size="small" sx={{ bgcolor: '#eff6ff', color: COLORS.primary, fontWeight: 600 }} />
                  ))}
                </Box>
                <Box display="flex" gap={1.5}>
                  <Button variant="contained" size="large" startIcon={<PlayArrowIcon />} onClick={() => setExamStarted(true)}>
                    Start Exam Now
                  </Button>
                  <Button variant="outlined" size="large" onClick={() => navigate('/exams')}>
                    Back to Exams
                  </Button>
                </Box>
              </Paper>
            ) : submitted ? (
              <Paper sx={{ p: 3, textAlign: 'center' }}>
                <AssignmentTurnedInIcon sx={{ fontSize: 56, color: COLORS.success, mb: 1 }} />
                <Typography variant="h5" fontWeight={800} mb={0.5}>Exam Completed!</Typography>
                <Typography variant="body2" color="text.secondary" mb={3}>
                  Your responses for {exam.title} have been recorded.
                </Typography>
                <Grid container spacing={2} justifyContent="center" mb={3}>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography variant="caption" color="text.secondary">Score</Typography>
                      <Typography variant="h4" fontWeight={800} color="primary">{scorePct}%</Typography>
                    </Paper>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography variant="caption" color="text.secondary">Correct</Typography>
                      <Typography variant="h4" fontWeight={800} color="success.main">{correctCount}/{totalQ}</Typography>
                    </Paper>
                  </Grid>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography variant="caption" color="text.secondary">Grade</Typography>
                      <Typography variant="h4" fontWeight={800}>{scorePct >= 85 ? 'A+' : scorePct >= 70 ? 'A' : 'B'}</Typography>
                    </Paper>
                  </Grid>
                </Grid>
                <Box display="flex" justifyContent="center" gap={1.5}>
                  <Button variant="contained" onClick={() => navigate('/results')}>View All Results</Button>
                  <Button variant="outlined" onClick={() => navigate('/exams')}>Back to Exams</Button>
                </Box>
              </Paper>
            ) : (
              <Paper sx={{ p: 3 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5}>
                  <Typography variant="subtitle2" fontWeight={700} color="primary">
                    Question {currentQ + 1} of {totalQ}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {answeredCount} / {totalQ} Answered
                  </Typography>
                </Box>
                <LinearProgress variant="determinate" value={((currentQ + 1) / totalQ) * 100} sx={{ height: 8, borderRadius: 4, mb: 3 }} />
                <Typography variant="h6" fontWeight={700} mb={2}>
                  {sampleQuestions[currentQ].q}
                </Typography>
                <RadioGroup
                  value={answers[currentQ] ?? ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [currentQ]: Number(e.target.value) }))}
                >
                  {sampleQuestions[currentQ].options.map((opt, idx) => (
                    <Paper
                      key={opt}
                      variant="outlined"
                      sx={{
                        mb: 1.2,
                        px: 2,
                        py: 0.8,
                        borderColor: answers[currentQ] === idx ? COLORS.primary : 'divider',
                        bgcolor: answers[currentQ] === idx ? '#eff6ff' : 'transparent',
                      }}
                    >
                      <FormControlLabel value={idx} control={<Radio />} label={opt} sx={{ width: '100%', m: 0 }} />
                    </Paper>
                  ))}
                </RadioGroup>
                <Box display="flex" justifyContent="space-between" mt={3}>
                  <Button variant="outlined" disabled={currentQ === 0} onClick={() => setCurrentQ((q) => q - 1)}>
                    Previous
                  </Button>
                  <Box display="flex" gap={1.5}>
                    {currentQ < totalQ - 1 ? (
                      <Button variant="contained" onClick={() => setCurrentQ((q) => q + 1)}>
                        Next Question
                      </Button>
                    ) : (
                      <Button variant="contained" color="success" onClick={handleSubmitExam}>
                        Submit Exam
                      </Button>
                    )}
                  </Box>
                </Box>
              </Paper>
            )}
          </Grid>

          <Grid size={{ xs: 12, lg: 4 }}>
            <Paper sx={{ p: 2.5, mb: 2.5 }}>
              <Typography variant="h6" fontWeight={700} mb={1.5}>Exam Overview</Typography>
              <Box display="flex" flexDirection="column" gap={1.2}>
                <Box display="flex" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Total Questions</Typography>
                  <Typography variant="body2" fontWeight={700}>{totalQ}</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Maximum Marks</Typography>
                  <Typography variant="body2" fontWeight={700}>100</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Passing Score</Typography>
                  <Typography variant="body2" fontWeight={700}>40%</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Duration</Typography>
                  <Typography variant="body2" fontWeight={700}>{exam.duration}</Typography>
                </Box>
              </Box>
            </Paper>

            {examStarted && !submitted && (
              <Paper sx={{ p: 2.5 }}>
                <Typography variant="h6" fontWeight={700} mb={1.5}>Question Palette</Typography>
                <Box display="flex" gap={1} flexWrap="wrap">
                  {sampleQuestions.map((_, idx) => {
                    const isAnswered = answers[idx] !== undefined;
                    const isCurrent = currentQ === idx;
                    return (
                      <Button
                        key={idx}
                        size="small"
                        variant={isCurrent ? 'contained' : isAnswered ? 'outlined' : 'text'}
                        color={isAnswered ? 'success' : 'primary'}
                        onClick={() => setCurrentQ(idx)}
                        sx={{ minWidth: 40, fontWeight: 700 }}
                      >
                        {idx + 1}
                      </Button>
                    );
                  })}
                </Box>
              </Paper>
            )}
          </Grid>
        </Grid>
      </Box>
    );
  }

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <QuizIcon sx={{ fontSize: 36, color: COLORS.primary }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>Exams</Typography>
            <Typography variant="body2" color="text.secondary">Take exams, view results and track your performance</Typography>
          </Box>
        </Box>
        <Paper sx={{ px: 2.5, py: 1.2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
          <Box component="img" src="/images/banner-edu.jpg" alt="Exams" sx={{ width: 72, height: 46, borderRadius: 1.5, objectFit: 'cover' }} />
          <Typography variant="body2" fontWeight={700} color={COLORS.navy}>"Give your best, Achieve more."</Typography>
        </Paper>
      </Box>

      <Grid container spacing={2.5}>
        {examStats.map((s) => (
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
        {['Upcoming Exams', 'Past Exams', 'Scheduled Exams', 'Results'].map((t) => (
          <Button
            key={t}
            size="small"
            variant={tab === t ? 'contained' : 'outlined'}
            onClick={() => (t === 'Results' ? navigate('/results') : setTab(t))}
            sx={tab === t ? { bgcolor: COLORS.primary } : {}}
          >
            {t}
          </Button>
        ))}
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 8 }} display="flex" flexDirection="column" gap={2.5}>
          <Paper sx={{ p: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>{tab}</Typography>
              <Button size="small" onClick={() => setTab('Upcoming Exams')} sx={{ color: COLORS.primary }}>View All →</Button>
            </Box>
            <Box display="flex" flexDirection="column" gap={1.5}>
              {examsData.map((ex) => (
                <Box
                  key={ex.id}
                  sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5, p: 1.5, borderRadius: 2, border: '1px solid #e5eaf2' }}
                >
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <Paper elevation={0} sx={{ width: 48, py: 0.7, textAlign: 'center', bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
                      <Typography variant="caption" display="block" fontWeight={700} color={COLORS.primary} lineHeight={1}>{ex.month}</Typography>
                      <Typography variant="subtitle1" fontWeight={800} color={COLORS.navy} lineHeight={1.2}>{ex.day}</Typography>
                    </Paper>
                    <Box>
                      <Typography variant="body2" fontWeight={700}>{ex.title}</Typography>
                      <Typography variant="caption" color="text.secondary">{ex.time} • {ex.duration}</Typography>
                    </Box>
                  </Box>
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <Chip icon={<LaptopMacIcon sx={{ fontSize: 15 }} />} label="Online Exam" size="small" sx={{ bgcolor: '#eff6ff', color: COLORS.primary, fontWeight: 600 }} />
                    <Button
                      size="small"
                      variant={ex.primary ? 'contained' : 'outlined'}
                      startIcon={ex.primary ? <PlayArrowIcon /> : null}
                      onClick={() => navigate(`/exams/${ex.id}`)}
                      sx={ex.primary ? { bgcolor: COLORS.primary } : {}}
                    >
                      {ex.primary ? 'Start Exam' : 'View Details'}
                    </Button>
                  </Box>
                </Box>
              ))}
            </Box>
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={1.5}>Exam Instructions</Typography>
            <Box display="flex" flexDirection="column" gap={1}>
              {[
                'Read all questions carefully before answering.',
                'Do not switch tabs during the exam.',
                'Submit before time to avoid loss of marks.',
              ].map((rule) => (
                <Box key={rule} display="flex" alignItems="center" gap={1}>
                  <CheckCircleIcon fontSize="small" sx={{ color: COLORS.primary }} />
                  <Typography variant="body2">{rule}</Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }} display="flex" flexDirection="column" gap={2.5}>
          <Paper sx={{ p: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
              <Typography variant="h6" fontWeight={700}>Exam Calendar</Typography>
              <Box>
                <IconButton size="small" onClick={() => setCalDate(new Date(year, month - 1, 1))}><ChevronLeftIcon fontSize="small" /></IconButton>
                <IconButton size="small" onClick={() => setCalDate(new Date(year, month + 1, 1))}><ChevronRightIcon fontSize="small" /></IconButton>
              </Box>
            </Box>
            <Typography variant="body2" fontWeight={600} color="text.secondary" mb={2}>{monthLabel}</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.8, textAlign: 'center' }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <Typography key={d} variant="caption" fontWeight={700} color="text.secondary">{d}</Typography>
              ))}
              {Array.from({ length: firstDayOfWeek }, (_, i) => (
                <Box key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const isExam = month === 11 && year === 2026 && highlightedDays.has(day);
                const isSelected = selectedDay === day;
                return (
                  <Box
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    sx={{
                      py: 0.7,
                      borderRadius: '50%',
                      fontSize: 13,
                      cursor: 'pointer',
                      fontWeight: isExam || isSelected ? 700 : 500,
                      bgcolor: isSelected ? COLORS.primary : isExam ? '#dbeafe' : 'transparent',
                      color: isSelected ? '#fff' : isExam ? COLORS.primary : 'text.primary',
                      transition: 'all 0.16s ease',
                      '&:hover': {
                        bgcolor: isSelected ? COLORS.primary : '#eff6ff',
                        transform: 'scale(1.08)',
                      },
                    }}
                  >
                    {day}
                  </Box>
                );
              })}
            </Box>
          </Paper>

          <Paper sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" fontWeight={700} mb={1.5}>Quick Actions</Typography>
            <Grid container spacing={1}>
              {[
                ['Take Mock Test', <PlayArrowIcon fontSize="small" />, '/exams/1'],
                ['Question Bank', <StorageIcon fontSize="small" />, '/courses'],
                ['View Results', <BarChartIcon fontSize="small" />, '/results'],
              ].map(([label, icon, path]) => (
                <Grid key={label} size={4}>
                  <Button
                    fullWidth
                    onClick={() => navigate(path)}
                    sx={{ flexDirection: 'column', py: 1.5, gap: 0.6, fontSize: 11, bgcolor: '#f8fafc', border: '1px solid #e5eaf2', color: COLORS.navy }}
                  >
                    {icon}
                    {label}
                  </Button>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
