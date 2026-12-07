import {
  clampSegments,
  fitText,
  fmt,
  gameSlices,
  gradient,
  prefersReducedMotion,
  setGamePrimary,
  svgEl,
  WIN_SHOW_MS,
  type GameHandle,
  type GameLabels,
} from './game-shared';

/**
 * Prize wheel drawn as inline SVG so the slice count can change and the rotor
 * can spin. Geometry and shading follow the designer's wheel_popup.svg.
 * Mirrored in popups-runtime.js (theme extensions load a single script).
 */

export interface WheelOptions {
  segments: number;
  labels: GameLabels;
  incentive: string;
  /** What the campaign's discount gives ("25% off"); the winning slice shows it. */
  prize?: string;
  seed: string;
  primary: string;
  labelSize?: number;
  hubSize?: number;
}

const SPIN_MS = 4800;
const VIEW_W = 1187;
const VIEW_H = 1168;
const CX = 577.025;
const CY = 583.915;
const R_RIM = 497.2;
const R_PLATE = 442;
const R_SLICE = 434.2;
const R_PINS = 465.2;
const R_LABEL = 315;
const PIN_COUNT = 24;
const SPIN_TURNS = 5;

let wheelCount = 0;

function point(r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)];
}

function wedge(r: number, from: number, to: number): string {
  const [x1, y1] = point(r, from);
  const [x2, y2] = point(r, to);
  return `M${fmt(CX)} ${fmt(CY)} L${fmt(x1)} ${fmt(y1)} A${r} ${r} 0 0 1 ${fmt(x2)} ${fmt(y2)} Z`;
}

function wheelDefs(p: string): SVGDefsElement {
  const defs = svgEl('defs', {});
  defs.append(
    gradient('linearGradient', `${p}rim-light`, { x1: 826.458, y1: 153.289, x2: 329.903, y2: 1014.25 }, [
      [0, 'white', 0.06],
      [0.48, 'white', 0.58],
      [1, 'white', 0.04],
    ]),
    gradient('linearGradient', `${p}rim-shade`, { x1: 329.903, y1: 1014.25, x2: 826.458, y2: 153.289 }, [
      [0, 'black', 0.44],
      [0.5, 'black', 0.04],
      [1, 'black', 0.35],
    ]),
    gradient('linearGradient', `${p}plate-shade`, { x1: 195.212, y1: 363.659, x2: 960.384, y2: 805.953 }, [
      [0, 'black', 0.38],
      [0.5, 'black', 0.03],
      [1, 'black', 0.42],
    ]),
    gradient(
      'radialGradient',
      `${p}divider-fill`,
      { cx: 0, cy: 0, r: 1, gradientTransform: `translate(${CX} ${CY}) rotate(-15) scale(433.949)` },
      [
        [0, '#E0E0E0'],
        [0.17, '#A6A6A6'],
        [0.45, '#6A6A6A'],
        [0.75, '#6A6A6A'],
        [0.97, '#7D7D7D'],
      ],
    ),
    gradient(
      'radialGradient',
      `${p}slice-shade`,
      { cx: 0, cy: 0, r: 1, gradientTransform: `translate(${CX} ${CY}) rotate(-15) scale(433.949)` },
      [
        [0, '#D2D2D2'],
        [0.28, 'white'],
        [0.55, 'white'],
        [0.6, '#F4F4F4'],
        [0.7, '#D9D9D9'],
        [0.82, '#AEAEAE'],
        [1, '#909090'],
      ],
    ),
    gradient('linearGradient', `${p}hub-light`, { x1: 631.665, y1: 491.059, x2: 524.179, y2: 677.229 }, [
      [0, 'white', 0.08],
      [0.5, 'white', 0.62],
      [1, 'white', 0.03],
    ]),
    gradient('linearGradient', `${p}hub-shade`, { x1: 550.124, y1: 481.626, x2: 604.943, y2: 686.217 }, [
      [0, 'black', 0.36],
      [0.49, 'black', 0.02],
      [1, 'black', 0.48],
    ]),
    gradient(
      'radialGradient',
      `${p}hub-face`,
      { cx: 0, cy: 0, r: 1, gradientTransform: 'matrix(-46.7297 81.2544 -81.0964 -47.0035 578.003 584.449)' },
      [
        [0, 'white', 0.7],
        [1, 'white', 0],
      ],
    ),
    gradient('linearGradient', `${p}pointer-light`, { x1: 574.834, y1: 62.95, x2: 574.834, y2: 192.211 }, [
      [0, 'white', 0.12],
      [0.5, 'white', 0.5],
      [1, 'white', 0.02],
    ]),
    gradient('linearGradient', `${p}pointer-shade`, { x1: 574.834, y1: 192.211, x2: 574.834, y2: 62.95 }, [
      [0, 'black', 0.52],
      [0.55, 'black', 0.04],
      [1, 'black', 0.25],
    ]),
  );
  return defs;
}

const POINTER_PATH =
  'M574.834 62.9497C557.409 62.9497 540.301 65.8011 523.668 71.3453C523.668 71.3453 572.775 187.142 574.834 192.211C576.893 187.142 626 71.3453 626 71.3453C609.367 65.8011 592.259 62.9497 574.834 62.9497Z';
const POINTER_SHADE_PATH =
  'M574.834 65.4761C558.771 65.4761 543.001 68.1347 527.668 73.3042C527.668 73.3042 572.936 181.274 574.834 186C576.732 181.274 622 73.3042 622 73.3042C606.667 68.1347 590.897 65.4761 574.834 65.4761Z';

const PRIMARY = 'var(--aip-game-primary)';
const SECONDARY = 'var(--aip-game-secondary)';

function circle(r: number, fill: string, cls?: string): SVGCircleElement {
  const el = svgEl('circle', { cx: CX, cy: CY, r, fill });
  if (cls) el.setAttribute('class', cls);
  return el;
}

export function createWheel(opts: WheelOptions): GameHandle {
  wheelCount += 1;
  const p = `aip-wheel-${wheelCount}-`;
  const n = clampSegments(opts.segments);
  const slices = gameSlices(n, opts.labels, opts.incentive, opts.seed, opts.prize);
  const angle = 360 / n;
  const labelSize = opts.labelSize || 26;
  const hubSize = opts.hubSize || 36;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
    class: 'aip-design-image aip-design-game aip-game aip-game-wheel',
    role: 'img',
    'aria-label': slices.texts.join(', '),
  });
  svg.style.setProperty('--aip-game-secondary', '#FFFFFF');
  setGamePrimary(svg, opts.primary);
  svg.appendChild(wheelDefs(p));

  svg.append(
    circle(R_RIM, PRIMARY),
    circle(R_RIM, `url(#${p}rim-light)`, 'aip-game-light'),
    circle(R_RIM, `url(#${p}rim-shade)`, 'aip-game-shade'),
    circle(R_PLATE, SECONDARY),
    circle(R_PLATE, `url(#${p}plate-shade)`, 'aip-game-shade'),
  );

  const rotor = svgEl('g', { class: 'aip-wheel-rotor' });
  const odd = n % 2 === 1;
  const slicePaths: SVGPathElement[] = [];
  for (let i = 0; i < n; i += 1) {
    const center = -90 + i * angle;
    const onPrimary = i % 2 === 0;
    const path = svgEl('path', {
      d: wedge(R_SLICE, center - angle / 2, center + angle / 2),
      fill: onPrimary ? PRIMARY : SECONDARY,
    });
    // An odd count would put two primary slices side by side; lighten the last.
    if (odd && i === n - 1) path.setAttribute('fill-opacity', '0.72');
    slicePaths.push(path);
    rotor.appendChild(path);
  }
  rotor.appendChild(circle(R_SLICE, `url(#${p}slice-shade)`, 'aip-game-shade'));

  const dividers: string[] = [];
  for (let i = 0; i < n; i += 1) {
    const edge = -90 + i * angle - angle / 2;
    const half = (4 / R_SLICE) * (180 / Math.PI);
    const [x1, y1] = point(R_SLICE, edge - half);
    const [x2, y2] = point(R_SLICE, edge + half);
    dividers.push(
      `M${fmt(x1)} ${fmt(y1)} A${R_SLICE} ${R_SLICE} 0 0 1 ${fmt(x2)} ${fmt(y2)} L${fmt(CX)} ${fmt(CY)} Z`,
    );
  }
  rotor.appendChild(
    svgEl('path', { d: dividers.join(' '), fill: `url(#${p}divider-fill)`, class: 'aip-game-shade' }),
  );

  const winHighlight = svgEl('path', {
    d: wedge(R_SLICE, -90 + slices.win * angle - angle / 2, -90 + slices.win * angle + angle / 2),
    fill: 'none',
    stroke: '#FFD34D',
    'stroke-width': 14,
    'stroke-linejoin': 'round',
    class: 'aip-game-win',
  });
  rotor.appendChild(winHighlight);

  for (let i = 0; i < n; i += 1) {
    const center = -90 + i * angle;
    const [x, y] = point(R_LABEL, center);
    const onPrimary = i % 2 === 0;
    const text = svgEl('text', {
      x: fmt(x),
      y: fmt(y),
      transform: `rotate(${fmt(center)} ${fmt(x)} ${fmt(y)})`,
      fill: onPrimary ? 'var(--aip-game-on-primary)' : PRIMARY,
      'font-size': labelSize,
      'font-weight': 700,
      'font-family': 'Arial, sans-serif',
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
    });
    text.textContent = slices.texts[i];
    fitText(text, slices.texts[i], labelSize, 290);
    rotor.appendChild(text);
  }
  svg.appendChild(rotor);

  const pins = svgEl('g', {});
  for (let i = 0; i < PIN_COUNT; i += 1) {
    const [x, y] = point(R_PINS, (360 / PIN_COUNT) * i);
    pins.appendChild(svgEl('circle', { cx: fmt(x), cy: fmt(y), r: 9.3, fill: SECONDARY }));
  }
  svg.appendChild(pins);

  svg.append(
    circle(107.5, SECONDARY),
    circle(101.5, PRIMARY),
    circle(101.5, `url(#${p}hub-light)`, 'aip-game-light'),
    circle(101.5, `url(#${p}hub-shade)`, 'aip-game-shade'),
    circle(93.7, `url(#${p}hub-face)`, 'aip-game-light'),
  );
  const hub = svgEl('text', {
    x: CX,
    y: CY,
    fill: 'var(--aip-game-on-primary)',
    'font-size': hubSize,
    'font-weight': 700,
    'font-family': 'Arial, sans-serif',
    'letter-spacing': 1,
    'text-anchor': 'middle',
    'dominant-baseline': 'middle',
  });
  hub.textContent = opts.labels.hub;
  fitText(hub, opts.labels.hub, hubSize, 170);
  svg.appendChild(hub);

  svg.append(
    svgEl('path', { d: POINTER_PATH, fill: PRIMARY }),
    svgEl('path', { d: POINTER_PATH, fill: `url(#${p}pointer-light)`, class: 'aip-game-light' }),
    svgEl('path', { d: POINTER_SHADE_PATH, fill: `url(#${p}pointer-shade)`, class: 'aip-game-shade' }),
  );

  const rotate = (deg: number) => rotor.setAttribute('transform', `rotate(${fmt(deg)} ${CX} ${CY})`);
  let played: Promise<void> | null = null;

  const play = () => {
    if (played) return played;
    // Land the winning slice under the pointer, a little off its centre.
    const jitter = (Math.random() - 0.5) * angle * 0.5;
    const target = SPIN_TURNS * 360 + ((360 - slices.win * angle) % 360) + jitter;
    played = new Promise<void>((resolve) => {
      const finish = () => {
        rotate(target);
        svg.classList.add('is-won');
        window.setTimeout(resolve, WIN_SHOW_MS);
      };
      if (prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
        finish();
        return;
      }
      const start = performance.now();
      const frame = (now: number) => {
        const t = Math.min(1, (now - start) / SPIN_MS);
        const eased = 1 - Math.pow(1 - t, 3);
        rotate(target * eased);
        if (t < 1) requestAnimationFrame(frame);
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
