/* The college's own seats (allocated, enrolled, available) and access period, read from the same college record the Super Admin sets. */
import React, { useState } from 'react';
import { Alert, Box, Button, Paper, Typography } from '@mui/material';
import CardMembershipIcon from '@mui/icons-material/CardMembership';
import AddIcon from '@mui/icons-material/Add';
import { Meter, StatusChip } from '../../ui/kit';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { notify } from '../../ui/feedback';
import { db } from '../../demo/db';
import { MAX_SEATS, SEAT_KINDS, pendingSeatRequest, requestSeats, seatSummary } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';

const KINDS = Object.fromEntries(Object.entries(SEAT_KINDS).map(([k, v]) => [k, v.label]));
const num = (n) => n.toLocaleString('en-IN');

export default function SubscriptionCard() {
  useStore();
  const { user, role } = useAuth();
  const [ask, setAsk] = useState(false);
  const college = db().colleges.find((c) => c.id === user?.college_id);
  if (!college) return null;
  const s = seatSummary(college);
  const waiting = Object.fromEntries(Object.keys(KINDS).map((k) => [k, pendingSeatRequest(college, k)]));
  const open = Object.keys(KINDS).filter((k) => !waiting[k]);
  const ends = s.days_left == null ? '' : s.days_left < 0 ? `ended ${-s.days_left} day${s.days_left === -1 ? '' : 's'} ago` : s.days_left === 0 ? 'ends today' : `${s.days_left} day${s.days_left === 1 ? '' : 's'} left`;
  return (
    <Paper sx={{ p: { xs: 2, md: 2.5 }, mb: 2.5 }}>
      <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap" mb={1.5}>
        <Box sx={{ width: 40, height: 40, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: '#fff' }}><CardMembershipIcon fontSize="small" /></Box>
        <Box flexGrow={1} minWidth={0}>
          <Typography fontWeight={600} lineHeight={1.25}>Seats and access</Typography>
          <Typography variant="body2" color="text.secondary">
            {s.starts_at && s.ends_at ? `${s.starts_at} to ${s.ends_at} · ${ends}` : 'Access dates are not set yet'}{s.grace_until ? ` · grace until ${s.grace_until}` : ''}
          </Typography>
        </Box>
        <StatusChip status={s.state} />
        {role === 'college_admin' && <Button size="small" variant="outlined" startIcon={<AddIcon />} disabled={!open.length} onClick={() => setAsk(true)}>Request more seats</Button>}
      </Box>
      <Box display="grid" gridTemplateColumns={{ xs: 'minmax(0, 1fr)', md: 'repeat(3, 1fr)' }} gap={2}>
        {Object.entries(KINDS).map(([k, label]) => {
          const x = s[k];
          return (
            <Box key={k}>
              <Box display="flex" justifyContent="space-between" mb={0.5}><Typography variant="body2" fontWeight={500}>{label}</Typography><Typography variant="body2" color="text.secondary">{x.used.toLocaleString('en-IN')} of {x.allocated.toLocaleString('en-IN')}</Typography></Box>
              <Meter value={x.used} max={Math.max(1, x.allocated)} />
              <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
                {x.left.toLocaleString('en-IN')} available
              </Typography>
              {waiting[k] && <Typography variant="caption" display="block" color="info.main">Request sent, waiting for an answer</Typography>}
            </Box>
          );
        })}
      </Box>
      {s.days_left != null && s.days_left >= 0 && s.days_left <= 30 && (
        <Alert severity="warning" sx={{ mt: 2 }}>{s.days_left === 0 ? 'Your access ends today' : `Your access ends in ${s.days_left} day${s.days_left === 1 ? '' : 's'}`} ({s.ends_at}). After that the college is put on hold. Contact Agnes IT Solutions to add more time.</Alert>
      )}
      {s.students.left === 0 && <Alert severity="warning" sx={{ mt: 2 }}>All student seats are used. New students cannot be added until Agnes IT Solutions adds seats. Use "Request more seats".</Alert>}
      <FormDialog open={ask} title="Request more seats" onClose={() => setAsk(false)} submitLabel="Send request" initial={{ kind: open[0], seats: '' }}
        fields={[{ name: 'kind', label: 'Which seats do you need?', type: 'select', options: open.map((k) => ({ value: k, label: KINDS[k] })), required: true,
            help: (f) => (s[f.kind] ? `You have ${num(s[f.kind].allocated)} seats, ${num(s[f.kind].used)} in use` : '') },
          { name: 'seats', label: 'How many extra seats?', type: 'number', strict: true, integer: true, required: true, min: 1, max: MAX_SEATS,
            help: (f) => (s[f.kind] && Number(f.seats) > 0 ? `After approval: ${num(s[f.kind].allocated)} + ${num(Number(f.seats))} = ${num(s[f.kind].allocated + Number(f.seats))} seats` : 'Type the number you need') },
          { name: 'reason', label: 'Why do you need them?', type: 'textarea', required: true, minLength: 10, maxLength: 500, help: 'For example: 80 lateral entry students join in January (at least 10 characters)' }]}
        onSubmit={async (f) => { await requestSeats(college, f); notify('Request sent to Agnes IT Solutions'); setAsk(false); }} />
    </Paper>
  );
}
