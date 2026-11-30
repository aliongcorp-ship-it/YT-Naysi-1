// ============================================================================
// matahari-script — data for video #1 "8 Menit Setelah Matahari Mati".
// Kept for the archive; new videos use ./script.
// ============================================================================
import { TIMELINE } from './timing';
import { FPS, HEIGHT, WIDTH } from './core';
import type { ChapterSpec } from './core';

export * from './core';

export const TOTAL_FRAMES = TIMELINE.totalFrames;
export const TOTAL_DURATION_SEC = TIMELINE.totalDuration;

export const VIDEO_SPEC = {
  id: 'Naysi',
  title: '8 Menit Setelah Matahari Mati',
  topicWatermark: 'ASTRONOMI · 8 MENIT',
  width: WIDTH,
  height: HEIGHT,
  fps: FPS,
  durationInFrames: TOTAL_FRAMES,
  durationSec: TOTAL_DURATION_SEC,
} as const;

export const CHAPTER_TITLES: readonly string[] = [
  'CAHAYA YANG TERLAMBAT',
  '499 DETIK',
  'MELIHAT MASA LALU',
  'MENGELILINGI BAYANGAN',
  'ORBIT LEPAS',
  'MINGGU PERTAMA',
  'BULAN IKUT PADAM',
  'TAHUN PERTAMA',
  'HIDUP TANPA CAHAYA',
  'RAKSASA MERAH',
  'BARA PUTIH',
  'PESAN UNTUK MATAHARI',
];

export const CHAPTER_KICKERS: readonly string[] = [
  'skenario yang mustahil, tapi tetap diajarkan',
  'jarak dibagi kecepatan cahaya',
  'skala yang membuat kepala pusing',
  'relativitas umum, versi sederhana',
  'kecepatan melarikan diri',
  'tiga puluh derajat di bawah titik beku',
  'cahaya pantulan yang ikut mati',
  'laut yang membeku dari atas',
  'ekosistem yang tidak pernah butuh fajar',
  'evolusi bintang deret utama',
  'sisa yang sangat padat',
  'delapan menit yang tidak bisa dikembalikan',
];

export interface ChapterArt {
  readonly paper: string;
  readonly ink: string;
  readonly accent: string;
  readonly soft: string;
}

// one material world per chapter: plate, brass, atlas, wireframe, void, frost,
// moonlight, ice, abyss, ember, nebula, tungsten room
export const CHAPTER_ART: readonly ChapterArt[] = [
  { paper: '#0B0A08', ink: '#F3E9D6', accent: '#D9A441', soft: '#7A6440' },
  { paper: '#0C0B08', ink: '#F1E7D2', accent: '#C9A45C', soft: '#6E5C3C' },
  { paper: '#090B0E', ink: '#E6EDF4', accent: '#8FA9C4', soft: '#4A5F76' },
  { paper: '#080A0C', ink: '#DCE7EC', accent: '#6E93A8', soft: '#43606E' },
  { paper: '#07080B', ink: '#E9EEF4', accent: '#8FB4C9', soft: '#455C6B' },
  { paper: '#0A0D10', ink: '#E4EDF2', accent: '#7FA8BF', soft: '#3F5A68' },
  { paper: '#08090D', ink: '#D8E2EE', accent: '#A8B6CC', soft: '#4C5670' },
  { paper: '#080B0F', ink: '#E7EFF3', accent: '#9BB9C7', soft: '#3D5866' },
  { paper: '#07090C', ink: '#D9E8EC', accent: '#5FA8A0', soft: '#356A66' },
  { paper: '#120A07', ink: '#F6E7D5', accent: '#D2703F', soft: '#7A3E2A' },
  { paper: '#0A0B10', ink: '#E7E9F2', accent: '#9AA6D4', soft: '#4E5680' },
  { paper: '#0C0A07', ink: '#F7ECD9', accent: '#D9A441', soft: '#6E5A3A' },
];

// ============================================================================
// CHAPTER DATA
// ============================================================================

export const CHAPTERS: readonly ChapterSpec[] = TIMELINE.chapters as readonly ChapterSpec[];

export const getActiveChapterIndex = (sec: number): number => {
  for (let i = CHAPTERS.length - 1; i >= 0; i--) {
    if (sec >= CHAPTERS[i].start) return i;
  }
  return 0;
};

export const CHAPTER_CARDS = CHAPTERS.map((c) => c.cards);
