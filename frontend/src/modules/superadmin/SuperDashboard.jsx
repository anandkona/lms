import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Grid2 as Grid, Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import ApartmentIcon from '@mui/icons-material/Apartment';
import GroupsIcon from '@mui/icons-material/Groups';
import SchoolIcon from '@mui/icons-material/School';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import AddBusinessIcon from '@mui/icons-material/AddBusiness';
import AssessmentIcon from '@mui/icons-material/Assessment';
import TuneIcon from '@mui/icons-material/Tune';
import SettingsIcon from '@mui/icons-material/Settings';
import DashboardIcon from '@mui/icons-material/Dashboard';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader, Section, StatGrid, StatusChip } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { db } from '../../demo/db';
import { collegeUsage, subscriptionState } from '../../demo/lms';

const SUB_COLORS = { active: '#22B573', expiring: '#F5A623', grace: '#F59E0B', expired: '#EF4444', suspended: '#94A3B8' };

export default function SuperDashboard() {
  useStore();
  const navigate = useNavigate();
  const colleges = db().colleges.filter((c) => !c.deleted_at);
  const usage = colleges.map((c) => ({ c, u: collegeUsage(c), st: subscriptionState(c) }));
  const students = usage.reduce((a, x) => a + x.u.students, 0), facultyN = usage.reduce((a, x) => a + x.u.faculty, 0);
  const active = usage.filter((x) => ['active', 'expiring'].includes(x.st)).length;
  const growth = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => ({ m, students: Math.round(students * (0.55 + i * 0.09)), faculty: Math.round(facultyN * (0.6 + i * 0.08)) }));
  const subs = Object.entries(usage.reduce((a, x) => ({ ...a, [x.st]: (a[x.st] || 0) + 1 }), {})).map(([k, v]) => ({ name: k, value: v }));
  const plans = Object.fromEntries(db().plans.map((p) => [p.id, p.name]));

  return (
    <Box>
      <PageHeader icon={<DashboardIcon />} title="Welcome, Super Admin" subtitle="Manage colleges, monitor platform usage and keep operations smooth." quote="A brighter learning future, with Agnes." art="building" />
      <StatGrid items={[
        { label: 'Total colleges', value: colleges.length, trend: `${active} active`, icon: <ApartmentIcon /> },
        { label: 'Total students', value: students.toLocaleString('en-IN'), trend: '+8%', icon: <GroupsIcon /> },
        { label: 'Total faculty', value: facultyN.toLocaleString('en-IN'), trend: '+6%', icon: <SchoolIcon /> },
        { label: 'Active subscriptions', value: `${Math.round((active / Math.max(1, colleges.length)) * 100)}%`, trend: `${active}/${colleges.length}`, icon: <WorkspacePremiumIcon /> },
      ]} />
      {usage.filter((x) => ['expiring', 'grace', 'expired'].includes(x.st)).length > 0 && (
        <Paper sx={{ px: 2, py: 1.5, mb: 2.5, borderRadius: 2, border: '1px solid rgba(245,166,35,.35)', borderLeft: '4px solid #F5A623', bgcolor: 'rgba(245,166,35,.06)' }}>
          <Typography variant="subtitle2" fontWeight={700} color="#B45309" mb={0.5}>Attention required</Typography>
          {usage.filter((x) => ['expiring', 'grace', 'expired'].includes(x.st)).map(({ c, st }) => <Typography key={c.id} variant="body2" color="text.secondary">• {c.name}: subscription {st === 'expiring' ? `expires on ${c.ends_at}` : st === 'grace' ? `in grace until ${c.grace_until}` : 'expired, access locked'}</Typography>)}
          {db().tickets.filter((t) => t.status === 'open').length > 0 && <Typography variant="body2" color="text.secondary">• {db().tickets.filter((t) => t.status === 'open').length} open support ticket(s)</Typography>}
          {usage.filter((x) => x.u.students / x.c.max_students >= 0.95).map(({ c }) => <Typography key={`q${c.id}`} variant="body2" color="text.secondary">• {c.name}: student licence above 95% used</Typography>)}
        </Paper>)}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Section title="Platform analytics">
            <Box height={260}>
              <ResponsiveContainer>
                <AreaChart data={growth}>
                  <defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6C47FF" stopOpacity={0.25} /><stop offset="1" stopColor="#6C47FF" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF2" /><XAxis dataKey="m" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} />
                  <Tooltip /><Area type="monotone" dataKey="students" name="Students" stroke="#6C47FF" strokeWidth={3} fill="url(#gs)" />
                  <Area type="monotone" dataKey="faculty" name="Faculty" stroke="#7357E8" strokeWidth={2} fillOpacity={0} />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Section title="Subscription overview" action={<Button size="small" onClick={() => navigate('/super/subscriptions')}>View details →</Button>}>
            <Box height={180}>
              <ResponsiveContainer>
                <PieChart><Pie data={subs} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={2}>{subs.map((s) => <Cell key={s.name} fill={SUB_COLORS[s.name] || '#94A3B8'} />)}</Pie><Tooltip /></PieChart>
              </ResponsiveContainer>
            </Box>
            {subs.map((s) => (
              <Box key={s.name} display="flex" justifyContent="space-between" py={0.4}>
                <Box display="flex" alignItems="center" gap={1}><Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: SUB_COLORS[s.name] }} /><Typography variant="body2" textTransform="capitalize">{s.name}</Typography></Box>
                <Typography variant="body2" fontWeight={600}>{s.value}</Typography>
              </Box>
            ))}
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Section title="Recent colleges" action={<Button size="small" onClick={() => navigate('/super/colleges')}>View all →</Button>}>
            <Table size="small">
              <TableHead><TableRow>{['College', 'Status', 'Plan', 'Expiry', 'Students'].map((h) => <TableCell key={h} sx={{ color: 'text.secondary', fontWeight: 600 }}>{h}</TableCell>)}</TableRow></TableHead>
              <TableBody>
                {usage.slice().sort((a, b) => b.c.created_at.localeCompare(a.c.created_at)).slice(0, 5).map(({ c, u, st }) => (
                  <TableRow key={c.id} hover>
                    <TableCell><Typography variant="body2" fontWeight={600}>{c.name}</Typography><Typography variant="caption" color="text.secondary">{c.location}</Typography></TableCell>
                    <TableCell><StatusChip status={st} /></TableCell><TableCell>{plans[c.plan_id]}</TableCell><TableCell>{c.ends_at}</TableCell><TableCell>{u.students.toLocaleString('en-IN')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Section title="Quick actions">
            <Box display="grid" gridTemplateColumns="1fr 1fr" gap={1.5}>
              {[['Add college', <AddBusinessIcon />, '/super/onboarding'], ['View reports', <AssessmentIcon />, '/super/analytics'], ['Manage licences', <TuneIcon />, '/super/quotas'], ['Platform settings', <SettingsIcon />, '/super/settings']].map(([l, ic, to]) => (
                <Paper key={l} onClick={() => navigate(to)} sx={{ p: 2, textAlign: 'center', cursor: 'pointer', bgcolor: '#F3F0FF', border: 'none', '&:hover': { bgcolor: '#EDE7FF' }, '& svg': { color: '#6C47FF', fontSize: 28 } }}>
                  {ic}<Typography variant="body2" fontWeight={600} mt={0.5}>{l}</Typography>
                </Paper>
              ))}
            </Box>
          </Section>
        </Grid>
      </Grid>
    </Box>
  );
}
