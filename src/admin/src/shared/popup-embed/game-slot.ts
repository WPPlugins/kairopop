import {
  clampSegments,
  fitText,
  fmt,
  gameSlices,
  gradient,
  prefersReducedMotion,
  seededRandom,
  setGamePrimary,
  shuffled,
  svgEl,
  WIN_SHOW_MS,
  type GameHandle,
  type GameLabels,
} from './game-shared';

/**
 * Three-reel slot machine drawn as inline SVG. Every reel carries the same
 * labels in a different order and stops on the winning label, so the payline
 * shows the campaign's discount three times. Frame, reels and lever follow the
 * designer's slot_game_popup.svg. Mirrored in popups-runtime.js.
 */

export interface SlotOptions {
  segments: number;
  labels: GameLabels;
  incentive: string;
  /** What the campaign's discount gives ("25% off"); the winning slice shows it. */
  prize?: string;
  seed: string;
  primary: string;
  labelSize?: number;
}

const VIEW_W = 954;
const VIEW_H = 559;
/** Vertical centre of the reel window: the payline. */
const PAYLINE = 292.65;
const PITCH = 122.5;
const CELL_W = 210.77;
const CELL_H = 115;
const REEL_DX = [0, 260.23, 520.46];
const REEL_MS = [2400, 3100, 3800];
const REEL_TURNS = [3, 4, 5];
const CELL_COLORS = ['#edc2c1', '#e3e9bf', '#87bbb5', '#eb9853'];
/** Text colour per cell colour: the darkest tone of the same hue (contrast ≥ 4.5:1). */
const CELL_INK = ['#6b2a28', '#4a4f1c', '#1a403b', '#5c2c0c'];

const LEVER_ARM =
  'M904.899 40.19H920.899V282.666C920.899 291.784 913.728 299.19 904.899 299.19V40.19Z';
const LEVER_BASE = 'M921.21 282.59C921.21 291.75 913.77 299.19 904.61 299.19H860V282.59H921.22H921.21Z';

let slotCount = 0;

const GOLD: [number, string][] = [
  [0, '#CA9D44'],
  [0.23, '#946005'],
  [0.52, '#F8E7AE'],
  [0.77, '#A67400'],
  [1, '#895900'],
];
const CHROME: [number, string][] = [
  [0, '#242424'],
  [0.18, '#7B7B7B'],
  [0.33, '#C2C2C2'],
  [0.44, '#EEEEEE'],
  [0.5, 'white'],
  [0.6, '#D9D9D9'],
  [0.81, '#7A7A7A'],
  [1, '#252525'],
];

/** Bounding-box gradients, so one definition serves every reel. */
function boxGradient(id: string, vertical: boolean, stops: [number, string][]): SVGElement {
  const el = gradient(
    'linearGradient',
    id,
    vertical ? { x1: 0, y1: 1, x2: 0, y2: 0 } : { x1: 0, y1: 0, x2: 1, y2: 0 },
    stops,
  );
  el.setAttribute('gradientUnits', 'objectBoundingBox');
  return el;
}

function slotDefs(p: string): SVGDefsElement {
  const defs = svgEl('defs', {});
  defs.append(
    boxGradient(`${p}bar`, true, [
      [0, '#B3B3B3'],
      [0.5, '#F2F2F2'],
      [1, '#B3B3B3'],
    ]),
    boxGradient(`${p}chrome`, true, CHROME),
    boxGradient(`${p}frame`, false, [
      [0, '#F2F2F2'],
      [1, '#B3B3B3'],
    ]),
    boxGradient(`${p}gold`, false, GOLD),
    boxGradient(`${p}gold-v`, true, GOLD),
    boxGradient(`${p}track`, true, [
      [0, '#969696'],
      [0.5, '#F2F2F2'],
      [1, '#969696'],
    ]),
    gradient(
      'radialGradient',
      `${p}knob`,
      { cx: 0, cy: 0, r: 1, gradientTransform: 'translate(913.2 40.5) scale(40.5)' },
      [
        [0, '#FF0000'],
        [1, '#610000'],
      ],
    ),
  );
  return defs;
}

function rect(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
): SVGRectElement {
  return svgEl('rect', { x: fmt(x), y: fmt(y), width: fmt(w), height: fmt(h), rx: fmt(r), fill });
}

export function createSlot(opts: SlotOptions): GameHandle {
  slotCount += 1;
  const p = `aip-slot-${slotCount}-`;
  const n = clampSegments(opts.segments);
  const slices = gameSlices(n, opts.labels, opts.incentive, opts.seed, opts.prize);
  const labelSize = opts.labelSize || 22;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
    class: 'aip-design-image aip-design-game aip-game aip-game-slot',
    role: 'img',
    'aria-label': slices.texts.join(', '),
  });
  setGamePrimary(svg, opts.primary);
  svg.appendChild(slotDefs(p));

  // Chrome bar behind the reels.
  svg.append(rect(0, 144, 860.44, 297.1, 39.6, `url(#${p}bar)`));
  const barShine = rect(0, 144, 860.44, 297.1, 37.7, `url(#${p}chrome)`);
  barShine.style.mixBlendMode = 'overlay';
  svg.append(barShine);

  // Per reel: the cell strip under the cylinder shade, the text strip above it.
  const strips: SVGGElement[][] = [];
  const starts: number[] = [];
  const stops: number[] = [];

  REEL_DX.forEach((dx, r) => {
    svg.append(
      rect(44 + dx, 27, 252.77, 531.31, 37.49, `url(#${p}frame)`),
      rect(45.9 + dx, 29.19, 248.97, 526.91, 34.99, `url(#${p}gold)`),
      rect(53.49 + dx, 37.98, 233.79, 509.34, 24.99, '#946005'),
      rect(57.28 + dx, 42.38, 226.2, 500.55, 19.99, `url(#${p}track)`),
    );

    const clipId = `${p}clip-${r}`;
    const clip = svgEl('clipPath', { id: clipId });
    clip.appendChild(rect(57.28 + dx, 42.38, 226.2, 500.55, 19.99, '#000'));
    svg.appendChild(clip);

    // Each reel shows the labels in its own seeded order, so rows next to the payline differ.
    const indices = Array.from({ length: n }, (_, i) => i);
    const order = r === 0 ? indices : shuffled(indices, seededRandom(`${opts.seed}:${n}:reel${r}`));
    const win = order.indexOf(slices.win);
    const start = n + ((win + 1 + (r % (n - 1))) % n);
    let stop = start + n * REEL_TURNS[r];
    while (stop % n !== win) stop += 1;
    starts.push(start);
    stops.push(stop);

    const reelWindow = svgEl('g', { 'clip-path': `url(#${clipId})` });
    const textWindow = svgEl('g', { 'clip-path': `url(#${clipId})` });
    const strip = svgEl('g', {});
    const textStrip = svgEl('g', {});
    for (let k = 0; k <= stop + 3; k += 1) {
      const label = order[k % n];
      const cy = PAYLINE - k * PITCH;
      strip.appendChild(
        rect(65 + dx, cy - CELL_H / 2, CELL_W, CELL_H, 4.65, CELL_COLORS[label % CELL_COLORS.length]),
      );
      const text = svgEl('text', {
        x: fmt(170.385 + dx),
        y: fmt(cy),
        fill: CELL_INK[label % CELL_INK.length],
        'font-size': labelSize,
        'font-weight': 700,
        'font-family': 'Arial, sans-serif',
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
      });
      text.textContent = slices.texts[label];
      fitText(text, slices.texts[label], labelSize, 190);
      textStrip.appendChild(text);
    }
    reelWindow.appendChild(strip);
    textWindow.appendChild(textStrip);
    svg.appendChild(reelWindow);
    strips.push([strip, textStrip]);

    const shade = rect(57 + dx, 42, 226.2, 500.55, 20, `url(#${p}chrome)`);
    shade.setAttribute('fill-opacity', '0.5');
    shade.style.mixBlendMode = 'luminosity';
    shade.style.pointerEvents = 'none';
    svg.appendChild(shade);
    svg.appendChild(textWindow);

    svg.appendChild(
      svgEl('rect', {
        x: fmt(61 + dx),
        y: fmt(PAYLINE - 61.5),
        width: fmt(CELL_W + 8),
        height: 123,
        rx: 8,
        fill: 'none',
        stroke: '#FFD34D',
        'stroke-width': 6,
        class: 'aip-game-win',
      }),
    );
  });

  // Payline markers take the campaign colour.
  svg.append(
    svgEl('path', {
      d: `M10 ${fmt(PAYLINE - 16)} L36 ${fmt(PAYLINE)} L10 ${fmt(PAYLINE + 16)} Z`,
      fill: 'var(--aip-game-primary)',
    }),
    svgEl('path', {
      d: `M852 ${fmt(PAYLINE - 16)} L826 ${fmt(PAYLINE)} L852 ${fmt(PAYLINE + 16)} Z`,
      fill: 'var(--aip-game-primary)',
    }),
    svgEl('path', { d: LEVER_ARM, fill: `url(#${p}gold)` }),
    svgEl('path', { d: LEVER_BASE, fill: `url(#${p}gold-v)` }),
    svgEl('circle', { cx: 913.2, cy: 40.5, r: 40.5, fill: `url(#${p}knob)` }),
  );

  const place = (r: number, k: number) => {
    for (const layer of strips[r]) layer.setAttribute('transform', `translate(0 ${fmt(k * PITCH)})`);
  };
  starts.forEach((k, r) => place(r, k));
  let played: Promise<void> | null = null;

  const play = () => {
    if (played) return played;
    played = new Promise<void>((resolve) => {
      const finish = () => {
        stops.forEach((k, r) => place(r, k));
        svg.classList.add('is-won');
        window.setTimeout(resolve, WIN_SHOW_MS);
      };
      if (prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
        finish();
        return;
      }
      const begin = performance.now();
      const frame = (now: number) => {
        let running = false;
        stops.forEach((stop, r) => {
          const t = Math.min(1, (now - begin) / REEL_MS[r]);
          // Ease out with a slight overshoot, like a reel settling into place.
          const back = 0.9;
          const u = t - 1;
          const eased = 1 + (back + 1) * u * u * u + back * u * u;
          place(r, starts[r] + (stop - starts[r]) * eased);
          if (t < 1) running = true;
        });
        if (running) requestAnimationFrame(frame);
        else finish();
      };
      requestAnimationFrame(frame);
    });
    return played;
  };

  return {
    el: svg,
    play,
    prize: slices.texts[slices.win],
    setPrimary: (color: string) => setGamePrimary(svg, color),
  };
}
