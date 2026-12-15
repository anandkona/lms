import React from 'react';
import { Chip, Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { assignmentsData } from '../data/dashboardData';

export default function Assignments() {
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" fontWeight={600} mb={2}>Assignments</Typography>
      <Table size="small">
        <TableHead><TableRow><TableCell>Title</TableCell><TableCell>Course</TableCell><TableCell>Due Date</TableCell><TableCell>Status</TableCell></TableRow></TableHead>
        <TableBody>
          {assignmentsData.map((a) => (
            <TableRow key={a.id}>
              <TableCell><b>{a.title}</b></TableCell><TableCell>{a.course}</TableCell><TableCell>{a.due}</TableCell>
              <TableCell><Chip label={a.status} size="small" color={a.status === 'Submitted' ? 'success' : 'warning'} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
}
