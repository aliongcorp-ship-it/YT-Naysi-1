// ============================================================================
// script — data for the active film: "Lubang 12 Kilometer ke Bawah Tanah".
// Nothing here draws. Every string that appears on screen lives in this file,
// so the plates can be rewritten without hunting through JSX.
// Identity: engineering drawing (cold graphite, steel, safety orange).
// ============================================================================
import {
  KOLA_AUDIO,
  KOLA_CHAPTERS,
  KOLA_FACTS,
  KOLA_FRAMES,
  KOLA_TOTAL_SEC,
  KOLA_VO,
} from './kola/vo';

export * from './core';
import { nf } from './core';

export { KOLA_VO, KOLA_CHAPTERS, KOLA_FACTS, KOLA_TOTAL_SEC, KOLA_FRAMES, KOLA_AUDIO };

// ---------------------------------------------------------------------------
// format
// ---------------------------------------------------------------------------

export const VIDEO_SPEC = {
  id: 'Naysi',
  title: 'Lubang 12 Kilometer ke Bawah Tanah',
  topicWatermark: 'GEOLOGI · KOLA SG-3',
  width: 1440,
  height: 2560,
  fps: 90,
  durationInFrames: KOLA_FRAMES,
  durationSec: KOLA_TOTAL_SEC,
  audio: KOLA_AUDIO,
} as const;

/** seconds per chapter, from the measured narration */
export const CH = KOLA_CHAPTERS.map((c) => ({ ...c, end: c.start + c.dur }));

export const chapterAt = (sec: number): number => {
  for (let i = CH.length - 1; i >= 0; i -= 1) if (sec >= CH[i].start) return i;
  return 0;
};

// ---------------------------------------------------------------------------
// palette — graphite, steel, mist, safety orange, chalk
// ---------------------------------------------------------------------------

export const P = {
  deep: '#0B0F13',
  coal: '#141A1F',
  steel: '#243139',
  steelLit: '#33454F',
  mist: '#9FB6C2',
  mistDim: '#6C8695',
  chalk: '#E6EDF0',
  chalkDim: '#AFBEC6',
  orange: '#E4572E',
  orangeDeep: '#A63A1B',
  amber: '#F2A65A',
  ice: '#BFD8E4',
  rust: '#8C4A32',
} as const;

export const T = {
  display: "'Archivo Black', 'Oswald', 'Plus Jakarta Sans', sans-serif",
  grotesk: "'Space Grotesk', 'Plus Jakarta Sans', sans-serif",
  mono: "'IBM Plex Mono', 'JetBrains Mono', monospace",
  body: "'Plus Jakarta Sans', -apple-system, sans-serif",
} as const;

// ---------------------------------------------------------------------------
// plates
// ---------------------------------------------------------------------------

export interface Plate {
  readonly i: number;
  readonly slug: string;
  readonly title: string;
  readonly kicker: string;
  readonly big: string;
  readonly unit: string;
  readonly note: string;
}

export const PLATES: readonly Plate[] = [
  {
    i: 1,
    slug: 'menara',
    title: 'MEI 1970',
    kicker: 'Semenanjung Kola · 69°23′ LU',
    big: '0',
    unit: 'METER',
    note: 'Titik nol: menara 60 m di atas tundra, di atas Perisai Baltik.',
  },
  {
    i: 2,
    slug: 'kedalaman',
    title: '12.262 METER',
    kicker: '19 tahun, satu lubang',
    big: '12.262',
    unit: 'METER',
    note: 'Melewati Everest 8.849 m dan Palung Mariana 10.935 m.',
  },
  {
    i: 3,
    slug: 'lebar',
    title: '23 SENTIMETER',
    kicker: 'selebar piring makan',
    big: '23',
    unit: 'CM',
    note: 'Selebar 1 m, batuan yang harus diangkat jadi 53 km panjangnya.',
  },
  {
    i: 4,
    slug: 'lapisan',
    title: 'ANATOMI BOR',
    kicker: 'menara · pipa · lumpur',
    big: '35–40',
    unit: 'KM',
    note: 'Kerak 35–40 km: dua belas kilometer belum sepertiga jalan.',
  },
  {
    i: 5,
    slug: 'temuan',
    title: 'AIR DAN FOSIL',
    kicker: 'yang seharusnya tidak ada',
    big: '180',
    unit: '°C',
    note: 'Air, mikroba, dan panas naik lebih cepat daripada dugaan.',
  },
  {
    i: 6,
    slug: 'berhenti',
    title: '1992',
    kicker: 'batuan yang mengalir',
    big: '12.262',
    unit: 'M',
    note: 'Dinding lubang menutup lebih cepat daripada mata bor menggali.',
  },
  {
    i: 7,
    slug: 'mitos',
    title: 'SUMUR NERAKA',
    kicker: 'cerita yang tidak pernah terjadi',
    big: '1989',
    unit: '',
    note: 'Fiksi majalah Finlandia; rekamannya diambil dari film horor.',
  },
  {
    i: 8,
    slug: 'penutup',
    title: 'YANG TERSISA',
    kicker: 'rencana, lubang, dan jarak ke Moho',
    big: '2,7',
    unit: 'KM',
    note: 'Rencana 15 km; berhenti 2,7 km lebih pendek. Moho masih ±23 km.',
  },
];

// ---------------------------------------------------------------------------
// measurements shared by several plates
// ---------------------------------------------------------------------------

export const DEPTH_TICKS: readonly [number, string][] = [
  [0, '0'],
  [1000, '1.000'],
  [6000, '6.000'],
  [9250, '9.250'],
  [12262, '12.262'],
];

export const SCALE_ROWS: readonly { name: string; m: number; tone: 'cold' | 'orange' }[] = [
  { name: 'BURJ KHALIFA', m: 828, tone: 'cold' },
  { name: 'EVEREST', m: KOLA_FACTS.everestM, tone: 'cold' },
  { name: 'PALUNG MARIANA', m: KOLA_FACTS.marianaM, tone: 'cold' },
  { name: 'KOLA SG-3', m: KOLA_FACTS.depthM, tone: 'orange' },
];

/** plat 8 — tiga kedalaman yang menentukan cerita, satu sumbu (km) */
export const PLAN_ROWS: readonly {
  name: string;
  from: number;
  to: number;
  tone: 'orange' | 'dashed' | 'cold';
  read: string;
}[] = [
  { name: 'TERCAPAI', from: 0, to: 12.262, tone: 'orange', read: '12.262 M' },
  { name: 'RENCANA', from: 0, to: 15, tone: 'dashed', read: '15 KM' },
  { name: 'MOHO', from: 0, to: 37, tone: 'cold', read: '±35–40 KM' },
];

export const FINDINGS: readonly { label: string; value: string }[] = [
  { label: 'AIR', value: 'di kedalaman yang seharusnya kering' },
  { label: 'FOSIL MIKROBA', value: 'batuan berumur miliaran tahun' },
  { label: 'SUHU', value: '180 °C, hampir dua kali perkiraan' },
];

export const CAPS: readonly string[] = [
  'yang belum pernah tertembus',
  'bukan sumur — jarum',
  'dindingnya menutup sendiri',
  'dua puluh tiga sentimeter',
  'tidak ada minyak, tidak ada emas',
];

// ---------------------------------------------------------------------------
// geometry helpers — one scale for the whole film: depth 0 → 12.262 m
// ---------------------------------------------------------------------------

export const DEPTH_MAX = KOLA_FACTS.depthM;

/** linear depth → screen y between `top` and `bottom` (no log, no cheating) */
export const depthY = (depth: number, top: number, bottom: number): number =>
  top + (Math.max(0, Math.min(depth, DEPTH_MAX)) / DEPTH_MAX) * (bottom - top);

/** the hole's real width drawn at a given exaggeration, in canvas px */
export const holeW = (exaggeration = 26): number => {
  const realRatio = (KOLA_FACTS.widthCm / 100) / (DEPTH_MAX * 1000); // width / depth
  return Math.max(3, realRatio * exaggeration * (2560 - 260));
};

export const fmtM = (m: number): string => nf(m, 0);
export const fmtDepth = (m: number): string => `${nf(m, 0)} m`;
