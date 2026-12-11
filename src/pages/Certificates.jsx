import React, { useState } from 'react';
import {
  Box, Button, Chip, Grid2 as Grid, IconButton, Paper, TextField, Typography
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import VerifiedIcon from '@mui/icons-material/Verified';
import DownloadIcon from '@mui/icons-material/Download';
import PrintIcon from '@mui/icons-material/Print';
import SearchIcon from '@mui/icons-material/Search';
import StarIcon from '@mui/icons-material/Star';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import Swal from 'sweetalert2';
import { COLORS } from '../theme/theme';

const certs = [
  { id: 'CERT-2026-001', title: 'Aptitude Training Certificate', sub: 'CRT Training Program', date: 'Dec 05, 2026', category: 'CRT' },
  { id: 'CERT-2026-002', title: 'Python Programming', sub: 'Course Completion', date: 'Nov 20, 2026', category: 'Courses' },
  { id: 'CERT-2026-003', title: 'Web Development Basics', sub: 'Course Completion', date: 'Nov 10, 2026', category: 'Courses' },
  { id: 'CERT-2026-004', title: 'Participation Certificate', sub: 'Quiz Completion', date: 'Oct 25, 2026', category: 'Others' },
];

export default function Certificates() {
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState(certs[0]);
  const [verifyCode, setVerifyCode] = useState('');

  const filtered = filter === 'All' ? certs : certs.filter((c) => c.category === filter);

  const handleVerify = () => {
    const found = certs.find((c) => c.id.toLowerCase() === verifyCode.trim().toLowerCase());
    Swal.fire({
      icon: found ? 'success' : 'error',
      title: found ? `Verified: ${found.title}` : 'Certificate not found',
      text: found ? `Issued to Kona Anand on ${found.date}` : 'Check the certificate number and try again.',
    });
  };

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        <Box display="flex" alignItems="center" gap={1.5}>
          <EmojiEventsIcon sx={{ fontSize: 36, color: COLORS.primary }} />
          <Box>
            <Typography variant="h4" fontWeight={800}>My Certificates</Typography>
            <Typography variant="body2" color="text.secondary">Your achievements and certificates</Typography>
          </Box>
        </Box>
        <Paper sx={{ px: 2.5, py: 1.2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
          <Box component="img" src="/images/banner-edu.jpg" alt="Certificates" sx={{ width: 72, height: 46, borderRadius: 1.5, objectFit: 'cover' }} />
          <Typography variant="body2" fontWeight={700} color={COLORS.navy}>"Keep Learning, Keep Growing."</Typography>
        </Paper>
      </Box>

      <Box display="flex" gap={1} flexWrap="wrap">
        {[
          ['All', 'All Certificates (4)'],
          ['CRT', 'CRT (1)'],
          ['Courses', 'Courses (2)'],
          ['Others', 'Others (1)'],
        ].map(([k, lbl]) => (
          <Button key={k} size="small" variant={filter === k ? 'contained' : 'outlined'} onClick={() => setFilter(k)} sx={filter === k ? { bgcolor: COLORS.primary } : {}}>
            {lbl}
          </Button>
        ))}
      </Box>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 6 }} display="flex" flexDirection="column" gap={2}>
          <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {filtered.map((c) => {
              const active = selected.id === c.id;
              return (
                <Box
                  key={c.id}
                  onClick={() => setSelected(c)}
                  sx={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5,
                    p: 1.5, borderRadius: 2, cursor: 'pointer',
                    border: active ? `2px solid ${COLORS.primary}` : '1px solid #e5eaf2',
                    bgcolor: active ? '#f8fafc' : 'transparent',
                  }}
                >
                  <Box display="flex" alignItems="center" gap={1.5}>
                    <Box sx={{ width: 52, height: 38, borderRadius: 1, border: `2px solid ${COLORS.navy}`, bgcolor: '#fef3c7', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      <EmojiEventsIcon sx={{ fontSize: 18, color: COLORS.warning }} />
                    </Box>
                    <Box>
                      <Typography variant="subtitle2" fontWeight={700}>{c.title}</Typography>
                      <Typography variant="caption" color="text.secondary" display="block">{c.sub} • Issued on: {c.date}</Typography>
                    </Box>
                  </Box>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Chip icon={<VerifiedIcon sx={{ fontSize: 14 }} />} label="Verified" size="small" sx={{ bgcolor: '#ECFDF5', color: COLORS.success, fontWeight: 700, height: 22 }} />
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<DownloadIcon fontSize="small" />}
                      onClick={(e) => { e.stopPropagation(); Swal.fire({ icon: 'success', title: `Downloading ${c.title}`, timer: 1400, showConfirmButton: false }); }}
                    >
                      Download
                    </Button>
                  </Box>
                </Box>
              );
            })}
          </Paper>

          <Paper sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" fontWeight={700} mb={0.5}>Certificate Verification</Typography>
            <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
              Verify any certificate using the certificate number (e.g. CERT-2026-001)
            </Typography>
            <Box display="flex" gap={1}>
              <TextField size="small" fullWidth placeholder="Enter Certificate Number..." value={verifyCode} onChange={(e) => setVerifyCode(e.target.value)} />
              <Button variant="contained" startIcon={<SearchIcon />} onClick={handleVerify} sx={{ bgcolor: COLORS.primary, whiteSpace: 'nowrap' }}>
                Verify
              </Button>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }} display="flex" flexDirection="column" gap={2}>
          <Paper sx={{ p: 2.5 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="body2" fontWeight={700} color="text.secondary">100% Preview</Typography>
              <Button size="small" variant="outlined" startIcon={<PrintIcon />} onClick={() => window.print()}>Print</Button>
            </Box>

            <Paper
              elevation={0}
              sx={{
                p: 4,
                textAlign: 'center',
                border: `4px double ${COLORS.navy}`,
                bgcolor: '#fff',
                borderRadius: 2,
              }}
            >
              <Typography variant="caption" fontWeight={700} color={COLORS.primary} letterSpacing={2}>UNIVERSITY LMS</Typography>
              <Typography variant="h5" fontWeight={800} color={COLORS.navy} mt={0.5} mb={2}>
                CERTIFICATE OF COMPLETION
              </Typography>
              <Typography variant="body2" color="text.secondary">This is to certify that</Typography>
              <Typography variant="h4" fontWeight={800} color={COLORS.navy} my={1} sx={{ fontStyle: 'italic' }}>
                Kona Anand
              </Typography>
              <Typography variant="body2" color="text.secondary">has successfully completed the</Typography>
              <Typography variant="h6" fontWeight={700} color={COLORS.primary} my={1}>{selected.title}</Typography>
              <Typography variant="caption" color="text.secondary" display="block" mb={3}>
                conducted by University LMS on {selected.date} • ID: {selected.id}
              </Typography>
              <Box display="flex" justifyContent="space-between" alignItems="center" px={3}>
                <Box><Typography variant="caption" fontWeight={700}>Academic Head</Typography><Typography variant="caption" display="block" color="text.secondary">University LMS</Typography></Box>
                <Box sx={{ width: 48, height: 48, borderRadius: '50%', bgcolor: '#fef3c7', border: '2px solid #f59e0b', display: 'grid', placeItems: 'center' }}>
                  <EmojiEventsIcon sx={{ color: '#d97706' }} />
                </Box>
                <Box><Typography variant="caption" fontWeight={700}>Director</Typography><Typography variant="caption" display="block" color="text.secondary">Agnes IT Solutions</Typography></Box>
              </Box>
            </Paper>
          </Paper>

          <Paper sx={{ p: 2 }}>
            <Grid container spacing={2} textAlign="center">
              {[
                ['Total Certificates', '4', <EmojiEventsIcon sx={{ color: COLORS.primary }} />],
                ['Verified', '4', <CheckCircleIcon sx={{ color: COLORS.success }} />],
                ['Last Award', 'Dec 05, 2026', <StarIcon sx={{ color: COLORS.warning }} />],
              ].map(([lbl, val, icon]) => (
                <Grid key={lbl} size={4}>
                  {icon}
                  <Typography variant="caption" display="block" color="text.secondary">{lbl}</Typography>
                  <Typography variant="subtitle2" fontWeight={800}>{val}</Typography>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
