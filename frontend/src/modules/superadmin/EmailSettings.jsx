/* Platform Settings → e-mail through Brevo. The API key lives only in the server's .env file; this card shows the state and sends a test. */
import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, TextField, Typography } from '@mui/material';
import { Section } from '../../ui/kit';
import { run } from '../../ui/feedback';
import api, { initCsrf } from '../../services/api';

const call = async (method, url, body) => {
  try { if (method !== 'get') await initCsrf(); return (await api[method](url, body)).data; }
  catch (e) { throw new Error(e?.response?.data?.error || 'Cannot reach the server'); }
};
const REPORT = { delivered: ['success', 'Delivered: the receiving mail server accepted it. Check the inbox and spam.'], pending: ['info', 'Not confirmed yet. Wait a minute and check again.'], deferred: ['warning', 'Delayed: still trying.'] };

export default function EmailSettings() {
  const [state, setState] = useState(null);
  const [to, setTo] = useState('');
  const [sent, setSent] = useState(null); // { delivery, id }
  const [report, setReport] = useState('');
  useEffect(() => { call('get', '/mail-settings').then(setState).catch(() => setState({ configured: false })); }, []);
  const [severity, text] = REPORT[report] || ['error', `Not delivered (${report}). Check the address and try again.`];
  return (
    <Section title="Email (invitations and codes)">
      {state?.configured && <Alert severity="success" sx={{ mb: 2 }}>{`Emails are sent from ${state.from}`}</Alert>}
      <Box display="flex" gap={1.5} flexWrap="wrap">
        <TextField size="small" label="Send a test email to" type="email" value={to} onChange={(e) => { setTo(e.target.value); setSent(null); setReport(''); }} sx={{ flex: '1 1 240px' }} />
        <Button variant="contained" disabled={!state?.configured} onClick={async () => { setReport(''); const d = await run(() => call('post', '/mail-settings/test', { to })); if (d) setSent(d); }}>Send test</Button>
      </Box>
      {sent?.id && (<Box mt={2}>
        <Typography variant="body2" mb={1}>The email is on its way. Check below whether it has arrived.</Typography>
        <Button size="small" variant="outlined" onClick={async () => { const d = await run(() => call('get', `/mail-settings/delivery?id=${encodeURIComponent(sent.id)}`)); if (d) setReport(d.status); }}>Check delivery</Button>
        {report && <Alert severity={severity} sx={{ mt: 1.5 }}>{text}</Alert>}
      </Box>)}
    </Section>
  );
}
