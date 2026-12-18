import React, { useEffect, useState } from 'react';
import { useTabParam } from '../../ui/useTabParam';
import { IframeModal } from '../../ui/IframeViewer';
import PublicIcon from '@mui/icons-material/Public';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import BlockIcon from '@mui/icons-material/Block';
import { useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { Alert, Box, Button, Dialog, Grid2 as Grid, IconButton, MenuItem, Paper, Tab, Tabs, TextField, Tooltip, Typography, Zoom } from '@mui/material';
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

/* Printable certificate with a QR code that opens the public verification page.
   It is drawn once at a fixed 1000 × 707 px (A4 landscape) and scaled to the width it is given, so on a phone every name, line and
   signature keeps its place instead of wrapping and colliding. Printing undoes the scaling. */
const CERT_W = 1000, CERT_H = 707;
export function CertificateView({ cert }) {
  const [qr, setQr] = useState('');
  const [fit, setFit] = useState({ box: null, scale: 1 });
  useEffect(() => { QRCode.toDataURL(verifyUrl(cert.number), { margin: 1, width: 220 }).then(setQr); }, [cert.number]);
  useEffect(() => {
    if (!fit.box) return undefined;
    const measure = () => setFit((f) => ({ ...f, scale: Math.min(1.4, fit.box.clientWidth / CERT_W) || 1 }));
    measure(); const ro = new ResizeObserver(measure); ro.observe(fit.box); return () => ro.disconnect();
  }, [fit.box]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = find('certificate_templates', cert.template_id) || db().certificate_templates[0];
  const college = db().colleges.find((c) => c.id === cert.college_id);
  const date = new Date(cert.issued_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const long = String(cert.title || '').length > 48; // a long course name gets a smaller line so it stays on two lines
  return (
    <Box ref={(el) => setFit((f) => (f.box === el || !el ? f : { ...f, box: el }))} className="cert-fit" sx={{ width: '100%', height: CERT_H * fit.scale, position: 'relative', overflow: 'hidden' }}>
      <Box id="certificate-print" sx={{ position: 'absolute', top: 0, left: 0, width: CERT_W, height: CERT_H, transform: `scale(${fit.scale})`, transformOrigin: 'top left', boxSizing: 'border-box',
        bgcolor: '#FFFDF6', border: `4px solid ${t.border}`, boxShadow: `inset 0 0 0 10px #fff, inset 0 0 0 13px ${t.border}`, textAlign: 'center', overflow: 'hidden', color: '#1E1B4B', p: '58px 70px' }}>
        <Box sx={{ position: 'absolute', top: 0, left: 0, width: 130, height: 130, background: `linear-gradient(135deg, ${t.accent} 50%, transparent 50%)` }} />
        <Box sx={{ position: 'absolute', bottom: 0, right: 0, width: 130, height: 130, background: `linear-gradient(315deg, ${t.accent} 50%, transparent 50%)` }} />
        <Typography sx={{ position: 'relative', fontSize: 17, letterSpacing: 3, fontWeight: 600, lineHeight: 1.3 }}>{college?.name?.toUpperCase()}</Typography>
        <Typography sx={{ position: 'relative', fontSize: 58, fontWeight: 700, letterSpacing: 4, mt: '14px', color: t.accent, lineHeight: 1.1 }}>CERTIFICATE</Typography>
        <Typography sx={{ position: 'relative', letterSpacing: 7, fontSize: 17, mt: '4px' }}>OF {cert.category === 'other' ? 'PARTICIPATION' : 'COMPLETION'}</Typography>
        <Typography sx={{ position: 'relative', mt: '30px', fontSize: 19 }}>This is to certify that</Typography>
        <Typography sx={{ position: 'relative', fontFamily: '"Brush Script MT", "Segoe Script", cursive', fontSize: 66, color: t.accent, lineHeight: 1.2, mt: '4px', px: 2, overflowWrap: 'anywhere' }}>{userName(cert.student_id)}</Typography>
        <Typography sx={{ position: 'relative', fontSize: 19, mt: '4px' }}>has successfully completed</Typography>
        <Typography sx={{ position: 'relative', fontSize: long ? 26 : 32, fontWeight: 700, mt: '8px', lineHeight: 1.25, px: 4, overflowWrap: 'anywhere' }}>{cert.title}</Typography>
        <Typography sx={{ position: 'relative', fontSize: 17, mt: '10px' }}>on {date}</Typography>
        <Box sx={{ position: 'absolute', left: 96, right: 96, bottom: 52, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <Box sx={{ width: 240, textAlign: 'center' }}><Typography sx={{ borderTop: '1.5px solid #1E1B4B', pt: '6px', fontSize: 16, lineHeight: 1.3 }}>{t.signatory_1}</Typography></Box>
          <Box sx={{ textAlign: 'center' }}>{qr && <img src={qr} alt="Verification QR code" width={104} height={104} style={{ display: 'block', margin: '0 auto' }} />}<Typography sx={{ fontSize: 12, mt: '2px' }}>{cert.number}</Typography></Box>
          <Box sx={{ width: 240, textAlign: 'center' }}><Typography sx={{ borderTop: '1.5px solid #1E1B4B', pt: '6px', fontSize: 16, lineHeight: 1.3 }}>{t.signatory_2}</Typography></Box>
        </Box>
        {cert.status === 'revoked' && <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', bgcolor: 'rgba(255,255,255,.7)' }}><Typography sx={{ fontSize: 96, fontWeight: 700, color: 'error.main', transform: 'rotate(-20deg)' }}>REVOKED</Typography></Box>}
      </Box>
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
          <Box sx={{ width: 36, height: 36, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: 'rgba(79,70,229,.1)', color: 'primary.main' }}><WorkspacePremiumIcon fontSize="small" /></Box>
          <Box flexGrow={1} minWidth={0}>
            <Typography fontWeight={600} noWrap>{cert.title}</Typography>
            <Typography fontSize={12.5} color="text.secondary" noWrap>{cert.number} · {userName(cert.student_id)} · issued {cert.issued_at}</Typography>
          </Box>
          <StatusChip status={cert.status} />
          <PublicPageButton number={cert.number} size="small" />
          <Button size="small" variant="contained" startIcon={<PrintIcon />} onClick={() => printCert(box)}>Print / PDF</Button>
          <Tooltip title="Close"><IconButton onClick={onClose} aria-label="Close preview"><CloseIcon /></IconButton></Tooltip>
        </Box>
        <Box sx={{ p: { xs: 1.5, md: 3 }, bgcolor: 'action.hover' }}>
          <Box ref={setBox} sx={{ boxShadow: '0 18px 40px rgba(30,27,75,.18)' }}><CertificateView cert={cert} /></Box>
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
  const [tab, setTab] = useTabParam('all');
  const list = rows('certificates').filter((c) => c.student_id === user.id);
  const [sel, setSel] = useState(list[0]?.id);
  const [big, setBig] = useState(null);
  const cur = list.find((c) => c.id === sel);
  const [st, setSt] = useState('');
  const shown = list.filter((c) => (tab === 'all' || c.category === tab) && (!st || c.status === st));
  return (
    <Box>
      <PageHeader icon={<WorkspacePremiumIcon />} title="My Certificates" subtitle="Your achievements and certificates" quote="Keep learning, keep growing." art="certificate" />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper sx={{ mb: 2, px: 1 }}><Tabs value={tab} onChange={(e, v) => setTab(v)} variant="scrollable">{[['all', 'All'], ['crt', 'CRT'], ['course', 'Courses'], ['other', 'Others']].map(([v, l]) => <Tab key={v} value={v} label={`${l} (${v === 'all' ? list.length : list.filter((c) => c.category === v).length})`} />)}</Tabs></Paper>
          <TextField select size="small" label="Status" value={st} onChange={(e) => setSt(e.target.value)} sx={{ mb: 2, minWidth: 170 }}><MenuItem value="">All</MenuItem><MenuItem value="valid">Verified</MenuItem><MenuItem value="revoked">Revoked</MenuItem></TextField>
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
          {cur && <Section title="Certificate preview" action={<Box display="flex" gap={1} flexWrap="wrap"><Button startIcon={<OpenInFullIcon />} onClick={() => setBig(cur)}>Preview</Button><PublicPageButton number={cur.number} /><Button startIcon={<PrintIcon />} variant="outlined" onClick={() => printCert()}>Print / save PDF</Button></Box>}><Box onClick={() => setBig(cur)} sx={{ cursor: 'zoom-in' }}><CertificateView cert={cur} /></Box>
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
      <DataTable rows={list} exportName="certificates" filterBar filters={[{ key: 'category', label: 'Category', options: ['crt', 'course', 'other'] }, { key: 'status', label: 'Status', options: ['valid', 'revoked'] },
        { key: 'department', label: 'Department', value: (c) => rows('users').find((u) => u.id === c.student_id)?.department || '', options: [...new Set(list.map((c) => rows('users').find((u) => u.id === c.student_id)?.department).filter(Boolean))].sort() },
        { key: 'year', label: 'Issued in', value: (c) => String(c.issued_at || '').slice(0, 4), options: [...new Set(list.map((c) => String(c.issued_at || '').slice(0, 4)).filter(Boolean))].sort().reverse() }]}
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
