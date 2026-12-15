import React, { useState } from 'react';
import { Box, Button, IconButton, Paper, Tab, Tabs, Tooltip, Typography } from '@mui/material';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import ArchiveIcon from '@mui/icons-material/Archive';
import GroupsIcon from '@mui/icons-material/Groups';
import { Meter, PageHeader, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { rows } from '../../demo/db';
import { archive, save, userName } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';
import { can } from '../../demo/rbac';

/* Module 6: years, programmes, departments, branches, semesters, sections, batches, transfer history */
/* 'Batches' → 'batch', 'Academic years' → 'academic year' */
const singular = (label) => label.replace(/(ch|sh|x)es$/, '$1').replace(/s$/, '').toLowerCase();

export default function Academics() {
  useStore();
  const { role } = useAuth();
  const write = can(role, 'academics.manage', 'write');
  const [tab, setTab] = useState('batches');
  const [form, setForm] = useState(null);
  const years = rows('years'), progs = rows('programmes'), depts = rows('departments'), batches = rows('batches');
  const nm = (list, id) => list.find((x) => x.id === Number(id))?.name || '—';
  const students = rows('users').filter((u) => u.user_type === 'student' && u.status === 'active');

  const TABS = {
    years: { label: 'Academic years', fields: [{ name: 'name', label: 'Name (e.g. 2027 – 2028)', required: true }, { name: 'starts_at', label: 'Starts', type: 'date', required: true, half: true }, { name: 'ends_at', label: 'Ends', type: 'date', required: true, half: true }, { name: 'status', label: 'Status', type: 'select', options: ['active', 'closed', 'upcoming'], half: true }],
      columns: [{ key: 'name', label: 'Year' }, { key: 'starts_at', label: 'Starts' }, { key: 'ends_at', label: 'Ends' }, { key: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> }] },
    programmes: { label: 'Programmes', fields: [{ name: 'name', label: 'Programme', required: true, half: true }, { name: 'duration_years', label: 'Duration (years)', type: 'number', min: 1, max: 6, required: true, half: true }],
      columns: [{ key: 'name', label: 'Programme' }, { key: 'duration_years', label: 'Duration (years)' }, { key: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> }] },
    departments: { label: 'Departments', fields: [{ name: 'code', label: 'Code', required: true, half: true }, { name: 'name', label: 'Name', required: true, half: true }, { name: 'programme_id', label: 'Programme', type: 'select', options: progs.map((p) => ({ value: p.id, label: p.name })), required: true, half: true }, { name: 'hod', label: 'HOD', half: true }],
      columns: [{ key: 'code', label: 'Code' }, { key: 'name', label: 'Department' }, { key: 'programme', label: 'Programme', value: (r) => nm(progs, r.programme_id) }, { key: 'hod', label: 'HOD' }, { key: 'students', label: 'Students', value: (r) => students.filter((s) => s.department === r.code).length }] },
    branches: { label: 'Branches', fields: [{ name: 'name', label: 'Branch', required: true, half: true }, { name: 'department_id', label: 'Department', type: 'select', options: depts.map((d) => ({ value: d.id, label: d.code })), required: true, half: true }],
      columns: [{ key: 'name', label: 'Branch' }, { key: 'dept', label: 'Department', value: (r) => depts.find((d) => d.id === r.department_id)?.code }, { key: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> }] },
    semesters: { label: 'Semesters', fields: [{ name: 'name', label: 'Semester', required: true, half: true }, { name: 'year_id', label: 'Academic year', type: 'select', options: years.map((y) => ({ value: y.id, label: y.name })), required: true, half: true },
      { name: 'starts_at', label: 'Starts', type: 'date', required: true, half: true }, { name: 'ends_at', label: 'Ends', type: 'date', required: true, half: true },
      { name: 'status', label: 'Status (one semester is active = the current semester)', type: 'select', options: ['active', 'closed', 'upcoming'], required: true }],
      columns: [{ key: 'name', label: 'Semester' }, { key: 'year', label: 'Academic year', value: (r) => nm(years, r.year_id) }, { key: 'starts_at', label: 'Starts' }, { key: 'ends_at', label: 'Ends' }, { key: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} label={r.status === 'active' ? 'Current' : undefined} /> }] },
    sections: { label: 'Sections', fields: [{ name: 'name', label: 'Section', required: true, half: true }, { name: 'department_id', label: 'Department', type: 'select', options: depts.map((d) => ({ value: d.id, label: d.code })), required: true, half: true }],
      columns: [{ key: 'name', label: 'Section' }, { key: 'dept', label: 'Department', value: (r) => depts.find((d) => d.id === r.department_id)?.code }] },
    batches: { label: 'Batches', fields: [{ name: 'name', label: 'Batch name', required: true }, { name: 'department', label: 'Department', type: 'select', options: depts.map((d) => d.code), required: true, half: true }, { name: 'year_id', label: 'Academic year', type: 'select', options: years.map((y) => ({ value: y.id, label: y.name })), required: true, half: true }, { name: 'capacity', label: 'Capacity', type: 'number', min: 1, max: 300, required: true, half: true }],
      columns: [{ key: 'name', label: 'Batch', render: (r) => <Typography variant="body2" fontWeight={600}>{r.name}</Typography> }, { key: 'department', label: 'Dept' }, { key: 'year', label: 'Year', value: (r) => nm(years, r.year_id) },
        { key: 'fill', label: 'Students / capacity', value: (r) => students.filter((s) => s.batch_id === r.id).length, render: (r) => { const n = students.filter((s) => s.batch_id === r.id).length; return <Meter value={n} max={r.capacity} label={`${n}/${r.capacity}`} />; } },
        { key: 'status', label: 'Status', render: (r) => <StatusChip status={r.status} /> }] },
    training_groups: { label: 'Training groups', fields: [{ name: 'name', label: 'Group name (e.g. TCS NQT fast-track)', required: true }, { name: 'description', label: 'Purpose', type: 'textarea' },
      { name: 'student_ids', label: 'Students (any department or batch)', type: 'multiselect', required: true, options: students.map((s) => ({ value: s.id, label: `${s.roll_number} · ${s.full_name}` })) }],
      columns: [{ key: 'name', label: 'Group', render: (r) => <Typography variant="body2" fontWeight={600}>{r.name}</Typography> }, { key: 'description', label: 'Purpose', wrap: true }, { key: 'members', label: 'Students', value: (r) => (r.student_ids || []).length },
        { key: 'depts', label: 'Departments', value: (r) => [...new Set((r.student_ids || []).map((id) => students.find((s) => s.id === id)?.department).filter(Boolean))].join(', ') }] },
  };
  const t = TABS[tab];
  const list = tab === 'transfers' ? rows('transfers') : rows(tab);

  return (
    <Box>
      <PageHeader icon={<AccountTreeIcon />} title="Academic Structure" subtitle="Years, programmes, departments, branches, semesters, sections, batches and training groups" quote="Structure that scales." art="building"
        actions={write && tab !== 'transfers' && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setForm({ status: 'active' })}>Add {singular(t.label)}</Button>} />
      <Paper sx={{ mb: 2, px: 1 }}><Tabs value={tab} onChange={(e, v) => setTab(v)} variant="scrollable">{[...Object.entries(TABS).map(([k, v]) => [k, v.label]), ['transfers', 'Transfer history']].map(([k, l]) => <Tab key={k} value={k} label={l} />)}</Tabs></Paper>
      {tab === 'transfers' ? (
        <DataTable rows={list} exportName="batch_transfers" columns={[{ key: 'at', label: 'When' }, { key: 'student', label: 'Student', value: (r) => userName(r.student_id) }, { key: 'from', label: 'From', value: (r) => nm(batches, r.from_batch) }, { key: 'to', label: 'To', value: (r) => nm(batches, r.to_batch) }, { key: 'reason', label: 'Reason', wrap: true }, { key: 'by', label: 'By' }]} empty="No transfers yet. Transfer a student from the Students page." />
      ) : (
        <DataTable rows={list} exportName={tab} columns={t.columns}
          actions={write ? (r) => (
            <Box display="flex" justifyContent="flex-end">
              <Tooltip title="Edit"><IconButton size="small" color="primary" onClick={() => setForm(r)}><EditIcon fontSize="small" /></IconButton></Tooltip>
              <Tooltip title="Archive (kept for records)"><IconButton size="small" color="error" onClick={async () => { if (await confirm({ title: `Archive ${r.name || r.code}?`, text: 'It is hidden from lists but kept for records.', ok: 'Archive', danger: true })) await run(() => archive(tab, r.id), 'Archived'); }}><ArchiveIcon fontSize="small" /></IconButton></Tooltip>
            </Box>) : undefined} />
      )}
      {tab !== 'transfers' && (
        <FormDialog open={Boolean(form)} title={form?.id ? `Edit ${singular(t.label)}` : `Add ${singular(t.label)}`} initial={form || {}} onClose={() => setForm(null)} fields={t.fields}
          onSubmit={async (f) => {
            const data = Object.fromEntries(Object.entries(f).filter(([k]) => t.fields.some((x) => x.name === k)).map(([k, v]) => [k, ['programme_id', 'department_id', 'year_id', 'capacity', 'duration_years'].includes(k) ? Number(v) : v]));
            await save(tab, data, form.id); notify('Saved'); setForm(null);
          }} />
      )}
      {!write && <Typography variant="caption" color="text.secondary" display="block" mt={1}><GroupsIcon sx={{ fontSize: 14, verticalAlign: 'middle' }} /> Read-only for your role.</Typography>}
    </Box>
  );
}
