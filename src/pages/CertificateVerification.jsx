import React, { useState } from 'react';
import {
  Box, Button, Chip, Grid2 as Grid, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TextField, Typography
} from '@mui/material';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import DownloadIcon from '@mui/icons-material/Download';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import VerifiedIcon from '@mui/icons-material/Verified';
import Swal from 'sweetalert2';
import { COLORS } from '../theme/theme';

const recent = [
  { id: 1, num: 'LMS-2026-000124', student: 'Kona Anand', course: 'Aptitude Training', time: 'Dec 05, 2026 • 02:30 PM' },
  { id: 2, num: 'LMS-2026-000123', student: 'P. Srujana', course: 'Web Development', time: 'Dec 04, 2026 • 11:20 AM' },
  { id: 3, num: 'LMS-2026-000122', student: 'V. Sai Kumar', course: 'Python Programming', time: 'Dec 03, 2026 • 04:15 PM' },
];

export default function CertificateVerification() {
  const [mode, setMode] = useState('number');
  const [certNum, setCertNum] = useState('LMS-2026-000124');
  const [preview, setPreview] = useState(recent[0]);

  const handleVerify = () => {
    const found = recent.find((r) => r.num.toLowerCase() === certNum.trim().toLowerCase());
    if (found) {
      setPreview(found);
      Swal.fire({ icon: 'success', title: `Verified: ${found.num}`, text: `${found.student} • ${found.course}`, timer: 1600, showConfirmButton: false });
    } else {
      Swal.fire({ icon: 'error', title: 'Certificate not found', text: 'Try LMS-2026-000124 or LMS-2026-000123' });
    }
  };

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <VerifiedUserIcon sx={{ fontSize: 36, color: COLORS.primary }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>Certificate Verification</Typography>
            <Typography variant="body2" color="text.secondary">Verify the authenticity of certificates issued by University LMS</Typography>
          </Box>
        </Box>
        <Paper sx={{ px: 2.5, py: 1.2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
          <Box component="img" src="/images/banner-edu.jpg" alt="Verify" sx={{ width: 72, height: 46, borderRadius: 1.5, objectFit: 'cover' }} />
          <Typography variant="body2" fontWeight={700} color={COLORS.navy}>"Verify. Trust. Validate."</Typography>
        </Paper>
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" fontWeight={700} mb={0.5}>Verify Certificate</Typography>
            <Typography variant="caption" color="text.secondary" display="block" mb={2}>
              Enter the certificate number or scan the QR code
            </Typography>

            <Box display="flex" gap={1} mb={2.5}>
              <Button fullWidth size="small" variant={mode === 'number' ? 'contained' : 'outlined'} onClick={() => setMode('number')} sx={mode === 'number' ? { bgcolor: COLORS.primary } : {}}>
                # By Certificate Number
              </Button>
              <Button fullWidth size="small" variant={mode === 'qr' ? 'contained' : 'outlined'} startIcon={<QrCodeScannerIcon />} onClick={() => setMode('qr')} sx={mode === 'qr' ? { bgcolor: COLORS.primary } : {}}>
                By QR Code
              </Button>
            </Box>

            <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>Certificate Number *</Typography>
            <TextField
              fullWidth
              size="small"
              placeholder="Enter certificate number (e.g. LMS-2026-000123)"
              value={certNum}
              onChange={(e) => setCertNum(e.target.value)}
              sx={{ mb: 2 }}
            />
            <Button fullWidth variant="contained" onClick={handleVerify} sx={{ bgcolor: COLORS.primary, py: 1.1, mb: 2 }}>
              Verify Certificate →
            </Button>

            <Paper elevation={0} sx={{ p: 2, border: '1px dashed #cbd5e1', textAlign: 'center', bgcolor: '#f8fafc' }}>
              <QrCodeScannerIcon sx={{ color: COLORS.primary, mb: 0.5 }} />
              <Typography variant="body2" fontWeight={700}>Scan QR Code</Typography>
              <Typography variant="caption" color="text.secondary">Use your camera to scan the QR code on certificate</Typography>
            </Paper>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700}>Certificate Preview</Typography>
              <Button size="small" variant="outlined" startIcon={<DownloadIcon />} onClick={() => window.print()}>Download PDF</Button>
            </Box>
            <Paper elevation={0} sx={{ p: 4, textAlign: 'center', border: `4px double ${COLORS.navy}`, bgcolor: '#fff' }}>
              <Typography variant="caption" fontWeight={700} color={COLORS.primary} letterSpacing={2}>UNIVERSITY LMS</Typography>
              <Typography variant="h5" fontWeight={800} color={COLORS.navy} mt={0.5} mb={2}>CERTIFICATE OF COMPLETION</Typography>
              <Typography variant="body2" color="text.secondary">This is to certify that</Typography>
              <Typography variant="h4" fontWeight={800} color={COLORS.navy} my={1} sx={{ fontStyle: 'italic' }}>{preview.student}</Typography>
              <Typography variant="body2" color="text.secondary">has successfully completed the</Typography>
              <Typography variant="h6" fontWeight={700} color={COLORS.primary} my={1}>{preview.course}</Typography>
              <Typography variant="caption" color="text.secondary" display="block" mb={3}>
                conducted by University LMS • ID: {preview.num}
              </Typography>
              <Box display="flex" justifyContent="space-between" alignItems="center" px={3}>
                <Box><Typography variant="caption" fontWeight={700}>Academic Head</Typography><Typography variant="caption" display="block" color="text.secondary">University LMS</Typography></Box>
                <Box sx={{ width: 46, height: 46, borderRadius: '50%', bgcolor: '#fef3c7', border: '2px solid #f59e0b', display: 'grid', placeItems: 'center' }}>
                  <EmojiEventsIcon sx={{ color: '#d97706' }} />
                </Box>
                <Box><Typography variant="caption" fontWeight={700}>Director</Typography><Typography variant="caption" display="block" color="text.secondary">Agnes IT Solutions</Typography></Box>
              </Box>
            </Paper>
          </Paper>
        </Grid>
      </Grid>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" fontWeight={700} mb={2}>Recent Verifications</Typography>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell><TableCell>Certificate Number</TableCell><TableCell>Student Name</TableCell><TableCell>Course</TableCell><TableCell>Verified On</TableCell><TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {recent.map((r) => (
                <TableRow key={r.id} hover onClick={() => setPreview(r)} sx={{ cursor: 'pointer' }}>
                  <TableCell>{r.id}</TableCell>
                  <TableCell><b>{r.num}</b></TableCell>
                  <TableCell>{r.student}</TableCell>
                  <TableCell>{r.course}</TableCell>
                  <TableCell>{r.time}</TableCell>
                  <TableCell><Chip icon={<VerifiedIcon sx={{ fontSize: 14 }} />} label="Verified" size="small" sx={{ bgcolor: '#ECFDF5', color: COLORS.success, fontWeight: 700, height: 22 }} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}
