import React from 'react';
import { Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';

export default function AuditLogsPage({ logs }) {
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" fontWeight={700} mb={1}>Audit Logs</Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>Action</TableCell>
            <TableCell>Table</TableCell>
            <TableCell>Actor</TableCell>
            <TableCell>IP</TableCell>
            <TableCell>Time</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {logs.map((l) => (
            <TableRow key={l.id} hover>
              <TableCell>{l.id}</TableCell>
              <TableCell><b>{l.action_type}</b></TableCell>
              <TableCell>{l.target_table || '-'}</TableCell>
              <TableCell>{l.actor_user_id || '-'}</TableCell>
              <TableCell>{l.ip_address || '-'}</TableCell>
              <TableCell>{l.created_at}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
}
