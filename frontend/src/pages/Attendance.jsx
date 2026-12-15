import React from 'react';
import { LinearProgress, Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { attendanceData } from '../data/dashboardData';

export default function Attendance() {
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" fontWeight={600} mb={2}>Attendance</Typography>
      <Table size="small">
        <TableHead><TableRow><TableCell>Course</TableCell><TableCell>Attended</TableCell><TableCell>Percentage</TableCell></TableRow></TableHead>
        <TableBody>
          {attendanceData.map((r) => (
            <TableRow key={r.course}>
              <TableCell><b>{r.course}</b></TableCell>
              <TableCell>{r.attended} / {r.total}</TableCell>
              <TableCell sx={{ width: 200 }}>
                <LinearProgress variant="determinate" value={r.pct} sx={{ height: 7, borderRadius: 99 }} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
}
