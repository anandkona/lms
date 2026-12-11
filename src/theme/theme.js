import { createTheme } from '@mui/material/styles';

export const COLORS = {
  primary: '#2563EB',
  navy: '#102A56',
  navyDark: '#0F274D',
  bg: '#F6F9FD',
  card: '#FFFFFF',
  textMain: '#172B4D',
  textSecondary: '#64748B',
  border: '#E5EAF2',
  success: '#22B573',
  warning: '#F5A623',
  purple: '#7357E8',
};

export function buildTheme(mode = 'light', accent = COLORS.primary) {
  const isDark = mode === 'dark';
  return createTheme({
    palette: {
      mode,
      primary: { main: accent },
      secondary: { main: COLORS.purple },
      background: {
        default: isDark ? '#0b1220' : COLORS.bg,
        paper: isDark ? '#111a2e' : COLORS.card,
      },
      text: {
        primary: isDark ? '#f8fafc' : COLORS.textMain,
        secondary: isDark ? '#94a3b8' : COLORS.textSecondary,
      },
    },
    typography: {
      fontFamily: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
    },
    shape: { borderRadius: 8 },
    components: {
      MuiPaper: {
        styleOverrides: {
          root: {
            boxShadow: isDark ? 'none' : '0 2px 10px rgba(23, 43, 77, 0.05)',
            border: `1px solid ${isDark ? '#1e293b' : COLORS.border}`,
            backgroundImage: 'none',
            transition: 'transform 0.18s ease, box-shadow 0.18s ease',
            '&:hover': {
              boxShadow: isDark ? 'none' : '0 8px 22px rgba(23, 43, 77, 0.09)',
            },
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 8,
            transition: 'all 0.16s ease',
          },
        },
      },
    },
  });
}
