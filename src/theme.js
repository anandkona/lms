import { createTheme } from '@mui/material/styles';

export const BRAND_NAVY = '#182752';
export const BRAND_ORANGE = '#f25822';
export const NEU_BG = '#f6f8fa';
export const NEU_SHADOW = '0 1px 3px rgba(16, 24, 40, 0.06), 0 1px 2px rgba(16, 24, 40, 0.04)';
export const NEU_INSET = 'inset 0 1px 2px rgba(16, 24, 40, 0.06)';

export const theme = createTheme({
  palette: {
    primary: { main: BRAND_NAVY },
    secondary: { main: BRAND_ORANGE },
    background: { default: NEU_BG, paper: '#ffffff' },
    text: { primary: BRAND_NAVY, secondary: '#667085' },
  },
  typography: {
    fontFamily: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
  },
  shape: { borderRadius: 12 },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundColor: '#ffffff',
          boxShadow: NEU_SHADOW,
          border: '1px solid #eaecf0',
          backgroundImage: 'none',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 10,
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontWeight: 700,
          fontSize: 12,
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
          color: '#667085',
          borderBottom: '1px solid #eaecf0',
        },
        body: {
          borderBottom: '1px solid #f2f4f7',
        },
      },
    },
  },
});
