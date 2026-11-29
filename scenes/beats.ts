// ============================================================================
// beats — every graphic beat is looked up in the narration itself.
//
// `TIMELINE` stores the word-level cue sheet that the captions already use, so
// the plates can cut on the same words the voice says instead of on guessed
// seconds. All values are chapter-local seconds (0 = chapter start).
// ============================================================================
import { TIMELINE } from './timing';

type Word = readonly [string, number, number, number];
type Card = { readonly text: string; readonly start: number; readonly end: number; readonly words: readonly Word[] };
type Chapter = {
  readonly start: number;
  readonly end: number;
  readonly voStart: number;
  readonly voEnd: number;
  readonly cards: readonly Card[];
};

const CHAPTERS_RAW = (TIMELINE.chapters as unknown as readonly Chapter[]) ?? [];

const safeChapter = (ch: number): Chapter | undefined => CHAPTERS_RAW[ch];

/** true when the cue sheet exists (guards the first render of a rebuild). */
export const hasBeats = CHAPTERS_RAW.length > 0;

/** chapter-local time of the first word of `card` (offset by `word`). */
export const beat = (ch: number, card: number, word = 0): number => {
  const c = safeChapter(ch);
  if (!c) return 0;
  const cd = c.cards[card];
  if (!cd) return 0;
  const w = cd.words[Math.min(Math.max(word, 0), Math.max(0, cd.words.length - 1))];
  return Math.max(0, (w ? w[1] : cd.start) - c.start);
};

/** chapter-local time of a card's start (first word). */
export const cardAt = (ch: number, i: number): number => beat(ch, i, 0);

/** chapter-local time when a card's last word ends. */
export const cardEnd = (ch: number, i: number): number => {
  const c = safeChapter(ch);
  const cd = c?.cards[i];
  if (!c || !cd) return 0;
  return Math.max(0, cd.end - c.start);
};

/**
 * Find the first card whose text contains `needle` (case and punctuation
 * insensitive) and return that card's start. Falls back to `fallback`, so a
 * re-worded script can never break the render.
 */
export const findBeat = (ch: number, needle: string, fallback = 0): number => {
  const c = safeChapter(ch);
  if (!c) return fallback;
  const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '');
  const target = norm(needle);
  const idx = c.cards.findIndex((cd) => norm(cd.text).includes(target));
  if (idx < 0) return fallback;
  return cardAt(ch, idx);
};

/** Like `findBeat`, but returns the moment the matched word is spoken. */
export const findWord = (ch: number, needle: string, fallback = 0): number => {
  const c = safeChapter(ch);
  if (!c) return fallback;
  const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '');
  const target = norm(needle);
  for (let i = 0; i < c.cards.length; i += 1) {
    const cd = c.cards[i];
    for (let k = 0; k < cd.words.length; k += 1) {
      if (norm(cd.words[k][0]).includes(target)) return beat(ch, i, k);
    }
  }
  return findBeat(ch, needle, fallback);
};

/** Approximate local end of narration in a chapter (last word). */
export const speechEnd = (ch: number): number => {
  const c = safeChapter(ch);
  if (!c) return 0;
  return Math.max(0, c.voEnd - c.start);
};

/** Number of spoken cards in a chapter. */
export const cardCount = (ch: number): number => safeChapter(ch)?.cards.length ?? 0;
