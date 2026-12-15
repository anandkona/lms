import React, { useState } from 'react';
import { Box, Button, Checkbox, Chip, FormControlLabel, Grid2 as Grid, MenuItem, Paper, Tab, Tabs, TextField, Typography } from '@mui/material';
import CampaignIcon from '@mui/icons-material/Campaign';
import NotificationsIcon from '@mui/icons-material/Notifications';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import { PageHeader, Section, StatusChip, Empty } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { rows, update } from '../../demo/db';
import { deliveryReport, fillTemplate, markAllRead, markRead, messageBatch, myNotifications, sendAnnouncement, save } from '../../demo/lms';
import FormDialog from '../../ui/FormDialog';
import { Dialog, DialogContent, DialogTitle, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { useAuth } from '../../auth/AuthContext';

const CHANNELS = [['in_app', 'In-app'], ['email', 'Email'], ['sms', 'SMS'], ['whatsapp', 'WhatsApp']];
const AUDIENCE = [['all', 'Everyone'], ['student', 'Students'], ['faculty', 'Faculty'], ['hod', 'HODs']];

/* Module 16: announcements with Email/SMS/WhatsApp hooks */
export function Announcements({ batchOnly }) {
  useStore();
  const { user } = useAuth();
  const [tab, setTab] = useState('compose');
  const [f, setF] = useState({ title: '', body: '', audience: 'student', channels: ['in_app'], batch_id: '' });
  const [tpl, setTpl] = useState(null);
  const [rep, setRep] = useState(null);
  const myBatches = batchOnly ? rows('batches').filter((b) => rows('sessions').some((s) => s.faculty_id === user.id && s.batch_id === b.id)) : rows('batches');
  const hooks = rows('webhooks');
  const send = async () => {
    const off = f.channels.filter((c) => c !== 'in_app' && hooks.find((h) => h.channel === c)?.status !== 'active');
    if (off.length) return run(() => { throw new Error(`${off.join(', ')} is not set up. Turn it on under Channels.`); });
    if (batchOnly && !f.batch_id) return run(() => { throw new Error('Pick a batch'); });
    if (!await confirm({ title: 'Send this announcement?', text: `"${f.title}" to ${f.batch_id ? rows('batches').find((b) => b.id === Number(f.batch_id))?.name : AUDIENCE.find((a) => a[0] === f.audience)[1].toLowerCase()} by ${f.channels.join(', ')}. Sent messages cannot be recalled.`, ok: 'Send now' })) return;
    const n = await run(() => (f.batch_id ? messageBatch(f.batch_id, f.title, f.body, f.channels) : sendAnnouncement(f)), (r) => `Sent to ${r} people`);
    if (n) setF({ title: '', body: '', audience: 'student', channels: ['in_app'] });
  };
  return (
    <Box>
      <PageHeader icon={<CampaignIcon />} title={batchOnly ? 'Batch Messages' : 'Announcements'} subtitle={batchOnly ? 'Message the batches you teach' : 'In-app alerts with Email, SMS and WhatsApp delivery, templates and delivery status'} quote="Keep everyone in the loop." art="chat" />
      <Paper sx={{ mb: 2, px: 1 }}><Tabs value={tab} onChange={(e, v) => setTab(v)}><Tab value="compose" label="Compose" /><Tab value="sent" label="Sent" />{!batchOnly && <Tab value="templates" label="Templates" />}{!batchOnly && <Tab value="channels" label="Channels" />}</Tabs></Paper>
      {tab === 'compose' && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 8 }}>
            <Section title="New announcement">
              <Box display="grid" gap={2}>
                {!batchOnly && <TextField size="small" select label="Send to" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })}>{AUDIENCE.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField>}
                <TextField size="small" select label={batchOnly ? 'Batch' : 'Or only one batch (optional)'} value={f.batch_id} onChange={(e) => setF({ ...f, batch_id: e.target.value })}><MenuItem value="">{batchOnly ? 'Pick a batch' : 'No — use the audience above'}</MenuItem>{myBatches.map((b) => <MenuItem key={b.id} value={b.id}>{b.name}</MenuItem>)}</TextField>
                {!batchOnly && <TextField size="small" select label="Start from a template" value="" onChange={(e) => { const t = rows('message_templates').find((x) => x.id === e.target.value); if (t) setF({ ...f, title: fillTemplate(t.subject || t.name, { exam: '…', date: '…' }), body: t.body, channels: [...new Set(['in_app', t.channel])] }); }}>{rows('message_templates').map((t) => <MenuItem key={t.id} value={t.id}>{t.name} ({t.channel})</MenuItem>)}</TextField>}
                <TextField size="small" label="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} inputProps={{ maxLength: 120 }} />
                <TextField label="Message" multiline minRows={5} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} inputProps={{ maxLength: 1000 }} helperText={`${f.body.length}/1000`} />
                <Box>{CHANNELS.map(([v, l]) => <FormControlLabel key={v} label={l} control={<Checkbox checked={f.channels.includes(v)} onChange={(e) => setF({ ...f, channels: e.target.checked ? [...f.channels, v] : f.channels.filter((c) => c !== v) })} />} />)}</Box>
                <Box><Button variant="contained" startIcon={<CampaignIcon />} onClick={send}>Send announcement</Button></Box>
              </Box>
            </Section>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Section title="Preview">
              <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F8FAFC' }}>
                <Typography fontWeight={600}>{f.title || 'Announcement title'}</Typography>
                <Typography variant="body2" color="text.secondary" whiteSpace="pre-wrap" mt={1}>{f.body || 'Your message appears here.'}</Typography>
                <Box mt={1.5} display="flex" gap={0.5} flexWrap="wrap">{f.channels.map((c) => <Chip key={c} size="small" label={CHANNELS.find((x) => x[0] === c)[1]} color="primary" variant="outlined" />)}</Box>
              </Paper>
            </Section>
          </Grid>
        </Grid>
      )}
      {tab === 'sent' && <DataTable rows={rows('announcements').filter((a) => !batchOnly || a.sent_by === user.full_name)} exportName="announcements" columns={[{ key: 'sent_at', label: 'Sent' }, { key: 'title', label: 'Title', render: (a) => <Typography variant="body2" fontWeight={600}>{a.title}</Typography> }, { key: 'audience', label: 'Audience', value: (a) => (a.batch_id ? rows('batches').find((b) => b.id === a.batch_id)?.name : a.audience) }, { key: 'channels', label: 'Channels', value: (a) => a.channels.join(', ') }, { key: 'recipients', label: 'Recipients' }, { key: 'sent_by', label: 'Sent by' }]}
        actions={(a) => <Button size="small" onClick={() => setRep(a)}>Delivery</Button>} />}
      {tab === 'templates' && (<>
        <DataTable rows={rows('message_templates')} toolbar={<Button variant="contained" size="small" onClick={() => setTpl({ channel: 'email' })}>New template</Button>}
          columns={[{ key: 'name', label: 'Template' }, { key: 'channel', label: 'Channel' }, { key: 'subject', label: 'Subject' }, { key: 'body', label: 'Message', wrap: true }]} actions={(t) => <Button size="small" onClick={() => setTpl(t)}>Edit</Button>} />
        <Typography variant="caption" color="text.secondary">Placeholders: {'{name} {exam} {assignment} {date} {percent}'}</Typography>
      </>)}
      <FormDialog open={Boolean(tpl)} title={tpl?.id ? 'Edit template' : 'New template'} initial={tpl || {}} onClose={() => setTpl(null)}
        fields={[{ name: 'name', label: 'Name', required: true, half: true }, { name: 'channel', label: 'Channel', type: 'select', options: ['email', 'sms', 'whatsapp', 'in_app'], half: true }, { name: 'subject', label: 'Subject (email)' }, { name: 'body', label: 'Message', type: 'textarea', required: true }]}
        onSubmit={async (v) => { await save('message_templates', { name: v.name, channel: v.channel, subject: v.subject || '', body: v.body }, tpl.id); notify('Template saved'); setTpl(null); }} />
      <Dialog open={Boolean(rep)} onClose={() => setRep(null)} fullWidth maxWidth="sm"><DialogTitle sx={{ fontWeight: 600 }}>Delivery status · {rep?.title}</DialogTitle><DialogContent dividers>
        {rep && <Table size="small"><TableHead><TableRow>{['Channel', 'Sent', 'Delivered', 'Failed', 'Opted out'].map((h) => <TableCell key={h}>{h}</TableCell>)}</TableRow></TableHead>
          <TableBody>{deliveryReport(rep).map((d) => <TableRow key={d.channel}><TableCell>{d.channel}</TableCell><TableCell>{d.sent}</TableCell><TableCell>{d.delivered}</TableCell><TableCell>{d.failed}</TableCell><TableCell>{d.opted_out}</TableCell></TableRow>)}</TableBody></Table>}
        <Typography variant="caption" color="text.secondary" display="block" mt={1}>Users who turned a channel off in their preferences are counted as opted out.</Typography>
      </DialogContent></Dialog>
      {tab === 'channels' && (
        <DataTable rows={hooks} columns={[{ key: 'channel', label: 'Channel' }, { key: 'provider', label: 'Provider' }, { key: 'endpoint', label: 'Endpoint' }, { key: 'status', label: 'Status', render: (h) => <StatusChip status={h.status} /> }]}
          actions={(h) => <Button size="small" onClick={async () => { const on = h.status !== 'active'; if (await confirm({ title: `${on ? 'Turn on' : 'Turn off'} ${h.channel}?`, ok: on ? 'Turn on' : 'Turn off', danger: !on })) await run(async () => update('webhooks', h.id, { status: on ? 'active' : 'inactive' }, 'webhooks.toggle'), 'Saved'); }}>{h.status === 'active' ? 'Turn off' : 'Turn on'}</Button>} />
      )}
    </Box>
  );
}

/* Module 16: everyone's notification inbox */
export { default as Notifications } from './NotificationsCenter';
