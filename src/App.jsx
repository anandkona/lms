import React, { useMemo, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import Swal from 'sweetalert2';
import { buildTheme, COLORS } from './theme/theme';
import { AdminControlProvider } from './context/AdminControlContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  const [mode, setMode] = useState('light');
  const [accent, setAccent] = useState(COLORS.primary);
  const theme = useMemo(() => buildTheme(mode, accent), [mode, accent]);

  const handleLogout = async () => {
    const res = await Swal.fire({
      title: 'Logout?',
      text: 'Are you sure you want to sign out?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#2563EB',
      confirmButtonText: 'Yes, logout',
    });
    if (res.isConfirmed) {
      await Swal.fire({ icon: 'success', title: 'Logged out', timer: 1200, showConfirmButton: false });
      window.location.href = '/login';
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AdminControlProvider>
          <AppRoutes
            mode={mode}
            onToggleMode={() => setMode((m) => (m === 'light' ? 'dark' : 'light'))}
            accent={accent}
            onAccentChange={setAccent}
            onLogout={handleLogout}
          />
        </AdminControlProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
