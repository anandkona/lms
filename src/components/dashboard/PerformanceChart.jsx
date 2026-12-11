import React, { useState } from 'react';
import { Box, MenuItem, Paper, Select, Typography } from '@mui/material';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { COLORS } from '../../theme/theme';
import { performanceData } from '../../data/dashboardData';

export default function PerformanceChart() {
  const [range, setRange] = useState('Last 6 Months');

  return (
    <Paper sx={{ p: 3, height: '100%' }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" fontWeight={700}>Performance Overview</Typography>
        <Select size="small" value={range} onChange={(e) => setRange(e.target.value)} sx={{ fontSize: 13 }}>
          <MenuItem value="Last 6 Months">Last 6 Months</MenuItem>
          <MenuItem value="This Year">This Year</MenuItem>
        </Select>
      </Box>
      <Box sx={{ width: '100%', height: 240 }}>
        <ResponsiveContainer>
          <LineChart data={performanceData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5eaf2" />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
            <Tooltip formatter={(v) => `${v}%`} />
            <Legend />
            <Line type="monotone" dataKey="yourScore" name="Your Score" stroke={COLORS.primary} strokeWidth={3} dot={{ r: 4 }} />
            <Line type="monotone" dataKey="classAvg" name="Class Average" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
}
