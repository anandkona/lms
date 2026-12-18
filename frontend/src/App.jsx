import React, { useEffect, useMemo, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { buildTheme } from './theme/theme';
import AppRoutes from './routes/AppRoutes';
import { AuthProvider } from './auth/AuthContext';
import { SnackbarHost } from './ui/snackbar';
import { COLOR_MODE_KEY, ColorModeContext, savedMode } from './ui/colorMode';

export default function App() {
  const [mode, setMode] = useState(savedMode);
  const theme = useMemo(() => buildTheme(mode), [mode]);
  const toggle = () => setMode((m) => (m === 'light' ? 'dark' : 'light'));
  const colorMode = useMemo(() => ({ mode, toggle }), [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    try { localStorage.setItem(COLOR_MODE_KEY, mode); } catch { /* private mode */ }
    document.documentElement.dataset.theme = mode; // CSS (SweetAlert popups, scroll areas) follows the mode
  }, [mode]);

  return (
    <ColorModeContext.Provider value={colorMode}>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes mode={mode} onToggleMode={toggle} />
        </AuthProvider>
      </BrowserRouter>
      <SnackbarHost />
    </ThemeProvider>
    </ColorModeContext.Provider>
  );
}
