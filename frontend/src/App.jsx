import React, { useMemo, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { buildTheme } from './theme/theme';
import AppRoutes from './routes/AppRoutes';
import { AuthProvider } from './auth/AuthContext';
import { SnackbarHost } from './ui/snackbar';

export default function App() {
  const [mode, setMode] = useState('light');
  const theme = useMemo(() => buildTheme(mode), [mode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes mode={mode} onToggleMode={() => setMode((m) => (m === 'light' ? 'dark' : 'light'))} />
        </AuthProvider>
      </BrowserRouter>
      <SnackbarHost />
    </ThemeProvider>
  );
}
