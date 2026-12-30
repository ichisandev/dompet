import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from './api';
import type { Theme, ThemeName } from '@dompet/shared';
import { themes, DEFAULT_THEME } from '@dompet/shared';

const ThemeContext = createContext<{ theme: Theme; setTheme: (name: ThemeName) => void }>({
  theme: themes[DEFAULT_THEME],
  setTheme: () => {},
});

function applyThemeVars(t: Theme) {
  const root = document.documentElement;
  root.style.setProperty('--bg-deep', t.bgDeep);
  root.style.setProperty('--bg', t.bg);
  root.style.setProperty('--surface', t.surface);
  root.style.setProperty('--surface-hover', t.surfaceHover);
  root.style.setProperty('--border', t.border);
  root.style.setProperty('--text', t.text);
  root.style.setProperty('--text-muted', t.textMuted);
  root.style.setProperty('--text-faint', t.textFaint);
  root.style.setProperty('--primary', t.primary);
  root.style.setProperty('--button-bg', t.buttonBg);
  root.style.setProperty('--button-text', t.buttonText);
  root.style.setProperty('--positive', t.positive);
  root.style.setProperty('--negative', t.negative);
  root.style.colorScheme = t.isLight ? 'light' : 'dark';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t.bg);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('dompet-theme') as ThemeName | null;
    return saved && themes[saved] ? themes[saved] : themes[DEFAULT_THEME];
  });

  useEffect(() => {
    applyThemeVars(theme);
  }, [theme]);

  useEffect(() => {
    const saved = localStorage.getItem('dompet-theme') as ThemeName | null;
    if (!saved) {
      api.getTheme().then((r) => {
        const serverTheme = r.theme as ThemeName;
        if (serverTheme && themes[serverTheme]) {
          setThemeState(themes[serverTheme]);
        }
      }).catch(() => {});
    }
  }, []);

  const setTheme = (name: ThemeName) => {
    setThemeState(themes[name]);
    localStorage.setItem('dompet-theme', name);
    api.setTheme(name).catch(() => {});
  };

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
