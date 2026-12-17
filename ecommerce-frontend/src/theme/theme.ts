import { createTheme } from '@mui/material/styles';

import './workspace.css';

export const appTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#3159E5',
      dark: '#2344BE',
      light: '#3B82F6',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#0F766E',
      dark: '#115E59',
      light: '#14B8A6',
      contrastText: '#FFFFFF',
    },
    background: {
      default: '#F6F8FC',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#17213A',
      secondary: '#586780',
    },
    divider: '#E1E6EE',
    success: {
      main: '#059669',
      light: '#D1FAE5',
      dark: '#065F46',
    },
    warning: {
      main: '#D97706',
      light: '#FEF3C7',
      dark: '#92400E',
    },
    error: {
      main: '#DC2626',
      light: '#FEE2E2',
      dark: '#991B1B',
    },
    info: {
      main: '#0284C7',
      light: '#E0F2FE',
      dark: '#075985',
    },
  },
  shape: {
    borderRadius: 12,
  },
  typography: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    h4: {
      fontFamily: '"Plus Jakarta Sans", "Inter", "Segoe UI", sans-serif',
      fontWeight: 700,
      letterSpacing: '-0.035em',
    },
    h5: {
      fontFamily: '"Plus Jakarta Sans", "Inter", "Segoe UI", sans-serif',
      fontWeight: 700,
      letterSpacing: '-0.015em',
    },
    h6: {
      fontFamily: '"Plus Jakarta Sans", "Inter", "Segoe UI", sans-serif',
      fontWeight: 700,
      fontSize: '1.08rem',
      letterSpacing: '-0.02em',
    },
    subtitle1: {
      fontWeight: 600,
    },
    body2: { lineHeight: 1.55 },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: '#F6F8FC',
          color: '#17213A',
          WebkitFontSmoothing: 'antialiased',
        },
        '.tabular-nums': {
          fontVariantNumeric: 'tabular-nums',
        },
      },
    },
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
        outlined: {
          borderColor: '#E1E6EE',
        },
      },
    },
    MuiCard: {
      defaultProps: {
        variant: 'outlined',
      },
      styleOverrides: {
        root: {
          borderColor: '#E1E6EE',
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
          paddingInline: 15,
          minHeight: 40,
          lineHeight: 1.35,
        },
        sizeSmall: { minHeight: 34, paddingInline: 10 },
        sizeLarge: { minHeight: 46 },
        outlinedPrimary: {
          backgroundColor: '#FFFFFF', color: '#34435D', borderColor: '#D7DEEA',
          '&:hover': { backgroundColor: '#F5F8FF', borderColor: '#B1C2EA' },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          backgroundColor: '#F6F8FC',
          color: '#586780',
          fontWeight: 600,
          fontSize: '0.79rem',
          lineHeight: 1.45,
          paddingBlock: 12,
          borderBottom: '1px solid #E1E6EE',
        },
        body: {
          borderBottom: '1px solid #F1F5F9',
          fontSize: '0.875rem',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 7,
        },
      },
    },
    MuiTablePagination: {
      styleOverrides: {
        toolbar: {
          flexWrap: 'wrap',
          '@media (max-width: 520px)': {
            paddingInline: 10, justifyContent: 'space-between', gap: 4,
            '& .MuiTablePagination-spacer': { display: 'none' },
            '& .MuiTablePagination-input, & .MuiTablePagination-actions': { marginInline: 0 },
            '& p': { fontSize: 12 },
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: { root: { borderRadius: 9, backgroundColor: '#FFF' }, notchedOutline: { borderColor: '#D7DEEA' } },
    },
    MuiTextField: {
      defaultProps: {
        size: 'small',
      },
    },
  },
});
