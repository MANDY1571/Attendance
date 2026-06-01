import { createTheme, alpha } from '@mui/material/styles';

const paletteBase = {
  primary: { main: '#1565C0', light: '#42A5F5', dark: '#0D47A1', contrastText: '#FFFFFF' },
  secondary: { main: '#00897B', light: '#4DB6AC', dark: '#00695C' },
  success: { main: '#2E7D32' },
  warning: { main: '#ED6C02' },
  error: { main: '#D32F2F' },
  info: { main: '#0288D1' },
};

export function createAppTheme(mode) {
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      ...paletteBase,
      background: isDark
        ? { default: '#0F1419', paper: '#1A2332' }
        : { default: '#EEF4FC', paper: '#FFFFFF' },
    },
    transitions: {
      duration: { standard: 400, enteringScreen: 450, leavingScreen: 350 },
    },
    typography: {
      fontFamily: '"Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      h4: { fontWeight: 700 },
      h5: { fontWeight: 600 },
      h6: { fontWeight: 600 },
    },
    shape: { borderRadius: 14 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: { colorScheme: mode },
          body: {
            scrollBehavior: 'smooth',
            transition: 'background-color 0.45s cubic-bezier(0.4, 0, 0.2, 1), color 0.45s cubic-bezier(0.4, 0, 0.2, 1)',
            ...(isDark
              ? {}
              : {
                  backgroundImage: 'linear-gradient(165deg, #EEF4FC 0%, #F8FBFF 45%, #E3EEFC 100%)',
                  backgroundAttachment: 'fixed',
                }),
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            transition: 'background-color 0.4s ease, border-color 0.4s ease, box-shadow 0.4s ease',
            ...(!isDark && {
              '&:not(.MuiAlert-root):not(.MuiAppBar-root)': {
                backgroundImage: 'linear-gradient(180deg, #FFFFFF 0%, #FAFCFF 100%)',
              },
            }),
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundColor: isDark ? '#1A2332' : '#1565C0',
            backgroundImage: isDark
              ? 'none'
              : 'linear-gradient(135deg, #1565C0 0%, #1976D2 50%, #0D47A1 100%)',
            color: '#FFFFFF',
            transition: 'background-color 0.45s ease, border-color 0.45s ease',
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            transition: 'transform 0.25s ease, box-shadow 0.25s ease, border-color 0.4s ease',
            boxShadow: isDark
              ? '0 4px 24px rgba(0,0,0,0.35)'
              : '0 8px 32px rgba(21,101,192,0.1)',
            border: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(21,101,192,0.08)',
            '&:hover': isDark
              ? {}
              : {
                  boxShadow: '0 12px 40px rgba(21,101,192,0.14)',
                },
          },
        },
      },
      MuiDialogContent: {
        styleOverrides: {
          root: ({ theme }) => ({
            overflow: 'visible',
            '&.MuiDialogContent-root': {
              overflow: 'visible',
            },
            '.MuiDialogTitle-root + &': {
              paddingTop: theme.spacing(3),
            },
          }),
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            overflow: 'visible',
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: { textTransform: 'none', fontWeight: 600, borderRadius: 10 },
          containedPrimary: isDark
            ? {}
            : {
                backgroundImage: 'linear-gradient(135deg, #1565C0 0%, #1976D2 100%)',
                boxShadow: '0 4px 14px rgba(21,101,192,0.35)',
                '&:hover': {
                  backgroundImage: 'linear-gradient(135deg, #0D47A1 0%, #1565C0 100%)',
                },
              },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 600 },
          colorPrimary: isDark
            ? {}
            : {
                background: alpha('#1565C0', 0.1),
                color: '#0D47A1',
              },
        },
      },
      MuiTableHead: {
        styleOverrides: {
          root: {
            '& .MuiTableCell-head': {
              fontWeight: 600,
              ...(isDark ? {} : { backgroundColor: alpha('#1565C0', 0.06) }),
            },
          },
        },
      },
      MuiToggleButtonGroup: {
        styleOverrides: {
          root: isDark
            ? {}
            : {
                '& .MuiToggleButton-root.Mui-selected': {
                  background: alpha('#1565C0', 0.12),
                  color: '#0D47A1',
                  fontWeight: 600,
                },
              },
        },
      },
    },
  });
}
