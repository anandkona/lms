import React from 'react';
import { Chip, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { recentResultsData } from '../../data/dashboardData';
import { COLORS } from '../../theme/theme';

export default function RecentResults() {
  return (
    <Paper sx={{ p: 3, height: '100%' }}>
      <Typography variant="h6" fontWeight={700} mb={2}>Recent Results</Typography>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Subject</TableCell>
              <TableCell>Exam</TableCell>
              <TableCell>Score</TableCell>
              <TableCell align="right">Grade</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {recentResultsData.map((r) => (
              <TableRow key={r.subject} hover>
                <TableCell><b>{r.subject}</b></TableCell>
                <TableCell>{r.exam}</TableCell>
                <TableCell>{r.score}</TableCell>
                <TableCell align="right">
                  <Chip
                    label={r.grade}
                    size="small"
                    sx={{
                      height: 22,
                      fontWeight: 700,
                      bgcolor: r.grade === 'A+' ? '#ECFDF5' : '#EFF6FF',
                      color: r.grade === 'A+' ? COLORS.success : COLORS.primary,
                    }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
