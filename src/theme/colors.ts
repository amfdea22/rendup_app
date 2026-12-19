export type ThemeMode = 'dark' | 'light';

export interface ThemeColors {
  bgBase: string;
  bgSurface: string;
  bgElevated: string;
  bgCardHover: string;
  borderSubtle: string;
  borderStrong: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  royal: string;
  royalBright: string;
  royalSoft: string;

  emerald: string;
  emeraldSoft: string;
  emeraldOnSolid: string;

  red: string;
  redSoft: string;

  gold: string;
  goldSoft: string;

  white: string;
  backdrop: string;
}

export const darkColors: ThemeColors = {
  bgBase: '#0a0d14',
  bgSurface: '#111622',
  bgElevated: '#182030',
  bgCardHover: '#1d273b',
  borderSubtle: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',

  textPrimary: '#f8fafc',
  textSecondary: '#94a3b8',
  textMuted: '#64748b',

  royal: '#4169e1',
  royalBright: '#5c82f2',
  royalSoft: 'rgba(65, 105, 225, 0.18)',

  emerald: '#22c55e',
  emeraldSoft: 'rgba(34, 197, 94, 0.16)',
  emeraldOnSolid: '#052e16',

  red: '#ef4444',
  redSoft: 'rgba(239, 68, 68, 0.16)',

  gold: '#facc15',
  goldSoft: 'rgba(250, 204, 21, 0.16)',

  white: '#ffffff',
  backdrop: 'rgba(5, 8, 15, 0.72)',
};

export const lightColors: ThemeColors = {
  bgBase: '#f1f5f9',
  bgSurface: '#ffffff',
  bgElevated: '#f8fafc',
  bgCardHover: '#e2e8f0',
  borderSubtle: 'rgba(15, 23, 42, 0.08)',
  borderStrong: 'rgba(15, 23, 42, 0.16)',

  textPrimary: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#64748b',

  royal: '#2563eb',
  royalBright: '#1d4ed8',
  royalSoft: 'rgba(37, 99, 235, 0.12)',

  emerald: '#16a34a',
  emeraldSoft: 'rgba(22, 163, 74, 0.12)',
  emeraldOnSolid: '#ffffff',

  red: '#dc2626',
  redSoft: 'rgba(220, 38, 38, 0.12)',

  gold: '#ca8a04',
  goldSoft: 'rgba(202, 138, 4, 0.14)',

  white: '#ffffff',
  backdrop: 'rgba(15, 23, 42, 0.45)',
};

export const colors = darkColors;
