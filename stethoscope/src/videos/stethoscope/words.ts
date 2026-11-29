// words.ts — word timing lookup for the stethoscope story (foundation module,
// storyboard-independent: any story.ts imports its anchors from here).
//
// THE TEMPLATE BUG, FIXED: the rail template's norm() was
//   w.toLowerCase().replace(/[^a-z0-9]/g, "")
// which strips EVERY Arabic letter — every Arabic word normalised to "" and
// all anchors silently matched the first word of the beat. The norm() below
// is Arabic-aware: it strips harakat/diacritics and tatweel, unifies the
// alef/hamza/ya/ta-marbuta variants, and keeps the Arabic block + Latin
// letters + digits. The SAME norm is applied to words.json entries and to
// anchor text, so matching is consistent on both sides.
import WORDS from "../../../stories/stethoscope/voice/words.json";

export const FPS = 30;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

export type Word = { w: string; s: number; e: number; beat: number };
export const words = WORDS as Word[];

/** Arabic-aware normalisation (see header). Implementation by GPT Astra
 * (build-notes/astra-norm.md), adopted 2026-11-29: NFKD decomposition, strip
 * combining marks + tatweel, fold alef variants / ta marbuta / alef maksura,
 * map Arabic-Indic digits to ASCII, keep letters + numbers only. Exported
 * for the anchor verifier. */
export const norm = (w: string): string => {
  return w.normalize('NFKD').toLowerCase()
    .replace(/[\p{M}ـ]/gu, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[٠-٩۰-۹]/g, d => String(d.charCodeAt(0)& 15))
    .replace(/[^\p{L}\p{N}]/gu, '');
}; // keep Arabic block (U+0600-U+06FF), Latin, digits

export const find = (beat: number, text: string, k: number) => {
  const n = norm(text);
  if (!n) throw new Error(`words.ts: anchor "${text}" normalises to empty`);
  let c = 0;
  for (const w of words) if (w.beat === beat && norm(w.w) === n && ++c === k) return w;
  throw new Error(`words.ts: word "${text}" #${k} not in line ${beat} of words.json`);
};
/** frame where the k-th occurrence of `text` inside script line `beat` begins / ends */
export const B = (beat: number, text: string, k = 1) => Math.round(find(beat, text, k).s * FPS);
export const BE = (beat: number, text: string, k = 1) => Math.round(find(beat, text, k).e * FPS);
/** the k-th occurrence of `text` anywhere in the narration */
export const W = (text: string, k = 1) => {
  const n = norm(text);
  let c = 0;
  for (const w of words) if (norm(w.w) === n && ++c === k) return Math.round(w.s * FPS);
  throw new Error(`words.ts: word "${text}" #${k} not in words.json`);
};
export const LEADF = 2;
/** mouth opening 0..1 while line `beat` is being spoken (about one flap per syllable, 0.17 s) */
export const talkAt = (beat: number, f: number) => {
  const t = f / FPS;
  for (const w of words) if (w.beat === beat && t >= w.s && t < w.e) { const n = Math.max(1, Math.round((w.e - w.s) / 0.17)); return Math.abs(Math.sin(Math.PI * ((t - w.s) / (w.e - w.s)) * n)); }
  return 0;
};
/** frames where each word of line `beat` starts (the talk drive keys head nods and tilts on them) */
export const wordFrames = (beat: number) => words.filter((w) => w.beat === beat).map((w) => Math.round(w.s * FPS));
export const VOICE_END = Math.round(words[words.length - 1].e * FPS);
