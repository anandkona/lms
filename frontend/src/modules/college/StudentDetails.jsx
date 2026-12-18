/* Read-only view of every student detail, grouped (used by the admin "view student" panel). */
import React from 'react';
import { Avatar, Box, Chip, LinearProgress, Typography } from '@mui/material';
import { FACULTY_SECTIONS, STUDENT_SECTIONS, maskId, profileCompletion } from './studentFields';
import { StatusChip } from '../../ui/kit';

export function fieldValue(fd, u, batches = []) {
  const v = u[fd.name];
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return null;
  if (fd.mask) return maskId(v);
  if (fd.name === 'batch_id') return batches.find((b) => b.id === v)?.name || v;
  if (fd.name === 'eligible') return v === 'yes' ? 'Yes' : 'No';
  if (fd.type === 'date') return new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  if (Array.isArray(v)) return <Box display="flex" gap={0.5} flexWrap="wrap">{v.map((x) => <Chip key={x} size="small" label={x} variant="outlined" />)}</Box>;
  if (fd.url) return <a href={v} target="_blank" rel="noopener noreferrer" style={{ color: '#4F46E5', wordBreak: 'break-all' }}>{v.replace(/^https?:\/\//, '')}</a>;
  return String(v);
}

export function DetailGrid({ fields, u, batches }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '1fr 1fr' }, columnGap: 3, rowGap: 1.5 }}>
      {fields.map((fd) => {
        const val = fieldValue(fd, u, batches);
        return (
          <Box key={fd.name} sx={{ gridColumn: fd.half ? 'auto' : '1 / -1', minWidth: 0 }}>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{fd.label}</Typography>
            <Typography component="div" sx={{ fontSize: 14, color: val ? 'text.primary' : 'text.disabled', mt: 0.25, whiteSpace: fd.type === 'textarea' ? 'pre-line' : 'normal' }}>{val || 'Not added'}</Typography>
          </Box>
        );
      })}
    </Box>
  );
}

/* Students and faculty share this panel; only the groups and the subtitle differ. */
export default function StudentDetails({ student, person, batches = [], depts = [] }) {
  const u = person || student;
  const isStudent = u.user_type === 'student';
  const sections = isStudent ? STUDENT_SECTIONS(batches, depts) : FACULTY_SECTIONS(depts);
  const pct = profileCompletion(u, sections);
  const subtitle = isStudent
    ? `${u.roll_number} · ${u.department} · ${batches.find((b) => b.id === u.batch_id)?.name || ''}`
    : [u.employee_id, u.designation, u.department].filter(Boolean).join(' · ');
  return (
    <Box>
      <Box display="flex" alignItems="center" gap={2} mb={2.5} flexWrap="wrap">
        <Avatar src={u.photo || undefined} sx={{ width: 64, height: 64, bgcolor: 'primary.main', fontSize: 26 }}>{u.full_name?.[0]}</Avatar>
        <Box flexGrow={1} minWidth={200}>
          <Typography variant="h6" lineHeight={1.25}>{u.full_name}</Typography>
          <Typography variant="body2" color="text.secondary">{subtitle}</Typography>
          <Box display="flex" alignItems="center" gap={1} mt={0.75}><StatusChip status={u.status} /><Typography variant="caption" color="text.secondary">{u.email}</Typography></Box>
        </Box>
        <Box minWidth={170}>
          <Typography variant="caption" color="text.secondary">Profile {pct}% complete</Typography>
          <LinearProgress variant="determinate" value={pct} sx={{ height: 7, borderRadius: 4, mt: 0.5 }} />
        </Box>
      </Box>
      {sections.map((s) => (
        <Box key={s.key} mb={2.5}>
          <Typography sx={{ fontSize: 13, fontWeight: 600, letterSpacing: '.05em', textTransform: 'uppercase', color: 'primary.main', pb: 0.75, mb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>{s.title}</Typography>
          <DetailGrid fields={s.fields} u={u} batches={batches} />
        </Box>
      ))}
    </Box>
  );
}
