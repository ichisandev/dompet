export type ThemeName = 'rosepine' | 'nord';

export interface Theme {
  name: ThemeName;
  bg: string;
  surface: string;
  surfaceHover: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  primary: string;
  positive: string;
  negative: string;
  accent: string[];
}

export const themes: Record<ThemeName, Theme> = {
  rosepine: {
    name: 'rosepine',
    bg: '#191724',
    surface: '#1f1d2e',
    surfaceHover: '#26233a',
    border: '#26233a',
    text: '#e0def4',
    textMuted: '#908caa',
    textFaint: '#6e6a86',
    primary: '#c4a7e7',
    positive: '#9ccfd8',
    negative: '#eb6f92',
    accent: ['#c4a7e7', '#f6c177', '#9ccfd8', '#eb6f92', '#ebbcba', '#31748f', '#e0def4', '#f6c177', '#c4a7e7', '#9ccfd8'],
  },
  nord: {
    name: 'nord',
    bg: '#2e3440',
    surface: '#3b4252',
    surfaceHover: '#434c5e',
    border: '#434c5e',
    text: '#eceff4',
    textMuted: '#d8dee9',
    textFaint: '#4c566a',
    primary: '#88c0d0',
    positive: '#a3be8c',
    negative: '#bf616a',
    accent: ['#88c0d0', '#81a1c1', '#5e81ac', '#bf616a', '#d08770', '#ebcb8b', '#a3be8c', '#b48ead', '#88c0d0', '#81a1c1'],
  },
};

export const DEFAULT_THEME: ThemeName = 'rosepine';
