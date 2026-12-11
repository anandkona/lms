import React, { useState } from 'react';
import { Box, Toolbar } from '@mui/material';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

export default function DashboardLayout({ children, onLogout }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default', overflowX: 'hidden' }}>
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} onLogout={onLogout} />
      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Topbar onMenuClick={() => setMobileOpen(true)} search={search} onSearchChange={setSearch} />
        <Toolbar />
        <Box component="main" sx={{ p: { xs: 1.5, md: 2.5 }, flexGrow: 1 }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
