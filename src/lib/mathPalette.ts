export type AppTheme = 'graphite' | 'paper';

export interface MathColorTokens {
  bg: string;
  gridMajor: number;
  gridMinor: number;
  axisX: string;
  axisY: string;
  axisZ: string;
  ink: string;
  teal: string;      // ℕ, 3a²b, raíces
  mint: string;      // ℕ₀
  sky: string;       // ℤ, CA, a³, E₁
  violet: string;    // ℚ, 3ab², α, E₂
  gold: string;      // ℝ, H, b³, π, cruce
  coral: string;     // CO, ≠, muro, |x−c|
  orange: string;    // tan α, ±
  waveLow: string;
  waveMid: string;
  waveHigh: string;
  wireColor: number;
  dimBox: string;
}

export const MATH_PALETTES: Record<AppTheme, MathColorTokens> = {
  graphite: {
    bg: '#101214',
    gridMajor: 0x3b4046,
    gridMinor: 0x202428,
    axisX: '#38bdf8',
    axisY: '#fbbf24',
    axisZ: '#c084fc',
    ink: '#f1ede4',
    teal: '#2dd4bf',
    mint: '#5eead4',
    sky: '#38bdf8',
    violet: '#c084fc',
    gold: '#fbbf24',
    coral: '#ff6b6b',
    orange: '#fb923c',
    waveLow: '#0284c7',
    waveMid: '#2dd4bf',
    waveHigh: '#fbbf24',
    wireColor: 0x0b0d0f,
    dimBox: '#374151'
  },
  paper: {
    bg: '#f4f1ea',
    gridMajor: 0xc2bcae,
    gridMinor: 0xded9cd,
    axisX: '#0369a1',
    axisY: '#b45309',
    axisZ: '#6d28d9',
    ink: '#171614',
    teal: '#0f766e',
    mint: '#0e7490',
    sky: '#0369a1',
    violet: '#6d28d9',
    gold: '#b45309',
    coral: '#be123c',
    orange: '#c2410c',
    waveLow: '#1d4ed8',
    waveMid: '#0f766e',
    waveHigh: '#b45309',
    wireColor: 0x2b2924,
    dimBox: '#cbd5e1'
  }
};

export function getActiveDocumentTheme(): AppTheme {
  if (typeof document === 'undefined') return 'graphite';
  return document.documentElement.getAttribute('data-theme') === 'paper' ? 'paper' : 'graphite';
}

/**
 * Returns a darker high-contrast ink version of any dark-mode accent hex
 * when rendering on light paper background.
 */
export function accentForTheme(hex: string, theme: AppTheme): string {
  if (theme === 'graphite') return hex;
  const k = hex.toLowerCase();
  if (k === '#2dd4bf' || k === '#34d399' || k === '#6ee7b7' || k === '#5eead4') return '#0f766e';
  if (k === '#67e8f9' || k === '#22d3ee') return '#0e7490';
  if (k === '#38bdf8') return '#0369a1';
  if (k === '#c084fc' || k === '#a78bfa' || k === '#c4b5fd') return '#6d28d9';
  if (k === '#fbbf24' || k === '#fde047' || k === '#fcd34d') return '#b45309';
  if (k === '#ff6b6b' || k === '#fb7185') return '#be123c';
  if (k === '#fb923c') return '#c2410c';
  if (k === '#ece7dc') return '#1f2937';
  return hex;
}
