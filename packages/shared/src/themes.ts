export type ThemeName = 'rosepine' | 'nord' | 'catppuccin' | 'tokyonight' | 'gruvbox' | 'dracula' | 'kanagawa' | 'everforest';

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
    accent: ['#c4a7e7', '#f6c177', '#9ccfd8', '#eb6f92', '#ebbcba', '#31748f', '#e0def4', '#3e8fb0', '#ea9a97', '#56949f', '#907aa9', '#d7827e'],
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
    accent: ['#88c0d0', '#81a1c1', '#5e81ac', '#bf616a', '#d08770', '#ebcb8b', '#a3be8c', '#b48ead', '#8fbcbb', '#4c566a', '#d8dee9', '#a3be8c'],
  },
  catppuccin: {
    name: 'catppuccin',
    bg: '#1e1e2e',
    surface: '#313244',
    surfaceHover: '#45475a',
    border: '#45475a',
    text: '#cdd6f4',
    textMuted: '#a6adc8',
    textFaint: '#585b70',
    primary: '#cba6f7',
    positive: '#a6e3a1',
    negative: '#f38ba8',
    accent: ['#cba6f7', '#f9e2af', '#89dceb', '#f38ba8', '#fab387', '#94e2d5', '#a6e3a1', '#f5c2e7', '#74c7ec', '#b4befe', '#eba0ac', '#89b4fa'],
  },
  tokyonight: {
    name: 'tokyonight',
    bg: '#1a1b26',
    surface: '#24283b',
    surfaceHover: '#292e42',
    border: '#292e42',
    text: '#c0caf5',
    textMuted: '#a9b1d6',
    textFaint: '#565f89',
    primary: '#7aa2f7',
    positive: '#9ece6a',
    negative: '#f7768e',
    accent: ['#7aa2f7', '#bb9af7', '#7dcfff', '#f7768e', '#e0af68', '#9ece6a', '#73daca', '#ff9e64', '#2ac3de', '#b4f9f8', '#c0caf5', '#449dab'],
  },
  gruvbox: {
    name: 'gruvbox',
    bg: '#282828',
    surface: '#3c3836',
    surfaceHover: '#504945',
    border: '#504945',
    text: '#ebdbb2',
    textMuted: '#bdae93',
    textFaint: '#665c54',
    primary: '#fabd2f',
    positive: '#b8bb26',
    negative: '#fb4934',
    accent: ['#fabd2f', '#83a598', '#d3869b', '#fb4934', '#fe8019', '#b8bb26', '#8ec07c', '#d65d0e', '#689d6a', '#458588', '#cc241d', '#98971a'],
  },
  dracula: {
    name: 'dracula',
    bg: '#282a36',
    surface: '#44475a',
    surfaceHover: '#4e5270',
    border: '#4e5270',
    text: '#f8f8f2',
    textMuted: '#bfbfbf',
    textFaint: '#6272a4',
    primary: '#bd93f9',
    positive: '#50fa7b',
    negative: '#ff5555',
    accent: ['#bd93f9', '#ff79c6', '#8be9fd', '#ff5555', '#ffb86c', '#50fa7b', '#f1fa8c', '#6272a4', '#ff6e6e', '#69ff94', '#a4ffff', '#d6acff'],
  },
  kanagawa: {
    name: 'kanagawa',
    bg: '#1f1f28',
    surface: '#2a2a37',
    surfaceHover: '#363646',
    border: '#363646',
    text: '#dcd7ba',
    textMuted: '#c8c093',
    textFaint: '#54546d',
    primary: '#7e9cd8',
    positive: '#98bb6c',
    negative: '#e82424',
    accent: ['#7e9cd8', '#957fb8', '#7fb4ca', '#e82424', '#ffa066', '#98bb6c', '#7aa89f', '#e6c384', '#d27e99', '#938aa9', '#ff5d62', '#76946a'],
  },
  everforest: {
    name: 'everforest',
    bg: '#272e33',
    surface: '#2e383c',
    surfaceHover: '#374145',
    border: '#374145',
    text: '#d3c6aa',
    textMuted: '#a7c080',
    textFaint: '#859289',
    primary: '#a7c080',
    positive: '#a7c080',
    negative: '#e67e80',
    accent: ['#a7c080', '#dbbc7f', '#7fbbb3', '#e67e80', '#d699b6', '#83c092', '#e69875', '#9da9a0', '#7a8478', '#d3c6aa', '#384b55', '#543a48'],
  },
};

export const DEFAULT_THEME: ThemeName = 'rosepine';
