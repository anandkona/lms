import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Chip, Grid2 as Grid, LinearProgress, Paper, Tab, Tabs, TextField, Typography } from '@mui/material';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import AddIcon from '@mui/icons-material/Add';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PersonIcon from '@mui/icons-material/Person';
import LibraryBooksIcon from '@mui/icons-material/LibraryBooks';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { motion } from 'framer-motion';
import { MPaper, hoverLift, rise } from '../../ui/motion';
import { courseColor, CourseBanner, Empty, PageHeader, Ring, Section, StatGrid, StatusChip } from '../../ui/kit';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify } from '../../ui/feedback';
import { db, persist, rows } from '../../demo/db';
import { allLessons, courseProgress, coursesForFaculty, coursesForStudent, learningPath, prereqStatus, save, userName } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';
import { can } from '../../demo/rbac';

const TRACKS = ['Programming', 'Core CS', 'Aptitude', 'Reasoning', 'Verbal', 'Soft Skills'];

export default function Courses() {
  useStore();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const base = { college_admin: '/admin', hod: '/hod', faculty: '/faculty', student: '' }[role] ?? '';
  const write = can(role, 'courses.manage', 'write');
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);

  let list = role === 'student' ? coursesForStudent(user) : role === 'faculty' ? coursesForFaculty(user.id) : rows('courses');
  const enriched = list.map((c) => {
    const p = role === 'student' ? courseProgress(c.id, user.id) : null;
    const state = role === 'student' ? (p === 100 ? 'completed' : p > 0 ? 'ongoing' : 'upcoming') : c.status;
    const lock = role === 'student' ? prereqStatus(c, user.id) : { locked: false, missing: [] };
    return { ...c, p, state, lock, lessons: allLessons(c).length, batches: rows('batch_courses').filter((b) => b.course_id === c.id).length };
  });
  const tabs = role === 'student' ? [['all', 'All courses'], ['ongoing', 'Ongoing'], ['completed', 'Completed'], ['upcoming', 'Not started']] : [['all', 'All courses'], ['published', 'Published'], ['draft', 'Draft']];
  const shown = enriched.filter((c) => (tab === 'all' || c.state === tab) && (!q || `${c.title} ${c.code} ${c.track}`.toLowerCase().includes(q.toLowerCase())));
  const overall = role === 'student' && enriched.length ? Math.round(enriched.reduce((a, c) => a + c.p, 0) / enriched.length) : 0;
  const open = (c) => navigate(`${base}/courses/${c.id}`);

  return (
    <Box>
      <PageHeader icon={<MenuBookIcon />} title={role === 'student' ? 'My Courses' : role === 'faculty' ? 'My Courses' : 'Courses & Curriculum'}
        subtitle={role === 'student' ? 'Access your enrolled courses and track progress' : 'Courses → subjects → modules → chapters → lessons, with versions and prerequisites'}
        quote="Learn today, lead tomorrow." art="books"
        actions={write && role !== 'faculty' && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setForm({ status: 'draft', track: 'Programming', color: '#6C47FF' })}>New course</Button>} />
      <StatGrid items={[
        { label: 'Total courses', value: enriched.length, icon: <MenuBookIcon /> },
        { label: 'Ongoing', value: enriched.filter((c) => c.state === 'ongoing').length, icon: <PlayArrowIcon /> },
        { label: 'Completed', value: enriched.filter((c) => c.p === 100).length, icon: <CheckCircleIcon /> },
        { label: 'Total lessons', value: enriched.reduce((a, c) => a + c.lessons, 0), icon: <LibraryBooksIcon /> },
      ]} />
      <Grid container spacing={2}>
        <Grid size={12}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr minmax(240px, 380px) 1fr' }, alignItems: 'center', gap: 2, mb: 2 }}>
            <Paper sx={{ px: 1, justifySelf: 'start', maxWidth: '100%' }}><Tabs value={tab} onChange={(e, v) => setTab(v)}>{tabs.map(([v, l]) => <Tab key={v} value={v} label={`${l} (${v === 'all' ? enriched.length : enriched.filter((c) => c.state === v).length})`} />)}</Tabs></Paper>
            <TextField size="small" placeholder="Search your courses…" value={q} onChange={(e) => setQ(e.target.value)} fullWidth sx={{ bgcolor: 'background.paper' }} />
          </Box>
          {shown.length ? (
            <Grid container spacing={2} component={motion.div} key={tab + q} initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}>
              {shown.map((c) => (
                <Grid key={c.id} size={{ xs: 12, sm: 6, md: 4, xl: 3 }} component={motion.div} variants={rise}>
                  <MPaper className="lift-card" {...hoverLift} onDoubleClick={() => open(c)} sx={{ overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <Box position="relative">
                      <CourseBanner course={c} height={96} />
                      <Box sx={{ position: 'absolute', left: 10, bottom: 8 }}>{c.lock.locked ? <StatusChip status="pending" label="Locked" /> : <StatusChip status={c.state === 'upcoming' ? 'upcoming' : c.state} label={{ ongoing: 'Ongoing', upcoming: 'Not started' }[c.state]} />}</Box>
                    </Box>
                    <Box p={1.5} display="flex" flexDirection="column" gap={0.75} flexGrow={1}>
                      <Typography fontWeight={600} fontSize={15}>{c.title}</Typography>
                      <Typography variant="body2" color="text.secondary" display="flex" alignItems="center" gap={0.5}><PersonIcon sx={{ fontSize: 16 }} />{userName(c.faculty_id)} · {c.department}</Typography>
                      {role === 'student' ? (
                        <Box display="flex" alignItems="center" gap={1}><LinearProgress variant="determinate" value={c.p} sx={{ flex: 1, height: 7, borderRadius: 4, bgcolor: `${courseColor(c)}26`, '& .MuiLinearProgress-bar': { bgcolor: c.p === 100 ? '#22B573' : courseColor(c) } }} /><Typography variant="body2" fontWeight={600}>{c.p}%</Typography></Box>
                      ) : (
                        <Box display="flex" gap={1} flexWrap="wrap"><Chip size="small" label={c.track} /><Chip size="small" variant="outlined" label={`v${c.version}`} /><Chip size="small" variant="outlined" label={`${c.batches} batches`} /></Box>
                      )}
                      {c.lock.locked && <Typography variant="caption" color="warning.main" fontWeight={600}>Finish first: {c.lock.missing.map((x) => `${x.title} (${x.p}% of ${x.need}%)`).join(', ')}</Typography>}
                      <Box display="flex" alignItems="center" justifyContent="space-between" mt="auto" pt={1}>
                        <Typography variant="caption" color="text.secondary" display="flex" alignItems="center" gap={0.5}><LibraryBooksIcon sx={{ fontSize: 15 }} />{c.lessons} lessons</Typography>
                        {c.lock.locked ? <Button size="small" variant="outlined" disabled startIcon={<LockOutlinedIcon />}>Locked</Button> : <Button size="small" variant={role === 'student' ? 'contained' : 'outlined'} endIcon={role === 'student' ? <PlayArrowIcon /> : null} onClick={() => open(c)}>
                          {role === 'student' ? (c.p === 100 ? 'Review' : c.p ? 'Continue' : 'Start') : write ? 'Open builder' : 'View'}
                        </Button>}
                      </Box>
                    </Box>
                  </MPaper>
                </Grid>
              ))}
            </Grid>
          ) : <Paper><Empty text="No courses here." /></Paper>}
        </Grid>
        {false && role === 'student' && (
          <Grid size={{ xs: 12, lg: 3 }}>
            <Section title="Your learning path" sx={{ mb: 2.5, height: 'auto' }}>
              {learningPath(user).map((c, i, all) => {
                const p = courseProgress(c.id, user.id); const lk = prereqStatus(c, user.id).locked; const done = p >= (Number(c.completion) || 100);
                return (
                  <Box key={c.id} display="flex" gap={1.25} alignItems="flex-start">
                    <Box display="flex" flexDirection="column" alignItems="center" sx={{ pt: 0.25 }}>
                      <Box sx={{ width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700, color: '#fff', bgcolor: done ? '#22B573' : lk ? '#94A3B8' : '#6C47FF' }}>{done ? <CheckCircleIcon sx={{ fontSize: 16 }} /> : lk ? <LockOutlinedIcon sx={{ fontSize: 14 }} /> : i + 1}</Box>
                      {i < all.length - 1 && <Box sx={{ width: 2, height: 22, bgcolor: 'divider' }} />}
                    </Box>
                    <Box minWidth={0} pb={1}>
                      <Typography variant="body2" fontWeight={600} noWrap title={c.title} sx={{ color: lk ? 'text.disabled' : 'text.primary' }}>{c.title}</Typography>
                      <Typography variant="caption" color="text.secondary">{done ? 'Completed' : lk ? 'Locked' : `${p}% done`}</Typography>
                    </Box>
                  </Box>
                );
              })}
            </Section>
            <Section title="Course progress" sx={{ height: 'auto' }}>
              <Box display="flex" alignItems="baseline" justifyContent="space-between" mb={0.5}>
                <Typography variant="body2" color="text.secondary" fontWeight={500}>Overall completion</Typography>
                <Typography variant="h6" fontWeight={700} color="primary.main">{overall}%</Typography>
              </Box>
              <LinearProgress variant="determinate" value={overall} sx={{ height: 6, borderRadius: 3, mb: 1.5, bgcolor: 'rgba(108,71,255,.12)' }} />
              <Box display="flex" flexDirection="column" gap={0.6}>
              {[['Completed', '#22B573', 'completed'], ['In progress', '#6C47FF', 'ongoing'], ['Not started', '#CBD5E1', 'upcoming']].map(([l, c, k]) => (
                <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 1.25, py: 0.5, borderRadius: 1.5, bgcolor: 'action.hover' }}>
                  <Box display="flex" alignItems="center" gap={1}><Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: c }} /><Typography variant="body2" fontWeight={500}>{l}</Typography></Box>
                  <Typography variant="body2" fontWeight={700}>{enriched.filter((x) => x.state === k).length}</Typography>
                </Box>
              ))}
              </Box>
            </Section>
          </Grid>
        )}
      </Grid>
      <FormDialog open={Boolean(form)} title="New course" initial={form || {}} onClose={() => setForm(null)} submitLabel="Create course"
        fields={[{ name: 'title', label: 'Course title', required: true }, { name: 'description', label: 'Description', type: 'textarea' }, { name: 'objectives', label: 'Objectives', type: 'textarea' },
          { name: 'duration_hours', label: 'Duration (hours)', type: 'number', min: 1, max: 500, half: true }, { name: 'completion', label: 'Completion criteria (% lessons)', type: 'number', min: 1, max: 100, half: true }, { name: 'outcomes', label: 'Skill outcomes', type: 'tags' },
          { name: 'code', label: 'Code', required: true, half: true }, { name: 'icon', label: 'Course icon', type: 'file', accept: 'image/*', half: true }, { name: 'track', label: 'Track', type: 'select', options: TRACKS, required: true, half: true },
          { name: 'department', label: 'Department', type: 'select', options: rows('departments').map((d) => d.code), required: true, half: true },
          { name: 'faculty_id', label: 'Faculty', type: 'select', options: rows('users').filter((u) => u.user_type === 'faculty' && u.status === 'active').map((u) => ({ value: u.id, label: u.full_name })), required: true, half: true },
          { name: 'prerequisites', label: 'Prerequisites', type: 'multiselect', options: rows('courses').map((c) => ({ value: c.id, label: c.title })) },
          { name: 'batches', label: 'Assign to batches', type: 'multiselect', options: rows('batches').map((b) => ({ value: b.id, label: b.name })) }]}
        onSubmit={async (f) => {
          if (rows('courses').some((c) => c.code.toUpperCase() === f.code.toUpperCase())) throw new Error('A course with this code already exists');
          if (!await confirm({ title: `Create ${f.title}?`, text: 'It starts as a draft. Add content in the builder, then publish.', ok: 'Create' })) return;
          const c = await save('courses', { description: f.description || '', objectives: f.objectives || '', duration_hours: Number(f.duration_hours) || 0, completion: Number(f.completion) || 100, outcomes: f.outcomes || [], title: f.title, code: f.code.toUpperCase(), track: f.track, department: f.department, faculty_id: Number(f.faculty_id), prerequisites: f.prerequisites || [], image: '', color: '#6C47FF', status: 'draft', version: 1, subjects: [{ name: f.title, modules: [] }] });
          (f.batches || []).forEach((b) => db().batch_courses.push({ id: db().batch_courses.length + 1, college_id: c.college_id, batch_id: b, course_id: c.id }));
          persist();
          notify('Course created'); setForm(null); navigate(`${base}/courses/${c.id}`);
        }} />
    </Box>
  );
}
