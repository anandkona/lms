import { createTheme } from '@mui/material/styles';

export const COLORS = {
  primary: '#6C47FF',
  navy: '#24174A',
  navyDark: '#1E1538',
  bg: '#F7F7FB',
  card: '#FFFFFF',
  textMain: '#1F2337',
  textSecondary: '#64748B',
  border: '#E5EAF2',
  success: '#22B573',
  warning: '#F5A623',
  gold: '#F5A623',
  goldSoft: '#FEF3C7',
  purple: '#7357E8',
};

export function buildTheme(mode = 'light') {
  const isDark = mode === 'dark';
  return createTheme({
    palette: {
      mode,
      primary: { main: COLORS.primary },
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
      h1: { fontWeight: 600 }, h2: { fontWeight: 600 }, h3: { fontWeight: 600 }, h4: { fontWeight: 600 }, h5: { fontWeight: 600 }, h6: { fontWeight: 600 },
      subtitle1: { fontWeight: 500 }, subtitle2: { fontWeight: 500 }, button: { fontWeight: 600 },
    },
    shape: { borderRadius: 8 },
    components: {
      MuiPaper: {
        styleOverrides: {
          root: {
            boxShadow: isDark ? 'none' : '0 2px 10px rgba(31,35,55, 0.05)',
            border: `1px solid ${isDark ? '#1e293b' : COLORS.border}`,
            backgroundImage: 'none',
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 500,
            borderRadius: 10,
            minHeight: 38,
            padding: '7px 16px',
            fontSize: 14,
            lineHeight: 1.4,
            whiteSpace: 'nowrap',
            boxShadow: 'none',
          },
          sizeSmall: { minHeight: 32, padding: '4px 12px', fontSize: 13 },
          sizeLarge: { minHeight: 46, padding: '10px 22px', fontSize: 15 },
          startIcon: { marginRight: 6 },
          endIcon: { marginLeft: 6 },
        },
      },
      /* Dropdown cards: every Select list, Menu and Autocomplete list */
      MuiPopover: {
        styleOverrides: {
          paper: {
            borderRadius: 14, marginTop: 6, border: `1px solid ${COLORS.border}`,
            boxShadow: '0 20px 48px rgba(30,21,56,.16)', backgroundImage: 'none',
          },
        },
      },
      MuiMenu: {
        defaultProps: { transitionDuration: 220 },
        styleOverrides: { list: { padding: 6 } },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            borderRadius: 8, fontSize: 14, minHeight: 38, margin: '1px 0', transition: 'background-color .15s, padding-left .2s, color .15s',
            '&:hover': { backgroundColor: 'rgba(108,71,255,.07)', paddingLeft: 20, color: COLORS.primary },
            '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: 'rgba(108,71,255,.12)', color: COLORS.primary, fontWeight: 500 },
          },
        },
      },
      MuiAutocomplete: {
        styleOverrides: {
          paper: { borderRadius: 14, boxShadow: '0 20px 48px rgba(30,21,56,.16)', border: `1px solid ${COLORS.border}` },
          option: { borderRadius: 8, margin: '1px 6px', fontSize: 14 },
        },
      },
      /* Dialogs (Reschedule, Create..., Edit... and the rest): rounded card with a violet-to-pink accent strip on top,
         a softly tinted header, roomy fields with a violet focus ring and a tinted footer with a gradient main button. */
      MuiDialog: {
        styleOverrides: {
          root: { '& .MuiBackdrop-root': { backgroundColor: 'rgba(30,21,56,.45)' } },
          paper: {
            borderRadius: 20, border: 'none', overflowX: 'hidden',
            boxShadow: '0 2px 6px rgba(20,12,40,.08), 0 32px 80px rgba(20,12,40,.32)',
            '&::before': { content: '""', position: 'absolute', top: 0, left: 0, right: 0, height: 4, zIndex: 1, background: 'linear-gradient(90deg, #6C47FF, #A855F7 50%, #EC4899)' },
          },
          container: { backdropFilter: 'none' },
        },
      },
      MuiDialogTitle: {
        styleOverrides: {
          root: {
            fontWeight: 700, fontSize: 18.5, letterSpacing: '-.01em', padding: '24px 26px 16px',
            background: isDark ? 'linear-gradient(180deg, rgba(108,71,255,.14), transparent)' : 'linear-gradient(180deg, rgba(108,71,255,.07), rgba(108,71,255,0))',
          },
        },
      },
      MuiDialogContent: {
        styleOverrides: {
          /* MUI drops the top padding after a title, which clips the first field's label; keep room for it */
          root: { padding: '20px 26px', '.MuiDialogTitle-root + &': { paddingTop: 14 } },
          dividers: { borderColor: isDark ? '#1e293b' : '#EEEAFB', '.MuiDialogTitle-root + &': { paddingTop: 22 } },
        },
      },
      MuiDialogActions: {
        styleOverrides: {
          root: {
            padding: '14px 26px 20px', gap: 8, backgroundColor: isDark ? 'rgba(255,255,255,.02)' : '#FAF9FF',
            '& .MuiButton-text': { color: isDark ? '#cbd5e1' : COLORS.textSecondary, paddingLeft: 18, paddingRight: 18, '&:hover': { backgroundColor: 'rgba(108,71,255,.07)', color: COLORS.primary } },
            '& .MuiButton-containedPrimary': {
              background: 'linear-gradient(135deg, #7C5CFF 0%, #6C47FF 50%, #5B3BE0 100%)', paddingLeft: 22, paddingRight: 22,
              boxShadow: '0 8px 18px rgba(108,71,255,.32)', transition: 'box-shadow .2s, transform .2s',
              '&:hover': { boxShadow: '0 12px 24px rgba(108,71,255,.42)', transform: 'translateY(-1px)' },
            },
          },
        },
      },
      /* Text fields everywhere: rounder, soft fill, violet hover and a focus ring */
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 12, backgroundColor: isDark ? 'rgba(255,255,255,.02)' : '#FCFBFF', transition: 'box-shadow .2s, background-color .2s',
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#B6A3FF' },
            '&.Mui-focused': { backgroundColor: isDark ? 'transparent' : '#fff', boxShadow: '0 0 0 4px rgba(108,71,255,.12)' },
          },
          notchedOutline: { borderColor: isDark ? '#334155' : '#DDD6F7' },
        },
      },
      MuiTooltip: {
        defaultProps: { arrow: true, enterDelay: 250 },
        styleOverrides: {
          tooltip: { backgroundColor: '#1E1538', fontSize: 12, fontWeight: 500, borderRadius: 8, padding: '6px 10px', boxShadow: '0 8px 20px rgba(30,21,56,.25)' },
          arrow: { color: '#1E1538' },
        },
      },
      MuiCardContent: { styleOverrides: { root: { padding: 16, '&:last-child': { paddingBottom: 16 } } } },
      MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 500, fontSize: 14, minHeight: 46 } } },
      MuiTabs: { styleOverrides: { root: { minHeight: 46 } } },
      MuiChip: { styleOverrides: { root: { fontWeight: 500 } } },
      MuiIconButton: { styleOverrides: { sizeSmall: { padding: 6 } } },
      MuiButtonGroup: { defaultProps: { disableElevation: true } },
      MuiTableCell: { styleOverrides: { root: { padding: '10px 14px' }, sizeSmall: { padding: '7px 12px' } } },
      MuiAlert: { styleOverrides: { root: { borderRadius: 12, alignItems: 'center' } } },
    },
  });
}
