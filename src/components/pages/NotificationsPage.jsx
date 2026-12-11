import React from 'react';
import { Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';

export default function NotificationsPage({ notifications }) {
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" fontWeight={700} mb={1}>Notifications</Typography>
      <Table size="small">
        <TableHead><TableRow><TableCell>Title</TableCell><TableCell>Message</TableCell><TableCell>Channel</TableCell><TableCell>Date</TableCell></TableRow></TableHead>
        <TableBody>
          {notifications.map((n) => <TableRow key={n.id}><TableCell>{n.title}</TableCell><TableCell>{n.body}</TableCell><TableCell>{n.channel}</TableCell><TableCell>{n.created_at}</TableCell></TableRow>)}
        </TableBody>
      </Table>
    </Paper>
  );
}
