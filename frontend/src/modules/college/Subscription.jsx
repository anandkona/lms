/* College Admin → Seats: seats and access period, the seat requests sent to Agnes IT Solutions and their answers,
   and every change Agnes has made to this college's seats, access period and features. */
import React from 'react';
import { Box, Typography } from '@mui/material';
import CardMembershipIcon from '@mui/icons-material/CardMembership';
import { PageHeader, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import useStore from '../../ui/useStore';
import { db } from '../../demo/db';
import { cleanChange } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';
import SubscriptionCard from './SubscriptionCard';

export default function Subscription() {
  useStore();
  const { user } = useAuth();
  const requests = (db().tickets || []).filter((t) => t.category === 'Licence' || /^Seat request/i.test(t.subject || '')).slice().reverse();
  const history = (db().license_history || []).filter((h) => h.college_id === user.college_id);
  const answer = (t) => { const m = (t.messages || []).filter((x) => x.by !== t.raised_by).pop(); return m ? `${m.by}: ${cleanChange(m.text)}` : 'Waiting for Agnes IT Solutions'; };
  return (
    <Box>
      <PageHeader icon={<CardMembershipIcon />} title="Seats" subtitle="Your seats, access period and the updates Agnes IT Solutions makes" />
      <SubscriptionCard />
      <Box mb={2.5}>
        <DataTable title="Seat requests" rows={requests} exportName="seat_requests" dense
          columns={[{ key: 'when', label: 'Sent', value: (t) => String(t.messages?.[0]?.at || '').slice(0, 16) }, { key: 'subject', label: 'Request', wrap: true },
            { key: 'status', label: 'Status', render: (t) => <StatusChip status={t.status} /> }, { key: 'answer', label: 'Reply', wrap: true, value: answer }]} />
        {!requests.length && <Typography variant="caption" color="text.secondary">No requests yet. Use "Request more seats" above when you need more students, faculty or admins.</Typography>}
      </Box>
      <DataTable title="Updates to your seats and access" rows={history} exportName="seat_updates" dense
        columns={[{ key: 'at', label: 'When' }, { key: 'change', label: 'Change', wrap: true, value: (h) => cleanChange(h.change) }, { key: 'by', label: 'By' }]} />
    </Box>
  );
}
