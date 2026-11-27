import { createTheme } from '@mui/material/styles';
import { DEFAULT_APPEARANCE, resolvePaletteTokens } from './basaltPalettes';

export const getTheme = (modeOrAppearance = DEFAULT_APPEARANCE) => {
  const appearance = typeof modeOrAppearance === 'string'
    ? { ...DEFAULT_APPEARANCE, mode: modeOrAppearance }
    : { ...DEFAULT_APPEARANCE, ...modeOrAppearance };

  const mode = appearance.mode === 'dark' ? 'dark' : 'light';
  const isLight = mode === 'light';
  const tokens = resolvePaletteTokens(appearance);

  return createTheme({
    spacing: 6.4,
    basalt: {
      ...tokens,
      appearance,
    },
    palette: {
      mode,
      primary: {
        main: tokens.hue,
        light: tokens.series[2] || tokens.hue,
        dark: tokens.hueDeep,
        contrastText: tokens.contrastOnHue,
      },
      secondary: {
        main: tokens.series[1] || '#00ACC1',
        light: tokens.series[2] || '#33b5e5',
        dark: tokens.hueDeep,
        contrastText: '#ffffff',
      },
      background: {
        default: tokens.canvas,
        paper: tokens.plane,
      },
      success: { main: '#17a673', light: '#34d399', dark: '#0f7a53' },
      warning: { main: '#e0952a', light: '#fbbf24', dark: '#b87416' },
      error: { main: '#e0446b', light: '#f87171', dark: '#b8254a' },
      info: { main: '#5b7ce8', light: '#60a5fa', dark: '#2563eb' },
      text: {
        primary: tokens.copy,
        secondary: tokens.copyMuted,
        disabled: isLight ? '#D1D5DB' : '#475569',
      },
      divider: tokens.edge,
    },
    typography: {
      fontFamily: '"Schibsted Grotesk", "Inter", "Roboto", "Helvetica Neue", sans-serif',
      h1: { fontWeight: 800, letterSpacing: '-0.025em' },
      h2: { fontWeight: 700, letterSpacing: '-0.02em' },
      h3: { fontWeight: 700, letterSpacing: '-0.015em' },
      h4: { fontWeight: 700, letterSpacing: '-0.01em' },
      h5: { fontWeight: 600 },
      h6: { fontWeight: 600 },
      subtitle1: { fontWeight: 500 },
      subtitle2: { fontWeight: 600 },
      body1: { fontSize: '0.9375rem', lineHeight: 1.6 },
      body2: { fontSize: '0.875rem', lineHeight: 1.57 },
      caption: { fontSize: '0.75rem', lineHeight: 1.5 },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.01em' },
    },
    shape: { borderRadius: 8 },
    shadows: [
      'none',
      isLight ? '0px 1px 3px rgba(0,0,0,0.06), 0px 1px 2px rgba(0,0,0,0.04)' : '0px 1px 3px rgba(0,0,0,0.3)',
      isLight ? '0px 4px 6px rgba(0,0,0,0.05), 0px 2px 4px rgba(0,0,0,0.04)' : '0px 4px 6px rgba(0,0,0,0.4)',
      isLight ? '0px 10px 15px rgba(0,0,0,0.07), 0px 4px 6px rgba(0,0,0,0.04)' : '0px 10px 15px rgba(0,0,0,0.5)',
      isLight ? '0px 20px 25px rgba(0,0,0,0.08), 0px 10px 10px rgba(0,0,0,0.04)' : '0px 20px 25px rgba(0,0,0,0.6)',
      ...Array(20).fill('none'),
    ],
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: tokens.canvas,
            color: tokens.copy,
            scrollbarWidth: 'thin',
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            padding: '6px 16px',
            boxShadow: 'none',
            fontWeight: 600,
            textTransform: 'none',
            '&:hover': { boxShadow: 'none' },
          },
          containedPrimary: {
            background: tokens.gradActive,
            color: tokens.contrastOnHue,
            '&:hover': {
              background: tokens.hueDeep,
            },
          },
          sizeLarge: { padding: '9px 22px', fontSize: '0.9375rem' },
          sizeSmall: { padding: '4px 11px', fontSize: '0.8125rem' },
        },
      },
      MuiAvatar: {
        styleOverrides: {
          root: {
            borderRadius: 6,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: 6,
          },
          rounded: {
            borderRadius: 6,
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            backgroundColor: isLight ? '#FFFFFF' : '#1a1d27',
            border: `1px solid ${isLight ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)'}`,
            boxShadow: isLight
              ? '0px 1px 3px rgba(0,0,0,0.04), 0px 1px 2px rgba(0,0,0,0.03)'
              : '0px 2px 8px rgba(0,0,0,0.3)',
            borderRadius: 6,
          },
        },
      },
      MuiCardHeader: {
        styleOverrides: {
          root: {
            padding: '13px 19px', // 20% reduced from 16px 24px
          },
        },
      },
      MuiCardContent: {
        styleOverrides: {
          root: {
            padding: '13px 19px', // 20% reduced from 16px 24px
            '&:last-child': { paddingBottom: 19 },
          },
        },
      },
      MuiTextField: {
        defaultProps: { size: 'small' },
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              borderRadius: 4,
              backgroundColor: isLight ? '#FFFFFF' : 'rgba(255,255,255,0.04)',
              '& fieldset': {
                borderColor: isLight ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.12)',
              },
              '&:hover fieldset': {
                borderColor: isLight ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.2)',
              },
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 4,
            fontWeight: 600,
            fontSize: '0.75rem',
          },
          sizeSmall: { height: 22, borderRadius: 4 },
        },
      },
      MuiTableHead: {
        styleOverrides: {
          root: {
            '& .MuiTableCell-head': {
              backgroundColor: isLight ? '#F9FAFB' : '#1a1d27',
              fontWeight: 600,
              color: isLight ? '#6B7280' : '#94a3b8',
              fontSize: '0.7rem',
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              padding: '8px 13px', // 20% reduced
              borderBottom: `1px solid ${isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)'}`,
            },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderBottom: `1px solid ${isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)'}`,
            padding: '9.5px 13px', // 20% reduced from 12px 16px
          },
        },
      },
      MuiToolbar: {
        styleOverrides: {
          root: {
            minHeight: '52px !important', // 20% reduced from 64px
            '@media (min-width: 600px)': {
              minHeight: '52px !important',
            },
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundColor: isLight ? '#FFFFFF' : '#15181f',
            borderRight: `1px solid ${isLight ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)'}`,
            backgroundImage: 'none',
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundColor: isLight ? '#FFFFFF' : '#15181f',
            color: isLight ? '#1F2937' : '#f1f5f9',
            borderBottom: `1px solid ${isLight ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)'}`,
            boxShadow: 'none',
            backgroundImage: 'none',
          },
        },
      },
      MuiDataGrid: {
        styleOverrides: {
          root: {
            border: 'none',
            fontFamily: '"Inter", "Roboto", sans-serif',
            fontSize: '0.875rem',
            '& .MuiDataGrid-cell': {
              borderBottom: `1px solid ${isLight ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.05)'}`,
              outline: 'none !important',
            },
            '& .MuiDataGrid-row:hover': {
              backgroundColor: isLight ? 'rgba(25,118,210,0.03)' : 'rgba(255,255,255,0.03)',
            },
            '& .MuiDataGrid-columnHeaders': {
              backgroundColor: isLight ? '#F9FAFB' : '#1a1d27',
              borderBottom: `1px solid ${isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)'}`,
              borderRadius: 0,
            },
            '& .MuiDataGrid-columnHeaderTitle': {
              fontWeight: 600,
              color: isLight ? '#6B7280' : '#94a3b8',
              textTransform: 'uppercase',
              fontSize: '0.7rem',
              letterSpacing: '0.07em',
            },
            '& .MuiDataGrid-footerContainer': {
              borderTop: `1px solid ${isLight ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)'}`,
            },
            '& .MuiDataGrid-virtualScroller': {
              backgroundColor: isLight ? '#FFFFFF' : '#1a1d27',
            },
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '0.875rem',
            minHeight: 38, // 20% reduced from 48
            padding: '7px 13px',
            letterSpacing: '0.005em',
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          root: {
            minHeight: 38,
          },
          indicator: {
            height: 2,
            borderRadius: '2px 2px 0 0',
          },
        },
      },
      MuiAccordion: {
        styleOverrides: {
          root: {
            border: `1px solid ${isLight ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)'}`,
            boxShadow: 'none',
            '&:not(:last-child)': { borderBottom: 0 },
            '&::before': { display: 'none' },
            '&.Mui-expanded': { margin: 0 },
            '&:first-of-type': { borderRadius: '6px 6px 0 0' },
            '&:last-of-type': { borderRadius: '0 0 6px 6px' },
          },
        },
      },
      MuiAccordionSummary: {
        styleOverrides: {
          root: {
            fontWeight: 600,
            fontSize: '0.875rem',
            minHeight: 42, // 20% reduced from 52
            '&.Mui-expanded': { minHeight: 42 },
            '& .MuiAccordionSummary-content': { margin: '9.5px 0' }, // 20% reduced from 12px
            '& .MuiAccordionSummary-content.Mui-expanded': { margin: '9.5px 0' },
          },
        },
      },
      MuiAccordionDetails: {
        styleOverrides: {
          root: {
            padding: '10px 16px', // 20% reduced
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 6,
            backgroundImage: 'none',
            boxShadow: '0 25px 50px rgba(0,0,0,0.15)',
          },
        },
      },
      MuiDialogTitle: {
        styleOverrides: {
          root: {
            fontWeight: 700,
            fontSize: '1.05rem',
            padding: '13px 19px 6px', // 20% reduced
          },
        },
      },
      MuiDialogContent: {
        styleOverrides: {
          root: {
            padding: '16px 19px', // 20% reduced from 20px 24px
          },
        },
      },
      MuiDialogActions: {
        styleOverrides: {
          root: {
            padding: '10px 19px', // 20% reduced from 12px 24px
          },
        },
      },
      MuiBreadcrumbs: {
        styleOverrides: {
          root: {
            fontSize: '0.8125rem',
            color: isLight ? '#6B7280' : '#94a3b8',
          },
          separator: {
            marginLeft: 5,
            marginRight: 5,
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            paddingTop: 6, // 20% reduced
            paddingBottom: 6,
            transition: 'all 0.15s ease',
          },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            paddingTop: 6, // 20% reduced
            paddingBottom: 6,
            minHeight: 34,
          },
        },
      },
      MuiSwitch: {
        styleOverrides: {
          root: { padding: 6 },
          track: { borderRadius: 10 },
          thumb: { boxShadow: '0 1px 3px rgba(0,0,0,0.2)' },
        },
      },
      MuiTooltip: {
        defaultProps: { arrow: true },
        styleOverrides: {
          tooltip: {
            fontSize: '0.75rem',
            fontWeight: 500,
            borderRadius: 6,
            padding: '5px 10px',
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: { borderRadius: 8, fontSize: '0.875rem' },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
        },
      },
    },
  });
};
