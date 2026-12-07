import {
  clampSegments,
  fitText,
  fmt,
  gameSlices,
  setGamePrimary,
  svgEl,
  type GameHandle,
  type GameLabels,
} from './game-shared';

/**
 * Scratch card: the designer's ticket frame (strecth_card_frame.svg) with a
 * generated grid of cells on top and a canvas foil the shopper scratches off.
 * The prize is fixed, so the first cell the shopper touches takes it and only
 * that cell can finish the game: what they scratch open is always the prize.
 * Once it is CELL_REVEAL_AT scratched, every cell shows, the winning cell is
 * highlighted, and the success view follows. Mirrored in popups-runtime.js.
 */

export interface ScratchOptions {
  segments: number;
  labels: GameLabels;
  incentive: string;
  /** What the campaign's discount gives ("25% off"); the winning slice shows it. */
  prize?: string;
  seed: string;
  primary: string;
  labelSize?: number;
  /** Frame artwork (header, scalloped ticket, pins) as an image URL. */
  frame?: string;
}

const VIEW_W = 874;
const VIEW_H = 659;
/** Cell area inside the ticket, in frame units. */
const AREA = { x: 56, y: 167, w: 761, h: 421 };
const GAP_X = 11;
const GAP_Y = 17;
const CELL_COLORS = ['#edc2c1', '#e3e9bf', '#87bbb5', '#eb9853'];
/** Text colour per cell colour: the darkest tone of the same hue (contrast ≥ 4.5:1). */
const CELL_INK = ['#6b2a28', '#4a4f1c', '#1a403b', '#5c2c0c'];
/** Foil overhang past each cell edge, in frame units. */
const FOIL_BLEED = 1.5;
const BRUSH = 26;
/** Share of the prize cell's foil scratched off that ends the game. */
const CELL_REVEAL_AT = 0.75;
/** Time to take in every revealed cell before the success view. */
const REVEAL_SHOW_MS = 2200;
/** Pixel stride when sampling the foil's alpha. */
const SAMPLE_STEP = 4;

interface Cell {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Columns per row for 3–10 cells; the last row is centred when it is short. */
function gridColumns(n: number): number {
  if (n <= 3) return n;
  if (n === 4) return 2;
  if (n <= 6) return 3;
  if (n <= 8) return 4;
  if (n === 9) return 3;
  return 5;
}

function layoutCells(n: number): Cell[] {
  const cols = gridColumns(n);
  const rows = Math.ceil(n / cols);
  const w = (AREA.w - (cols - 1) * GAP_X) / cols;
  const h = (AREA.h - (rows - 1) * GAP_Y) / rows;
  const cells: Cell[] = [];
  for (let i = 0; i < n; i += 1) {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? n - row * cols : cols;
    const col = i - row * cols;
    const offset = ((cols - inRow) * (w + GAP_X)) / 2;
    cells.push({
      x: AREA.x + offset + col * (w + GAP_X),
      y: AREA.y + row * (h + GAP_Y),
      w,
      h,
    });
  }
  return cells;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Speckled grain tile for the silver latex. A fixed LCG keeps it identical
 * across renders; specks are a few canvas px because the foil is shown at
 * roughly a third of its pixel size.
 */
function foilGrain(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const tile = document.createElement('canvas');
  tile.width = 96;
  tile.height = 96;
  const g = tile.getContext('2d');
  if (!g) return null;
  let s = 7;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < 260; i += 1) {
    const light = rand() > 0.5;
    g.fillStyle = light ? `rgba(255, 255, 255, ${0.18 + rand() * 0.22})` : `rgba(60, 64, 70, ${0.06 + rand() * 0.1})`;
    const size = 1.5 + rand() * 1.5;
    g.fillRect(rand() * 96, rand() * 96, size, size);
  }
  return ctx.createPattern(tile, 'repeat');
}

/** Silver scratch-off latex: metallic sheen, grain, a "?" print and a bevelled edge. */
function paintFoil(ctx: CanvasRenderingContext2D, cells: Cell[]) {
  ctx.clearRect(0, 0, AREA.w, AREA.h);
  const grain = foilGrain(ctx);
  for (const c of cells) {
    // Overhang the coloured cell so its anti-aliased edge never peeks through.
    const cell = { w: c.w + FOIL_BLEED * 2, h: c.h + FOIL_BLEED * 2 };
    const x = c.x - AREA.x - FOIL_BLEED;
    const y = c.y - AREA.y - FOIL_BLEED;
    ctx.save();
    roundedRect(ctx, x, y, cell.w, cell.h, 5);
    ctx.clip();

    // Metallic banding along the diagonal, like light across real foil.
    const sheen = ctx.createLinearGradient(x, y, x + cell.w, y + cell.h);
    sheen.addColorStop(0, '#A7ACB2');
    sheen.addColorStop(0.28, '#E9EBEE');
    sheen.addColorStop(0.46, '#B9BDC3');
    sheen.addColorStop(0.7, '#F4F5F7');
    sheen.addColorStop(1, '#9DA2A8');
    ctx.fillStyle = sheen;
    ctx.fillRect(x, y, cell.w, cell.h);

    if (grain) {
      ctx.fillStyle = grain;
      ctx.fillRect(x, y, cell.w, cell.h);
    }

    // Repeated "?" print, tilted and staggered as on lottery tickets.
    ctx.save();
    ctx.translate(x + cell.w / 2, y + cell.h / 2);
    ctx.rotate(-0.35);
    ctx.font = '900 54px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(84, 90, 98, 0.3)';
    const reach = Math.hypot(cell.w, cell.h) / 2 + 60;
    for (let row = 0, py = -reach; py < reach; row += 1, py += 64) {
      for (let px = -reach + (row % 2) * 40; px < reach; px += 80) ctx.fillText('?', px, py);
    }
    ctx.restore();

    // Bevel: lit top-left edge, shaded bottom-right edge.
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + cell.h - 6);
    ctx.lineTo(x + 2, y + 2);
    ctx.lineTo(x + cell.w - 6, y + 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(70, 74, 80, 0.45)';
    ctx.beginPath();
    ctx.moveTo(x + cell.w - 2, y + 6);
    ctx.lineTo(x + cell.w - 2, y + cell.h - 2);
    ctx.lineTo(x + 6, y + cell.h - 2);
    ctx.stroke();
    ctx.restore();

    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(40, 42, 46, 0.35)';
    roundedRect(ctx, x + 0.75, y + 0.75, cell.w - 1.5, cell.h - 1.5, 5);
    ctx.stroke();
  }
}

/** Pointing-hand glyph for the hint pill (Lucide "pointer", ISC). */
const HAND_PATHS = [
  'M22 14a8 8 0 0 1-8 8',
  'M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2',
  'M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1',
  'M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10',
  'M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15',
];

/** "Scratch here" pill under the ticket, so the hint never sits on one cell. */
function hintPill(text: string): HTMLElement {
  const pill = document.createElement('div');
  pill.className = 'aip-scratch-hint';
  pill.setAttribute('aria-hidden', 'true');
  const icon = svgEl('svg', {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    class: 'aip-scratch-hint-icon',
  });
  for (const d of HAND_PATHS) icon.appendChild(svgEl('path', { d }));
  const label = document.createElement('span');
  label.textContent = text;
  pill.append(icon, label);
  return pill;
}

/** Foil pixels still covering each cell (sampled). */
function foilLeft(ctx: CanvasRenderingContext2D, cells: Cell[]): number[] {
  const data = ctx.getImageData(0, 0, AREA.w, AREA.h).data;
  return cells.map((c) => {
    const x0 = Math.max(0, Math.floor(c.x - AREA.x - FOIL_BLEED));
    const y0 = Math.max(0, Math.floor(c.y - AREA.y - FOIL_BLEED));
    const x1 = Math.min(AREA.w, Math.ceil(c.x - AREA.x + c.w + FOIL_BLEED));
    const y1 = Math.min(AREA.h, Math.ceil(c.y - AREA.y + c.h + FOIL_BLEED));
    let covered = 0;
    for (let y = y0; y < y1; y += SAMPLE_STEP) {
      for (let x = x0; x < x1; x += SAMPLE_STEP) if (data[(y * AREA.w + x) * 4 + 3] > 0) covered += 1;
    }
    return covered;
  });
}

/** Index of the cell under (or within a brush of) a foil point, or -1. */
function cellAt(cells: Cell[], pt: { x: number; y: number }): number {
  let best = -1;
  let bestDist = BRUSH;
  cells.forEach((c, i) => {
    const dx = Math.max(c.x - AREA.x - pt.x, 0, pt.x - (c.x - AREA.x + c.w));
    const dy = Math.max(c.y - AREA.y - pt.y, 0, pt.y - (c.y - AREA.y + c.h));
    const dist = Math.hypot(dx, dy);
    if (dist <= bestDist) {
      best = i;
      bestDist = dist;
    }
  });
  return best;
}

export function createScratch(opts: ScratchOptions): GameHandle {
  const n = clampSegments(opts.segments);
  const slices = gameSlices(n, opts.labels, opts.incentive, opts.seed, opts.prize);
  const labelSize = opts.labelSize || 26;
  const cells = layoutCells(n);
  const texts = slices.texts.slice();
  let winAt = slices.win;

  const root = document.createElement('div');
  root.className = 'aip-design-game aip-game aip-game-scratch';
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', texts.join(', '));
  setGamePrimary(root, opts.primary);

  const stage = document.createElement('div');
  stage.className = 'aip-scratch-stage';
  root.appendChild(stage);

  if (opts.frame) {
    const frame = document.createElement('img');
    frame.className = 'aip-scratch-frame';
    frame.src = opts.frame;
    frame.alt = '';
    stage.appendChild(frame);
  }

  const svg = svgEl('svg', { viewBox: `0 0 ${VIEW_W} ${VIEW_H}`, class: 'aip-scratch-grid' });
  const shadows = svgEl('g', { opacity: 0.3 });
  const labels: SVGTextElement[] = [];
  const setLabel = (i: number) => {
    const text = labels[i];
    text.removeAttribute('textLength');
    text.removeAttribute('lengthAdjust');
    text.textContent = texts[i];
    fitText(text, texts[i], labelSize, cells[i].w - 16);
  };
  cells.forEach((cell, i) => {
    shadows.appendChild(
      svgEl('rect', {
        x: fmt(cell.x + 3.9),
        y: fmt(cell.y + 5.7),
        width: fmt(cell.w - 0.7),
        height: fmt(cell.h + 0.3),
        rx: 4,
        fill: '#222222',
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: fmt(cell.x),
        y: fmt(cell.y),
        width: fmt(cell.w),
        height: fmt(cell.h),
        rx: 4,
        fill: CELL_COLORS[i % CELL_COLORS.length],
      }),
    );
    const text = svgEl('text', {
      x: fmt(cell.x + cell.w / 2),
      y: fmt(cell.y + cell.h / 2),
      fill: CELL_INK[i % CELL_INK.length],
      'font-size': labelSize,
      'font-weight': 700,
      'font-family': 'Arial, sans-serif',
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
    });
    labels.push(text);
    setLabel(i);
    svg.appendChild(text);
  });
  svg.insertBefore(shadows, svg.firstChild);
  const winRing = svgEl('rect', {
    rx: 8,
    fill: 'none',
    stroke: '#FFD34D',
    'stroke-width': 7,
    class: 'aip-game-win',
  });
  const placeRing = () => {
    const win = cells[winAt];
    winRing.setAttribute('x', fmt(win.x - 4));
    winRing.setAttribute('y', fmt(win.y - 4));
    winRing.setAttribute('width', fmt(win.w + 8));
    winRing.setAttribute('height', fmt(win.h + 8));
  };
  placeRing();
  svg.appendChild(winRing);
  stage.appendChild(svg);

  const canvas = document.createElement('canvas');
  canvas.className = 'aip-scratch-foil';
  canvas.width = AREA.w;
  canvas.height = AREA.h;
  canvas.style.left = `${(AREA.x / VIEW_W) * 100}%`;
  canvas.style.top = `${(AREA.y / VIEW_H) * 100}%`;
  canvas.style.width = `${(AREA.w / VIEW_W) * 100}%`;
  canvas.style.height = `${(AREA.h / VIEW_H) * 100}%`;
  stage.appendChild(canvas);
  const hint = opts.labels.scratch || '';
  if (hint) root.appendChild(hintPill(hint));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx) paintFoil(ctx, cells);
  const full = ctx ? foilLeft(ctx, cells) : [];

  let played: Promise<void> | null = null;

  const play = () => {
    if (played) return played;
    played = new Promise<void>((resolve) => {
      let done = false;
      let moves = 0;
      let last: { x: number; y: number } | null = null;
      let claimed = false;

      const reveal = () => {
        if (done) return;
        done = true;
        root.classList.remove('is-active', 'is-pressing');
        root.classList.add('is-revealed', 'is-won');
        window.setTimeout(resolve, REVEAL_SHOW_MS);
      };
      if (!ctx || !full.some(Boolean)) {
        reveal();
        return;
      }

      const at = (ev: PointerEvent) => {
        const box = canvas.getBoundingClientRect();
        return {
          x: ((ev.clientX - box.left) / box.width) * AREA.w,
          y: ((ev.clientY - box.top) / box.height) * AREA.h,
        };
      };
      // The prize moves under the first cell touched, before any of it shows.
      const claim = (pt: { x: number; y: number }) => {
        if (claimed) return;
        const i = cellAt(cells, pt);
        if (i < 0) return;
        claimed = true;
        if (i === winAt) return;
        [texts[i], texts[winAt]] = [texts[winAt], texts[i]];
        setLabel(i);
        setLabel(winAt);
        winAt = i;
        placeRing();
        root.setAttribute('aria-label', texts.join(', '));
      };
      const scratch = (to: { x: number; y: number }) => {
        claim(to);
        ctx.globalCompositeOperation = 'destination-out';
        // Opaque stroke: destination-out erases by the stroke's alpha.
        ctx.strokeStyle = '#000';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = BRUSH * 2;
        ctx.beginPath();
        ctx.moveTo((last ?? to).x, (last ?? to).y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        last = to;
      };
      const check = () => {
        if (!claimed) return;
        if (!full[winAt] || 1 - foilLeft(ctx, cells)[winAt] / full[winAt] >= CELL_REVEAL_AT) reveal();
      };

      canvas.addEventListener('pointerdown', (ev) => {
        if (done) return;
        ev.preventDefault();
        canvas.setPointerCapture?.(ev.pointerId);
        root.classList.add('is-scratching', 'is-pressing');
        last = null;
        scratch(at(ev));
      });
      canvas.addEventListener('pointermove', (ev) => {
        if (done || !canvas.hasPointerCapture?.(ev.pointerId)) return;
        scratch(at(ev));
        moves += 1;
        if (moves % 8 === 0) check();
      });
      const stop = () => {
        last = null;
        root.classList.remove('is-pressing');
        if (!done) check();
      };
      canvas.addEventListener('pointerup', stop);
      canvas.addEventListener('pointercancel', stop);
      // Keyboard and switch users reveal the card without scratching.
      canvas.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          reveal();
        }
      });
      canvas.tabIndex = 0;
      canvas.setAttribute('role', 'button');
      canvas.setAttribute('aria-label', hint || texts[winAt]);
      root.classList.add('is-active');
      try {
        canvas.focus({ preventScroll: true });
      } catch {
        canvas.focus();
      }
    });
    return played;
  };

  return {
    el: root,
    play,
    prize: texts[winAt],
    setPrimary: (color: string) => setGamePrimary(root, color),
  };
}
