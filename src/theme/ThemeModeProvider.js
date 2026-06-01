import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Box, CssBaseline, ThemeProvider } from '@mui/material';
import { createAppTheme } from './theme';

const ThemeModeContext = createContext(null);
const TRANSITION_MS = 480;

export function ThemeModeProvider({ children }) {
  const [mode, setMode] = useState(() => localStorage.getItem('themeMode') || 'light');
  const [overlay, setOverlay] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', mode);
  }, [mode]);

  const applyMode = useCallback((next) => {
    setMode(next);
    localStorage.setItem('themeMode', next);
    document.documentElement.setAttribute('data-theme', next);
  }, []);

  const toggleMode = useCallback(() => {
    const next = mode === 'light' ? 'dark' : 'light';

    const run = () => {
      setOverlay(true);
      window.setTimeout(() => {
        applyMode(next);
        window.setTimeout(() => setOverlay(false), TRANSITION_MS);
      }, 80);
    };

    if (typeof document !== 'undefined' && document.startViewTransition) {
      document.startViewTransition(() => {
        applyMode(next);
      });
      return;
    }

    run();
  }, [mode, applyMode]);

  const theme = useMemo(() => createAppTheme(mode), [mode]);

  const value = useMemo(() => ({ mode, toggleMode }), [mode, toggleMode]);

  return (
    <ThemeModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box
          aria-hidden
          sx={{
            position: 'fixed',
            inset: 0,
            zIndex: 9998,
            pointerEvents: 'none',
            opacity: overlay ? 1 : 0,
            bgcolor: mode === 'dark' ? 'rgba(15, 20, 25, 0.35)' : 'rgba(244, 247, 251, 0.45)',
            transition: `opacity ${TRANSITION_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
          }}
        />
        <Box
          sx={{
            minHeight: '100vh',
            transition: `opacity ${TRANSITION_MS}ms ease`,
            opacity: overlay ? 0.92 : 1,
          }}
        >
          {children}
        </Box>
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
}

export function useThemeMode() {
  return useContext(ThemeModeContext);
}
