import React, { useState } from 'react';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Paper, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { BRAND_ORANGE } from '../../theme';

export default function CertificatesPage({ certificates, canIssue, onRefresh, api, notify }) {
  const [open, setOpen] = useState(false);
  const [studentId, setStudentId] = useState('');

  const handleIssue = async (e) => {
    e.preventDefault();
    try {
      await api('/api/certificates/issue', 'POST', { student_id: Number(studentId) });
      setStudentId('');
      setOpen(false);
      notify('Certificate issued', 'success');
      onRefresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" fontWeight={700}>Certificates</Typography>
        {canIssue && (
          <Button startIcon={<AddIcon />} variant="contained" sx={{ bgcolor: BRAND_ORANGE }} onClick={() => setOpen(true)}>
            Issue Certificate
          </Button>
        )}
      </Box>

      <Table size="small">
        <TableHead><TableRow><TableCell>S.No</TableCell><TableCell>Number</TableCell><TableCell>Issued At</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
        <TableBody>
          {certificates.map((c, idx) => (
            <TableRow key={c.id} hover>
              <TableCell>{idx + 1}</TableCell><TableCell>{c.certificate_number}</TableCell><TableCell>{c.issued_at}</TableCell>
              <TableCell align="right"><Button size="small" onClick={() => notify(c.certificate_number)}>Preview</Button></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Issue Certificate</DialogTitle>
        <Box component="form" onSubmit={handleIssue}>
          <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField label="Student User ID" type="number" size="small" required value={studentId} onChange={(e) => setStudentId(e.target.value)} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" sx={{ bgcolor: BRAND_ORANGE }}>Issue</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Paper>
  );
}
