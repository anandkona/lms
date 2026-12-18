import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { Alert, Box, Button, Chip, Collapse, Dialog, DialogActions, DialogContent, DialogTitle, Divider, TextField, Typography } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { ConflictError, canOverride, freeFaculty, historyOf, suggestSlots } from '../demo/conflicts';
import { timeRange } from './time';

/* One warning dialog for every scheduling conflict (timetable, CRT sessions, exams).
   useConflicts().handle(fn) runs a save; when it throws a ConflictError the dialog opens and offers:
   view the existing booking and how it was made, free slots, another trainer, another date, override (admin) or cancel. */

const Row = ({ label, children }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 1, py: 0.4 }}>
    <Typography variant="body2" color="text.secondary">{label}</Typography>
    <Typography variant="body2" sx={{ fontWeight: 500 }}>{children || '—'}</Typography>
  </Box>
);

const fmt = (b) => `${b.date} · ${timeRange(b.start, b.end)}`;

function BookingBlock({ title, b }) {
  return (
    <Box sx={{ flex: 1, minWidth: 240, p: 1.5, borderRadius: 1.5, bgcolor: 'action.hover' }}>
      <Typography variant="caption" sx={{ fontWeight: 600, letterSpacing: '.05em', textTransform: 'uppercase' }} color="text.secondary">{title}</Typography>
      <Typography sx={{ fontWeight: 600, mt: 0.25 }}>{b.title || (b.kind === 'exam' ? 'Examination' : 'New session')}</Typography>
      <Typography variant="body2">{fmt(b)}</Typography>
      {b.faculty && <Typography variant="body2" color="text.secondary">Trainer: {b.faculty}</Typography>}
      {b.batch && <Typography variant="body2" color="text.secondary">Batch / section: {b.batch}</Typography>}
      {b.room && <Typography variant="body2" color="text.secondary">Room: {b.room}</Typography>}
    </Box>
  );
}

function History({ booking }) {
  const h = historyOf(booking);
  if (!h.available) return <Alert severity="info" sx={{ mt: 1 }}>History is unavailable: {h.note}</Alert>;
  return (
    <Box sx={{ mt: 1.5, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1.5 }}>
      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>How this booking was made</Typography>
      <Row label="Module">{h.module}</Row>
      <Row label="Assigned by">{h.created_by || 'Not recorded'}</Row>
      <Row label="Created">{h.created_at || 'Not recorded'}</Row>
      <Row label="Last modified">{h.updated_at || 'Not modified since it was created'}</Row>
      <Row label="Section / batch">{h.batch}</Row>
      <Row label="Previous time">{h.rescheduled_from ? `Moved from ${h.rescheduled_from}` : 'Never rescheduled'}</Row>
      <Row label="Current status">{h.status}</Row>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>Recorded changes</Typography>
      {h.trail.length ? h.trail.map((t, i) => <Typography key={i} variant="body2">{t.at} · {t.actor} · {t.action}</Typography>) : <Typography variant="body2">No audit entries were recorded for it.</Typography>}
    </Box>
  );
}

function ConflictDialog({ err, onClose, onChoose, onOverride }) {
  const [open, setOpen] = useState({});
  const [panel, setPanel] = useState('');
  const [reason, setReason] = useState('');
  const [asking, setAsking] = useState(false);
  if (!err) return null;
  const cand = err.candidate;
  const first = err.conflicts[0];
  const slots = panel === 'slots' ? suggestSlots(cand, { ignoreId: cand.id }) : [];
  const trainers = panel === 'faculty' ? freeFaculty(cand, { ignoreId: cand.id }) : [];
  const slotPatch = (s) => (cand.kind === 'exam' ? { start_at: `${s.date} ${s.start}`, end_at: `${s.date} ${s.end}` } : { date: s.date, start: s.start, end: s.end });
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" scroll="paper">
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <WarningAmberIcon color="warning" /> Scheduling conflict
        <Chip size="small" color="warning" label={`${err.conflicts.length} found`} sx={{ ml: 1 }} />
      </DialogTitle>
      <DialogContent dividers>
        <Typography color="text.secondary" sx={{ mb: 2 }}>Nothing was saved. {first.reason}</Typography>
        {err.conflicts.map((c, i) => (
          <Box key={i} sx={{ mb: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: 2 }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>
              <Chip size="small" color="error" variant="outlined" label={c.label} />
              <Chip size="small" label={`Resource: ${c.resource}`} />
              <Chip size="small" label={`Existing booking from: ${c.existing.module}`} />
            </Box>
            <Row label="Date">{c.date}</Row>
            <Row label="Existing time">{timeRange(c.existing.start, c.existing.end)}</Row>
            <Row label="Requested time">{timeRange(c.requested.start, c.requested.end)}</Row>
            <Row label="Reason">{c.reason}</Row>
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mt: 1.5 }}>
              <BookingBlock title="Existing assignment" b={c.existing} />
              <BookingBlock title="New assignment" b={c.requested} />
            </Box>
            <Button size="small" sx={{ mt: 1 }} onClick={() => setOpen({ ...open, [i]: !open[i] })}>{open[i] ? 'Hide existing assignment' : 'View existing assignment'}</Button>
            <Collapse in={Boolean(open[i])} unmountOnExit><History booking={c.existing} /></Collapse>
          </Box>
        ))}

        <Divider sx={{ my: 1.5 }} />
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button variant={panel === 'slots' ? 'contained' : 'outlined'} onClick={() => setPanel(panel === 'slots' ? '' : 'slots')}>Find available time slots</Button>
          <Button variant="outlined" onClick={onClose}>Choose another date</Button>
          {cand.kind === 'session' && <Button variant={panel === 'faculty' ? 'contained' : 'outlined'} onClick={() => setPanel(panel === 'faculty' ? '' : 'faculty')}>Choose another faculty</Button>}
        </Box>

        {panel === 'slots' && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Free slots ({timeRange(cand.start, cand.end)} long, inside the college day, nothing clashing)</Typography>
            {slots.length ? (
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{slots.map((s) => <Chip key={`${s.date}${s.start}`} clickable color="primary" variant="outlined" label={`${s.date} · ${timeRange(s.start, s.end)}`} onClick={() => onChoose(slotPatch(s))} />)}</Box>
            ) : <Alert severity="warning">No free slot was found in the next 14 days. Try another date or another batch.</Alert>}
          </Box>
        )}
        {panel === 'faculty' && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Trainers free on {cand.date}, {timeRange(cand.start, cand.end)}</Typography>
            {trainers.length ? (
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{trainers.map((t) => <Chip key={t.id} clickable color="primary" variant="outlined" label={`${t.name}${t.department ? ` · ${t.department}` : ''}`} onClick={() => onChoose({ faculty_id: t.id })} />)}</Box>
            ) : <Alert severity="warning">No other trainer is free at that time.</Alert>}
          </Box>
        )}

        {canOverride() && (
          <Box sx={{ mt: 2.5 }}>
            {!asking ? <Button color="error" size="small" onClick={() => setAsking(true)}>Override this conflict (College Admin)</Button> : (
              <Box sx={{ p: 1.5, border: 1, borderColor: 'error.main', borderRadius: 1.5 }}>
                <Typography variant="body2" sx={{ mb: 1 }}>The booking will be saved even though it clashes. Your name, the reason and the time are recorded in the audit log.</Typography>
                <TextField fullWidth size="small" label="Reason for overriding (required)" value={reason} onChange={(e) => setReason(e.target.value)} />
                <Button color="error" variant="contained" size="small" sx={{ mt: 1 }} disabled={reason.trim().length < 8} onClick={() => onOverride({ reason })}>Save anyway</Button>
              </Box>
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Cancel assignment</Button></DialogActions>
    </Dialog>
  );
}

export function useConflicts() {
  const [state, setState] = useState(null);
  /* run a save; fn receives { patch, override } so a retry can use a free slot, another trainer or an override */
  const exec = async (fn, extra) => {
    try { return await fn(extra); } catch (e) {
      if (e instanceof ConflictError) { setState({ err: e, fn }); return undefined; }
      throw e;
    }
  };
  const handle = (fn) => exec(fn, {});
  const retry = async (extra) => {
    const { fn } = state; setState(null);
    try { await exec(fn, extra); } catch (e) { Swal.fire({ icon: 'error', title: 'Could not complete', text: e.message }); }
  };
  const dialog = <ConflictDialog err={state?.err} onClose={() => setState(null)} onChoose={(patch) => retry({ patch })} onOverride={(override) => retry({ override })} />;
  return { handle, dialog };
}
