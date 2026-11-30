// ============================================================================
// core — format, math, identity tokens. Shared by every video.
// Video data lives in ./script (active film) and ./matahari-script (video #1).
// ============================================================================

export type WordCue = readonly [word: string, start: number, end: number, emph: 0 | 1];

export interface CaptionCard {
  readonly text: string;
  readonly start: number;
  readonly end: number;
  readonly words: readonly WordCue[];
}

export interface ChapterSpec {
  readonly index: number;
  readonly slug: string;
  readonly eyebrow: string;
  readonly groundTop: string;
  readonly groundBottom: string;
  readonly start: number;
  readonly end: number;
  readonly voStart: number;
  readonly voEnd: number;
  readonly mood: string;
  readonly cards: readonly CaptionCard[];
}

export const WIDTH = 1440;
export const HEIGHT = 2560;
export const FPS = 90;
export const IDENTITY = {
  graphite: '#101215',
  graphiteDeep: '#08090B',
  boneIvory: '#F3E9D6',
  boneDim: '#C9BFA9',
  brass: '#C9A45C',
  brassLight: '#E8CF95',
  brassDeep: '#7A5E2B',
  ember: '#D2703F',
  emberDeep: '#7E2312',
  solar: '#D9A441',
  solarPale: '#FFE7B4',
  steelBlue: '#6E93A8',
  steelDeep: '#26485F',
  ice: '#CFE6F0',
  inkBlack: '#1D1A15',
  paperCream: '#EDE3CE',
  fontDisplay: "'Bebas Neue', 'Oswald', sans-serif",
  fontEditorial: "'Oswald', 'Plus Jakarta Sans', sans-serif",
  fontSerif: "'Cormorant Garamond', 'Instrument Serif', Georgia, serif",
  fontBody: "'Plus Jakarta Sans', -apple-system, sans-serif",
  fontMono: "'IBM Plex Mono', 'JetBrains Mono', monospace",
  fontGrotesk: "'Space Grotesk', 'Plus Jakarta Sans', sans-serif",
  fontInstrument: "'Instrument Serif', 'Cormorant Garamond', Georgia, serif",
  fontFraunces: "'Fraunces', 'Cormorant Garamond', Georgia, serif",
} as const;

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const prog = (t: number, t0: number, t1: number): number =>
  t1 <= t0 ? (t >= t0 ? 1 : 0) : clamp01((t - t0) / (t1 - t0));
export const smoothstep = (x: number): number => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
export const easeOutCubic = (x: number): number => 1 - Math.pow(1 - clamp01(x), 3);
export const easeOutQuart = (x: number): number => 1 - Math.pow(1 - clamp01(x), 4);
export const easeOutExpo = (x: number): number => {
  const c = clamp01(x);
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
};
export const easeInOutCubic = (x: number): number => {
  const c = clamp01(x);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
export const easeInOutSine = (x: number): number => -(Math.cos(Math.PI * clamp01(x)) - 1) / 2;

// deterministic hash, safe inside render
export const hash = (a: number, b = 0, c = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

// ============================================================================
// FORMATTERS (Indonesian conventions: 149.600.000 / 8,20)
// ============================================================================

export const nf = (v: number, digits = 0): string =>
  v.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const mmss = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

