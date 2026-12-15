import React from 'react';
import { Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { COLORS } from '../theme/theme';

const rows = [
  { exam: 'Database Management Systems', date: 'Dec 02, 2026', score: '92%', status: 'Published' },
  { exam: 'Web Technologies', date: 'Nov 18, 2026', score: '88%', status: 'Published' },
];

export default function Results() {
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" fontWeight={600} color={COLORS.navy} mb={2}>Recent Results</Typography>
      <Table size="small">
        <TableHead><TableRow><TableCell>Exam</TableCell><TableCell>Date</TableCell><TableCell>Score</TableCell><TableCell>Status</TableCell></TableRow></TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.exam}><TableCell>{r.exam}</TableCell><TableCell>{r.date}</TableCell><TableCell><b>{r.score}</b></TableCell><TableCell>{r.status}</TableCell></TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
}
