import { contrastingText } from '@core/types/campaign';

/**
 * Shared pieces of the storefront games (wheel, slot): slice copy, SVG helpers, colours.
 * Mirrored in popups-runtime.js (theme extensions load a single script).
 */

export interface GameLabels {
  /** Discount label pattern; `{n}` is the percentage. */
  rate: string;
  neutral: string[];
  hub: string;
  /** Scratch card hint, e.g. "Scratch here". */
  scratch?: string;
}

export interface GameSlices {
  texts: string[];
  win: number;
}

export interface GameHandle {
  el: SVGSVGElement | HTMLElement;
  /** Spin to the winning slice; resolves once the win has been shown. */
  play: () => Promise<void>;
  /** Text on the winning slice, for the success view when the reward has no label. */
  prize: string;
  setPrimary: (color: string) => void;
}

export const GAME_SEGMENTS_MIN = 3;
export const GAME_SEGMENTS_MAX = 10;
const DECOY_RATES = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70];
const NEUTRAL_SHARE = 0.4;
const WIN_LABEL_MAX = 18;

export const SVG_NS = 'http://www.w3.org/2000/svg';
export const WIN_SHOW_MS = 1400;

export function clampSegments(value: unknown, fallback = GAME_SEGMENTS_MAX): number {
  const n = typeof value === 'number' && Number.isInteger(value) ? value : fallback;
  return Math.min(GAME_SEGMENTS_MAX, Math.max(GAME_SEGMENTS_MIN, n));
}

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: small seeded PRNG so preview and storefront draw the same wheel. */
export function seededRandom(seed: string): () => number {
  let a = hashSeed(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(list: T[], rand: () => number): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function incentiveRate(incentive: string): number | null {
  const match = /(\d{1,2})\s*%|%\s*(\d{1,2})/.exec(incentive);
  if (!match) return null;
  const n = Number(match[1] || match[2]);
  return n > 0 ? n : null;
}

/**
 * Slice texts for a game: the prize (what the campaign's discount gives, e.g.
 * "25% off") on the winning slice, falling back to the incentive's rate when
 * the reward is unknown; other rates and neutral phrases on the rest. The
 * discount code itself never shows in the game. Neutral slices never touch.
 */
export function gameSlices(
  segments: number,
  labels: GameLabels,
  incentive: string,
  seed: string,
  prize = '',
): GameSlices {
  const n = clampSegments(segments);
  const rand = seededRandom(`${seed}:${n}`);
  const winPrize = prize.trim();
  const winRate = incentiveRate(winPrize || incentive);
  const rateText = (rate: number) => labels.rate.replace('{n}', String(rate));
  let winText = winPrize || (winRate != null ? rateText(winRate) : incentive.trim());
  if (!winText) winText = rateText(10);
  if (winText.length > WIN_LABEL_MAX) winText = `${winText.slice(0, WIN_LABEL_MAX - 1)}…`;

  const neutralCount = Math.round(n * NEUTRAL_SHARE);
  const step = n / neutralCount;
  const offset = Math.floor(rand() * n);
  const neutralAt = new Set<number>();
  for (let k = 0; k < neutralCount; k += 1) neutralAt.add((offset + Math.floor(k * step)) % n);

  const open: number[] = [];
  for (let i = 0; i < n; i += 1) if (!neutralAt.has(i)) open.push(i);
  const win = open[Math.floor(rand() * open.length)];

  const neutral = shuffled(labels.neutral, rand);
  // A rate the popup copy promises never shows up as a losing slice.
  const copyRate = incentiveRate(incentive);
  const rates = shuffled(
    DECOY_RATES.filter((rate) => rate !== winRate && rate !== copyRate),
    rand,
  );
  const texts: string[] = [];
  let ni = 0;
  let ri = 0;
  for (let i = 0; i < n; i += 1) {
    if (i === win) texts.push(winText);
    else if (neutralAt.has(i)) texts.push(neutral[ni++ % neutral.length]);
    else texts.push(rateText(rates[ri++ % rates.length]));
  }
  return { texts, win };
}

export function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const key of Object.keys(attrs)) el.setAttribute(key, String(attrs[key]));
  return el;
}

export function fmt(n: number): string {
  return n.toFixed(3);
}

export function gradient(
  tag: 'linearGradient' | 'radialGradient',
  id: string,
  attrs: Record<string, string | number>,
  stops: [number, string, number?][],
): SVGElement {
  const el = svgEl(tag, { id, gradientUnits: 'userSpaceOnUse', ...attrs });
  for (const [offset, color, opacity] of stops) {
    const stop = svgEl('stop', { offset, 'stop-color': color });
    if (opacity != null) stop.setAttribute('stop-opacity', String(opacity));
    el.appendChild(stop);
  }
  return el;
}

/** Shrink a label that would run past the slice edge. */
export function fitText(el: SVGTextElement, text: string, size: number, room: number) {
  const estimate = text.length * size * 0.58;
  if (estimate <= room) return;
  el.setAttribute('textLength', String(room));
  el.setAttribute('lengthAdjust', 'spacingAndGlyphs');
}

export function setGamePrimary(svg: Element, color: string) {
  if (!(svg instanceof SVGElement || svg instanceof HTMLElement) || !color) return;
  svg.style.setProperty('--aip-game-primary', color);
  svg.style.setProperty('--aip-game-on-primary', contrastingText(color));
}

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

