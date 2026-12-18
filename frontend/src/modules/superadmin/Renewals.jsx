/* Super Admin → Renewals: the one place to give a college more time or change its seats.
   "Renew / seats" compares the old and new seats and dates, asks for confirmation, then saves.
   "History" keeps a permanent before/after copy of every renewal (see updateCollegeAccess in demo/lms.js). */
import React, { useRef, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Collapse, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import HistoryIcon from '@mui/icons-material/History';
import DownloadIcon from '@mui/icons-material/Download';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { notify } from '../../ui/feedback';
import { PageHeader, StatusChip } from '../../ui/kit';
import DataTable, { downloadCsv } from '../../ui/DataTable';
import { downloadPdf } from '../../ui/exportPdf';
import useStore from '../../ui/useStore';
import { db, flushSync, today } from '../../demo/db';
import { MAX_SEATS, MONTHS, accessSnapshot, cleanChange, durationText, endDateFor, fmtDate, seatSummary, updateCollegeAccess } from '../../demo/lms';

const SEATS = [['max_students', 'Students', 'students'], ['max_faculty', 'Faculty', 'faculty'], ['max_admins', 'College admins', 'admins']];
const NR = 'Not recorded';
const diffText = (d) => (d > 0 ? `+${d.toLocaleString('en-IN')}` : d < 0 ? `−${Math.abs(d).toLocaleString('en-IN')}` : 'No change');
const diffColor = (d) => (d > 0 ? 'success.main' : d < 0 ? 'error.main' : 'text.secondary');
const num = (v) => Number(v).toLocaleString('en-IN');
const TYPE = { renewal: 'Renewal', seats: 'Seats changed', date_change: 'End date changed' };

/* one history entry as the screen and the exports show it; entries from before snapshots were kept are marked as such */
function entry(h) {
  const rec = Boolean(h.snapshot);
  const seats = SEATS.map(([, label, k]) => {
    const key = { students: 'students', faculty: 'faculty', admins: 'admins' }[k];
    const prev = rec ? Number(h[`prev_${key}`]) : null, next = rec ? Number(h[`new_${key}`]) : null;
    return { label, prev, next, diff: rec ? next - prev : null };
  });
  return {
    h, rec, seats, type: TYPE[h.kind] || 'Renewal',
    at: h.at, from: h.from_date || h.prev_ends_at || '', to: h.to_date || h.new_ends_at || '', by: h.by || '—',
    added: rec ? (h.time_added || (h.from_date ? '' : 'Seats only')) : (h.from_date && h.to_date ? durationText(h.from_date, h.to_date) : cleanChange(h.change)),
    duration: rec ? (h.duration || NR) : NR,
    prevStart: rec ? h.prev_starts_at : null, prevEnd: rec ? h.prev_ends_at : null, newStart: rec ? h.new_starts_at : null, newEnd: rec ? h.new_ends_at : null,
  };
}
const exportRow = (e) => [fmtDate(e.at), e.type, e.from ? fmtDate(e.from) : '—', e.to ? fmtDate(e.to) : '—', e.added || '—', e.duration,
  ...e.seats.flatMap((s) => (e.rec ? [num(s.prev), num(s.next), diffText(s.diff)] : [NR, NR, NR])),
  e.rec ? fmtDate(e.prevStart) : NR, e.rec ? fmtDate(e.prevEnd) : NR, e.rec ? fmtDate(e.newStart) : NR, e.rec ? fmtDate(e.newEnd) : NR, e.by];
const EXPORT_HEAD = ['Renewed on', 'Type', 'Was ending on', 'Now ends on', 'Time added', 'Total access', 'Students previous', 'Students updated', 'Students difference', 'Faculty previous', 'Faculty updated', 'Faculty difference',
  'Admins previous', 'Admins updated', 'Admins difference', 'Previous start', 'Previous end', 'Updated start', 'Updated end', 'Performed by'];

/* Seats: previous → new → difference. Used by the confirmation and the expanded history rows. */
function SeatCompare({ rows }) {
  return (
    <Table size="small" sx={{ '& td, & th': { py: 0.75, px: 1.25 } }}>
      <TableHead><TableRow><TableCell>Seats</TableCell><TableCell align="right">Previous</TableCell><TableCell align="right">New</TableCell><TableCell align="right">Difference</TableCell></TableRow></TableHead>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.label}>
            <TableCell sx={{ fontWeight: 600 }}>{r.label}</TableCell>
            <TableCell align="right">{r.prev == null ? NR : num(r.prev)}</TableCell>
            <TableCell align="right">{r.next == null ? NR : num(r.next)}</TableCell>
            <TableCell align="right" sx={{ fontWeight: 600, color: r.diff == null ? 'text.secondary' : diffColor(r.diff) }}>{r.diff == null ? NR : diffText(r.diff)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
/* A period card: start, end, total. tone="new" marks the proposed one. Used in the Renew window and in History. */
const Period = ({ label, start, end, total, note, tone }) => (
  <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: tone === 'new' ? (t) => (t.palette.mode === 'dark' ? 'rgba(99,102,241,.14)' : '#EEF0FF') : 'action.hover', minWidth: 0 }}>
    <Typography variant="caption" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: '.06em', color: tone === 'new' ? 'primary.main' : 'text.secondary' }}>{label}</Typography>
    <Box display="grid" gridTemplateColumns="auto 1fr" columnGap={2} rowGap={0.5} mt={1} alignItems="baseline">
      <Typography variant="body2" color="text.secondary">Starts</Typography><Typography variant="body2" fontWeight={600}>{start ? fmtDate(start) : NR}</Typography>
      <Typography variant="body2" color="text.secondary">Ends</Typography><Typography variant="body2" fontWeight={600}>{end ? fmtDate(end) : (tone === 'new' ? '—' : NR)}</Typography>
      {(total || total === '') && <><Typography variant="body2" color="text.secondary">Total</Typography><Typography variant="body2" fontWeight={600}>{total || '—'}</Typography></>}
    </Box>
    {note && <Typography variant="caption" display="block" mt={1} sx={{ color: tone === 'new' ? 'primary.main' : 'text.secondary', fontWeight: 600 }}>{note}</Typography>}
  </Box>
);

/* ▲ +50 / ▼ −5 / No change, as a soft badge */
function Delta({ d }) {
  const up = d > 0, down = false; // the Renew window never shows a reduction: seats can only stay or grow
  return <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, px: 1.1, py: 0.35, borderRadius: 99, fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap',
    bgcolor: (t) => (up ? (t.palette.mode === 'dark' ? '#12301F' : '#E3F6EA') : down ? (t.palette.mode === 'dark' ? '#3F1717' : '#FEE4E4') : 'action.hover'),
    color: (t) => (up ? (t.palette.mode === 'dark' ? '#4ADE80' : '#15803D') : down ? (t.palette.mode === 'dark' ? '#F87171' : '#B91C1C') : t.palette.text.secondary) }}>{up ? '▲' : down ? '▼' : ''} {diffText(d)}</Box>;
}

const GRID = { xs: 'repeat(2, minmax(0, 1fr))', sm: 'minmax(110px,1.2fr) 1fr .8fr minmax(120px,1.2fr) 1fr' }; // columns of the seat rows

function RenewDialog({ college: c, onClose }) {
  const expected = useRef(accessSnapshot(c)); // what was on screen when the window opened
  const submitting = useRef(false);
  const [vals, setVals] = useState({ max_students: String(c.max_students), max_faculty: String(c.max_faculty), max_admins: String(c.max_admins) });
  const [month, setMonth] = useState(Number(String(c.ends_at || '').slice(5, 7)) || '');
  const [year, setYear] = useState(Number(String(c.ends_at || '').slice(0, 4)) || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const seatErr = {};
  SEATS.forEach(([key, , used]) => {
    const v = vals[key], min = Math.max(1, Number(c[key]), c.usage[used] || 0); // seats can stay the same or grow, never shrink
    if (!/^\d+$/.test(v)) seatErr[key] = 'Enter a whole number';
    else if (Number(v) > MAX_SEATS) seatErr[key] = `At most ${num(MAX_SEATS)}`;
    else if (Number(v) < min) seatErr[key] = `Cannot be below the previous ${num(min)}`;
  });
  const next = endDateFor(c.ends_at, year, month);
  const dateErr = !next ? 'Pick the end month and year' : next !== c.ends_at && next < today() ? `${fmtDate(next)} is in the past. Pick this month or a later one.` : next !== c.ends_at && c.starts_at && next < c.starts_at ? 'The end date cannot be before the start date' : '';
  const valid = !Object.keys(seatErr).length && !dateErr;
  const seatsChanged = SEATS.some(([k]) => Number(vals[k]) !== Number(c[k]));
  const dateChanged = next !== c.ends_at;
  const total = (a, b) => (a && b ? durationText(a, b) : '');
  const canSave = valid && (seatsChanged || dateChanged) && !busy;
  const hint = busy ? 'Saving…' : !valid ? 'Fix the highlighted fields to continue' : !seatsChanged && !dateChanged ? 'Change a seat number or the end month or year to save' : [seatsChanged && 'Seats changed', dateChanged && 'Access period changed'].filter(Boolean).join(' · ');

  /* saves straight away: the dialog already shows every before/after value */
  const submit = async () => {
    if (submitting.current || !canSave) return; // a second click while the first is saving does nothing
    submitting.current = true; setBusy(true); setError('');
    try {
      const f = { max_students: Number(vals.max_students), max_faculty: Number(vals.max_faculty), max_admins: Number(vals.max_admins), end_month: month, end_year: year };
      await updateCollegeAccess(c.id, f, { expected: expected.current });
      await flushSync(); // wait until the server has answered
      const saved = db().colleges.find((x) => x.id === c.id);
      if (!saved || saved.ends_at !== next || SEATS.some(([k]) => Number(saved[k]) !== Number(vals[k]))) throw new Error('The server did not accept the change, so nothing was saved. Your values are still here.');
      notify('Renewal saved', 'success', `${c.name} was updated`); onClose();
    } catch (e) { const msg = e.message || 'Could not save'; setError(msg); notify('Could not save', 'error', msg); } finally { submitting.current = false; setBusy(false); }
  };

  const label = { display: { xs: 'block', sm: 'none' }, fontSize: 11.5, color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' };
  return (
    <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="md" scroll="paper" PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ pb: 1.5 }}>
        <Typography component="div" sx={{ fontSize: 19, fontWeight: 700, lineHeight: 1.3 }}>Renew / seats</Typography>
        <Typography component="div" variant="body2" color="text.secondary" fontWeight={400}>{c.name}</Typography>
      </DialogTitle>
      <DialogContent sx={{ pt: '8px !important' }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Typography variant="overline" color="text.secondary" fontWeight={700} sx={{ letterSpacing: '.08em' }}>Seat allocation</Typography>
        <Box sx={{ mt: 0.5, mb: 3 }}>
          <Box sx={{ display: { xs: 'none', sm: 'grid' }, gridTemplateColumns: GRID, columnGap: 2, px: 2, pb: 1, color: 'text.secondary', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>
            <span>Category</span><Box component="span" textAlign="right">Previously allocated</Box><Box component="span" textAlign="right">In use</Box><Box component="span" textAlign="right">New allocation</Box><Box component="span" textAlign="right">Change</Box>
          </Box>
          <Box display="grid" gap={1}>
            {SEATS.map(([key, name, used]) => {
              const d = (Number(vals[key]) || 0) - Number(c[key]);
              return (
                <Box key={key} sx={{ display: 'grid', gridTemplateColumns: GRID, columnGap: 2, rowGap: 1.25, alignItems: 'center', px: 2, py: 1.5, borderRadius: 2.5, bgcolor: 'action.hover' }}>
                  <Typography fontWeight={600} sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>{name}</Typography>
                  <Box textAlign={{ sm: 'right' }}><Typography sx={label}>Previously allocated</Typography><Typography fontWeight={500}>{num(c[key])}</Typography></Box>
                  <Box textAlign={{ sm: 'right' }}><Typography sx={label}>In use</Typography><Typography fontWeight={500} color="text.secondary">{num(c.usage[used])}</Typography></Box>
                  <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
                    <Typography sx={label}>New allocation</Typography>
                    <TextField size="small" fullWidth value={vals[key]} error={Boolean(seatErr[key])} helperText={seatErr[key]} disabled={busy} inputMode="numeric"
                      slotProps={{ htmlInput: { 'aria-label': `New ${name} allocation`, maxLength: 6, style: { textAlign: 'right', fontWeight: 600 } } }}
                      sx={{ '& .MuiOutlinedInput-root': { bgcolor: 'background.paper', borderRadius: 2 } }}
                      onChange={(e) => { if (/^\d*$/.test(e.target.value)) setVals({ ...vals, [key]: e.target.value }); }} />
                  </Box>
                  <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' }, textAlign: { sm: 'right' } }}><Typography sx={label}>Change</Typography>{seatErr[key] ? <Typography color="text.disabled">—</Typography> : <Delta d={Math.max(0, d)} />}</Box>
                </Box>
              );
            })}
          </Box>
        </Box>

        <Typography variant="overline" color="text.secondary" fontWeight={700} sx={{ letterSpacing: '.08em' }}>Access period</Typography>
        <Box display="flex" gap={2} flexWrap="wrap" mt={0.5} mb={2}>
          <TextField select size="small" label="End month" value={month} disabled={busy} onChange={(e) => setMonth(e.target.value)} sx={{ flex: '1 1 140px', maxWidth: { sm: 200 } }}>{MONTHS.map((m, n) => <MenuItem key={m} value={n + 1}>{m}</MenuItem>)}</TextField>
          <TextField select size="small" label="End year" value={year} disabled={busy} onChange={(e) => setYear(e.target.value)} sx={{ flex: '1 1 140px', maxWidth: { sm: 200 } }}>
            {Array.from({ length: 21 }, (_, n) => Number(today().slice(0, 4)) + n).map((y) => <MenuItem key={y} value={y}>{y}</MenuItem>)}</TextField>
        </Box>
        {dateErr && <Alert severity="warning" sx={{ mb: 2 }}>{dateErr}</Alert>}
        <Box display="grid" gridTemplateColumns={{ xs: 'minmax(0, 1fr)', sm: '1fr 1fr' }} gap={2}>
          <Period label="Previous" start={c.starts_at} end={c.ends_at} total={total(c.starts_at, c.ends_at)} />
          <Period tone="new" label="Proposed" start={c.starts_at} end={dateErr ? '' : next} total={dateErr ? '' : total(c.starts_at, next)}
            note={dateErr ? '' : dateChanged ? `${next > c.ends_at ? 'Adds' : 'Removes'} ${durationText(c.ends_at || today(), next)}` : 'No change to the end date'} />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, gap: 1, flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Typography variant="body2" color={!valid ? 'error.main' : 'text.secondary'} sx={{ flex: '1 1 200px' }}>{hint}</Typography>
        <Box display="flex" gap={1}>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="contained" disabled={!canSave} onClick={submit} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : null}>{busy ? 'Saving…' : 'Save changes'}</Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
}

function HistoryRow({ e }) {
  const [open, setOpen] = useState(false);
  return (<>
    <TableRow hover onClick={() => setOpen(!open)} sx={{ cursor: 'pointer', '& > td': { borderBottom: open ? 0 : undefined } }}>
      <TableCell sx={{ width: 44, px: 1 }}><IconButton size="small" aria-label={open ? 'Hide details' : 'Show details'} aria-expanded={open}><KeyboardArrowDownIcon sx={{ transition: 'transform .2s', transform: open ? 'rotate(180deg)' : 'none' }} /></IconButton></TableCell>
      <TableCell>{fmtDate(e.at)}</TableCell>
      <TableCell><Chip size="small" label={e.type} variant="outlined" /></TableCell>
      <TableCell>{e.from ? fmtDate(e.from) : '—'}</TableCell>
      <TableCell>{e.to ? fmtDate(e.to) : '—'}</TableCell>
      <TableCell>{e.added || '—'}</TableCell>
      <TableCell>{e.by}</TableCell>
    </TableRow>
    <TableRow><TableCell colSpan={7} sx={{ py: 0, border: open ? undefined : 0 }}>
      <Collapse in={open} unmountOnExit><Box sx={{ py: 2, display: 'grid', gap: 2 }}>
        {e.rec ? (<>
          <SeatCompare rows={e.seats} />
          <Box display="grid" gridTemplateColumns={{ xs: 'minmax(0, 1fr)', sm: '1fr 1fr' }} gap={2}>
            <Period label="Previous access" start={e.prevStart} end={e.prevEnd} />
            <Period tone="new" label="Updated access" start={e.newStart} end={e.newEnd} total={e.duration} />
          </Box>
          <Typography variant="caption" color="text.secondary">Saved {String(e.at).slice(0, 16)} by {e.by}</Typography>
        </>) : <Typography variant="body2" color="text.secondary">Seat and date details for this renewal: {NR}. It was made before before/after copies were kept.</Typography>}
      </Box></Collapse>
    </TableCell></TableRow>
  </>);
}

export default function Renewals() {
  useStore();
  const [open, setOpen] = useState(null);
  const [renew, setRenew] = useState(null);
  const colleges = db().colleges.filter((c) => !c.deleted_at && c.status !== 'archived');
  const all = (db().license_history || []).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const isRenewal = (h) => h.kind === 'renewal' || /^Renewed/.test(h.change || '');
  const list = colleges.map((c) => {
    const s = seatSummary(c);
    const mine = all.filter((h) => h.college_id === c.id && isRenewal(h));
    return { ...c, usage: { students: s.students.used, faculty: s.faculty.used, admins: s.admins.used }, state: s.state, days: s.days_left, times: mine.length, last: mine[0]?.at || '' };
  }).sort((a, b) => String(a.ends_at).localeCompare(String(b.ends_at)));
  const entries = open ? all.filter((h) => h.college_id === open.id && (h.snapshot || isRenewal(h))).map(entry) : [];
  const orgName = open?.name || '';

  return (
    <Box>
      <PageHeader icon={<AutorenewIcon />} title="Renewals" subtitle="Every college's access period and renewal history" />
      <Box mb={2.5}>
        <DataTable title="College periods" exportName="college_periods" rows={list}
          columns={[
            { key: 'name', label: 'College', render: (c) => <Typography variant="body2" fontWeight={600}>{c.name}</Typography> },
            { key: 'starts_at', label: 'Started', render: (c) => fmtDate(c.starts_at) },
            { key: 'ends_at', label: 'Ends', render: (c) => fmtDate(c.ends_at) },
            { key: 'seats', label: 'Seats (students · faculty · admins)', value: (c) => `${c.max_students} · ${c.max_faculty} · ${c.max_admins}` },
            { key: 'days', label: 'Time left', render: (c) => (c.days == null ? '—' : c.days < 0 ? `ended ${-c.days} days ago` : `${c.days} days`) },
            { key: 'state', label: 'Status', render: (c) => <StatusChip status={c.state} /> },
            { key: 'times', label: 'Times renewed' },
            { key: 'last', label: 'Last renewed', render: (c) => (c.last ? fmtDate(c.last) : 'Not yet') },
          ]}
          actions={(c) => (
            <Box display="flex" gap={1} justifyContent="flex-end" flexWrap="wrap">
              <Button size="small" variant="contained" startIcon={<AutorenewIcon />} onClick={() => setRenew(c)}>Renew / seats</Button>
              <Button size="small" variant="outlined" startIcon={<HistoryIcon />} onClick={() => setOpen(c)}>History</Button>
            </Box>
          )} />
      </Box>
      {renew && <RenewDialog key={renew.id} college={renew} onClose={() => setRenew(null)} />}
      <Dialog open={Boolean(open)} onClose={() => setOpen(null)} fullWidth maxWidth="lg" PaperProps={{ sx: { borderRadius: 3 } }}>
        {open && (<>
          <DialogTitle sx={{ pb: 1.5 }}>
            <Typography component="div" sx={{ fontSize: 19, fontWeight: 700, lineHeight: 1.3 }}>Renewal history</Typography>
            <Typography component="div" variant="body2" color="text.secondary" fontWeight={400}>{open.name}</Typography>
          </DialogTitle>
          <DialogContent dividers>
            <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={2}>
              <Typography variant="body2" color="text.secondary">{entries.length} entr{entries.length === 1 ? 'y' : 'ies'} · select a row to see the seats and dates before and after</Typography>
              <Box display="flex" gap={1}>
                <Button size="small" variant="outlined" startIcon={<DownloadIcon />} disabled={!entries.length} onClick={() => downloadCsv(`renewals_${open.code}.csv`, EXPORT_HEAD, entries.map(exportRow))}>Excel</Button>
                <Button size="small" variant="outlined" startIcon={<PictureAsPdfOutlinedIcon />} disabled={!entries.length} onClick={() => downloadPdf({ name: `renewals_${open.code}`, title: `Renewal history · ${orgName}`, org: 'Agnes CRT & LMS', header: EXPORT_HEAD, data: entries.map(exportRow), fontSize: 6.5 })}>PDF</Button>
              </Box>
            </Box>
            {entries.length ? (
              <Box className="tbl-box" sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 640 }}>
                  <TableHead><TableRow><TableCell /><TableCell>Renewed on</TableCell><TableCell>Type</TableCell><TableCell>Was ending on</TableCell><TableCell>Now ends on</TableCell><TableCell>Time added</TableCell><TableCell>By</TableCell></TableRow></TableHead>
                  <TableBody>{entries.map((e) => <HistoryRow key={e.h.id} e={e} />)}</TableBody>
                </Table>
              </Box>
            ) : <Typography variant="body2" color="text.secondary" py={3} textAlign="center">This college has not been renewed yet.</Typography>}
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}><Button onClick={() => setOpen(null)}>Close</Button></DialogActions>
        </>)}
      </Dialog>
    </Box>
  );
}
