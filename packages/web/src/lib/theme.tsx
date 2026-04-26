import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from './api';
import type { Theme, ThemeName } from '@dompet/shared';
import { themes, DEFAULT_THEME } from '@dompet/shared';

const ThemeContext = createContext<{ theme: Theme; setTheme: (name: ThemeName) => void }>({
  theme: themes[DEFAULT_THEME],
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(themes[DEFAULT_THEME]);

  useEffect(() => {
    const saved = localStorage.getItem('dompet-theme') as ThemeName | null;
    if (saved && themes[saved]) setThemeState(themes[saved]);
  }, []);

  const setTheme = (name: ThemeName) => {
    setThemeState(themes[name]);
    localStorage.setItem('dompet-theme', name);
    api.setTheme(name).catch(() => {});
  };

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
