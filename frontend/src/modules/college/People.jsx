import React, { useState } from 'react';
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, MenuItem, Switch, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from '@mui/material';
import GroupsIcon from '@mui/icons-material/Groups';
import SchoolIcon from '@mui/icons-material/School';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import EditIcon from '@mui/icons-material/Edit';
import BlockIcon from '@mui/icons-material/Block';
import PlayCircleIcon from '@mui/icons-material/PlayCircle';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import { Meter, PageHeader, StatGrid, StatusChip } from '../../ui/kit';
import DataTable, { downloadCsv } from '../../ui/DataTable';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { rows } from '../../demo/db';
import { FACULTY_PERMS, archiveUser, deleteUser, assignFacultyCourses, checkImport, commitImport, createUser, facultyActivity, quotaLeft, readinessOf, setUserStatus, transferStudent, updateUser, userHistory } from '../../demo/lms';
import HistoryIcon from '@mui/icons-material/History';
import ArchiveIcon from '@mui/icons-material/Archive';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import { useAuth } from '../../auth/AuthContext';
import { can } from '../../demo/rbac';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { FACULTY_NUMERIC, FACULTY_SECTIONS, NUMERIC, STUDENT_SECTIONS, checkStudent, facultyFormFields, studentFormFields } from './studentFields';
import StudentDetails from './StudentDetails';

const STUDENT_FIELDS = (batches, depts) => studentFormFields(batches, depts);
const FACULTY_FIELDS = (depts) => facultyFormFields(depts);
const CSV_TEMPLATE = {
  student: ['full_name,email,roll_number,admission_number,phone,gender,dob,department,batch_id,branch,year,semester,section,cgpa,backlogs,tenth_percent,twelfth_percent,father_name,guardian_phone,city,skills', 'Ravi Kumar,ravi.kumar@agnes.edu,22AG1A0601,AG221101,+91 9876500001,Male,2004-05-12,CSE,1,CSE (Core),4,7,A,8.1,0,88.5,91.2,K. Rao,+91 9440000001,Visakhapatnam,Java;SQL'],
  faculty: ['full_name,email,employee_id,designation,phone,gender,department,employment_type,date_of_joining,experience_years,qualification,specialization,university,workload', 'Dr. Meena Iyer,meena.iyer@agnes.edu,AGF050,Assistant Professor,+91 9876500050,Female,CSE,Full-time,2019-06-15,7,Ph.D. CSE,Machine Learning,Andhra University,12'],
};
function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const head = lines.shift().split(',').map((h) => h.trim().toLowerCase());
  return lines.map((l) => {
    const cells = l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"').trim());
    const o = Object.fromEntries(head.map((h, i) => [h, cells[i] ?? '']));
    ['batch_id', 'cgpa', 'backlogs', 'workload', 'tenth_percent', 'twelfth_percent', 'admission_year', 'experience_years'].forEach((k) => { if (o[k] !== undefined && o[k] !== '') o[k] = Number(o[k]); });
    return o;
  });
}

/* Bulk import column matching: target fields, header synonyms, and auto-matching by name */
const IMPORT_FIELDS = {
  student: [['full_name', 'Full name', true], ['email', 'Email', true], ['roll_number', 'Roll number', true], ['phone', 'Mobile', false], ['department', 'Department', false], ['batch_id', 'Batch ID', false], ['branch', 'Branch', false], ['year', 'Year', false], ['semester', 'Semester', false], ['section', 'Section', false], ['cgpa', 'CGPA', false], ['backlogs', 'Backlogs', false]],
  faculty: [['full_name', 'Full name', true], ['email', 'Email', true], ['employee_id', 'Employee ID', true], ['phone', 'Mobile', false], ['department', 'Department', false], ['designation', 'Designation', false], ['qualification', 'Qualification', false], ['expertise', 'Expertise', false], ['experience_years', 'Experience (years)', false]],
};
const SYNONYMS = { full_name: ['name', 'student name', 'faculty name', 'fullname'], email: ['email id', 'mail', 'e-mail'], roll_number: ['roll no', 'roll', 'hall ticket', 'regd no', 'registration number'], phone: ['mobile', 'mobile number', 'phone number', 'contact'], employee_id: ['emp id', 'employee code', 'staff id'], department: ['dept'], batch_id: ['batch'], semester: ['sem'], experience_years: ['experience'] };
const norm = (h) => String(h).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function autoMap(headers, type) {
  return Object.fromEntries(IMPORT_FIELDS[type].map(([k]) => [k, headers.find((h) => [k.replace(/_/g, ' '), ...(SYNONYMS[k] || [])].includes(norm(h))) || '']));
}
function applyMap(raw, map) {
  return raw.map((r) => { const o = {}; Object.entries(map).forEach(([k, h]) => { if (h) o[k] = r[h]; });
    ['batch_id', 'cgpa', 'backlogs', 'experience_years'].forEach((k) => { if (o[k] !== undefined && o[k] !== '') o[k] = Number(o[k]); });
    return o; });
}

export default function People({ type }) {
  useStore();
  const { role, user } = useAuth();
  const write = can(role, 'users.manage', 'write');
  const isStudent = type === 'student';
  const [form, setForm] = useState(null);
  const [imp, setImp] = useState(null);
  const [move, setMove] = useState(null);
  const [hist, setHist] = useState(null);
  const [assign, setAssign] = useState(null);
  const [view, setView] = useState(null);
  const batches = rows('batches'), depts = rows('departments').map((d) => d.code);
  const bname = Object.fromEntries(batches.map((b) => [b.id, b.name]));
  let list = rows('users').filter((u) => u.status !== 'archived' && (isStudent ? u.user_type === 'student' : ['faculty', 'hod'].includes(u.user_type)));
  if (role === 'hod') list = list.filter((u) => u.department === user.department || (!isStudent && u.department === 'CRT'));
  const q = quotaLeft(type === 'student' ? 'student' : 'faculty');
  const ready = Object.fromEntries(rows('readiness').map((r) => [r.student_id, readinessOf(r)]));

  const save = async (f) => {
    const data = Object.fromEntries(Object.entries(f).filter(([k]) => !k.startsWith('__')));
    (isStudent ? NUMERIC : FACULTY_NUMERIC).forEach((k) => { if (k in data) data[k] = data[k] === '' || data[k] == null ? undefined : Number(data[k]); });
    if (isStudent) data.backlogs = Number(data.backlogs || 0); else data.workload = Number(data.workload || 0);
    if (form.id && !await confirm({ title: `Save changes to ${data.full_name}?`, text: 'The change is recorded in the history.', ok: 'Save' })) return;
    if (form.id) { await updateUser(form.id, data); notify('Saved'); } else {
      if (!await confirm({ title: `Create this ${isStudent ? 'student' : 'faculty member'}?`, text: `Uses 1 of the ${q.left} remaining licence seats.`, ok: 'Create' })) return;
      await createUser(type, data); notify(`${data.full_name} added`);
    }
    setForm(null);
  };
  const remove = async (s) => {
    if (!await confirm({ title: `Delete ${s.full_name}?`, text: 'They are removed from all lists and can no longer sign in. Their seat is freed. Results, attendance and certificates are kept for records.', ok: 'Delete', danger: true })) return;
    if (await run(() => deleteUser(s.id), `${s.full_name} deleted`)) setView(null);
  };
  const onFile = async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    try { const recs = parseCsv(await file.text()); if (!recs.length) throw new Error('The file has no rows'); const headers = Object.keys(recs[0]); setImp({ file: file.name, raw: recs, headers, map: autoMap(headers, type) }); }
    catch (er) { notify(er.message || 'Could not read the file', 'error'); }
  };

  return (
    <Box>
      <PageHeader icon={isStudent ? <GroupsIcon /> : <SchoolIcon />} title={isStudent ? 'Students' : 'Faculty & Trainers'}
        subtitle={isStudent ? 'Profiles, roll numbers, backlogs and skills. New students use licence seats.' : 'Profiles, employee IDs, qualifications and workload'}
        quote={isStudent ? 'Every student, one place.' : 'Great trainers, great results.'} art={isStudent ? 'books' : 'chat'}
        actions={write && (<>
          <Button variant="outlined" component="label" startIcon={<UploadFileIcon />}>Bulk import<input hidden type="file" accept=".csv" onChange={onFile} /></Button>
          <Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => setForm({ skills: [], backlogs: 0, subjects: [] })}>Add {isStudent ? 'student' : 'faculty'}</Button>
        </>)} />
      <StatGrid items={isStudent ? [
        { label: 'Active students', value: list.filter((s) => s.status === 'active').length, icon: <GroupsIcon /> },
        { label: 'Licence seats left', value: q.left, sub: `${q.used} of ${q.max} used`, icon: <PersonAddIcon /> },
        { label: 'With backlogs', value: list.filter((s) => s.backlogs > 0).length, icon: <BlockIcon /> },
        { label: 'Placement ready', value: list.filter((s) => ['Placement Ready', 'Advanced'].includes(ready[s.id]?.tier)).length, icon: <SchoolIcon /> },
      ] : [
        { label: 'Active faculty', value: list.filter((s) => s.status === 'active').length, icon: <SchoolIcon /> },
        { label: 'Seats left', value: q.left, sub: `${q.used} of ${q.max} used`, icon: <PersonAddIcon /> },
        { label: 'Average workload', value: `${Math.round(list.reduce((a, f) => a + (f.workload || 0), 0) / Math.max(1, list.length))} h/wk`, icon: <GroupsIcon /> },
        { label: 'Departments', value: new Set(list.map((f) => f.department)).size, icon: <SwapHorizIcon /> },
      ]} />
      <DataTable exportName={isStudent ? 'students' : 'faculty'} rows={list} onRowClick={(s) => setView(s)}
        filters={[{ key: 'department', label: 'Department', options: [...new Set(list.map((u) => u.department))] }, ...(isStudent ? [{ key: 'batch_id', label: 'Batch', options: batches.map((b) => ({ value: b.id, label: b.name })) }] : []), { key: 'status', label: 'Status', options: ['active', 'inactive'] }]}
        columns={isStudent ? [
          { key: 'full_name', label: 'Student', render: (s) => <Typography variant="body2" fontWeight={600}>{s.full_name}</Typography> },
          { key: 'email', label: 'Email' },
          { key: 'roll_number', label: 'Student ID' }, { key: 'phone', label: 'Mobile' }, { key: 'department', label: 'Dept' }, { key: 'batch', label: 'Batch', value: (s) => bname[s.batch_id] },
          { key: 'cgpa', label: 'CGPA' }, { key: 'backlogs', label: 'Backlogs', render: (s) => (s.backlogs ? <Chip size="small" color="warning" label={s.backlogs} /> : 0) },
          { key: 'skills', label: 'Skills', value: (s) => (s.skills || []).join(', '), render: (s) => <Box display="flex" gap={0.5} flexWrap="wrap">{(s.skills || []).slice(0, 3).map((k) => <Chip key={k} size="small" label={k} sx={{ borderRadius: 1, bgcolor: 'action.hover', fontWeight: 500 }} />)}</Box> },
          { key: 'tier', label: 'Readiness', value: (s) => ready[s.id]?.tier || '—' },
          { key: 'status', label: 'Status', render: (s) => <StatusChip status={s.status} /> },
        ] : [
          { key: 'full_name', label: 'Name', render: (s) => <Typography variant="body2" fontWeight={600}>{s.full_name}</Typography> },
          { key: 'email', label: 'Email' },
          { key: 'employee_id', label: 'Employee ID' }, { key: 'designation', label: 'Designation' }, { key: 'phone', label: 'Mobile' }, { key: 'department', label: 'Dept' }, { key: 'qualification', label: 'Qualification' },
          { key: 'subjects', label: 'Subjects', value: (s) => (s.subjects || []).join(', ') },
          { key: 'workload', label: 'Workload', value: (s) => s.workload || 0, render: (s) => <Meter value={s.workload || 0} max={24} label={`${s.workload || 0} h`} /> },
          { key: 'activity', label: 'Sessions · hours', value: (s) => { const a = facultyActivity(s.id); return `${a.completed}/${a.sessions} · ${a.hours} h`; } },
          { key: 'pending', label: 'Pending', value: (s) => { const a = facultyActivity(s.id); return `${a.toMark} attendance · ${a.pendingEval} evaluations`; } },
          { key: 'status', label: 'Status', render: (s) => <StatusChip status={s.status} /> },
        ]}
        actions={write ? (s) => (
          <Box display="flex" justifyContent="flex-end">
            <Tooltip title="View details"><IconButton size="small" onClick={() => setView(s)}><VisibilityOutlinedIcon fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Edit"><IconButton size="small" color="primary" onClick={() => setForm(s)}><EditIcon fontSize="small" /></IconButton></Tooltip>
            {isStudent && <Tooltip title="Transfer batch"><IconButton size="small" onClick={() => setMove(s)}><SwapHorizIcon fontSize="small" /></IconButton></Tooltip>}
            {!isStudent && <Tooltip title="Assign courses"><IconButton size="small" onClick={() => setAssign(s)}><MenuBookIcon fontSize="small" /></IconButton></Tooltip>}
            <Tooltip title="History"><IconButton size="small" onClick={() => setHist(s)}><HistoryIcon fontSize="small" /></IconButton></Tooltip>
            {s.status === 'inactive' && <Tooltip title="Archive (kept for records)"><IconButton size="small" color="error" onClick={async () => { if (await confirm({ title: `Archive ${s.full_name}?`, text: 'Hidden from lists. Records, results and certificates are kept.', ok: 'Archive', danger: true })) await run(() => archiveUser(s.id), 'Archived'); }}><ArchiveIcon fontSize="small" /></IconButton></Tooltip>}
            {s.status === 'active'
              ? <Tooltip title="Deactivate (data kept)"><IconButton size="small" color="warning" onClick={async () => { if (await confirm({ title: `Deactivate ${s.full_name}?`, text: 'They can no longer sign in. Their records are kept and a seat is freed.', ok: 'Deactivate', danger: true })) await run(() => setUserStatus(s.id, 'inactive'), 'Deactivated'); }}><BlockIcon fontSize="small" /></IconButton></Tooltip>
              : <Tooltip title="Reactivate"><IconButton size="small" color="success" onClick={async () => { if (await confirm({ title: `Reactivate ${s.full_name}?`, text: 'Uses 1 licence seat.', ok: 'Reactivate' })) await run(() => setUserStatus(s.id, 'active'), 'Reactivated'); }}><PlayCircleIcon fontSize="small" /></IconButton></Tooltip>}
            <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => remove(s)}><DeleteOutlineIcon fontSize="small" /></IconButton></Tooltip>
          </Box>
        ) : undefined} />

      <FormDialog open={Boolean(form)} title={form?.id ? `Edit ${form.full_name}` : `Add ${isStudent ? 'student' : 'faculty member'}`} initial={form || {}} onClose={() => setForm(null)} onSubmit={save} maxWidth="md"
        fields={[...(isStudent ? STUDENT_FIELDS(batches, depts) : FACULTY_FIELDS(depts)), { name: 'password', label: form?.id ? 'New password (optional)' : 'Password', type: 'password', required: !form?.id }]}
        validate={(f) => checkStudent(f, isStudent ? STUDENT_SECTIONS(batches, depts) : FACULTY_SECTIONS(depts))} />
      <Dialog open={Boolean(view)} onClose={() => setView(null)} fullWidth maxWidth="md">
        <DialogTitle sx={{ fontWeight: 600 }}>{isStudent ? 'Student' : 'Faculty'} details</DialogTitle>
        <DialogContent dividers sx={{ maxHeight: '65vh', overflowY: 'auto', scrollbarWidth: 'thin', '&::-webkit-scrollbar': { width: 7 }, '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(108,71,255,.35)', borderRadius: 4 }, '&::-webkit-scrollbar-track': { bgcolor: 'action.hover' } }}>{view && <StudentDetails person={rows('users').find((u) => u.id === view.id) || view} batches={batches} depts={depts} />}
          {view && !isStudent && (() => { const p = rows('users').find((u) => u.id === view.id) || view; const perms = p.permissions || {};
            return (
              <Box mt={2.5} p={2} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                <Typography fontWeight={600} mb={0.5}>Permissions for this trainer</Typography>
                <Typography variant="caption" color="text.secondary" display="block" mb={1}>Switch off anything this trainer should not do. Role-wide rules are in Roles &amp; Permissions.</Typography>
                {Object.entries(FACULTY_PERMS).map(([k, label]) => (
                  <FormControlLabel key={k} sx={{ display: 'flex' }} label={<Typography variant="body2">{label}</Typography>}
                    control={<Switch checked={perms[k] !== false} disabled={!write} onChange={(e) => run(() => updateUser(p.id, { permissions: { ...perms, [k]: e.target.checked } }), 'Permission updated')} />} />
                ))}
              </Box>
            ); })()}
        </DialogContent>
        <DialogActions sx={{ px: 3, justifyContent: 'space-between' }}>
          {write ? <Button color="error" startIcon={<DeleteOutlineIcon />} onClick={() => remove(view)}>Delete</Button> : <span />}
          <Box display="flex" gap={1}><Button onClick={() => setView(null)}>Close</Button>
            {write && <Button variant="contained" startIcon={<EditIcon />} onClick={() => { const v = view; setView(null); setForm(rows('users').find((u) => u.id === v.id) || v); }}>Edit</Button>}</Box>
        </DialogActions>
      </Dialog>
      <FormDialog open={Boolean(move)} title={`Transfer ${move?.full_name}`} initial={{ to: '' }} onClose={() => setMove(null)} submitLabel="Transfer"
        fields={[{ name: 'to', label: `New batch (now: ${bname[move?.batch_id]})`, type: 'select', options: batches.map((b) => ({ value: b.id, label: b.name })), required: true }, { name: 'reason', label: 'Reason', type: 'textarea', required: true }]}
        onSubmit={async (f) => { if (!await confirm({ title: 'Transfer this student?', text: `${bname[move.batch_id]} → ${bname[f.to]}. Recorded in transfer history.`, ok: 'Transfer' })) return; await transferStudent(move.id, f.to, f.reason); notify('Transferred'); setMove(null); }} />

      <Dialog open={Boolean(hist)} onClose={() => setHist(null)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 600 }}>History · {hist?.full_name}</DialogTitle>
        <DialogContent dividers>{hist && (userHistory(hist.id).length ? userHistory(hist.id).map((h) => <Box key={h.id} py={0.8} borderBottom="1px solid" borderColor="divider"><Typography variant="body2">{h.action.replace(/[._]/g, ' ')}</Typography><Typography variant="caption" color="text.secondary">{h.at} · {h.actor}</Typography></Box>) : <Typography color="text.secondary">No changes recorded yet.</Typography>)}
          {hist && isStudent && rows('transfers').filter((t) => t.student_id === hist.id).map((t) => <Typography key={t.id} variant="body2" mt={1}>Batch transfer {bname[t.from_batch]} → {bname[t.to_batch]} · {t.at} · {t.reason}</Typography>)}</DialogContent>
      </Dialog>
      <FormDialog open={Boolean(assign)} title={`Assign courses · ${assign?.full_name}`} initial={{ courses: rows('courses').filter((c) => c.faculty_id === assign?.id).map((c) => c.id) }} onClose={() => setAssign(null)} submitLabel="Assign"
        fields={[{ name: 'courses', label: 'Courses this trainer teaches', type: 'multiselect', options: rows('courses').map((c) => ({ value: c.id, label: c.title })) }]}
        onSubmit={async (f) => { if (!await confirm({ title: 'Assign these courses?', text: 'Selected courses move to this trainer.', ok: 'Assign' })) return; await assignFacultyCourses(assign.id, f.courses || []); notify('Courses assigned'); setAssign(null); }} />
      {/* Step 1 of bulk import: match the file's columns to the fields */}
      <Dialog open={Boolean(imp && !imp.check)} onClose={() => setImp(null)} fullWidth maxWidth="sm">
        {imp && !imp.check && (<>
          <DialogTitle sx={{ fontWeight: 600 }}>Match columns · {imp.file}</DialogTitle>
          <DialogContent dividers>
            <Typography variant="body2" color="text.secondary" mb={2}>Pick which column of your file holds each field. Columns with matching names are picked for you.</Typography>
            {IMPORT_FIELDS[type].map(([k, label, req]) => (
              <Box key={k} display="flex" alignItems="center" gap={2} mb={1.25}>
                <Typography variant="body2" sx={{ width: 170 }}>{label}{req ? ' *' : ''}</Typography>
                <TextField select size="small" fullWidth value={imp.map[k] || ''} onChange={(e) => setImp({ ...imp, map: { ...imp.map, [k]: e.target.value } })} SelectProps={{ displayEmpty: true }}>
                  <MenuItem value="">— Not in file —</MenuItem>{imp.headers.map((h) => <MenuItem key={h} value={h}>{h}</MenuItem>)}
                </TextField>
              </Box>
            ))}
          </DialogContent>
          <DialogActions sx={{ px: 3 }}>
            <Button onClick={() => setImp(null)}>Cancel</Button>
            <Button variant="contained" onClick={() => { const missing = IMPORT_FIELDS[type].filter(([k, , req]) => req && !imp.map[k]); if (missing.length) { notify(`Match these required fields: ${missing.map((m) => m[1]).join(', ')}`, 'error'); return; } const recs = applyMap(imp.raw, imp.map); setImp({ ...imp, recs, check: checkImport(type, recs) }); }}>Check rows</Button>
          </DialogActions>
        </>)}
      </Dialog>
      <Dialog open={Boolean(imp?.check)} onClose={() => setImp(null)} fullWidth maxWidth="md">
        {imp?.check && (<>
          <DialogTitle sx={{ fontWeight: 600 }}>Import check · {imp.file}</DialogTitle>
          <DialogContent dividers>
            <Box display="flex" gap={2} mb={2} flexWrap="wrap">
              <Chip color="success" label={`${imp.check.valid} valid rows`} /><Chip color="error" label={`${imp.check.result.length - imp.check.valid} rejected`} /><Chip color="primary" variant="outlined" label={`${imp.check.quota.left} seats left`} />
            </Box>
            {imp.check.overQuota && <Alert severity="error" sx={{ mb: 2 }}>Not enough licence seats: {imp.check.valid} valid rows but only {imp.check.quota.left} seats left. Nothing will be imported.</Alert>}
            <Table size="small"><TableHead><TableRow><TableCell>Row</TableCell><TableCell>Name</TableCell><TableCell>Email</TableCell><TableCell>Result</TableCell></TableRow></TableHead>
              <TableBody>{imp.check.result.map((r) => <TableRow key={r.row}><TableCell>{r.row}</TableCell><TableCell>{r.data.full_name}</TableCell><TableCell>{r.data.email}</TableCell>
                <TableCell>{r.errors.length ? <Typography variant="body2" color="error">{r.errors.join(', ')}</Typography> : <Typography variant="body2" color="success.main">OK</Typography>}</TableCell></TableRow>)}</TableBody></Table>
          </DialogContent>
          <DialogActions sx={{ justifyContent: 'space-between', px: 3 }}>
            <Button onClick={() => downloadCsv('import_errors.csv', ['row', 'name', 'email', 'errors'], imp.check.result.filter((r) => r.errors.length).map((r) => [r.row, r.data.full_name, r.data.email, r.errors.join('; ')]))}>Download error report</Button>
            <Box><Button onClick={() => setImp(null)}>Cancel</Button>
              <Button variant="contained" disabled={!imp.check.valid || imp.check.overQuota} onClick={async () => { if (!await confirm({ title: `Import ${imp.check.valid} ${type}s?`, text: `Uses ${imp.check.valid} licence seats. Rejected rows are skipped.`, ok: 'Import' })) return; if (await run(() => commitImport(type, imp.recs), (c) => `${c.valid} imported`)) setImp(null); }}>Import {imp.check.valid}</Button></Box>
          </DialogActions>
        </>)}
      </Dialog>
      {write && <Typography variant="caption" color="text.secondary" display="block" mt={1.5}>CSV columns: <code>{CSV_TEMPLATE[isStudent ? 'student' : 'faculty'][0]}</code> · <Button size="small" onClick={() => downloadCsv(`${type}_template.csv`, CSV_TEMPLATE[isStudent ? 'student' : 'faculty'][0].split(','), [CSV_TEMPLATE[isStudent ? 'student' : 'faculty'][1].split(',')])}>Download template</Button></Typography>}
    </Box>
  );
}
