import React, { useEffect, useState } from 'react';
import { IframeModal } from '../../ui/IframeViewer';
import PublicIcon from '@mui/icons-material/Public';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import BlockIcon from '@mui/icons-material/Block';
import { useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { Alert, Box, Button, Dialog, Grid2 as Grid, IconButton, Paper, Tab, Tabs, TextField, Tooltip, Typography, Zoom } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import VerifiedIcon from '@mui/icons-material/Verified';
import PrintIcon from '@mui/icons-material/Print';
import AddIcon from '@mui/icons-material/Add';
import { Empty, PageHeader, Section, StatGrid, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { db, find, rows } from '../../demo/db';
import { certificateEligibility, issueCertificate, revokeCertificate, userName, verifyCertificate } from '../../demo/lms';
import { confetti } from '../../ui/confetti';
import Swal from 'sweetalert2';
import { useAuth } from '../../auth/AuthContext';
import { can } from '../../demo/rbac';

const verifyUrl = (no) => `${window.location.origin}/verify/${no}`;

/* Printable certificate with a QR code that opens the public verification page */
export function CertificateView({ cert }) {
  const [qr, setQr] = useState('');
  useEffect(() => { QRCode.toDataURL(verifyUrl(cert.number), { margin: 1, width: 160 }).then(setQr); }, [cert.number]);
  const t = find('certificate_templates', cert.template_id) || db().certificate_templates[0];
  const college = db().colleges.find((c) => c.id === cert.college_id);
  return (
    <Box id="certificate-print" sx={{ position: 'relative', aspectRatio: '1.414', bgcolor: '#FFFDF6', border: `3px solid ${t.border}`, boxShadow: `inset 0 0 0 8px #fff, inset 0 0 0 10px ${t.border}`, p: { xs: 3, md: 5 }, textAlign: 'center', overflow: 'hidden', color: '#1E1538' }}>
      <Box sx={{ position: 'absolute', top: 0, left: 0, width: 140, height: 140, background: `linear-gradient(135deg, ${t.accent} 50%, transparent 50%)` }} />
      <Box sx={{ position: 'absolute', bottom: 0, right: 0, width: 140, height: 140, background: `linear-gradient(315deg, ${t.accent} 50%, transparent 50%)` }} />
      <Typography sx={{ fontSize: 13, letterSpacing: 2, fontWeight: 600 }}>{college?.name?.toUpperCase()}</Typography>
      <Typography sx={{ fontSize: { xs: 26, md: 36 }, fontWeight: 700, letterSpacing: 2, mt: 1, color: t.accent }}>CERTIFICATE</Typography>
      <Typography sx={{ letterSpacing: 4, fontSize: 13 }}>OF {cert.category === 'other' ? 'PARTICIPATION' : 'COMPLETION'}</Typography>
      <Typography sx={{ mt: 3, fontSize: 14 }}>This is to certify that</Typography>
      <Typography sx={{ fontFamily: '"Brush Script MT", cursive', fontSize: { xs: 34, md: 46 }, color: t.accent, lineHeight: 1.2 }}>{userName(cert.student_id)}</Typography>
      <Typography sx={{ fontSize: 14 }}>has successfully completed</Typography>
      <Typography sx={{ fontSize: { xs: 18, md: 22 }, fontWeight: 700, mt: 0.5 }}>{cert.title}</Typography>
      <Typography sx={{ fontSize: 13, mt: 0.5 }}>on {new Date(cert.issued_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</Typography>
      <Box display="flex" justifyContent="space-between" alignItems="flex-end" mt={3} px={{ md: 4 }}>
        <Box textAlign="center"><Typography sx={{ borderTop: '1px solid #1E1538', px: 2, pt: 0.5, fontSize: 12 }}>{t.signatory_1}</Typography></Box>
        <Box textAlign="center">{qr && <img src={qr} alt="Verification QR code" width={86} height={86} />}<Typography sx={{ fontSize: 10 }}>{cert.number}</Typography></Box>
        <Box textAlign="center"><Typography sx={{ borderTop: '1px solid #1E1538', px: 2, pt: 0.5, fontSize: 12 }}>{t.signatory_2}</Typography></Box>
      </Box>
      {cert.status === 'revoked' && <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', bgcolor: 'rgba(255,255,255,.7)' }}><Typography variant="h3" color="error" sx={{ transform: 'rotate(-20deg)' }}>REVOKED</Typography></Box>}
    </Box>
  );
}

/* Prints only the certificate: everything else is hidden while the print dialog is open. */
const printCert = (el) => {
  const target = el || document.getElementById('certificate-print');
  if (!target) { window.print(); return; }
  target.classList.add('cert-print-target'); document.body.classList.add('printing-cert');
  const done = () => { target.classList.remove('cert-print-target'); document.body.classList.remove('printing-cert'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
};

/* Pop-up preview of a certificate with public page, print / PDF and close. */
export function CertificateDialog({ cert, onClose }) {
  const [box, setBox] = useState(null);
  return (
    <Dialog open={!!cert} onClose={onClose} fullWidth maxWidth="md" TransitionComponent={Zoom} transitionDuration={260}
      PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden' } }}>
      {cert && <>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: { xs: 2, md: 3 }, py: 1.5, borderBottom: '1px solid', borderColor: 'divider', flexWrap: 'wrap' }}>
          <Box sx={{ width: 36, height: 36, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: 'rgba(108,71,255,.1)', color: 'primary.main' }}><WorkspacePremiumIcon fontSize="small" /></Box>
          <Box flexGrow={1} minWidth={0}>
            <Typography fontWeight={600} noWrap>{cert.title}</Typography>
            <Typography fontSize={12.5} color="text.secondary" noWrap>{cert.number} · {userName(cert.student_id)} · issued {cert.issued_at}</Typography>
          </Box>
          <StatusChip status={cert.status} />
          <PublicPageButton number={cert.number} size="small" />
          <Button size="small" variant="contained" startIcon={<PrintIcon />} onClick={() => printCert(box)}>Print / PDF</Button>
          <Tooltip title="Close"><IconButton onClick={onClose} aria-label="Close preview"><CloseIcon /></IconButton></Tooltip>
        </Box>
        <Box sx={{ p: { xs: 1.5, md: 3 }, bgcolor: '#F4F3F8' }}>
          <Box ref={setBox} sx={{ boxShadow: '0 18px 40px rgba(30,21,56,.18)' }}><CertificateView cert={cert} /></Box>
          <Typography variant="caption" color="text.secondary" display="block" mt={1.25} textAlign="center">Anyone can check it at {verifyUrl(cert.number)} or by scanning the QR code.</Typography>
        </Box>
      </>}
    </Dialog>
  );
}

/* Module 17 (student): my certificates with preview, print/PDF and verification */
/* Opens the public verification page for a certificate in the animated iframe modal. */
function PublicPageButton({ number, size }) {
  const [open, setOpen] = useState(false);
  return (<>
    <Button size={size} startIcon={<PublicIcon />} onClick={() => setOpen(true)}>Public page</Button>
    <IframeModal open={open} onClose={() => setOpen(false)} src={`/embed/verify/${number}`} title={`Public verification · ${number}`} />
  </>);
}

export function MyCertificates() {
  useStore();
  const { user } = useAuth();
  const [tab, setTab] = useState('all');
  const list = rows('certificates').filter((c) => c.student_id === user.id);
  const [sel, setSel] = useState(list[0]?.id);
  const [big, setBig] = useState(null);
  const cur = list.find((c) => c.id === sel);
  const shown = list.filter((c) => tab === 'all' || c.category === tab);
  return (
    <Box>
      <PageHeader icon={<WorkspacePremiumIcon />} title="My Certificates" subtitle="Your achievements and certificates" quote="Keep learning, keep growing." art="certificate" />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper sx={{ mb: 2, px: 1 }}><Tabs value={tab} onChange={(e, v) => setTab(v)} variant="scrollable">{[['all', 'All'], ['crt', 'CRT'], ['course', 'Courses'], ['other', 'Others']].map(([v, l]) => <Tab key={v} value={v} label={`${l} (${v === 'all' ? list.length : list.filter((c) => c.category === v).length})`} />)}</Tabs></Paper>
          {shown.length ? shown.map((c) => (
            <Paper key={c.id} onClick={() => setSel(c.id)} sx={{ p: 2, mb: 1.5, display: 'flex', gap: 2, alignItems: 'center', cursor: 'pointer', borderColor: c.id === sel ? 'primary.main' : 'divider', borderWidth: c.id === sel ? 2 : 1 }}>
              <Box sx={{ width: 70, height: 50, borderRadius: 1, border: '2px solid #E7C873', bgcolor: '#FFFDF6', display: 'grid', placeItems: 'center' }}><WorkspacePremiumIcon sx={{ color: '#C9A227' }} /></Box>
              <Box flexGrow={1}><Typography fontWeight={600}>{c.title}</Typography><Typography variant="caption" color="text.secondary">Issued on {c.issued_at} · {c.number}</Typography></Box>
              <StatusChip status={c.status === 'valid' ? 'verified' : 'revoked'} label={c.status === 'valid' ? 'Verified' : 'Revoked'} />
            </Paper>
          )) : <Paper><Empty text="No certificates yet." art="certificate" /></Paper>}
          <StatGrid items={[{ label: 'Total certificates', value: list.length, icon: <WorkspacePremiumIcon /> }, { label: 'Verified', value: list.filter((c) => c.status === 'valid').length, icon: <VerifiedIcon /> }]} />
        </Grid>
        <Grid size={{ xs: 12, lg: 7 }}>
          {cur && <Section title="Certificate preview" action={<Box display="flex" gap={1}><Button startIcon={<OpenInFullIcon />} onClick={() => setBig(cur)}>Preview</Button><PublicPageButton number={cur.number} /><Button startIcon={<PrintIcon />} variant="outlined" onClick={() => printCert()}>Print / save PDF</Button></Box>}><Box onClick={() => setBig(cur)} sx={{ cursor: 'zoom-in' }}><CertificateView cert={cur} /></Box>
            <Typography variant="caption" color="text.secondary" display="block" mt={1}>Anyone can check it at {verifyUrl(cur.number)} or by scanning the QR code.</Typography></Section>}
          <CertificateDialog cert={big} onClose={() => setBig(null)} />
        </Grid>
      </Grid>
    </Box>
  );
}

/* Module 17 (staff): templates, issue, revoke */
export function CertificatesStaff() {
  useStore();
  const { role } = useAuth();
  const write = can(role, 'certificates.manage', 'write');
  const [issue, setIssue] = useState(false);
  const [view, setView] = useState(null);
  const list = rows('certificates');
  const templates = rows('certificate_templates');
  return (
    <Box>
      <PageHeader icon={<WorkspacePremiumIcon />} title="Certificates" subtitle="PDF templates, unique numbers, public verification URL and QR code" quote="Learn. Complete. Get certified." art="certificate"
        actions={write && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setIssue(true)}>Issue certificate</Button>} />
      <StatGrid items={[{ label: 'Issued', value: list.length, icon: <WorkspacePremiumIcon /> }, { label: 'Valid', value: list.filter((c) => c.status === 'valid').length, icon: <VerifiedIcon /> }, { label: 'Templates', value: templates.length, icon: <PrintIcon /> }, { label: 'Verifications', value: db().verifications.length, icon: <VerifiedIcon /> }]} />
      <DataTable rows={list} exportName="certificates" filters={[{ key: 'category', label: 'Category', options: ['crt', 'course', 'other'] }, { key: 'status', label: 'Status', options: ['valid', 'revoked'] }]}
        columns={[{ key: 'revoked', label: 'Revocation', value: (c) => (c.status === 'revoked' ? `${c.revoked_by || ''} · ${c.revoke_reason || ''}` : '—') }, { key: 'number', label: 'Certificate no.' }, { key: 'student', label: 'Student', value: (c) => userName(c.student_id) }, { key: 'title', label: 'Title' }, { key: 'template', label: 'Template', value: (c) => find('certificate_templates', c.template_id)?.name }, { key: 'issued_at', label: 'Issued' }, { key: 'issued_by', label: 'Issued by' }, { key: 'status', label: 'Status', render: (c) => <StatusChip status={c.status} /> }]}
        actions={(c) => <Box display="flex" gap={0.5} justifyContent="flex-end"><Tooltip title="Preview"><IconButton size="small" color="primary" onClick={() => setView(c)}><VisibilityOutlinedIcon fontSize="small" /></IconButton></Tooltip>
          {write && c.status === 'valid' && <Tooltip title="Revoke"><IconButton size="small" color="error" onClick={async () => { const r = await Swal.fire({ title: `Revoke ${c.number}?`, text: 'Verification will show it as revoked. The record is kept.', input: 'text', inputLabel: 'Reason', showCancelButton: true, confirmButtonText: 'Revoke', confirmButtonColor: '#DC2626', inputValidator: (v) => (!v ? 'Give a reason' : undefined) }); if (r.isConfirmed) await run(() => revokeCertificate(c.id, r.value), 'Revoked'); }}><BlockIcon fontSize="small" /></IconButton></Tooltip>}</Box>} />
      <CertificateDialog cert={view} onClose={() => setView(null)} />
      <FormDialog open={issue} title="Issue a certificate" initial={{ template_id: templates[0]?.id, category: 'course' }} onClose={() => setIssue(false)} submitLabel="Issue"
        fields={[{ name: 'student_id', label: 'Student', type: 'select', options: rows('users').filter((u) => u.user_type === 'student' && u.status === 'active').map((u) => ({ value: u.id, label: `${u.full_name} · ${u.roll_number}` })), required: true },
          { name: 'course_id', label: 'For course (checks the completion rule; leave empty for programmes/events)', type: 'select', options: [{ value: '', label: '— none —' }, ...rows('courses').map((c) => ({ value: c.id, label: c.title }))] },
          { name: 'title', label: 'Certificate title (course or programme)', required: true }, { name: 'template_id', label: 'Template', type: 'select', options: templates.map((t) => ({ value: t.id, label: t.name })), required: true, half: true },
          { name: 'category', label: 'Category', type: 'select', options: [{ value: 'course', label: 'Course' }, { value: 'crt', label: 'CRT' }, { value: 'other', label: 'Other' }], required: true, half: true }]}
        onSubmit={async (f) => { if (f.course_id) { const e = certificateEligibility(Number(f.student_id), Number(f.course_id)); if (!e.ok) throw new Error(`Not eligible: ${e.progress}% of the course completed; the rule needs ${e.min}%.`); }
          if (!await confirm({ title: 'Issue this certificate?', text: 'A unique number and QR code are generated. It can be revoked but not deleted.', ok: 'Issue' })) return; const c = await issueCertificate({ ...f, student_id: Number(f.student_id) }); notify(`Issued ${c.number}`); confetti(); setIssue(false); setView(c); }} />
    </Box>
  );
}

/* Public verification (also reachable without signing in at /verify/:number) */
export function VerifyCertificate() {
  useStore();
  const { number } = useParams();
  const [no, setNo] = useState(number || '');
  const [res, setRes] = useState(null);
  const check = async (n) => { try { setRes({ ok: true, c: await verifyCertificate(n) }); } catch (e) { setRes({ ok: false, msg: e.message }); } };
  useEffect(() => { if (number) check(number); }, [number]);
  const cert = res?.ok ? db().certificates.find((c) => c.number === res.c.number) : null;
  return (
    <Box>
      <PageHeader icon={<VerifiedIcon />} title="Certificate Verification" subtitle="Check that a certificate was issued on this platform" quote="Verify. Trust. Validate." art="shield" />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Section title="Verify certificate">
            <Box component="form" onSubmit={(e) => { e.preventDefault(); check(no); }} display="grid" gap={2}>
              <TextField label="Certificate number" placeholder="LMS-2026-000123" value={no} onChange={(e) => setNo(e.target.value)} required />
              <Button type="submit" variant="contained" size="large" startIcon={<VerifiedIcon />}>Verify certificate</Button>
            </Box>
            {res && (res.ok ? <Alert severity={res.c.status === 'valid' ? 'success' : 'error'} sx={{ mt: 2 }}><b>{res.c.status === 'valid' ? 'Valid certificate' : 'This certificate was revoked'}</b><br />{res.c.student} · {res.c.title}<br />{res.c.college} · issued {res.c.issued_at}</Alert> : <Alert severity="error" sx={{ mt: 2 }}>{res.msg}</Alert>)}
          </Section>
          <Box mt={2.5}><DataTable title="Recent verifications" rows={db().verifications.slice(0, 20).map((v, i) => ({ ...v, id: i }))} dense columns={[{ key: 'number', label: 'Number' }, { key: 'at', label: 'Checked' }, { key: 'result', label: 'Result', render: (v) => <StatusChip status={v.result === 'valid' ? 'verified' : v.result} /> }]} empty="No checks yet." /></Box>
        </Grid>
        <Grid size={{ xs: 12, lg: 7 }}>{cert ? <Section title="Certificate preview" action={<Button startIcon={<PrintIcon />} onClick={() => printCert()}>Download PDF</Button>}><CertificateView cert={cert} /></Section> : <Paper><Empty text="Enter a number to see the certificate." art="certificate" /></Paper>}</Grid>
      </Grid>
    </Box>
  );
}
