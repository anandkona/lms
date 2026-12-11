import React from 'react';
import { Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';

export default function AssignmentsPage({ assignments }) {
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" fontWeight={700} mb={1}>Assignments</Typography>
      <Table size="small">
        <TableHead><TableRow><TableCell>ID</TableCell><TableCell>Title</TableCell><TableCell>Due At</TableCell></TableRow></TableHead>
        <TableBody>
          {assignments.map((a) => <TableRow key={a.id}><TableCell>{a.id}</TableCell><TableCell>{a.title}</TableCell><TableCell>{a.due_at}</TableCell></TableRow>)}
        </TableBody>
      </Table>
    </Paper>
  );
}
