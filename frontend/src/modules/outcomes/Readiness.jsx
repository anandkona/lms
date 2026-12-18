import React, { useState } from 'react';
import { Alert, Box, Button, Grid2 as Grid, IconButton, LinearProgress, TextField, Tooltip as MuiTooltip, Typography } from '@mui/material';
import RateReviewIcon from '@mui/icons-material/RateReview';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import WorkIcon from '@mui/icons-material/Work';
import DescriptionIcon from '@mui/icons-material/Description';
import RecordVoiceOverIcon from '@mui/icons-material/RecordVoiceOver';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { Meter, PageHeader, Ring, Section, StatGrid, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import { downloadResumePdf } from '../../ui/exportPdf';
import useStore from '../../ui/useStore';
import { confirm, run } from '../../ui/feedback';
import { rows } from '../../demo/db';
import { TIERS, readinessOf, readinessWeights, recordMockInterview, reviewReadiness, saveResume, skillGaps, useAi, userName } from '../../demo/lms';
import FormDialog from '../../ui/FormDialog';
import { notify } from '../../ui/feedback';
import { useAuth } from '../../auth/AuthContext';

const AREAS = [['aptitude', 'Aptitude'], ['technical', 'Technical'], ['coding', 'Coding'], ['communication', 'Communication']];

/* Module 15 (student): readiness score, tier, skill gaps, resume builder with AI feedback */
export function ReadinessStudent() {
  useStore();
  const { user } = useAuth();
  const r = rows('readiness').find((x) => x.student_id === user.id);
  const rd = readinessOf(r);
  const gaps = skillGaps(r);
  const saved = rows('resumes').find((x) => x.student_id === user.id) || {};
  const [cv, setCv] = useState({ objective: saved.objective || '', education: saved.education || '', projects: saved.projects || '', certifications: saved.certifications || '' });
  const [fb, setFb] = useState('');
  const filled = Object.values(cv).filter((v) => v.trim()).length;
  const resumeScore = Math.round(filled / 4 * 70 + (user.skills?.length ? 20 : 0) + (cv.projects.split('\n').filter(Boolean).length >= 2 ? 10 : 0));
  const tierIdx = TIERS.indexOf(rd.tier);
  return (
    <Box>
      <PageHeader icon={<RocketLaunchIcon />} title="Placement Readiness" subtitle="Track your placement preparation progress and improve your skills" quote="Dream big. Get placed." art="target" />
      <StatGrid items={[
        { label: 'Readiness score', value: `${rd.score}%`, sub: rd.tier, icon: <RocketLaunchIcon /> }, { label: 'Tier', value: `${tierIdx + 1} / ${TIERS.length}`, sub: rd.tier, icon: <WorkIcon /> },
        { label: 'Mock interviews', value: r?.mock_interviews ?? 0, icon: <RecordVoiceOverIcon /> }, { label: 'Resume score', value: `${Math.min(100, resumeScore)} / 100`, icon: <DescriptionIcon /> },
      ]} />
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 4 }}><Section title="Skill readiness overview">
          <Box height={260}><ResponsiveContainer><RadarChart data={AREAS.map(([k, l]) => ({ area: l, v: r?.[k] || 0 }))}><PolarGrid /><PolarAngleAxis dataKey="area" tick={{ fontSize: 12 }} /><PolarRadiusAxis domain={[0, 100]} tick={false} /><Radar dataKey="v" stroke="#4F46E5" fill="#4F46E5" fillOpacity={0.25} /></RadarChart></ResponsiveContainer></Box>
        </Section></Grid>
        <Grid size={{ xs: 12, md: 4 }}><Section title="Skills progress">
          {AREAS.map(([k, l], i) => <Box key={k} mb={1.8}><Box display="flex" justifyContent="space-between"><Typography variant="body2">{l}</Typography><StatusChip status={r?.[k] >= 80 ? 'approved' : r?.[k] >= 65 ? 'active' : 'pending'} label={r?.[k] >= 80 ? 'Strong' : r?.[k] >= 65 ? 'Good' : 'Improve'} /></Box><Meter value={r?.[k] || 0} color={['#4F46E5', '#818CF8', '#22B573', '#F43F5E'][i]} /></Box>)}
          <Typography variant="caption" color="text.secondary" display="block">How the score is calculated: {Object.entries(readinessWeights()).map(([k, v]) => `${k} ${v}%`).join(' · ')}</Typography>
          <Typography variant="caption" color="text.secondary">Tiers: {TIERS.join(' → ')}</Typography>
          {r?.review && <Alert severity="info" sx={{ mt: 1 }}><b>{r.reviewed_by}:</b> {r.review}</Alert>}
        </Section></Grid>
        <Grid size={{ xs: 12, md: 4 }}><Section title="Skill gaps & recommended actions">
          {gaps.length ? gaps.map((g) => <Box key={g.area} py={1} borderBottom="1px solid" borderColor="divider"><Typography variant="body2" fontWeight={600}>{g.area} · {g.score}%</Typography><Typography variant="body2" color="text.secondary">{g.action}</Typography></Box>)
            : <Box display="flex" gap={1}><CheckCircleIcon color="success" /><Typography variant="body2">No gaps below 70%. Keep it up!</Typography></Box>}
        </Section></Grid>
        <Grid size={{ xs: 12, md: 7 }}><Section title="Resume builder" icon={<DescriptionIcon />}>
          <Box display="grid" gap={2}>
            <TextField label="Career objective" multiline minRows={2} value={cv.objective} onChange={(e) => setCv({ ...cv, objective: e.target.value })} />
            <TextField label="Education" value={cv.education} onChange={(e) => setCv({ ...cv, education: e.target.value })} />
            <TextField label="Projects (one per line)" multiline minRows={3} value={cv.projects} onChange={(e) => setCv({ ...cv, projects: e.target.value })} />
            <TextField label="Certifications" value={cv.certifications} onChange={(e) => setCv({ ...cv, certifications: e.target.value })} />
            <Typography variant="body2" color="text.secondary">Skills from your profile: {(user.skills || []).join(', ') || '—'}</Typography>
            <Box display="flex" gap={1} flexWrap="wrap">
              <Button variant="contained" onClick={async () => { if (await confirm({ title: 'Save your resume?', ok: 'Save' })) await run(() => saveResume(cv), 'Resume saved'); }}>Save resume</Button>
              <Button variant="outlined" startIcon={<AutoAwesomeIcon />} onClick={async () => { const t = await run(() => useAi('resume_feedback', cv.projects)); if (t) setFb(t); }}>Get AI feedback</Button>
              <Button onClick={() => run(() => downloadResumePdf({ name: user.full_name, email: user.email, ...cv, skills: user.skills || [] }), 'Resume PDF downloaded')}>Download PDF</Button>
            </Box>
            {fb && <Alert severity="info" sx={{ whiteSpace: 'pre-line' }}>{fb}</Alert>}
          </Box>
        </Section></Grid>
        <Grid size={{ xs: 12, md: 5 }}><Section title="Mock interviews">{rows('mock_interviews').filter((m) => m.student_id === user.id).map((m) => <Box key={m.id} py={0.8} borderBottom="1px solid" borderColor="divider"><Typography variant="body2" fontWeight={600}>{m.type} · {m.score}/100 · {m.interviewer}</Typography><Typography variant="caption" color="text.secondary">{m.at} · {m.feedback}</Typography></Box>)}</Section>
          <Box mt={2.5} /><Section title="Readiness tier"><Ring value={rd.score} label={rd.tier} />
            <Box mt={2}>{TIERS.map((t, i) => <Box key={t} display="flex" alignItems="center" gap={1} py={0.4}><CheckCircleIcon fontSize="small" color={i <= tierIdx ? 'success' : 'disabled'} /><Typography variant="body2" fontWeight={i === tierIdx ? 600 : 400}>{t}</Typography></Box>)}</Box>
          </Section></Grid>
      </Grid>
    </Box>
  );
}

/* Module 15 (staff): readiness across students */
export function ReadinessStaff() {
  useStore();
  const { role, user } = useAuth();
  let students = rows('users').filter((u) => u.user_type === 'student' && u.status === 'active');
  if (role === 'hod') students = students.filter((s) => s.department === user.department);
  const list = students.map((s) => { const r = rows('readiness').find((x) => x.student_id === s.id); return { ...s, r, ...readinessOf(r), gaps: skillGaps(r).map((g) => g.area).join(', ') }; });
  const dist = TIERS.map((t) => ({ t, n: list.filter((s) => s.tier === t).length }));
  const [mock, setMock] = useState(null);
  const [rev, setRev] = useState(null);
  const [expandedGaps, setExpandedGaps] = useState({});
  return (
    <Box>
      <PageHeader icon={<RocketLaunchIcon />} title="Placement Readiness" subtitle="Aggregated aptitude, technical, coding and communication scores, tiers and skill gaps" quote="Every student placement-ready." art="target" />
      <Grid container spacing={2} mb={2.5}>
        <Grid size={{ xs: 12, md: 7 }}><Section title="Students by tier"><Box height={240}><ResponsiveContainer><BarChart data={dist}><CartesianGrid strokeDasharray="3 3" stroke="#E5EAF2" /><XAxis dataKey="t" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="n" name="Students" fill="#4F46E5" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></Box></Section></Grid>
        <Grid size={{ xs: 12, md: 5 }}><Section title="Average by area">{AREAS.map(([k, l], i) => { const v = list.length ? Math.round(list.reduce((s, x) => s + (x.r?.[k] || 0), 0) / list.length) : 0; return <Box key={k} mb={1.6}><Typography variant="body2">{l}</Typography><Meter value={v} color={['#4F46E5', '#818CF8', '#22B573', '#F43F5E'][i]} /></Box>; })}</Section></Grid>
      </Grid>
      <DataTable rows={list} exportName="readiness" filters={[{ key: 'tier', label: 'Tier', options: TIERS }, { key: 'department', label: 'Dept', options: [...new Set(list.map((s) => s.department))] }]}
        columns={[{ key: 'full_name', label: 'Student' }, { key: 'roll_number', label: 'Roll no.' }, { key: 'department', label: 'Dept' }, ...AREAS.map(([k, l]) => ({ key: k, label: l, value: (s) => s.r?.[k] ?? 0 })),
        { key: 'score', label: 'Score', render: (s) => <Meter value={s.score} /> }, { key: 'tier', label: 'Tier', render: (s) => <StatusChip status={['Placement Ready', 'Advanced'].includes(s.tier) ? 'approved' : 'pending'} label={s.tier} /> }, { key: 'mocks', label: 'Mock interviews', value: (s) => s.r?.mock_interviews || 0 }, { key: 'gaps', label: 'Skill gaps', render: (s) => { const open = Boolean(expandedGaps[s.id]); return s.gaps ? <Typography variant="body2" noWrap={!open} onClick={(e) => { e.stopPropagation(); setExpandedGaps((p) => ({ ...p, [s.id]: !p[s.id] })); }} sx={{ maxWidth: open ? 260 : 140, cursor: 'pointer', '&:hover': { color: 'primary.main' } }}>{s.gaps}</Typography> : '—'; } }]}
        actions={role !== 'hod' ? (s) => <Box display="flex" gap={0.5} justifyContent="flex-end"><MuiTooltip title="Mock interview"><IconButton size="small" color="primary" onClick={() => setMock(s)}><RecordVoiceOverIcon fontSize="small" /></IconButton></MuiTooltip><MuiTooltip title="Review"><IconButton size="small" onClick={() => setRev(s)}><RateReviewIcon fontSize="small" /></IconButton></MuiTooltip></Box> : undefined} />
      <FormDialog open={Boolean(mock)} title={`Record mock interview · ${mock?.full_name}`} initial={{ type: 'Technical' }} onClose={() => setMock(null)} submitLabel="Save"
        fields={[{ name: 'type', label: 'Interview type', type: 'select', options: ['Technical', 'HR', 'Group discussion', 'Managerial'], half: true }, { name: 'score', label: 'Score (0–100)', type: 'number', min: 0, max: 100, required: true, half: true }, { name: 'feedback', label: 'Feedback for the student', type: 'textarea', required: true }]}
        onSubmit={async (f) => { if (!await confirm({ title: 'Save this mock interview?', text: 'It updates the communication score and readiness tier.', ok: 'Save' })) return; await recordMockInterview({ ...f, student_id: mock.id }); notify('Recorded'); setMock(null); }} />
      <FormDialog open={Boolean(rev)} title={`Review readiness · ${rev?.full_name}`} initial={{ note: rev?.r?.review || '' }} onClose={() => setRev(null)} submitLabel="Save review"
        fields={[{ name: 'note', label: 'Review note (visible to the student)', type: 'textarea', required: true }]}
        onSubmit={async (f) => { await reviewReadiness(rev.id, f.note); notify('Review saved'); setRev(null); }} />
      <Typography variant="caption" color="text.secondary" display="block" mt={1}>Last updated for {userName(list[0]?.id)} and {Math.max(0, list.length - 1)} others from assessment results.</Typography>
    </Box>
  );
}
