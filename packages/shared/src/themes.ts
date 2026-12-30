export type ThemeName =
  | 'ledger'
  | 'rosepine'
  | 'nord'
  | 'catppuccin'
  | 'tokyonight'
  | 'gruvbox'
  | 'dracula'
  | 'kanagawa'
  | 'everforest'
  | 'rosepine-dawn'
  | 'catppuccin-latte';

export interface Theme {
  name: ThemeName;
  label: string;
  isLight?: boolean;
  bgDeep: string;
  bg: string;
  surface: string;
  surfaceHover: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  primary: string;
  buttonBg: string;
  buttonText: string;
  positive: string;
  negative: string;
  accent: string[];
}

export const themes: Record<ThemeName, Theme> = {
  ledger: {
    name: 'ledger',
    label: 'Ledger',
    bgDeep: '#0f0f10',
    bg: '#141415',
    surface: '#19191b',
    surfaceHover: '#232325',
    border: 'rgba(237, 237, 237, 0.08)',
    text: '#ededed',
    textMuted: '#a1a1a6',
    textFaint: '#85858b',
    primary: '#d4a054',
    buttonBg: '#ededed',
    buttonText: '#141415',
    positive: '#4cc38a',
    negative: '#e5484d',
    accent: ['#d4a054', '#5b9a8b', '#6d8ead', '#c47a6d', '#8e9a6d', '#a37d9e', '#c2956b', '#5e8c9e', '#b56e7b', '#7d9c7a', '#8c85a6', '#b88a58'],
  },
  rosepine: {
    name: 'rosepine',
    label: 'Rosé Pine',
    bgDeep: '#14121d',
    bg: '#191724',
    surface: '#1f1d2e',
    surfaceHover: '#26233a',
    border: 'rgba(224, 222, 244, 0.08)',
    text: '#e0def4',
    textMuted: '#908caa',
    textFaint: '#6e6a86',
    primary: '#c4a7e7',
    buttonBg: '#c4a7e7',
    buttonText: '#191724',
    positive: '#9ccfd8',
    negative: '#eb6f92',
    accent: ['#c4a7e7', '#f6c177', '#9ccfd8', '#eb6f92', '#ebbcba', '#31748f', '#e0def4', '#3e8fb0', '#ea9a97', '#56949f', '#907aa9', '#d7827e'],
  },
  nord: {
    name: 'nord',
    label: 'Nord',
    bgDeep: '#262b35',
    bg: '#2e3440',
    surface: '#3b4252',
    surfaceHover: '#434c5e',
    border: 'rgba(236, 239, 244, 0.08)',
    text: '#eceff4',
    textMuted: '#d8dee9',
    textFaint: '#7b88a1',
    primary: '#88c0d0',
    buttonBg: '#88c0d0',
    buttonText: '#2e3440',
    positive: '#a3be8c',
    negative: '#bf616a',
    accent: ['#88c0d0', '#81a1c1', '#5e81ac', '#bf616a', '#d08770', '#ebcb8b', '#a3be8c', '#b48ead', '#8fbcbb', '#7b88a1', '#d8dee9', '#a3be8c'],
  },
  catppuccin: {
    name: 'catppuccin',
    label: 'Catppuccin',
    bgDeep: '#181825',
    bg: '#1e1e2e',
    surface: '#313244',
    surfaceHover: '#45475a',
    border: 'rgba(205, 214, 244, 0.08)',
    text: '#cdd6f4',
    textMuted: '#a6adc8',
    textFaint: '#7f849c',
    primary: '#cba6f7',
    buttonBg: '#cba6f7',
    buttonText: '#1e1e2e',
    positive: '#a6e3a1',
    negative: '#f38ba8',
    accent: ['#cba6f7', '#f9e2af', '#89dceb', '#f38ba8', '#fab387', '#94e2d5', '#a6e3a1', '#f5c2e7', '#74c7ec', '#b4befe', '#eba0ac', '#89b4fa'],
  },
  tokyonight: {
    name: 'tokyonight',
    label: 'Tokyo Night',
    bgDeep: '#16161e',
    bg: '#1a1b26',
    surface: '#24283b',
    surfaceHover: '#292e42',
    border: 'rgba(192, 202, 245, 0.08)',
    text: '#c0caf5',
    textMuted: '#a9b1d6',
    textFaint: '#737aa2',
    primary: '#7aa2f7',
    buttonBg: '#7aa2f7',
    buttonText: '#1a1b26',
    positive: '#9ece6a',
    negative: '#f7768e',
    accent: ['#7aa2f7', '#bb9af7', '#7dcfff', '#f7768e', '#e0af68', '#9ece6a', '#73daca', '#ff9e64', '#2ac3de', '#b4f9f8', '#c0caf5', '#449dab'],
  },
  gruvbox: {
    name: 'gruvbox',
    label: 'Gruvbox',
    bgDeep: '#1d2021',
    bg: '#282828',
    surface: '#3c3836',
    surfaceHover: '#504945',
    border: 'rgba(235, 219, 178, 0.08)',
    text: '#ebdbb2',
    textMuted: '#bdae93',
    textFaint: '#928374',
    primary: '#fabd2f',
    buttonBg: '#fabd2f',
    buttonText: '#282828',
    positive: '#b8bb26',
    negative: '#fb4934',
    accent: ['#fabd2f', '#83a598', '#d3869b', '#fb4934', '#fe8019', '#b8bb26', '#8ec07c', '#d65d0e', '#689d6a', '#458588', '#cc241d', '#98971a'],
  },
  dracula: {
    name: 'dracula',
    label: 'Dracula',
    bgDeep: '#21222c',
    bg: '#282a36',
    surface: '#343746',
    surfaceHover: '#44475a',
    border: 'rgba(248, 248, 242, 0.08)',
    text: '#f8f8f2',
    textMuted: '#bfbfbf',
    textFaint: '#808ab8',
    primary: '#bd93f9',
    buttonBg: '#bd93f9',
    buttonText: '#282a36',
    positive: '#50fa7b',
    negative: '#ff5555',
    accent: ['#bd93f9', '#ff79c6', '#8be9fd', '#ff5555', '#ffb86c', '#50fa7b', '#f1fa8c', '#6272a4', '#ff6e6e', '#69ff94', '#a4ffff', '#d6acff'],
  },
  kanagawa: {
    name: 'kanagawa',
    label: 'Kanagawa',
    bgDeep: '#181820',
    bg: '#1f1f28',
    surface: '#2a2a37',
    surfaceHover: '#363646',
    border: 'rgba(220, 215, 186, 0.08)',
    text: '#dcd7ba',
    textMuted: '#c8c093',
    textFaint: '#727169',
    primary: '#7e9cd8',
    buttonBg: '#7e9cd8',
    buttonText: '#1f1f28',
    positive: '#98bb6c',
    negative: '#e46876',
    accent: ['#7e9cd8', '#957fb8', '#7fb4ca', '#e46876', '#ffa066', '#98bb6c', '#7aa89f', '#e6c384', '#d27e99', '#938aa9', '#ff5d62', '#76946a'],
  },
  everforest: {
    name: 'everforest',
    label: 'Everforest',
    bgDeep: '#21272b',
    bg: '#272e33',
    surface: '#2e383c',
    surfaceHover: '#374145',
    border: 'rgba(211, 198, 170, 0.08)',
    text: '#d3c6aa',
    textMuted: '#9da9a0',
    textFaint: '#859289',
    primary: '#a7c080',
    buttonBg: '#a7c080',
    buttonText: '#272e33',
    positive: '#a7c080',
    negative: '#e67e80',
    accent: ['#a7c080', '#dbbc7f', '#7fbbb3', '#e67e80', '#d699b6', '#83c092', '#e69875', '#9da9a0', '#7a8478', '#d3c6aa', '#384b55', '#543a48'],
  },
  'rosepine-dawn': {
    name: 'rosepine-dawn',
    label: 'Rosé Pine Dawn',
    isLight: true,
    bgDeep: '#f2ece4',
    bg: '#faf4ed',
    surface: '#fffaf3',
    surfaceHover: '#f2e9e1',
    border: 'rgba(87, 82, 121, 0.10)',
    text: '#575279',
    textMuted: '#6e6a86',
    textFaint: '#797593',
    primary: '#907aa9',
    buttonBg: '#575279',
    buttonText: '#fffaf3',
    positive: '#286983',
    negative: '#b4637a',
    accent: ['#907aa9', '#ea9d34', '#56949f', '#b4637a', '#d7827e', '#286983', '#575279', '#797593', '#cecacd', '#6e6a86', '#ea9d34', '#56949f'],
  },
  'catppuccin-latte': {
    name: 'catppuccin-latte',
    label: 'Catppuccin Latte',
    isLight: true,
    bgDeep: '#e6e9ef',
    bg: '#eff1f5',
    surface: '#ffffff',
    surfaceHover: '#e6e9ef',
    border: 'rgba(76, 79, 105, 0.10)',
    text: '#4c4f69',
    textMuted: '#5c5f77',
    textFaint: '#6c6f85',
    primary: '#8839ef',
    buttonBg: '#4c4f69',
    buttonText: '#ffffff',
    positive: '#179299',
    negative: '#d20f39',
    accent: ['#8839ef', '#df8e1d', '#04a5e5', '#d20f39', '#fe640b', '#179299', '#40a02b', '#ea76cb', '#209fb5', '#7287fd', '#e64553', '#1e66f5'],
  },
};

export const DEFAULT_THEME: ThemeName = 'ledger';
