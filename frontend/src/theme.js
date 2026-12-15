import { createTheme } from '@mui/material/styles';

export const BRAND_NAVY = '#24174A';
export const BRAND_ORANGE = '#6C47FF'; // accent: matches the blue theme in theme/theme.js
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
      h1: { fontWeight: 600 }, h2: { fontWeight: 600 }, h3: { fontWeight: 600 }, h4: { fontWeight: 600 }, h5: { fontWeight: 600 }, h6: { fontWeight: 600 },
      subtitle1: { fontWeight: 500 }, subtitle2: { fontWeight: 500 }, button: { fontWeight: 600 },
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
          fontWeight: 600,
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
