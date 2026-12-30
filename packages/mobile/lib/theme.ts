import { Platform } from 'react-native';

export const ledgerTheme = {
  bgDeep: '#0f0f10',
  bg: '#141415',
  surface: '#19191b',
  raised: '#232325',
  border: 'rgba(237, 237, 237, 0.08)',
  text: '#ededed',
  textSecondary: '#a1a1a6',
  textMuted: '#85858b',
  accent: '#d4a054',
  buttonBg: '#ededed',
  buttonText: '#141415',
  positive: '#4cc38a',
  negative: '#e5484d',
  stamps: ['#d4a054', '#5b9a8b', '#6d8ead', '#c47a6d', '#8e9a6d', '#a37d9e'],
  monoFont: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
} as const;
