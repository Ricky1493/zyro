import React, { createContext, useState, useMemo, useContext, useEffect } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { getTheme } from '../utils/theme';
import { DEFAULT_APPEARANCE, resolvePaletteTokens } from '../utils/basaltPalettes';

const STORAGE_KEY = 'zyro_basalt_appearance';

const ThemeContext = createContext({
  mode: 'light',
  toggleTheme: () => {},
  appearance: DEFAULT_APPEARANCE,
  updateAppearance: () => {},
  resetAppearance: () => {},
  chartSeries: [],
});

export const useAppTheme = () => useContext(ThemeContext);

export const AppThemeProvider = ({ children }) => {
  const [appearance, setAppearance] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_APPEARANCE, ...JSON.parse(saved) };
      }
      const legacyMode = localStorage.getItem('zyro_theme_mode');
      if (legacyMode === 'light' || legacyMode === 'dark') {
        return { ...DEFAULT_APPEARANCE, mode: legacyMode };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_APPEARANCE;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appearance));
      localStorage.setItem('zyro_theme_mode', appearance.mode);
    } catch {
      // ignore
    }
  }, [appearance]);

  const updateAppearance = (patch) => {
    setAppearance((prev) => ({ ...prev, ...patch }));
  };

  const resetAppearance = () => setAppearance(DEFAULT_APPEARANCE);

  const toggleTheme = () => {
    setAppearance((prev) => ({
      ...prev,
      mode: prev.mode === 'light' ? 'dark' : 'light',
    }));
  };

  const theme = useMemo(() => getTheme(appearance), [appearance]);
  const chartSeries = useMemo(() => resolvePaletteTokens(appearance).series, [appearance]);

  return (
    <ThemeContext.Provider
      value={{
        mode: appearance.mode,
        toggleTheme,
        appearance,
        updateAppearance,
        resetAppearance,
        chartSeries,
      }}
    >
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeContext.Provider>
  );
};
