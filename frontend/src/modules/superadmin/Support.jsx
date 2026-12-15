import React, { useState } from 'react';
import { Box, Button, Chip, Grid2 as Grid, Paper, Tab, Tabs, TextField, Typography } from '@mui/material';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import AddIcon from '@mui/icons-material/Add';
import CampaignIcon from '@mui/icons-material/Campaign';
import { Empty, PageHeader, Section, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { db, rows } from '../../demo/db';
import { platformAnnounce, raiseTicket, replyTicket } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';

/* Module 1: support between colleges and Agnes IT Solutions, plus platform announcements */
export default function Support() {
  useStore();
  const { role } = useAuth();
  const isSuper = role === 'super_admin';
  const [tab, setTab] = useState('open');
  const [sel, setSel] = useState(null);
  const [reply, setReply] = useState('');
  const [raise, setRaise] = useState(false);
  const [ann, setAnn] = useState({ title: '', body: '' });
  const all = isSuper ? db().tickets : rows('tickets');
  const list = tab === 'announcements' ? [] : all.filter((t) => t.status === tab);
  const cur = all.find((t) => t.id === sel);
  const cname = (id) => db().colleges.find((c) => c.id === id)?.name;

  return (
    <Box>
      <PageHeader icon={<SupportAgentIcon />} title={isSuper ? 'Support & Announcements' : 'Help & Support'} subtitle={isSuper ? 'Tickets from colleges and announcements to every college' : 'Raise a request with Agnes IT Solutions (licences, technical issues, billing)'}
        quote="Here to help, every day." art="chat" actions={!isSuper && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setRaise(true)}>Raise ticket</Button>} />
      <Paper sx={{ mb: 2, px: 1 }}><Tabs value={tab} onChange={(e, v) => { setTab(v); setSel(null); }}>
        <Tab value="open" label={`Open (${all.filter((t) => t.status === 'open').length})`} /><Tab value="resolved" label={`Resolved (${all.filter((t) => t.status === 'resolved').length})`} />{isSuper && <Tab value="announcements" label="Platform announcements" />}</Tabs></Paper>
      {tab === 'announcements' ? (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 5 }}><Section title="Announce to all colleges" icon={<CampaignIcon />}>
            <Box display="grid" gap={2}>
              <TextField size="small" label="Title" value={ann.title} onChange={(e) => setAnn({ ...ann, title: e.target.value })} />
              <TextField multiline minRows={4} label="Message" value={ann.body} onChange={(e) => setAnn({ ...ann, body: e.target.value })} />
              <Button variant="contained" onClick={async () => { if (!await confirm({ title: 'Send to every active college?', text: 'College Admins get it as a notification.', ok: 'Send' })) return; if (await run(() => platformAnnounce(ann.title, ann.body), 'Announcement sent')) setAnn({ title: '', body: '' }); }}>Send announcement</Button>
            </Box></Section></Grid>
          <Grid size={{ xs: 12, md: 7 }}><DataTable title="Sent" rows={db().platform_announcements} columns={[{ key: 'sent_at', label: 'Sent' }, { key: 'title', label: 'Title' }, { key: 'body', label: 'Message', wrap: true }, { key: 'sent_by', label: 'By' }]} /></Grid>
        </Grid>
      ) : (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Paper sx={{ p: 1 }}>
              {list.length ? list.map((t) => (
                <Box key={t.id} onClick={() => setSel(t.id)} sx={{ p: 1.5, borderRadius: 2, cursor: 'pointer', bgcolor: t.id === sel ? '#F3F0FF' : 'transparent', '&:hover': { bgcolor: 'action.hover' } }}>
                  <Box display="flex" justifyContent="space-between" gap={1}><Typography fontWeight={600}>{t.subject}</Typography><Chip size="small" label={t.priority} color={{ high: 'error', medium: 'warning', low: 'default' }[t.priority]} /></Box>
                  <Typography variant="caption" color="text.secondary">#{t.id} · {isSuper ? `${cname(t.college_id)} · ` : ''}{t.category} · {t.created_at}</Typography>
                </Box>)) : <Empty text="No tickets here." art="chat" />}
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            {cur ? (
              <Section title={cur.subject} action={<StatusChip status={cur.status} />}>
                {cur.messages.map((m, i) => (
                  <Box key={i} sx={{ mb: 1.5, p: 1.5, borderRadius: 2, bgcolor: m.by === 'Agnes Support' ? '#F3F0FF' : 'action.hover', ml: m.by === 'Agnes Support' ? 4 : 0, mr: m.by === 'Agnes Support' ? 0 : 4 }}>
                    <Typography variant="caption" fontWeight={600}>{m.by} · {m.at}</Typography><Typography variant="body2" whiteSpace="pre-wrap">{m.text}</Typography>
                  </Box>))}
                <TextField fullWidth multiline minRows={2} placeholder="Write a reply…" value={reply} onChange={(e) => setReply(e.target.value)} sx={{ mt: 1 }} />
                <Box display="flex" gap={1} mt={1.5} justifyContent="flex-end">
                  {isSuper && cur.status === 'open' && <Button onClick={async () => { if (await confirm({ title: 'Resolve this ticket?', ok: 'Resolve' })) { await run(() => replyTicket(cur.id, reply, true), 'Resolved'); setReply(''); } }}>Reply & resolve</Button>}
                  <Button variant="contained" disabled={!reply.trim()} onClick={async () => { await run(() => replyTicket(cur.id, reply, false), 'Reply sent'); setReply(''); }}>Send reply</Button>
                </Box>
              </Section>
            ) : <Paper><Empty text="Pick a ticket to see the conversation." art="chat" /></Paper>}
          </Grid>
        </Grid>
      )}
      <FormDialog open={raise} title="Raise a ticket" initial={{ category: 'Technical', priority: 'medium' }} onClose={() => setRaise(false)} submitLabel="Submit ticket"
        fields={[{ name: 'subject', label: 'Subject', required: true }, { name: 'category', label: 'Category', type: 'select', options: ['Technical', 'Licence', 'Billing', 'Training content', 'Other'], half: true }, { name: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high'], half: true }, { name: 'message', label: 'Describe the issue', type: 'textarea', required: true }]}
        onSubmit={async (f) => { await raiseTicket(f); notify('Ticket raised'); setRaise(false); }} />
    </Box>
  );
}
