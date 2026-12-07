/* Inlined from src/popup-embed/render-design.ts — theme schema loads a single javascript file. */
(function (root) {
  'use strict';


  var SCALE = { small: 0.85, medium: 1, large: 1.15 };
  var LAYOUTS = { center: 1, split: 1, 'split-reverse': 1, 'image-background': 1, stack: 1 };
  var WEB_FONTS = {
    Inter: 'Inter:wght@400;500;600;700;800;900',
    Montserrat: 'Montserrat:wght@400;500;600;700;800;900',
    'Bebas Neue': 'Bebas+Neue',
    Creepster: 'Creepster',
    Fredoka: 'Fredoka:wght@400;500;600;700',
  };

  function ensureWebFont(family) {
    var query = WEB_FONTS[family];
    if (!query || typeof document === 'undefined') return;
    var id = 'aip-font-' + String(family).replace(/\s+/g, '-').toLowerCase();
    if (document.getElementById(id)) return;
    var link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' + query + '&display=swap';
    document.head.appendChild(link);
  }

  var SYSTEM_FONT_STACK =
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
  var SERIF_FONTS = { Georgia: true, 'Times New Roman': true };

  // CSS font-family value with a generic fallback; also loads known web fonts.
  function fontStack(family) {
    var name = String(family || '').trim();
    if (!name) return '';
    if (name === '-apple-system' || name === 'system-ui') return SYSTEM_FONT_STACK;
    ensureWebFont(name);
    var quoted = /^[\w-]+$/.test(name) ? name : "'" + name.replace(/'/g, '') + "'";
    return quoted + ', ' + (SERIF_FONTS[name] === true ? 'serif' : 'sans-serif');
  }

  function colorOf(design, name) {
    if (!name) return '';
    if (String(name).charAt(0) === '#') return name;
    return (design.tokens && design.tokens.colors && design.tokens.colors[name]) || '';
  }

  function radiusOf(design, name) {
    if (typeof name === 'number') return name + 'px';
    if (!name) return '';
    var token = design.tokens && design.tokens.radii && design.tokens.radii[name];
    if (typeof token === 'number') return token + 'px';
    return String(name).slice(-2) === 'px' ? name : '';
  }

  // Box value (padding, margin, size) in px, grown or shrunk with the popup size.
  function paddingOf(value, scale) {
    if (typeof value === 'number') return Math.round(value * scale) + 'px';
    if (!value || scale === 1) return value || '';
    return String(value).replace(/(\d*\.?\d+)px/g, function (_, n) {
      return Math.round(Number(n) * scale) + 'px';
    });
  }

  function scaledPx(value, scale) {
    if (typeof value !== 'number') return '';
    return Math.round(value * scale) + 'px';
  }

  function applyMobile(design) {
    var mobile = design.variants && design.variants.mobile;
    if (!mobile) return design;
    var slots = (design.slots || []).map(function (slot) {
      var patch = mobile.slots && mobile.slots[slot.id] && mobile.slots[slot.id].style;
      if (!patch) return slot;
      return Object.assign({}, slot, { style: Object.assign({}, slot.style, patch) });
    });
    return Object.assign({}, design, {
      layout: mobile.layout || design.layout,
      card: Object.assign({}, design.card, mobile.card),
      slots: slots,
    });
  }

  function applySlotStyle(el, design, style, scale) {
    if (!style) return;
    var color = colorOf(design, style.color);
    var background = colorOf(design, style.background);
    if (color) el.style.color = color;
    if (background) el.style.background = background;
    var size = scaledPx(style.size, scale);
    if (size) el.style.fontSize = size;
    if (style.weight != null && style.weight !== '') el.style.fontWeight = String(style.weight);
    if (style.align) el.style.textAlign = style.align;
    var radius = radiusOf(design, style.radius);
    if (radius) el.style.borderRadius = radius;
    var slotPadding = paddingOf(style.padding, scale);
    if (slotPadding) el.style.padding = slotPadding;
    var slotMargin = paddingOf(style.margin, scale);
    if (slotMargin) el.style.margin = slotMargin;
    if (typeof style.border === 'string' && style.border) el.style.border = style.border;
    if (typeof style.shadow === 'string' && style.shadow) el.style.boxShadow = style.shadow;
    if (typeof style.fontFamily === 'string') {
      var font = fontStack(style.fontFamily);
      if (font) el.style.fontFamily = font;
    }
    applyTextStyle(el, style, scale);
    applyHoverStyle(el, design, style.hover);
  }

  // Hover colours go through CSS variables; popups-runtime.css holds the :hover rules.
  function applyHoverStyle(el, design, hover) {
    if (!hover || typeof hover !== 'object') return;
    var keys = [];
    var color = colorOf(design, hover.color);
    if (color) {
      el.style.setProperty('--aip-hover-color', color);
      keys.push('color');
    }
    var background = colorOf(design, hover.background);
    if (background) {
      el.style.setProperty('--aip-hover-background', background);
      keys.push('background');
    }
    if (typeof hover.shadow === 'string' && hover.shadow) {
      el.style.setProperty('--aip-hover-shadow', hover.shadow);
      keys.push('shadow');
    }
    if (keys.length) el.setAttribute('data-aip-hover', keys.join(' '));
  }

  var TEXT_TRANSFORMS = { uppercase: true, lowercase: true, capitalize: true, none: true };

  // Text styles shared by every slot: unitless line height, px letter spacing.
  function applyTextStyle(el, style, scale) {
    if (typeof style.lineHeight === 'number' && style.lineHeight > 0) {
      el.style.lineHeight = String(style.lineHeight);
    }
    if (typeof style.letterSpacing === 'number') {
      el.style.letterSpacing = Math.round(style.letterSpacing * scale * 100) / 100 + 'px';
    }
    if (style.textTransform && TEXT_TRANSFORMS[style.textTransform] === true) {
      el.style.textTransform = style.textTransform;
    }
  }

  function applyLayoutStyle(el, style, scale) {
    if (!style) return;
    if (style.position === 'relative' || style.position === 'static') {
      el.style.position = style.position;
    }
    var width = paddingOf(style.width, scale);
    if (width) el.style.width = width;
    var height = paddingOf(style.height, scale);
    if (height) el.style.height = height;
    if (style.left) el.style.left = style.left;
    if (style.transform) el.style.transform = style.transform;
    if (style.transformOrigin) el.style.transformOrigin = style.transformOrigin;
    var margin = paddingOf(style.margin, scale);
    if (margin) el.style.margin = margin;
  }

  // Email marketing consent: one unchecked box per email form, required on the
  // storefront. The text comes in the store language and is not merchant-editable;
  // the privacy link follows it when there is one.
  function marketingConsentField(preview, consent) {
    var lang = (document.documentElement.lang || '').toLowerCase();
    var text = (consent && consent.text) || (lang.indexOf('tr') === 0
      ? 'Pazarlama iletileri almayı kabul ediyorum.'
      : 'I agree to receive marketing emails.');
    var label = document.createElement('label');
    label.className = 'aip-design-check aip-marketing-consent';
    var box = document.createElement('input');
    box.type = 'checkbox';
    box.name = 'marketing_consent';
    box.required = !preview;
    var span = document.createElement('span');
    span.textContent = text;
    if (consent && consent.privacyUrl) {
      var link = document.createElement('a');
      link.className = 'aip-consent-link';
      link.href = consent.privacyUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = consent.privacyLabel || 'Privacy policy';
      span.appendChild(document.createTextNode(' '));
      span.appendChild(link);
    }
    label.appendChild(box);
    label.appendChild(span);
    return label;
  }

  // Formatted money for {remaining} / {threshold} in any slot text.
  function fillAmounts(text, amounts) {
    var value = String(text || '');
    if (!amounts || value.indexOf('{') === -1) return value;
    return value.replace(/\{remaining\}/g, amounts.remaining).replace(/\{threshold\}/g, amounts.threshold);
  }

  // Seconds in a timer slot's HH:MM:SS / MM:SS text; 0 when it is not a clock.
  function timerSeconds(text) {
    var match = /^\s*(?:(\d{1,3}):)?(\d{1,2}):(\d{2})\s*$/.exec(String(text || ''));
    if (!match) return 0;
    return Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3]);
  }

  function formatTimer(seconds, withHours) {
    var s = Math.max(0, seconds);
    function pad(n) {
      return (n < 10 ? '0' : '') + n;
    }
    if (!withHours) return pad(Math.floor(s / 60)) + ':' + pad(s % 60);
    return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor((s % 3600) / 60)) + ':' + pad(s % 60);
  }

  // Counts a timer slot down to endsAt (epoch ms) once a second, keeping the
  // slot's shape. Calls onDone once at zero; returns a stop function.
  function startCountdown(el, endsAt, onDone) {
    var withHours = String(el.textContent || '').split(':').length > 2;
    var interval = null;
    function stop() {
      if (interval !== null) clearInterval(interval);
      interval = null;
    }
    function tick() {
      var left = Math.ceil((endsAt - Date.now()) / 1000);
      el.textContent = formatTimer(left, withHours);
      if (left > 0) return;
      stop();
      if (onDone) onDone();
    }
    interval = setInterval(tick, 1000);
    tick();
    return stop;
  }

  function progressBar(design, style, progress, scale) {
    var track = document.createElement('div');
    track.className = 'aip-design-progress';
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    var pct = Math.round(Math.min(1, Math.max(0, progress)) * 100);
    track.setAttribute('aria-valuenow', String(pct));
    var fill = document.createElement('div');
    fill.className = 'aip-design-progress-fill';
    fill.style.width = pct + '%';
    var spec = style || {};
    var fillColor = colorOf(design, spec.color);
    if (fillColor) fill.style.background = fillColor;
    var trackColor = colorOf(design, spec.background);
    if (trackColor) track.style.background = trackColor;
    var height = scaledPx(typeof spec.height === 'number' ? spec.height : undefined, scale);
    if (height) track.style.height = height;
    var radius = radiusOf(design, spec.radius);
    if (radius) {
      track.style.borderRadius = radius;
      fill.style.borderRadius = radius;
    }
    var margin = paddingOf(spec.margin, scale);
    if (margin) track.style.margin = margin;
    track.appendChild(fill);
    return track;
  }

  // ---- Games: shared helpers mirror src/popup-embed/game-shared.ts, the wheel game-wheel.ts ----
  var GAME_SEGMENTS_MIN = 3;
  var GAME_SEGMENTS_MAX = 10;
  var DECOY_RATES = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70];
  var NEUTRAL_SHARE = 0.4;
  var WIN_LABEL_MAX = 18;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var WHEEL = {
    w: 1187,
    h: 1168,
    cx: 577.025,
    cy: 583.915,
    rim: 497.2,
    plate: 442,
    slice: 434.2,
    pins: 465.2,
    label: 315,
    pinCount: 24,
    spinMs: 4800,
    turns: 5,
    winShowMs: 1400,
  };
  var WHEEL_PRIMARY = 'var(--aip-game-primary)';
  var WHEEL_SECONDARY = 'var(--aip-game-secondary)';
  var POINTER_PATH =
    'M574.834 62.9497C557.409 62.9497 540.301 65.8011 523.668 71.3453C523.668 71.3453 572.775 187.142 574.834 192.211C576.893 187.142 626 71.3453 626 71.3453C609.367 65.8011 592.259 62.9497 574.834 62.9497Z';
  var POINTER_SHADE_PATH =
    'M574.834 65.4761C558.771 65.4761 543.001 68.1347 527.668 73.3042C527.668 73.3042 572.936 181.274 574.834 186C576.732 181.274 622 73.3042 622 73.3042C606.667 68.1347 590.897 65.4761 574.834 65.4761Z';
  var wheelCount = 0;

  function clampSegments(value, fallback) {
    var n = typeof value === 'number' && value % 1 === 0 ? value : fallback || GAME_SEGMENTS_MAX;
    return Math.min(GAME_SEGMENTS_MAX, Math.max(GAME_SEGMENTS_MIN, n));
  }

  function hashSeed(seed) {
    var h = 2166136261;
    for (var i = 0; i < seed.length; i += 1) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // mulberry32: small seeded PRNG so preview and storefront draw the same wheel.
  function seededRandom(seed) {
    var a = hashSeed(seed);
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffled(list, rand) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i -= 1) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function incentiveRate(incentive) {
    var match = /(\d{1,2})\s*%|%\s*(\d{1,2})/.exec(incentive);
    if (!match) return null;
    var n = Number(match[1] || match[2]);
    return n > 0 ? n : null;
  }

  // The prize (what the campaign's discount gives, e.g. "25% off") on the
  // winning slice, falling back to the incentive's rate when the reward is
  // unknown; other rates and neutral phrases on the rest. The discount code
  // itself never shows in the game. Neutral slices never touch.
  function gameSlices(segments, labels, incentive, seed, prize) {
    var n = clampSegments(segments);
    var rand = seededRandom(seed + ':' + n);
    var winPrize = String(prize || '').trim();
    var winRate = incentiveRate(winPrize || incentive);
    var copyRate = incentiveRate(incentive);
    var rateText = function (rate) {
      return labels.rate.replace('{n}', String(rate));
    };
    var winText = winPrize || (winRate != null ? rateText(winRate) : String(incentive || '').trim());
    if (!winText) winText = rateText(10);
    if (winText.length > WIN_LABEL_MAX) winText = winText.slice(0, WIN_LABEL_MAX - 1) + '…';

    var neutralCount = Math.round(n * NEUTRAL_SHARE);
    var step = n / neutralCount;
    var offset = Math.floor(rand() * n);
    var neutralAt = {};
    for (var k = 0; k < neutralCount; k += 1) neutralAt[(offset + Math.floor(k * step)) % n] = true;

    var open = [];
    for (var i = 0; i < n; i += 1) if (!neutralAt[i]) open.push(i);
    var win = open[Math.floor(rand() * open.length)];

    var neutral = shuffled(labels.neutral, rand);
    var rates = shuffled(
      // A rate the popup copy promises never shows up as a losing slice.
      DECOY_RATES.filter(function (rate) {
        return rate !== winRate && rate !== copyRate;
      }),
      rand,
    );
    var texts = [];
    var ni = 0;
    var ri = 0;
    for (var s = 0; s < n; s += 1) {
      if (s === win) texts.push(winText);
      else if (neutralAt[s]) texts.push(neutral[ni++ % neutral.length]);
      else texts.push(rateText(rates[ri++ % rates.length]));
    }
    return { texts: texts, win: win };
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var key in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, key)) el.setAttribute(key, String(attrs[key]));
    }
    return el;
  }

  function wheelPoint(r, deg) {
    var rad = (deg * Math.PI) / 180;
    return [WHEEL.cx + r * Math.cos(rad), WHEEL.cy + r * Math.sin(rad)];
  }

  function fmt(n) {
    return n.toFixed(3);
  }

  function wedge(r, from, to) {
    var a = wheelPoint(r, from);
    var b = wheelPoint(r, to);
    return (
      'M' + fmt(WHEEL.cx) + ' ' + fmt(WHEEL.cy) + ' L' + fmt(a[0]) + ' ' + fmt(a[1]) +
      ' A' + r + ' ' + r + ' 0 0 1 ' + fmt(b[0]) + ' ' + fmt(b[1]) + ' Z'
    );
  }

  function gradient(tag, id, attrs, stops) {
    var all = { id: id, gradientUnits: 'userSpaceOnUse' };
    for (var key in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, key)) all[key] = attrs[key];
    }
    var el = svgEl(tag, all);
    for (var i = 0; i < stops.length; i += 1) {
      var stop = svgEl('stop', { offset: stops[i][0], 'stop-color': stops[i][1] });
      if (stops[i][2] != null) stop.setAttribute('stop-opacity', String(stops[i][2]));
      el.appendChild(stop);
    }
    return el;
  }

  function wheelDefs(p) {
    var radial = 'translate(' + WHEEL.cx + ' ' + WHEEL.cy + ') rotate(-15) scale(433.949)';
    var defs = svgEl('defs', {});
    [
      gradient('linearGradient', p + 'rim-light', { x1: 826.458, y1: 153.289, x2: 329.903, y2: 1014.25 }, [
        [0, 'white', 0.06],
        [0.48, 'white', 0.58],
        [1, 'white', 0.04],
      ]),
      gradient('linearGradient', p + 'rim-shade', { x1: 329.903, y1: 1014.25, x2: 826.458, y2: 153.289 }, [
        [0, 'black', 0.44],
        [0.5, 'black', 0.04],
        [1, 'black', 0.35],
      ]),
      gradient('linearGradient', p + 'plate-shade', { x1: 195.212, y1: 363.659, x2: 960.384, y2: 805.953 }, [
        [0, 'black', 0.38],
        [0.5, 'black', 0.03],
        [1, 'black', 0.42],
      ]),
      gradient('radialGradient', p + 'divider-fill', { cx: 0, cy: 0, r: 1, gradientTransform: radial }, [
        [0, '#E0E0E0'],
        [0.17, '#A6A6A6'],
        [0.45, '#6A6A6A'],
        [0.75, '#6A6A6A'],
        [0.97, '#7D7D7D'],
      ]),
      gradient('radialGradient', p + 'slice-shade', { cx: 0, cy: 0, r: 1, gradientTransform: radial }, [
        [0, '#D2D2D2'],
        [0.28, 'white'],
        [0.55, 'white'],
        [0.6, '#F4F4F4'],
        [0.7, '#D9D9D9'],
        [0.82, '#AEAEAE'],
        [1, '#909090'],
      ]),
      gradient('linearGradient', p + 'hub-light', { x1: 631.665, y1: 491.059, x2: 524.179, y2: 677.229 }, [
        [0, 'white', 0.08],
        [0.5, 'white', 0.62],
        [1, 'white', 0.03],
      ]),
      gradient('linearGradient', p + 'hub-shade', { x1: 550.124, y1: 481.626, x2: 604.943, y2: 686.217 }, [
        [0, 'black', 0.36],
        [0.49, 'black', 0.02],
        [1, 'black', 0.48],
      ]),
      gradient(
        'radialGradient',
        p + 'hub-face',
        { cx: 0, cy: 0, r: 1, gradientTransform: 'matrix(-46.7297 81.2544 -81.0964 -47.0035 578.003 584.449)' },
        [
          [0, 'white', 0.7],
          [1, 'white', 0],
        ],
      ),
      gradient('linearGradient', p + 'pointer-light', { x1: 574.834, y1: 62.95, x2: 574.834, y2: 192.211 }, [
        [0, 'white', 0.12],
        [0.5, 'white', 0.5],
        [1, 'white', 0.02],
      ]),
      gradient('linearGradient', p + 'pointer-shade', { x1: 574.834, y1: 192.211, x2: 574.834, y2: 62.95 }, [
        [0, 'black', 0.52],
        [0.55, 'black', 0.04],
        [1, 'black', 0.25],
      ]),
    ].forEach(function (el) {
      defs.appendChild(el);
    });
    return defs;
  }

  function wheelCircle(r, fill, cls) {
    var el = svgEl('circle', { cx: WHEEL.cx, cy: WHEEL.cy, r: r, fill: fill });
    if (cls) el.setAttribute('class', cls);
    return el;
  }

  // Shrink a label that would run past the slice edge.
  function fitText(el, text, size, room) {
    if (text.length * size * 0.58 <= room) return;
    el.setAttribute('textLength', String(room));
    el.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  }

  function wheelOnColor(hex) {
    var raw = String(hex || '').replace('#', '');
    var full = raw.length === 3 ? raw.charAt(0) + raw.charAt(0) + raw.charAt(1) + raw.charAt(1) + raw.charAt(2) + raw.charAt(2) : raw;
    if (full.length !== 6) return '#111827';
    var r = parseInt(full.slice(0, 2), 16);
    var g = parseInt(full.slice(2, 4), 16);
    var b = parseInt(full.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return '#111827';
    return (r * 299 + g * 587 + b * 114) / 1000 >= 150 ? '#111827' : '#ffffff';
  }

  function setGamePrimary(svg, color) {
    if (!svg || !color || !svg.style) return;
    svg.style.setProperty('--aip-game-primary', color);
    svg.style.setProperty('--aip-game-on-primary', wheelOnColor(color));
  }

  function prefersReducedMotion() {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      return false;
    }
  }

  function createWheel(opts) {
    wheelCount += 1;
    var p = 'aip-wheel-' + wheelCount + '-';
    var n = clampSegments(opts.segments);
    var slices = gameSlices(n, opts.labels, opts.incentive, opts.seed, opts.prize);
    var angle = 360 / n;
    var labelSize = opts.labelSize || 26;
    var hubSize = opts.hubSize || 36;
    var i;

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + WHEEL.w + ' ' + WHEEL.h,
      class: 'aip-design-image aip-design-game aip-game aip-game-wheel',
      role: 'img',
      'aria-label': slices.texts.join(', '),
    });
    svg.style.setProperty('--aip-game-secondary', '#FFFFFF');
    setGamePrimary(svg, opts.primary);
    svg.appendChild(wheelDefs(p));
    svg.appendChild(wheelCircle(WHEEL.rim, WHEEL_PRIMARY));
    svg.appendChild(wheelCircle(WHEEL.rim, 'url(#' + p + 'rim-light)', 'aip-game-light'));
    svg.appendChild(wheelCircle(WHEEL.rim, 'url(#' + p + 'rim-shade)', 'aip-game-shade'));
    svg.appendChild(wheelCircle(WHEEL.plate, WHEEL_SECONDARY));
    svg.appendChild(wheelCircle(WHEEL.plate, 'url(#' + p + 'plate-shade)', 'aip-game-shade'));

    var rotor = svgEl('g', { class: 'aip-wheel-rotor' });
    var odd = n % 2 === 1;
    for (i = 0; i < n; i += 1) {
      var mid = -90 + i * angle;
      var path = svgEl('path', {
        d: wedge(WHEEL.slice, mid - angle / 2, mid + angle / 2),
        fill: i % 2 === 0 ? WHEEL_PRIMARY : WHEEL_SECONDARY,
      });
      // An odd count would put two primary slices side by side; lighten the last.
      if (odd && i === n - 1) path.setAttribute('fill-opacity', '0.72');
      rotor.appendChild(path);
    }
    rotor.appendChild(wheelCircle(WHEEL.slice, 'url(#' + p + 'slice-shade)', 'aip-game-shade'));

    var dividers = [];
    var half = (4 / WHEEL.slice) * (180 / Math.PI);
    for (i = 0; i < n; i += 1) {
      var edge = -90 + i * angle - angle / 2;
      var a = wheelPoint(WHEEL.slice, edge - half);
      var b = wheelPoint(WHEEL.slice, edge + half);
      dividers.push(
        'M' + fmt(a[0]) + ' ' + fmt(a[1]) + ' A' + WHEEL.slice + ' ' + WHEEL.slice + ' 0 0 1 ' +
          fmt(b[0]) + ' ' + fmt(b[1]) + ' L' + fmt(WHEEL.cx) + ' ' + fmt(WHEEL.cy) + ' Z',
      );
    }
    rotor.appendChild(
      svgEl('path', { d: dividers.join(' '), fill: 'url(#' + p + 'divider-fill)', class: 'aip-game-shade' }),
    );

    var winMid = -90 + slices.win * angle;
    rotor.appendChild(
      svgEl('path', {
        d: wedge(WHEEL.slice, winMid - angle / 2, winMid + angle / 2),
        fill: 'none',
        stroke: '#FFD34D',
        'stroke-width': 14,
        'stroke-linejoin': 'round',
        class: 'aip-game-win',
      }),
    );

    for (i = 0; i < n; i += 1) {
      var center = -90 + i * angle;
      var pt = wheelPoint(WHEEL.label, center);
      var text = svgEl('text', {
        x: fmt(pt[0]),
        y: fmt(pt[1]),
        transform: 'rotate(' + fmt(center) + ' ' + fmt(pt[0]) + ' ' + fmt(pt[1]) + ')',
        fill: i % 2 === 0 ? 'var(--aip-game-on-primary)' : WHEEL_PRIMARY,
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

    var pins = svgEl('g', {});
    for (i = 0; i < WHEEL.pinCount; i += 1) {
      var pin = wheelPoint(WHEEL.pins, (360 / WHEEL.pinCount) * i);
      pins.appendChild(svgEl('circle', { cx: fmt(pin[0]), cy: fmt(pin[1]), r: 9.3, fill: WHEEL_SECONDARY }));
    }
    svg.appendChild(pins);

    svg.appendChild(wheelCircle(107.5, WHEEL_SECONDARY));
    svg.appendChild(wheelCircle(101.5, WHEEL_PRIMARY));
    svg.appendChild(wheelCircle(101.5, 'url(#' + p + 'hub-light)', 'aip-game-light'));
    svg.appendChild(wheelCircle(101.5, 'url(#' + p + 'hub-shade)', 'aip-game-shade'));
    svg.appendChild(wheelCircle(93.7, 'url(#' + p + 'hub-face)', 'aip-game-light'));
    var hub = svgEl('text', {
      x: WHEEL.cx,
      y: WHEEL.cy,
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

    svg.appendChild(svgEl('path', { d: POINTER_PATH, fill: WHEEL_PRIMARY }));
    svg.appendChild(
      svgEl('path', { d: POINTER_PATH, fill: 'url(#' + p + 'pointer-light)', class: 'aip-game-light' }),
    );
    svg.appendChild(
      svgEl('path', { d: POINTER_SHADE_PATH, fill: 'url(#' + p + 'pointer-shade)', class: 'aip-game-shade' }),
    );

    function rotate(deg) {
      rotor.setAttribute('transform', 'rotate(' + fmt(deg) + ' ' + WHEEL.cx + ' ' + WHEEL.cy + ')');
    }
    var played = null;

    function play() {
      if (played) return played;
      // Land the winning slice under the pointer, a little off its centre.
      var jitter = (Math.random() - 0.5) * angle * 0.5;
      var target = WHEEL.turns * 360 + ((360 - slices.win * angle) % 360) + jitter;
      played = new Promise(function (resolve) {
        function finish() {
          rotate(target);
          svg.classList.add('is-won');
          setTimeout(resolve, WHEEL.winShowMs);
        }
        if (prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
          finish();
          return;
        }
        var start = performance.now();
        function frame(now) {
          var t = Math.min(1, (now - start) / WHEEL.spinMs);
          var eased = 1 - Math.pow(1 - t, 3);
          rotate(target * eased);
          if (t < 1) requestAnimationFrame(frame);
          else finish();
        }
        requestAnimationFrame(frame);
      });
      return played;
    }

    return {
      el: svg,
      play: play,
      prize: slices.texts[slices.win],
      setPrimary: function (color) {
        setGamePrimary(svg, color);
      },
    };
  }

  // ---- Slot machine (mirrors src/popup-embed/game-slot.ts) ----
  var SLOT = {
    w: 954,
    h: 559,
    payline: 292.65,
    pitch: 122.5,
    cellW: 210.77,
    cellH: 115,
    reelDx: [0, 260.23, 520.46],
    reelMs: [2400, 3100, 3800],
    reelTurns: [3, 4, 5],
    cellColors: ['#edc2c1', '#e3e9bf', '#87bbb5', '#eb9853'],
    // Text colour per cell colour: the darkest tone of the same hue (contrast >= 4.5:1).
    cellInk: ['#6b2a28', '#4a4f1c', '#1a403b', '#5c2c0c'],
  };
  var LEVER_ARM =
    'M904.899 40.19H920.899V282.666C920.899 291.784 913.728 299.19 904.899 299.19V40.19Z';
  var LEVER_BASE = 'M921.21 282.59C921.21 291.75 913.77 299.19 904.61 299.19H860V282.59H921.22H921.21Z';
  var SLOT_GOLD = [
    [0, '#CA9D44'],
    [0.23, '#946005'],
    [0.52, '#F8E7AE'],
    [0.77, '#A67400'],
    [1, '#895900'],
  ];
  var SLOT_CHROME = [
    [0, '#242424'],
    [0.18, '#7B7B7B'],
    [0.33, '#C2C2C2'],
    [0.44, '#EEEEEE'],
    [0.5, 'white'],
    [0.6, '#D9D9D9'],
    [0.81, '#7A7A7A'],
    [1, '#252525'],
  ];
  var slotCount = 0;

  // Bounding-box gradients, so one definition serves every reel.
  function boxGradient(id, vertical, stops) {
    var el = gradient(
      'linearGradient',
      id,
      vertical ? { x1: 0, y1: 1, x2: 0, y2: 0 } : { x1: 0, y1: 0, x2: 1, y2: 0 },
      stops,
    );
    el.setAttribute('gradientUnits', 'objectBoundingBox');
    return el;
  }

  function slotDefs(p) {
    var defs = svgEl('defs', {});
    [
      boxGradient(p + 'bar', true, [
        [0, '#B3B3B3'],
        [0.5, '#F2F2F2'],
        [1, '#B3B3B3'],
      ]),
      boxGradient(p + 'chrome', true, SLOT_CHROME),
      boxGradient(p + 'frame', false, [
        [0, '#F2F2F2'],
        [1, '#B3B3B3'],
      ]),
      boxGradient(p + 'gold', false, SLOT_GOLD),
      boxGradient(p + 'gold-v', true, SLOT_GOLD),
      boxGradient(p + 'track', true, [
        [0, '#969696'],
        [0.5, '#F2F2F2'],
        [1, '#969696'],
      ]),
      gradient(
        'radialGradient',
        p + 'knob',
        { cx: 0, cy: 0, r: 1, gradientTransform: 'translate(913.2 40.5) scale(40.5)' },
        [
          [0, '#FF0000'],
          [1, '#610000'],
        ],
      ),
    ].forEach(function (el) {
      defs.appendChild(el);
    });
    return defs;
  }

  function slotRect(x, y, w, h, r, fill) {
    return svgEl('rect', { x: fmt(x), y: fmt(y), width: fmt(w), height: fmt(h), rx: fmt(r), fill: fill });
  }

  // Three reels with the same labels in different orders; each stops on the
  // winning label, so the payline shows the campaign's discount three times.
  function createSlot(opts) {
    slotCount += 1;
    var p = 'aip-slot-' + slotCount + '-';
    var n = clampSegments(opts.segments);
    var slices = gameSlices(n, opts.labels, opts.incentive, opts.seed, opts.prize);
    var labelSize = opts.labelSize || 22;

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + SLOT.w + ' ' + SLOT.h,
      class: 'aip-design-image aip-design-game aip-game aip-game-slot',
      role: 'img',
      'aria-label': slices.texts.join(', '),
    });
    setGamePrimary(svg, opts.primary);
    svg.appendChild(slotDefs(p));

    // Chrome bar behind the reels.
    svg.appendChild(slotRect(0, 144, 860.44, 297.1, 39.6, 'url(#' + p + 'bar)'));
    var barShine = slotRect(0, 144, 860.44, 297.1, 37.7, 'url(#' + p + 'chrome)');
    barShine.style.mixBlendMode = 'overlay';
    svg.appendChild(barShine);

    // Per reel: the cell strip under the cylinder shade, the text strip above it.
    var strips = [];
    var starts = [];
    var stops = [];

    SLOT.reelDx.forEach(function (dx, r) {
      svg.appendChild(slotRect(44 + dx, 27, 252.77, 531.31, 37.49, 'url(#' + p + 'frame)'));
      svg.appendChild(slotRect(45.9 + dx, 29.19, 248.97, 526.91, 34.99, 'url(#' + p + 'gold)'));
      svg.appendChild(slotRect(53.49 + dx, 37.98, 233.79, 509.34, 24.99, '#946005'));
      svg.appendChild(slotRect(57.28 + dx, 42.38, 226.2, 500.55, 19.99, 'url(#' + p + 'track)'));

      var clipId = p + 'clip-' + r;
      var clip = svgEl('clipPath', { id: clipId });
      clip.appendChild(slotRect(57.28 + dx, 42.38, 226.2, 500.55, 19.99, '#000'));
      svg.appendChild(clip);

      // Each reel shows the labels in its own seeded order, so rows next to the payline differ.
      var indices = [];
      for (var ix = 0; ix < n; ix += 1) indices.push(ix);
      var order = r === 0 ? indices : shuffled(indices, seededRandom(opts.seed + ':' + n + ':reel' + r));
      var win = order.indexOf(slices.win);
      var start = n + ((win + 1 + (r % (n - 1))) % n);
      var stop = start + n * SLOT.reelTurns[r];
      while (stop % n !== win) stop += 1;
      starts.push(start);
      stops.push(stop);

      var reelWindow = svgEl('g', { 'clip-path': 'url(#' + clipId + ')' });
      var textWindow = svgEl('g', { 'clip-path': 'url(#' + clipId + ')' });
      var strip = svgEl('g', {});
      var textStrip = svgEl('g', {});
      for (var k = 0; k <= stop + 3; k += 1) {
        var label = order[k % n];
        var cy = SLOT.payline - k * SLOT.pitch;
        strip.appendChild(
          slotRect(65 + dx, cy - SLOT.cellH / 2, SLOT.cellW, SLOT.cellH, 4.65, SLOT.cellColors[label % SLOT.cellColors.length]),
        );
        var text = svgEl('text', {
          x: fmt(170.385 + dx),
          y: fmt(cy),
          fill: SLOT.cellInk[label % SLOT.cellInk.length],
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

      var shade = slotRect(57 + dx, 42, 226.2, 500.55, 20, 'url(#' + p + 'chrome)');
      shade.setAttribute('fill-opacity', '0.5');
      shade.style.mixBlendMode = 'luminosity';
      shade.style.pointerEvents = 'none';
      svg.appendChild(shade);
      svg.appendChild(textWindow);

      svg.appendChild(
        svgEl('rect', {
          x: fmt(61 + dx),
          y: fmt(SLOT.payline - 61.5),
          width: fmt(SLOT.cellW + 8),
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
    var y0 = fmt(SLOT.payline - 16);
    var y1 = fmt(SLOT.payline);
    var y2 = fmt(SLOT.payline + 16);
    svg.appendChild(svgEl('path', { d: 'M10 ' + y0 + ' L36 ' + y1 + ' L10 ' + y2 + ' Z', fill: 'var(--aip-game-primary)' }));
    svg.appendChild(svgEl('path', { d: 'M852 ' + y0 + ' L826 ' + y1 + ' L852 ' + y2 + ' Z', fill: 'var(--aip-game-primary)' }));
    svg.appendChild(svgEl('path', { d: LEVER_ARM, fill: 'url(#' + p + 'gold)' }));
    svg.appendChild(svgEl('path', { d: LEVER_BASE, fill: 'url(#' + p + 'gold-v)' }));
    svg.appendChild(svgEl('circle', { cx: 913.2, cy: 40.5, r: 40.5, fill: 'url(#' + p + 'knob)' }));

    function place(r, k) {
      for (var i = 0; i < strips[r].length; i += 1) {
        strips[r][i].setAttribute('transform', 'translate(0 ' + fmt(k * SLOT.pitch) + ')');
      }
    }
    starts.forEach(function (k, r) {
      place(r, k);
    });
    var played = null;

    function play() {
      if (played) return played;
      played = new Promise(function (resolve) {
        function finish() {
          stops.forEach(function (k, r) {
            place(r, k);
          });
          svg.classList.add('is-won');
          setTimeout(resolve, WHEEL.winShowMs);
        }
        if (prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
          finish();
          return;
        }
        var begin = performance.now();
        function frame(now) {
          var running = false;
          stops.forEach(function (stop, r) {
            var t = Math.min(1, (now - begin) / SLOT.reelMs[r]);
            // Ease out with a slight overshoot, like a reel settling into place.
            var back = 0.9;
            var u = t - 1;
            var eased = 1 + (back + 1) * u * u * u + back * u * u;
            place(r, starts[r] + (stop - starts[r]) * eased);
            if (t < 1) running = true;
          });
          if (running) requestAnimationFrame(frame);
          else finish();
        }
        requestAnimationFrame(frame);
      });
      return played;
    }

    return {
      el: svg,
      play: play,
      prize: slices.texts[slices.win],
      setPrimary: function (color) {
        setGamePrimary(svg, color);
      },
    };
  }

  // ---- Scratch card (mirrors src/popup-embed/game-scratch.ts) ----
  var SCRATCH = {
    w: 874,
    h: 659,
    area: { x: 56, y: 167, w: 761, h: 421 },
    gapX: 11,
    gapY: 17,
    cellColors: ['#edc2c1', '#e3e9bf', '#87bbb5', '#eb9853'],
    // Text colour per cell colour: the darkest tone of the same hue (contrast >= 4.5:1).
    cellInk: ['#6b2a28', '#4a4f1c', '#1a403b', '#5c2c0c'],
    // Foil overhang past each cell edge, in frame units.
    foilBleed: 1.5,
    brush: 26,
    // Share of the prize cell's foil scratched off that ends the game.
    cellRevealAt: 0.75,
    // Time to take in every revealed cell before the success view.
    revealShowMs: 2200,
    // Pixel stride when sampling the foil's alpha.
    sampleStep: 4,
  };

  // Columns per row for 3–10 cells; the last row is centred when it is short.
  function gridColumns(n) {
    if (n <= 3) return n;
    if (n === 4) return 2;
    if (n <= 6) return 3;
    if (n <= 8) return 4;
    if (n === 9) return 3;
    return 5;
  }

  function layoutCells(n) {
    var area = SCRATCH.area;
    var cols = gridColumns(n);
    var rows = Math.ceil(n / cols);
    var w = (area.w - (cols - 1) * SCRATCH.gapX) / cols;
    var h = (area.h - (rows - 1) * SCRATCH.gapY) / rows;
    var cells = [];
    for (var i = 0; i < n; i += 1) {
      var row = Math.floor(i / cols);
      var inRow = row === rows - 1 ? n - row * cols : cols;
      var col = i - row * cols;
      var offset = ((cols - inRow) * (w + SCRATCH.gapX)) / 2;
      cells.push({ x: area.x + offset + col * (w + SCRATCH.gapX), y: area.y + row * (h + SCRATCH.gapY), w: w, h: h });
    }
    return cells;
  }

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Speckled grain tile for the silver latex. A fixed LCG keeps it identical
  // across renders; specks are a few canvas px because the foil is shown at
  // roughly a third of its pixel size.
  function foilGrain(ctx) {
    var tile = document.createElement('canvas');
    tile.width = 96;
    tile.height = 96;
    var g = tile.getContext('2d');
    if (!g) return null;
    var s = 7;
    function rand() {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    }
    for (var i = 0; i < 260; i += 1) {
      var light = rand() > 0.5;
      g.fillStyle = light
        ? 'rgba(255, 255, 255, ' + (0.18 + rand() * 0.22) + ')'
        : 'rgba(60, 64, 70, ' + (0.06 + rand() * 0.1) + ')';
      var size = 1.5 + rand() * 1.5;
      g.fillRect(rand() * 96, rand() * 96, size, size);
    }
    return ctx.createPattern(tile, 'repeat');
  }

  // Silver scratch-off latex: metallic sheen, grain, a "?" print and a bevelled edge.
  function paintFoil(ctx, cells) {
    var area = SCRATCH.area;
    ctx.clearRect(0, 0, area.w, area.h);
    var grain = foilGrain(ctx);
    var bleed = SCRATCH.foilBleed;
    cells.forEach(function (c) {
      // Overhang the coloured cell so its anti-aliased edge never peeks through.
      var cell = { w: c.w + bleed * 2, h: c.h + bleed * 2 };
      var x = c.x - area.x - bleed;
      var y = c.y - area.y - bleed;
      ctx.save();
      roundedRect(ctx, x, y, cell.w, cell.h, 5);
      ctx.clip();

      // Metallic banding along the diagonal, like light across real foil.
      var sheen = ctx.createLinearGradient(x, y, x + cell.w, y + cell.h);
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
      var reach = Math.hypot(cell.w, cell.h) / 2 + 60;
      for (var row = 0, py = -reach; py < reach; row += 1, py += 64) {
        for (var px = -reach + (row % 2) * 40; px < reach; px += 80) ctx.fillText('?', px, py);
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
    });
  }

  // Pointing-hand glyph for the hint pill (Lucide "pointer", ISC).
  var HAND_PATHS = [
    'M22 14a8 8 0 0 1-8 8',
    'M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2',
    'M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1',
    'M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10',
    'M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15',
  ];

  // "Scratch here" pill under the ticket, so the hint never sits on one cell.
  function hintPill(text) {
    var pill = document.createElement('div');
    pill.className = 'aip-scratch-hint';
    pill.setAttribute('aria-hidden', 'true');
    var icon = svgEl('svg', {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      class: 'aip-scratch-hint-icon',
    });
    HAND_PATHS.forEach(function (d) {
      icon.appendChild(svgEl('path', { d: d }));
    });
    var label = document.createElement('span');
    label.textContent = text;
    pill.appendChild(icon);
    pill.appendChild(label);
    return pill;
  }

  // Foil pixels still covering each cell (sampled).
  function foilLeft(ctx, cells) {
    var area = SCRATCH.area;
    var bleed = SCRATCH.foilBleed;
    var step = SCRATCH.sampleStep;
    var data = ctx.getImageData(0, 0, area.w, area.h).data;
    return cells.map(function (c) {
      var x0 = Math.max(0, Math.floor(c.x - area.x - bleed));
      var y0 = Math.max(0, Math.floor(c.y - area.y - bleed));
      var x1 = Math.min(area.w, Math.ceil(c.x - area.x + c.w + bleed));
      var y1 = Math.min(area.h, Math.ceil(c.y - area.y + c.h + bleed));
      var covered = 0;
      for (var y = y0; y < y1; y += step) {
        for (var x = x0; x < x1; x += step) if (data[(y * area.w + x) * 4 + 3] > 0) covered += 1;
      }
      return covered;
    });
  }

  // Index of the cell under (or within a brush of) a foil point, or -1.
  function cellAt(cells, pt) {
    var area = SCRATCH.area;
    var best = -1;
    var bestDist = SCRATCH.brush;
    cells.forEach(function (c, i) {
      var dx = Math.max(c.x - area.x - pt.x, 0, pt.x - (c.x - area.x + c.w));
      var dy = Math.max(c.y - area.y - pt.y, 0, pt.y - (c.y - area.y + c.h));
      var dist = Math.hypot(dx, dy);
      if (dist <= bestDist) {
        best = i;
        bestDist = dist;
      }
    });
    return best;
  }

  // The designer's ticket frame with a generated grid and a canvas foil on top.
  // The prize is fixed, so the first cell the shopper touches takes it and only
  // that cell can finish the game: what they scratch open is always the prize.
  // Once it is cellRevealAt scratched, every cell shows, the winning cell is
  // highlighted, and the success view follows.
  function createScratch(opts) {
    var area = SCRATCH.area;
    var n = clampSegments(opts.segments);
    var slices = gameSlices(n, opts.labels, opts.incentive, opts.seed, opts.prize);
    var labelSize = opts.labelSize || 26;
    var cells = layoutCells(n);
    var texts = slices.texts.slice();
    var winAt = slices.win;

    var root = document.createElement('div');
    root.className = 'aip-design-game aip-game aip-game-scratch';
    root.setAttribute('role', 'img');
    root.setAttribute('aria-label', texts.join(', '));
    setGamePrimary(root, opts.primary);

    var stage = document.createElement('div');
    stage.className = 'aip-scratch-stage';
    root.appendChild(stage);

    if (opts.frame) {
      var frame = document.createElement('img');
      frame.className = 'aip-scratch-frame';
      frame.src = opts.frame;
      frame.alt = '';
      stage.appendChild(frame);
    }

    var svg = svgEl('svg', { viewBox: '0 0 ' + SCRATCH.w + ' ' + SCRATCH.h, class: 'aip-scratch-grid' });
    var shadows = svgEl('g', { opacity: 0.3 });
    var labels = [];
    function setLabel(i) {
      var label = labels[i];
      label.removeAttribute('textLength');
      label.removeAttribute('lengthAdjust');
      label.textContent = texts[i];
      fitText(label, texts[i], labelSize, cells[i].w - 16);
    }
    cells.forEach(function (cell, i) {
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
          fill: SCRATCH.cellColors[i % SCRATCH.cellColors.length],
        }),
      );
      var text = svgEl('text', {
        x: fmt(cell.x + cell.w / 2),
        y: fmt(cell.y + cell.h / 2),
        fill: SCRATCH.cellInk[i % SCRATCH.cellInk.length],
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
    var winRing = svgEl('rect', {
      rx: 8,
      fill: 'none',
      stroke: '#FFD34D',
      'stroke-width': 7,
      class: 'aip-game-win',
    });
    function placeRing() {
      var winCell = cells[winAt];
      winRing.setAttribute('x', fmt(winCell.x - 4));
      winRing.setAttribute('y', fmt(winCell.y - 4));
      winRing.setAttribute('width', fmt(winCell.w + 8));
      winRing.setAttribute('height', fmt(winCell.h + 8));
    }
    placeRing();
    svg.appendChild(winRing);
    stage.appendChild(svg);

    var canvas = document.createElement('canvas');
    canvas.className = 'aip-scratch-foil';
    canvas.width = area.w;
    canvas.height = area.h;
    canvas.style.left = (area.x / SCRATCH.w) * 100 + '%';
    canvas.style.top = (area.y / SCRATCH.h) * 100 + '%';
    canvas.style.width = (area.w / SCRATCH.w) * 100 + '%';
    canvas.style.height = (area.h / SCRATCH.h) * 100 + '%';
    stage.appendChild(canvas);
    var hint = opts.labels.scratch || '';
    if (hint) root.appendChild(hintPill(hint));
    var ctx = canvas.getContext ? canvas.getContext('2d', { willReadFrequently: true }) : null;
    if (ctx) paintFoil(ctx, cells);
    var full = ctx ? foilLeft(ctx, cells) : [];

    var played = null;

    function play() {
      if (played) return played;
      played = new Promise(function (resolve) {
        var done = false;
        var moves = 0;
        var last = null;
        var claimed = false;

        function reveal() {
          if (done) return;
          done = true;
          root.classList.remove('is-active', 'is-pressing');
          root.classList.add('is-revealed');
          root.classList.add('is-won');
          setTimeout(resolve, SCRATCH.revealShowMs);
        }
        if (!ctx || !full.some(Boolean)) {
          reveal();
          return;
        }

        function at(ev) {
          var box = canvas.getBoundingClientRect();
          return {
            x: ((ev.clientX - box.left) / box.width) * area.w,
            y: ((ev.clientY - box.top) / box.height) * area.h,
          };
        }
        // The prize moves under the first cell touched, before any of it shows.
        function claim(pt) {
          if (claimed) return;
          var i = cellAt(cells, pt);
          if (i < 0) return;
          claimed = true;
          if (i === winAt) return;
          var swap = texts[i];
          texts[i] = texts[winAt];
          texts[winAt] = swap;
          setLabel(i);
          setLabel(winAt);
          winAt = i;
          placeRing();
          root.setAttribute('aria-label', texts.join(', '));
        }
        function scratch(to) {
          claim(to);
          var from = last || to;
          ctx.globalCompositeOperation = 'destination-out';
          // Opaque stroke: destination-out erases by the stroke's alpha.
          ctx.strokeStyle = '#000';
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.lineWidth = SCRATCH.brush * 2;
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(to.x, to.y);
          ctx.stroke();
          last = to;
        }
        function check() {
          if (!claimed) return;
          if (!full[winAt] || 1 - foilLeft(ctx, cells)[winAt] / full[winAt] >= SCRATCH.cellRevealAt) reveal();
        }

        canvas.addEventListener('pointerdown', function (ev) {
          if (done) return;
          ev.preventDefault();
          if (canvas.setPointerCapture) canvas.setPointerCapture(ev.pointerId);
          root.classList.add('is-scratching', 'is-pressing');
          last = null;
          scratch(at(ev));
        });
        canvas.addEventListener('pointermove', function (ev) {
          if (done || !canvas.hasPointerCapture || !canvas.hasPointerCapture(ev.pointerId)) return;
          scratch(at(ev));
          moves += 1;
          if (moves % 8 === 0) check();
        });
        function stop() {
          last = null;
          root.classList.remove('is-pressing');
          if (!done) check();
        }
        canvas.addEventListener('pointerup', stop);
        canvas.addEventListener('pointercancel', stop);
        // Keyboard and switch users reveal the card without scratching.
        canvas.addEventListener('keydown', function (ev) {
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
        } catch (e) {
          canvas.focus();
        }
      });
      return played;
    }

    return {
      el: root,
      play: play,
      prize: texts[winAt],
      setPrimary: function (color) {
        setGamePrimary(root, color);
      },
    };
  }

  var DISMISS_ICON =
    '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
    '<path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round"/></svg>';

  // A close_popup button reads as a text link with a close icon, never a filled button.
  function asDismissLink(button, align) {
    button.className = 'aip-design-dismiss';
    button.style.background = 'none';
    button.style.border = 'none';
    button.style.boxShadow = 'none';
    button.style.alignSelf = align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center';
    var label = document.createElement('span');
    label.textContent = button.textContent;
    button.innerHTML = DISMISS_ICON;
    button.appendChild(label);
  }

  function closeButton() {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'aip-design-close';
    button.setAttribute('aria-label', 'Close');
    button.textContent = '\u00d7';
    return button;
  }

  function slotByRole(slots, role) {
    for (var i = 0; i < slots.length; i += 1) {
      if (slots[i] && slots[i].role === role) return slots[i];
    }
    return null;
  }

  // Bar presentation of any skin: first headline, description and CTA in one row,
  // plus the email form when the skin has one. Mirrors renderBar in render-design.ts.
  // A slot's colours, corners and font for the bar; its sizes and spacing are ignored.
  function applyBarTone(el, design, style) {
    if (!style) return;
    var color = colorOf(design, style.color);
    var background = colorOf(design, style.background);
    if (color) el.style.color = color;
    if (background) el.style.background = background;
    if (style.weight != null && style.weight !== '') el.style.fontWeight = String(style.weight);
    var radius = radiusOf(design, style.radius);
    if (radius) el.style.borderRadius = radius;
    if (typeof style.border === 'string' && style.border) el.style.border = style.border;
    if (typeof style.fontFamily === 'string') {
      var font = fontStack(style.fontFamily);
      if (font) el.style.fontFamily = font;
    }
    if (style.textTransform && TEXT_TRANSFORMS[style.textTransform]) {
      el.style.textTransform = style.textTransform;
    }
  }

  function renderBar(parent, design, opts) {
    var slots = design.slots || [];
    var colors = (design.tokens && design.tokens.colors) || {};
    var assets = design.assets || {};
    parent.innerHTML = '';

    var card = document.createElement('div');
    card.className = 'aip-design-card aip-design-card--bar' + (opts.mobile ? ' aip-design-card--mobile' : '');
    var tokenFont = design.tokens && design.tokens.fontFamily ? fontStack(design.tokens.fontFamily) : '';
    if (tokenFont) card.style.fontFamily = tokenFont;
    card.style.background = colorOf(design, design.card && design.card.background) || '#ffffff';
    card.style.color = colors.text || '#111827';

    var body = document.createElement('div');
    body.className = 'aip-design-body aip-design-bar-body';
    var text = document.createElement('div');
    text.className = 'aip-design-bar-text';

    var art = slotByRole(slots, 'image');
    var artSrc = (art && art.asset && assets[art.asset] && assets[art.asset].src) || '';
    if (artSrc && design.layout === 'image-background') {
      card.style.backgroundImage = 'url("' + artSrc + '")';
      card.style.backgroundSize = 'cover';
      card.style.backgroundPosition = 'center';
    } else if (artSrc) {
      var image = document.createElement('img');
      image.className = 'aip-design-bar-image';
      image.src = artSrc;
      image.alt = '';
      body.appendChild(image);
    }

    var headlineSlot = slotByRole(slots, 'headline');
    var headline = document.createElement('p');
    headline.className = 'aip-design-headline';
    headline.textContent = fillAmounts(opts.headline || (headlineSlot && headlineSlot.text) || '', opts.amounts);
    applyBarTone(headline, design, headlineSlot && headlineSlot.style);
    if (headline.textContent) text.appendChild(headline);
    var descriptionSlot = slotByRole(slots, 'description');
    var description = opts.incentive || (descriptionSlot && descriptionSlot.text) || '';
    if (description) {
      var incentive = document.createElement('p');
      incentive.className = 'aip-design-incentive';
      incentive.textContent = fillAmounts(description, opts.amounts);
      applyBarTone(incentive, design, descriptionSlot && descriptionSlot.style);
      text.appendChild(incentive);
    }
    var progressSlot = slotByRole(slots, 'progress');
    if (progressSlot && typeof opts.progress === 'number') {
      text.appendChild(progressBar(design, progressSlot.style, opts.progress, 1));
    }
    body.appendChild(text);

    var ctaSlot = slotByRole(slots, 'cta');
    var submit = document.createElement('button');
    submit.type = 'button';
    submit.className = 'aip-design-submit';
    submit.textContent = fillAmounts(opts.cta || (ctaSlot && ctaSlot.text) || 'Continue', opts.amounts);
    var primary = colorOf(design, 'primary') || '#111827';
    submit.style.background = primary;
    submit.style.color = colors.onPrimary || wheelOnColor(primary);
    applyBarTone(submit, design, ctaSlot && ctaSlot.style);

    var msg = document.createElement('p');
    msg.className = 'aip-design-msg';
    msg.hidden = true;

    var emailSlot = slotByRole(slots, 'email');
    var form = null;
    var email = null;
    if (emailSlot) {
      form = document.createElement('form');
      form.className = 'aip-design-form';
      email = document.createElement('input');
      email.className = 'aip-design-input';
      email.type = 'email';
      email.name = 'email';
      email.required = true;
      email.autocomplete = 'email';
      email.placeholder = emailSlot.placeholder || 'you@example.com';
      applyBarTone(email, design, emailSlot.style);
      submit.type = 'submit';
      form.appendChild(email);
      form.appendChild(submit);
      form.appendChild(marketingConsentField(Boolean(opts.preview), opts.consent));
      form.appendChild(msg);
      body.appendChild(form);
    } else {
      body.appendChild(submit);
      body.appendChild(msg);
    }

    var closeEl = closeButton();
    card.appendChild(body);
    card.appendChild(closeEl);
    parent.appendChild(card);

    return {
      card: card,
      form: form,
      email: email,
      submit: submit,
      closeBtn: closeEl,
      msg: msg,
      ctaOnly: !email,
      game: null,
      timer: null,
    };
  }

  function render(parent, opts) {
    if (!parent) return null;
    var raw = (opts && opts.design) || {};
    if (opts && opts.shape === 'bar') return renderBar(parent, raw, opts);
    var mobile = Boolean(opts && opts.mobile);
    var design = mobile ? applyMobile(raw) : raw;
    var scale = SCALE[(opts && opts.size) || 'medium'] || 1;
    var layoutName = String(design.layout || 'center');
    var layout = LAYOUTS[layoutName] ? layoutName : 'center';
    var split = layout === 'split' || layout === 'split-reverse';
    var slots = design.slots || [];
    var assets = design.assets || {};
    var cardSpec = design.card || {};

    parent.innerHTML = '';

    var card = document.createElement('div');
    card.className =
      'aip-design-card aip-design-card--' + layout + (mobile ? ' aip-design-card--mobile' : '');
    var tokenFont = design.tokens && design.tokens.fontFamily ? fontStack(design.tokens.fontFamily) : '';
    if (tokenFont) {
      card.style.fontFamily = tokenFont;
    }
    card.style.background = colorOf(design, cardSpec.background) || '#ffffff';
    card.style.color = (design.tokens && design.tokens.colors && design.tokens.colors.text) || '#111827';
    var radius = radiusOf(design, cardSpec.radius);
    if (radius) card.style.borderRadius = radius;
    if (cardSpec.shadow) card.style.boxShadow = cardSpec.shadow;
    if (typeof cardSpec.maxWidth === 'number') {
      card.style.width = 'min(100%, ' + Math.round(cardSpec.maxWidth * scale) + 'px)';
    }
    // Desktop padding is too roomy on a phone; skins without their own mobile padding get half.
    var ownMobile = raw.variants && raw.variants.mobile && raw.variants.mobile.card;
    var padding = paddingOf(
      cardSpec.padding,
      mobile && (!ownMobile || ownMobile.padding == null) ? scale / 2 : scale,
    );
    if (padding && !split) card.style.padding = padding;
    if (
      typeof cardSpec.mediaRatio === 'number' &&
      cardSpec.mediaRatio > 0 &&
      cardSpec.mediaRatio < 1
    ) {
      var mediaPct = Math.round(cardSpec.mediaRatio * 1000) / 10;
      card.style.setProperty('--aip-media-basis', mediaPct + '%');
      card.style.setProperty('--aip-body-basis', Math.round((100 - mediaPct) * 10) / 10 + '%');
    }

    if (layout === 'image-background') {
      var bgSlot = null;
      for (var b = 0; b < slots.length; b += 1) {
        if (slots[b].role === 'image' || slots[b].role === 'game') {
          bgSlot = slots[b];
          break;
        }
      }
      var bgSrc = bgSlot && bgSlot.asset && assets[bgSlot.asset] && assets[bgSlot.asset].src;
      if (bgSrc) {
        card.style.backgroundImage = 'url("' + bgSrc + '")';
        card.style.backgroundSize = (bgSlot.asset && assets[bgSlot.asset].fit) || 'cover';
        card.style.backgroundPosition = 'center';
      }
    }

    var body = document.createElement('div');
    body.className = 'aip-design-body';
    if (padding && split) body.style.padding = padding;

    var media = document.createElement('div');
    media.className = 'aip-design-media';

    var form = document.createElement('form');
    form.className = 'aip-design-form';
    var msg = document.createElement('p');
    msg.className = 'aip-design-msg';
    msg.hidden = true;

    var flow = [];
    var emailEl = null;
    var submitEl = null;
    var closeEl = null;
    var headlineUsed = false;
    var descriptionUsed = false;
    var ctaUsed = false;
    var gameFramed = false;
    var game = null;
    var timerEl = null;

    for (var i = 0; i < slots.length; i += 1) {
      var slot = slots[i];
      if (slot.role === 'close') {
        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'aip-design-close';
        closeBtn.setAttribute('aria-label', 'Close');
        closeBtn.textContent = '×';
        applySlotStyle(closeBtn, design, slot.style, scale);
        closeEl = closeBtn;
        continue;
      }
      if ((slot.role === 'image' || slot.role === 'game') && layout === 'image-background') continue;
      if (slot.role === 'image' || slot.role === 'game') {
        var img;
        var create =
          slot.game === 'wheel'
            ? createWheel
            : slot.game === 'slot'
              ? createSlot
              : slot.game === 'scratch'
                ? createScratch
                : null;
        if (slot.role === 'game' && create && slot.labels) {
          var gameOpts = (opts && opts.game) || {};
          game = create({
            segments: clampSegments(gameOpts.segments != null ? gameOpts.segments : slot.segments),
            labels: slot.labels,
            incentive: (opts && opts.incentive) || '',
            prize: (opts && opts.prize) || '',
            seed: gameOpts.seed || design.id || 'game',
            primary: (design.tokens && design.tokens.colors && design.tokens.colors.primary) || '#E40000',
            labelSize: slot.labelSize,
            hubSize: slot.hubSize,
            frame: (slot.asset && assets[slot.asset] && assets[slot.asset].src) || '',
          });
          img = game.el;
        } else {
          var src = slot.asset && assets[slot.asset] && assets[slot.asset].src;
          if (!src) continue;
          img = document.createElement('img');
          img.className = slot.role === 'game' ? 'aip-design-image aip-design-game' : 'aip-design-image';
          img.src = src;
          img.alt = '';
          var fit = slot.asset && assets[slot.asset] && assets[slot.asset].fit;
          if (fit) img.style.objectFit = fit;
        }
        // Phones show the whole game above the form, sized to the screen: the desktop
        // crop (half a wheel beside the form) would overflow a narrow card.
        if (slot.role === 'game' && mobile) {
          flow.push(img);
          continue;
        }
        var layoutStyle = slot.role === 'game' ? slot.style : undefined;
        if (!layoutStyle) {
          if (split) media.appendChild(img);
          else flow.push(img);
          continue;
        }
        img.style.height =
          layoutStyle.height != null && layoutStyle.height !== '' ? '100%' : 'auto';
        var slotBox = document.createElement('div');
        slotBox.className = 'aip-design-slot';
        applyLayoutStyle(slotBox, layoutStyle, scale);
        slotBox.appendChild(img);
        var cropped =
          (layoutStyle.width != null && layoutStyle.width !== '') ||
          Boolean(layoutStyle.left) ||
          Boolean(layoutStyle.transform);
        if (split) {
          if (cropped) {
            media.style.justifyContent = 'flex-start';
            media.style.alignItems = 'flex-start';
          }
          media.appendChild(slotBox);
          gameFramed = true;
        } else {
          var clip = document.createElement('div');
          clip.className = 'aip-design-slot-frame';
          clip.appendChild(slotBox);
          flow.push(clip);
        }
        continue;
      }
      if (slot.role === 'headline' || slot.role === 'description' || slot.role === 'timer') {
        var el = document.createElement(slot.role === 'headline' ? 'h2' : 'p');
        el.className =
          slot.role === 'headline'
            ? 'aip-design-headline'
            : slot.role === 'timer'
              ? 'aip-design-timer'
              : 'aip-design-incentive';
        var text = slot.text || '';
        if (slot.role === 'headline' && !headlineUsed && opts && opts.headline) text = opts.headline;
        if (slot.role === 'description' && !descriptionUsed && opts && opts.incentive) text = opts.incentive;
        if (slot.role === 'headline') headlineUsed = true;
        if (slot.role === 'description') descriptionUsed = true;
        el.textContent = fillAmounts(text, opts && opts.amounts);
        el.style.whiteSpace = 'pre-line';
        if (slot.role === 'timer') {
          el.setAttribute('role', 'timer');
          if (!timerEl) timerEl = el;
        }
        applySlotStyle(el, design, slot.style, scale);
        flow.push(el);
        continue;
      }
      if (slot.role === 'progress') {
        if (opts && typeof opts.progress === 'number') {
          flow.push(progressBar(design, slot.style, opts.progress, scale));
        }
        continue;
      }
      if (slot.role === 'email') {
        var input = document.createElement('input');
        input.className = 'aip-design-input';
        input.type = 'email';
        input.name = 'email';
        input.required = true;
        input.autocomplete = 'email';
        input.placeholder = slot.placeholder || 'you@example.com';
        applySlotStyle(input, design, slot.style, scale);
        emailEl = input;
        continue;
      }
      // Template checkboxes are not rendered: the form has a single consent box.
      if (slot.role === 'checkbox') continue;
      if (slot.role === 'cta') {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'aip-design-submit';
        var labelText = slot.text || 'Continue';
        if (!ctaUsed && opts && opts.cta) labelText = opts.cta;
        ctaUsed = true;
        button.textContent = fillAmounts(labelText, opts && opts.amounts);
        applySlotStyle(button, design, slot.style, scale);
        var actions = design.behavior && design.behavior.actions;
        var action = actions && actions[slot.id] && actions[slot.id].type;
        if (submitEl && action) button.setAttribute('data-aip-action', action);
        if (submitEl && action === 'close_popup') asDismissLink(button, slot.style && slot.style.align);
        if (!submitEl) submitEl = button;
        flow.push(button);
      }
    }

    if (!closeEl) {
      closeEl = document.createElement('button');
      closeEl.type = 'button';
      closeEl.className = 'aip-design-close';
      closeEl.setAttribute('aria-label', 'Close');
      closeEl.textContent = '×';
    }
    if (!submitEl) {
      submitEl = document.createElement('button');
      submitEl.type = 'button';
      submitEl.className = 'aip-design-submit';
      submitEl.textContent = fillAmounts((opts && opts.cta) || 'Continue', opts && opts.amounts);
      flow.push(submitEl);
    }
    if (emailEl) submitEl.type = 'submit';

    for (var n = 0; n < flow.length; n += 1) {
      var node = flow[n];
      if (emailEl && node === submitEl) {
        form.appendChild(emailEl);
        form.appendChild(marketingConsentField(Boolean(opts && opts.preview), opts && opts.consent));
        form.appendChild(submitEl);
        form.appendChild(msg);
        if (opts && opts.preview) {
          form.addEventListener('submit', function (ev) {
            ev.preventDefault();
          });
        }
        body.appendChild(form);
        continue;
      }
      body.appendChild(node);
    }

    if (gameFramed) {
      var headlineId = null;
      for (var h = 0; h < slots.length; h += 1) {
        if (slots[h].role === 'headline') {
          headlineId = slots[h].id;
          break;
        }
      }
      var groups = design.groups || [];
      var group = null;
      for (var g = 0; headlineId && g < groups.length; g += 1) {
        if ((groups[g].slots || []).indexOf(headlineId) !== -1) {
          group = groups[g];
          break;
        }
      }
      var groupStyle = (group && group.style) || {};
      var groupPadding = paddingOf(groupStyle.padding, scale);
      if (groupPadding) body.style.padding = groupPadding;
      if (groupStyle.justifyContent) body.style.justifyContent = groupStyle.justifyContent;
    }

    card.appendChild(closeEl);
    if (split) {
      if (!media.childElementCount) media.hidden = true;
      if (layout === 'split-reverse') {
        card.appendChild(body);
        card.appendChild(media);
      } else {
        card.appendChild(media);
        card.appendChild(body);
      }
    } else {
      card.appendChild(body);
    }
    parent.appendChild(card);

    return {
      card: card,
      form: emailEl ? form : null,
      email: emailEl,
      submit: submitEl,
      closeBtn: closeEl,
      msg: msg,
      ctaOnly: !emailEl,
      game: game,
      timer: timerEl,
    };
  }

  var SUCCESS_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" ' +
    'stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function successButton(className, label) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = label || '';
    return button;
  }

  // The success view drops the skin artwork: the media column and any card
  // background image. The card narrows to fit the success content.
  function clearSuccessArtwork(card) {
    var media = card.querySelector('.aip-design-media');
    if (media) media.hidden = true;
    card.style.backgroundImage = 'none';
    card.classList.add('aip-design-card--success');
  }

  // Replace the popup content with the success view, keeping the card and its
  // close button. kind is 'coupon' or 'lead'.
  function renderSuccess(card, opts) {
    var options = opts || {};
    clearSuccessArtwork(card);
    var text = options.messages || {};
    var code = options.code || '';
    var colors = (options.design && options.design.tokens && options.design.tokens.colors) || {};
    var accent = options.accent || colors.primary || '#111827';
    var onAccent = options.onAccent || colors.onPrimary || '#ffffff';
    var target = card.querySelector('.aip-design-body') || card;
    var children = Array.prototype.slice.call(target.children);
    for (var i = 0; i < children.length; i += 1) {
      var child = children[i];
      if (child.classList.contains('aip-design-close') || child.classList.contains('aip-close')) continue;
      target.removeChild(child);
    }

    var view = document.createElement('div');
    view.className = 'aip-success';
    view.setAttribute('role', 'status');
    view.setAttribute('aria-live', 'polite');

    var icon = document.createElement('div');
    icon.className = 'aip-success-icon';
    icon.style.background = accent;
    icon.style.color = onAccent;
    icon.innerHTML = SUCCESS_ICON;
    view.appendChild(icon);

    var title = document.createElement('h2');
    title.className = 'aip-success-title';
    title.tabIndex = -1;
    title.textContent = options.kind === 'lead' ? text.lead_title : text.coupon_title;
    view.appendChild(title);

    if (code && options.reward) {
      var reward = document.createElement('p');
      reward.className = 'aip-success-reward';
      reward.style.color = accent;
      reward.textContent = options.reward;
      view.appendChild(reward);
    }

    var body = document.createElement('p');
    body.className = 'aip-success-body';
    if (options.kind === 'lead') body.textContent = code ? text.lead_body_code : text.lead_body;
    else body.textContent = text.coupon_body;
    view.appendChild(body);

    var copyBtn = null;
    var applyBtn = null;
    var codeValue = null;
    if (code) {
      var box = document.createElement('div');
      box.className = 'aip-success-code';
      box.style.borderColor = accent;
      var label = document.createElement('span');
      label.className = 'aip-success-code-label';
      label.textContent = text.code_label || '';
      codeValue = document.createElement('span');
      codeValue.className = 'aip-success-code-value';
      codeValue.textContent = code;
      var codeText = document.createElement('div');
      codeText.className = 'aip-success-code-text';
      codeText.appendChild(label);
      codeText.appendChild(codeValue);
      copyBtn = successButton('aip-success-copy', text.copy);
      copyBtn.style.color = accent;
      copyBtn.style.borderColor = accent;
      box.appendChild(codeText);
      box.appendChild(copyBtn);
      view.appendChild(box);

      applyBtn = successButton('aip-success-apply', text.apply);
      applyBtn.style.background = accent;
      applyBtn.style.color = onAccent;
      view.appendChild(applyBtn);
    }

    var backBtn = successButton(
      code ? 'aip-success-back' : 'aip-success-apply',
      code ? text.back : text.close
    );
    if (!code) {
      backBtn.style.background = accent;
      backBtn.style.color = onAccent;
    }
    view.appendChild(backBtn);

    target.appendChild(view);
    return {
      view: view,
      title: title,
      copyBtn: copyBtn,
      applyBtn: applyBtn,
      backBtn: backBtn,
      codeValue: codeValue,
    };
  }

  // Optional second form step: phone with its own (unchecked) SMS consent box,
  // or one preference question. Mirrors renderSecondStep in render-design.ts.
  function renderSecondStep(card, opts) {
    var options = opts || {};
    clearSuccessArtwork(card);
    var text = options.messages || {};
    var step = options.step || {};
    var colors = (options.design && options.design.tokens && options.design.tokens.colors) || {};
    var accent = options.accent || colors.primary || '#111827';
    var onAccent = options.onAccent || colors.onPrimary || '#ffffff';
    var target = card.querySelector('.aip-design-body') || card;
    var children = Array.prototype.slice.call(target.children);
    for (var i = 0; i < children.length; i += 1) {
      var child = children[i];
      if (child.classList.contains('aip-design-close') || child.classList.contains('aip-close')) continue;
      target.removeChild(child);
    }

    var view = document.createElement('div');
    view.className = 'aip-step2';
    var title = document.createElement('h2');
    title.className = 'aip-success-title';
    title.tabIndex = -1;
    view.appendChild(title);

    var form = document.createElement('form');
    form.className = 'aip-step2-form';
    form.noValidate = true;
    var phone = null;
    var consent = null;
    var consentText = null;
    var choices = [];

    if (step.kind === 'phone') {
      title.textContent = text.step2_phone_title;
      var body = document.createElement('p');
      body.className = 'aip-success-body';
      body.textContent = text.step2_phone_body;
      view.appendChild(body);

      var label = document.createElement('label');
      label.className = 'aip-step2-label';
      label.textContent = text.phone_label;
      phone = document.createElement('input');
      phone.className = 'aip-step2-input';
      phone.type = 'tel';
      phone.name = 'phone';
      phone.autocomplete = 'tel';
      phone.inputMode = 'tel';
      phone.value = options.dialCode || '';
      phone.placeholder = '+1 555 123 4567';
      label.appendChild(phone);
      form.appendChild(label);

      var check = document.createElement('label');
      check.className = 'aip-design-check aip-sms-consent';
      consent = document.createElement('input');
      consent.type = 'checkbox';
      consent.name = 'sms_consent';
      consentText = document.createElement('span');
      // Fixed store-language text with the store name; the merchant cannot change it.
      consentText.textContent = text.sms_consent;
      check.appendChild(consent);
      check.appendChild(consentText);
      form.appendChild(check);
    } else {
      title.textContent = text.step2_question_title;
      var group = document.createElement('div');
      group.className = 'aip-step2-choices';
      group.setAttribute('role', 'radiogroup');
      var question = document.createElement('p');
      question.className = 'aip-step2-question';
      question.id = 'aip-step2-q-' + Math.random().toString(36).slice(2, 8);
      question.textContent = step.question || '';
      group.setAttribute('aria-labelledby', question.id);
      form.appendChild(question);
      var opts2 = step.options || [];
      for (var o = 0; o < opts2.length; o += 1) {
        var choice = document.createElement('label');
        choice.className = 'aip-step2-choice';
        var radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'answer';
        radio.value = opts2[o];
        var span = document.createElement('span');
        span.textContent = opts2[o];
        choice.appendChild(radio);
        choice.appendChild(span);
        group.appendChild(choice);
        choices.push(radio);
      }
      form.appendChild(group);
    }

    var submit = document.createElement('button');
    submit.type = 'submit';
    submit.className = 'aip-success-apply';
    submit.textContent = text.step2_submit;
    submit.style.background = accent;
    submit.style.color = onAccent;
    form.appendChild(submit);

    var msg = document.createElement('p');
    msg.className = 'aip-design-msg aip-err';
    msg.hidden = true;
    msg.setAttribute('role', 'alert');
    form.appendChild(msg);
    view.appendChild(form);

    var skip = successButton('aip-success-back', text.step2_skip);
    view.appendChild(skip);

    target.appendChild(view);
    return {
      view: view,
      title: title,
      form: form,
      phone: phone,
      consent: consent,
      consentText: consentText,
      choices: choices,
      submit: submit,
      skip: skip,
      msg: msg,
    };
  }

  root.AIPRenderDesign = {
    render: render,
    fillAmounts: fillAmounts,
    timerSeconds: timerSeconds,
    startCountdown: startCountdown,
    renderSuccess: renderSuccess,
    marketingConsentField: marketingConsentField,
    renderSecondStep: renderSecondStep,
    setGamePrimary: setGamePrimary,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

(function () {
  'use strict';

  var cfg = window.__AI_POPUPS__ || {};
  var proxyBase = cfg.proxyBase || '/apps/popups';
  // Hooks another platform's adapter sets (the WooCommerce plugin's woocommerce.js);
  // each one left out keeps the Shopify behaviour below.
  var platform = cfg.platform || {};
  var STORAGE_KEY = 'aip_popups_v2';
  var LEGACY_KEY = 'aip_popups_seen_v1';
  var DAY_MS = 24 * 60 * 60 * 1000;
  var IMPRESSION_MS = DAY_MS;
  var VISIT_MS = 30 * 60 * 1000;
  var EXIT_EDGE_PX = 20;
  var DISMISS_BASE_MS = 7 * DAY_MS;
  var DISMISS_CAP_MS = 30 * DAY_MS;
  var VISITOR_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
  var memoryState = null;
  // One popup on screen at a time; campaigns that trigger meanwhile wait here and
  // open as soon as the screen is free. Each campaign opens at most once per page.
  var onScreen = null;
  var waiting = [];
  var opened = {};
  // Free plan: { label, url } for the small badge under the popup content.
  var branding = null;

  // Email consent for a campaign: the store-language sentence naming the store,
  // and the merchant's privacy page or else the store's Shopify privacy policy.
  function consentFor(campaign) {
    var text = messagesFor(campaign);
    return {
      text: withShopName(text.email_consent),
      privacyUrl: safePrivacyUrl(campaign.privacy_url) || safePrivacyUrl(cfg.privacyUrl),
      privacyLabel: text.privacy_link,
    };
  }

  // Consent texts name the store: the theme's shop name, else the host.
  function withShopName(text) {
    var shopName = (typeof cfg.shopName === 'string' && cfg.shopName.trim()) || window.location.hostname;
    return String(text || '').replace(/\{shop\}/g, shopName);
  }

  // A store path or an https page; the API already drops anything else.
  function safePrivacyUrl(raw) {
    var url = typeof raw === 'string' ? raw.trim() : '';
    if (/^https:\/\/[^\s\/?#]+\.[^\s\/?#]+([\/?#]\S*)?$/.test(url)) return url;
    return safeCtaUrl(url);
  }

  function emptyState() {
    return {
      campaigns: {},
      subscribedAt: 0,
      visit: { lastActivityAt: 0, count: 0, source: null },
      vid: '',
    };
  }

  function parseState(raw) {
    var state = emptyState();
    if (!raw) return state;
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return state;
    }
    if (!parsed || typeof parsed !== 'object') return state;
    if (parsed.campaigns && typeof parsed.campaigns === 'object') {
      state.campaigns = parsed.campaigns;
    }
    state.subscribedAt = Number(parsed.subscribedAt) || 0;
    if (typeof parsed.vid === 'string' && VISITOR_ID_RE.test(parsed.vid)) {
      state.vid = parsed.vid;
    }
    if (parsed.visit && typeof parsed.visit === 'object') {
      state.visit.lastActivityAt = Number(parsed.visit.lastActivityAt) || 0;
      // Records written before visits were counted still mean one past visit.
      state.visit.count =
        Number(parsed.visit.count) || (state.visit.lastActivityAt ? 1 : 0);
      var source = parsed.visit.source;
      if (source && typeof source === 'object' && typeof source.kind === 'string') {
        state.visit.source = {
          kind: source.kind,
          utmSource: typeof source.utmSource === 'string' ? source.utmSource : '',
          utmCampaign: typeof source.utmCampaign === 'string' ? source.utmCampaign : '',
        };
      }
    }
    return state;
  }

  function writeState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      memoryState = state;
    }
  }

  function absorbLegacy(state) {
    var raw;
    try {
      raw = localStorage.getItem(LEGACY_KEY);
    } catch (e) {
      return false;
    }
    if (!raw) return false;
    var seen = {};
    try {
      seen = JSON.parse(raw) || {};
    } catch (e) {
      seen = {};
    }
    if (seen && typeof seen === 'object') {
      Object.keys(seen).forEach(function (id) {
        if (!id || state.campaigns[id]) return;
        var ts = Number(seen[id]);
        state.campaigns[id] = { dismissedAt: ts || Date.now(), dismissCount: 1 };
      });
    }
    try {
      localStorage.removeItem(LEGACY_KEY);
    } catch (e) {
      /* ignore */
    }
    return true;
  }

  function readState() {
    if (memoryState) return memoryState;
    try {
      var state = parseState(localStorage.getItem(STORAGE_KEY));
      if (absorbLegacy(state)) writeState(state);
      return state;
    } catch (e) {
      memoryState = emptyState();
      return memoryState;
    }
  }

  function ensureCampaign(state, id) {
    var rec = state.campaigns[id];
    if (!rec || typeof rec !== 'object') {
      rec = {};
      state.campaigns[id] = rec;
    }
    return rec;
  }

  function recordShown(id) {
    var state = readState();
    ensureCampaign(state, id).shownAt = Date.now();
    writeState(state);
  }

  function recordDismissed(id) {
    var now = Date.now();
    var state = readState();
    var rec = ensureCampaign(state, id);
    rec.dismissedAt = now;
    rec.dismissCount = (Number(rec.dismissCount) || 0) + 1;
    writeState(state);
  }

  function recordConverted(id, kind) {
    var now = Date.now();
    var state = readState();
    var rec = ensureCampaign(state, id);
    if (!rec.convertedAt) rec.convertedAt = now;
    if (kind === 'lead' && !state.subscribedAt) state.subscribedAt = now;
    writeState(state);
  }

  // When this visitor's countdown ends: fixed the first time the timer is shown,
  // so reloads and later pages continue it instead of starting over.
  function timerEndsAt(id, seconds) {
    var now = Date.now();
    var state = readState();
    var rec = ensureCampaign(state, id);
    if (!(Number(rec.timerEndsAt) > now)) {
      rec.timerEndsAt = now + seconds * 1000;
      writeState(state);
    }
    return Number(rec.timerEndsAt);
  }

  function dismissWindow(count) {
    var steps = Math.max(0, (Number(count) || 1) - 1);
    return Math.min(DISMISS_BASE_MS * Math.pow(2, steps), DISMISS_CAP_MS);
  }

  function isSuppressed(id, now) {
    var rec = readState().campaigns[id];
    if (!rec) return false;
    if (rec.convertedAt) return true;
    // A timer offer that ran out stays over for this visitor.
    if (rec.timerEndsAt && now >= rec.timerEndsAt) return true;
    var until = Math.max(
      rec.shownAt ? rec.shownAt + IMPRESSION_MS : 0,
      rec.dismissedAt ? rec.dismissedAt + dismissWindow(rec.dismissCount) : 0
    );
    return now < until;
  }

  function touchVisit(now) {
    var state = readState();
    if (!state.visit.lastActivityAt || now - state.visit.lastActivityAt > VISIT_MS) {
      state.visit.count = (Number(state.visit.count) || 0) + 1;
      // Later pages lose document.referrer and the UTM tags; keep the landing ones.
      state.visit.source = landingSource();
    }
    state.visit.lastActivityAt = now;
    writeState(state);
  }

  function proxyUrl(path) {
    if (typeof platform.proxyUrl === 'function') return platform.proxyUrl(path);
    return proxyBase.replace(/\/$/, '') + path;
  }

  // Calling code prefilled in the phone step; the visitor can change it.
  var DIAL_CODES = {
    US: '+1', CA: '+1', GB: '+44', IE: '+353', AU: '+61', NZ: '+64', DE: '+49', AT: '+43',
    CH: '+41', FR: '+33', BE: '+32', NL: '+31', LU: '+352', ES: '+34', PT: '+351', IT: '+39',
    SE: '+46', NO: '+47', DK: '+45', FI: '+358', PL: '+48', CZ: '+420', TR: '+90', GR: '+30',
    BR: '+55', MX: '+52', AR: '+54', JP: '+81', KR: '+82', CN: '+86', TW: '+886', HK: '+852',
    SG: '+65', TH: '+66', IN: '+91', AE: '+971', SA: '+966', ZA: '+27', IL: '+972',
  };

  function dialCodeFor(country) {
    var code = DIAL_CODES[String(country || '').toUpperCase()];
    return code ? code + ' ' : '+';
  }

  function postJson(path, body) {
    return fetch(proxyUrl(path), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin',
      keepalive: true,
    });
  }

  // Returning shopper: a signed-in customer with an order, or (signed out) a
  // browser on its second visit or later. A signed-in customer without orders
  // is not a returning buyer.
  function isReturning() {
    var orders = cfg.customerOrders;
    if (typeof orders === 'number') return orders > 0;
    return (Number(readState().visit.count) || 0) >= 2;
  }

  function audienceMatches(trigger) {
    if (trigger.indexOf('return_visitor') !== -1) return isReturning();
    return true;
  }

  // Same targeting from the platform's page kind: cart, product, collection or index.
  function pageKindMatches(trigger, kind) {
    if (trigger.indexOf('cart') !== -1) return kind === 'cart';
    if (trigger.indexOf('product') !== -1) return kind === 'product';
    if (trigger.indexOf('collection') !== -1) return kind === 'collection';
    if (trigger.indexOf('homepage') !== -1) return kind === 'index';
    return true;
  }

  function pathMatches(trigger) {
    if (typeof platform.pageKind === 'function') return pageKindMatches(trigger, platform.pageKind());
    var path = (window.location.pathname || '/').toLowerCase();
    if (trigger.indexOf('cart') !== -1) {
      return path.indexOf('/cart') !== -1;
    }
    if (trigger.indexOf('product') !== -1) {
      return path.indexOf('/products/') !== -1;
    }
    if (trigger.indexOf('collection') !== -1) {
      return path.indexOf('/collections/') !== -1;
    }
    if (trigger.indexOf('homepage') !== -1) {
      // Liquid's page type also covers locale prefixes such as /fr.
      if (cfg.pageType) return cfg.pageType === 'index';
      return path === '/' || path === '';
    }
    return true;
  }

  function delayMs(trigger) {
    // 45s first: 'cart_idle_45s' also contains '5s'.
    if (trigger.indexOf('45s') !== -1) return 45000;
    if (trigger.indexOf('8s') !== -1) return 8000;
    if (trigger.indexOf('5s') !== -1) return 5000;
    if (trigger.indexOf('idle') !== -1) return 45000;
    if (trigger.indexOf('delay') !== -1) return 5000;
    return 0;
  }

  function isExitIntent(trigger) {
    return trigger.indexOf('exit_intent') !== -1;
  }

  var AI_HOSTS = [
    'chatgpt.com',
    'chat.openai.com',
    'perplexity.ai',
    'gemini.google.com',
    'copilot.microsoft.com',
    'claude.ai',
    'you.com',
    'poe.com',
    'chat.deepseek.com',
    'meta.ai',
  ];
  var SEARCH_HOSTS = ['google.', 'bing.', 'yahoo.', 'duckduckgo.', 'yandex.', 'baidu.', 'ecosia.', 'naver.'];
  var SOCIAL_HOSTS = [
    'facebook.',
    'fb.',
    'instagram.',
    't.co',
    'twitter.',
    'x.com',
    'tiktok.',
    'pinterest.',
    'linkedin.',
    'reddit.',
    'youtube.',
    'threads.',
    'snapchat.',
  ];
  var MAIL_HOSTS = ['mail.', 'outlook.', 'gmail.'];

  function hostMatches(host, list) {
    for (var i = 0; i < list.length; i += 1) {
      var item = list[i];
      if (item.charAt(item.length - 1) === '.') {
        if (host.indexOf(item) === 0 || host.indexOf('.' + item) !== -1) return true;
      } else if (host === item || host.slice(-(item.length + 1)) === '.' + item) {
        return true;
      }
    }
    return false;
  }

  // Where this visit came from: UTM medium first, then the referrer's host.
  // Mirrors the source list in the API (defaults.SOURCE_VALUES).
  function classifySource(referrerHost, utmMedium, utmSource) {
    var medium = String(utmMedium || '').toLowerCase();
    var tagged = String(utmSource || '').toLowerCase();
    if (hostMatches(tagged, AI_HOSTS) || hostMatches(referrerHost, AI_HOSTS)) return 'ai_assistant';
    if (/^(cpc|ppc|paid|paidsocial|paid_social|display|cpm|cpv|shopping)$/.test(medium)) return 'paid';
    if (/^(e-?mail|newsletter|sms)$/.test(medium)) return 'email';
    if (/^(social|social-network|social-media|sm)$/.test(medium)) return 'social';
    if (!referrerHost) return 'direct';
    if (referrerHost === (window.location.hostname || '').toLowerCase()) return 'direct';
    // Webmail before search: mail.google.com is Gmail, not Google search.
    if (hostMatches(referrerHost, MAIL_HOSTS)) return 'email';
    if (hostMatches(referrerHost, SEARCH_HOSTS)) return 'search';
    if (hostMatches(referrerHost, SOCIAL_HOSTS)) return 'social';
    return 'referral';
  }

  function landingSource() {
    var params;
    try {
      params = new URLSearchParams(window.location.search || '');
    } catch (e) {
      params = { get: function () { return ''; } };
    }
    var host = '';
    try {
      host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : '';
    } catch (e) {
      host = '';
    }
    var utmSource = params.get('utm_source') || '';
    return {
      kind: classifySource(host, params.get('utm_medium'), utmSource),
      utmSource: utmSource.slice(0, 100),
      utmCampaign: (params.get('utm_campaign') || '').slice(0, 100),
    };
  }

  function isMobile() {
    return window.matchMedia('(max-width: 640px)').matches;
  }

  function localDate(now) {
    var d = new Date(now);
    var month = String(d.getMonth() + 1);
    var day = String(d.getDate());
    return d.getFullYear() + '-' + (month.length < 2 ? '0' + month : month) + '-' + (day.length < 2 ? '0' + day : day);
  }

  function sameText(a, b) {
    return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
  }

  // Audience, schedule and the merchant's targeting; all must pass.
  function targetingMatches(campaign, now) {
    var t = campaign.targeting || {};
    if (t.devices === 'mobile' && !isMobile()) return false;
    if (t.devices === 'desktop' && isMobile()) return false;

    var countries = t.countries || [];
    if (countries.length) {
      var country = String(cfg.country || '').toUpperCase();
      var listed = countries.indexOf(country) !== -1;
      if (t.countries_mode === 'exclude' ? listed : !listed) return false;
    }

    var source = readState().visit.source || { kind: 'direct', utmSource: '', utmCampaign: '' };
    var sources = t.sources || [];
    if (sources.length && sources.indexOf(source.kind) === -1) return false;
    if (t.utm_source && !sameText(t.utm_source, source.utmSource)) return false;
    if (t.utm_campaign && !sameText(t.utm_campaign, source.utmCampaign)) return false;

    var audience = campaign.audience || 'all_visitors';
    if (audience === 'new_visitors' && isReturning()) return false;
    if (audience === 'returning' && !isReturning()) return false;
    if (audience === 'cart_holders' && !(Number(cfg.cartCount) > 0)) return false;

    var today = localDate(now);
    if (t.starts_on && today < t.starts_on) return false;
    if (t.ends_on && today > t.ends_on) return false;
    if (campaign.schedule === 'business_hours') {
      var d = new Date(now);
      var weekday = d.getDay();
      var hour = d.getHours();
      if (weekday === 0 || weekday === 6 || hour < 9 || hour >= 18) return false;
    }
    return true;
  }

  function subscriberSkips(campaign) {
    if (!readState().subscribedAt) return false;
    return campaign.signal_type === 'list_growth';
  }

  // Every campaign that may show on this page. Campaigns are independent: each
  // follows its own trigger and rules, none hides another.
  function eligibleCampaigns(campaigns) {
    var now = Date.now();
    var picked = [];
    for (var i = 0; i < campaigns.length; i += 1) {
      var c = campaigns[i];
      if (!c || !c.id) continue;
      if (isSuppressed(c.id, now)) continue;
      if (subscriberSkips(c)) continue;
      if (!pathMatches(c.trigger || '')) continue;
      if (!audienceMatches(c.trigger || '')) continue;
      if (!inExperimentArm(c)) continue;
      if (!targetingMatches(c, now)) continue;
      picked.push(c);
    }
    return picked;
  }

  // A triggered campaign opens now, or waits while another popup is on screen.
  function requestOpen(campaign) {
    if (opened[campaign.id]) return;
    if (onScreen) {
      for (var i = 0; i < waiting.length; i += 1) {
        if (waiting[i].id === campaign.id) return;
      }
      waiting.push(campaign);
      return;
    }
    openPopup(campaign);
  }

  // The popup on screen closed: the next waiting campaign opens right away,
  // unless the visitor's last popup changed its eligibility (e.g. subscribed).
  // Only the campaign holding the screen can free it.
  function releaseScreen(id) {
    if (onScreen !== id) return;
    onScreen = null;
    while (waiting.length) {
      var next = waiting.shift();
      if (isSuppressed(next.id, Date.now()) || subscriberSkips(next)) continue;
      openPopup(next);
      if (onScreen) return;
    }
  }

  // FNV-1a over "visitor:experiment"; mirrors assign_arm in experiments.py.
  function experimentBucket(key) {
    var hash = 0x811c9dc5;
    for (var i = 0; i < key.length; i += 1) {
      hash ^= key.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash % 100;
  }

  // An A/B test sends every visitor to one arm for good; the other arm is skipped.
  function inExperimentArm(campaign) {
    var test = campaign.experiment;
    if (!test || !test.id) return true;
    var split = typeof test.split === 'number' ? test.split : 50;
    var arm = experimentBucket(visitorId() + ':' + test.id) < split ? 'challenger' : 'control';
    return arm === test.arm;
  }

  function newVisitorId() {
    var c = window.crypto;
    if (c && typeof c.randomUUID === 'function') return c.randomUUID();
    var bytes = new Uint8Array(16);
    if (c && typeof c.getRandomValues === 'function') {
      c.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.prototype.map
      .call(bytes, function (b) {
        return (b < 16 ? '0' : '') + b.toString(16);
      })
      .join('');
  }

  // Anonymous per-browser id; the API bills one impression per visitor, campaign and day.
  function visitorId() {
    var state = readState();
    if (!state.vid) {
      state.vid = newVisitorId();
      writeState(state);
    }
    return state.vid;
  }

  function recordEvent(campaignId, kind, meta) {
    var body = {
      campaign_id: campaignId,
      kind: kind,
      page_url: window.location.href,
      visitor_id: visitorId(),
    };
    if (meta) body.meta = meta;
    postJson('/events', body).catch(function () {});
  }

  // Cart writes read and rewrite every attribute; one at a time so none is lost.
  var cartWrites = Promise.resolve();

  function stampAttributes(patch) {
    if (typeof platform.stampAttributes === 'function') {
      cartWrites = cartWrites
        .then(function () {
          return platform.stampAttributes(patch);
        })
        .catch(function () {});
      return cartWrites;
    }
    cartWrites = cartWrites.then(function () {
      return fetch('/cart.js', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
        .then(function (res) {
          return res.ok ? res.json() : {};
        })
        .then(function (cart) {
          var attributes = {};
          var current = cart && cart.attributes;
          if (current && typeof current === 'object') {
            Object.keys(current).forEach(function (key) {
              attributes[key] = current[key];
            });
          }
          Object.keys(patch).forEach(function (key) {
            attributes[key] = patch[key];
          });
          return fetch('/cart/update.js', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ attributes: attributes }),
          });
        })
        .catch(function () {});
    });
    return cartWrites;
  }

  function stampCampaign(campaignId) {
    return stampAttributes({ aip_campaign_id: String(campaignId) });
  }

  // Lift test: a stable share of visitors (campaign.holdout %) never sees this popup.
  // Both groups are counted and stamped so their orders can be compared.
  function liftGroup(campaign) {
    var share = Number(campaign.holdout) || 0;
    if (share <= 0) return null;
    return experimentBucket(visitorId() + ':' + campaign.id + ':holdout') < share ? 'holdout' : 'exposed';
  }

  function enterLiftTest(campaign, group) {
    recordEvent(campaign.id, 'popup_eligible', { group: group });
    // Per-campaign key: lift tests of several campaigns can share a cart.
    var patch = { aip_vid: visitorId() };
    patch['aip_lift_' + campaign.id] = group;
    stampAttributes(patch);
  }

  // Only a path on this shop; the API already drops anything else.
  function safeCtaUrl(raw) {
    var url = typeof raw === 'string' ? raw.trim() : '';
    if (!url || url.charAt(0) !== '/' || url.charAt(1) === '/' || url.charAt(1) === '\\') return '';
    if (/[\s\\]/.test(url)) return '';
    return url;
  }

  // Storefront root, with the market/language prefix when the shop has one.
  function storeRoot() {
    var root = window.Shopify && window.Shopify.routes && window.Shopify.routes.root;
    return typeof root === 'string' && root.charAt(0) === '/' ? root : '/';
  }

  // Set offers linked to a single-variant product add it to the cart. Resolves
  // false when there is nothing to add or Shopify refuses (sold out, deleted):
  // the button then opens the set's page instead.
  function addSetToCart(campaign) {
    var id = String(campaign.cta_variant_id || '');
    if (!/^[0-9]{1,20}$/.test(id)) return Promise.resolve(false);
    if (typeof platform.addToCart === 'function') return platform.addToCart(id);
    return fetch(storeRoot() + 'cart/add.js', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ items: [{ id: Number(id), quantity: 1 }] }),
    })
      .then(function (res) {
        return res.ok;
      })
      .catch(function () {
        return false;
      });
  }

  // Wait briefly for the cart stamp so the order can still be attributed.
  // The URL is built when it is time to go: a platform's discount link may need
  // what the stamp brought (WooCommerce: the nonce of the shopper's session).
  function goToCtaUrl(buildUrl, stamped) {
    var gone = false;
    function go() {
      if (gone) return;
      gone = true;
      window.location.assign(buildUrl());
    }
    setTimeout(go, 800);
    stamped.then(go, go);
  }

  var DEFAULT_MESSAGES = {
    coupon_title: 'Your discount is ready!',
    coupon_body: 'Use this code at checkout, or apply it now and keep shopping.',
    lead_title: "Thanks, you're on the list!",
    lead_body_code: "Here's your code. Apply it now or copy it for checkout.",
    lead_body: "We'll send our best offers straight to your inbox.",
    code_label: 'Discount code',
    copy: 'Copy',
    copied: 'Copied',
    copy_failed: 'Select the code to copy it',
    apply: 'Apply discount & continue',
    back: 'Back to shopping',
    close: 'Close',
    consent_required: 'Please agree to receive marketing emails.',
    email_consent:
      'I agree to receive emails from {shop} about offers and news. I can unsubscribe at any time.',
    privacy_link: 'Privacy policy',
    error: 'Something went wrong. Please try again.',
    step2_phone_title: 'Want texts too?',
    step2_phone_body: 'Add your number for early access and text-only deals.',
    phone_label: 'Phone number',
    sms_consent:
      'I agree to receive recurring automated marketing text messages from {shop} at this number. ' +
      'Consent is not a condition of purchase. Msg & data rates may apply. Reply STOP to unsubscribe.',
    step2_question_title: 'One quick question',
    step2_submit: 'Continue',
    step2_skip: 'No thanks',
    phone_invalid: 'Enter your number with the country code, e.g. +1 555 123 4567.',
    sms_consent_required: 'Tick the box to get texts, or choose No thanks.',
    answer_required: 'Pick an answer, or choose No thanks.',
  };

  // Copy shown in the store language by the API; English for older responses.
  function messagesFor(campaign) {
    var out = {};
    var given = campaign.messages || {};
    Object.keys(DEFAULT_MESSAGES).forEach(function (key) {
      out[key] = typeof given[key] === 'string' && given[key] ? given[key] : DEFAULT_MESSAGES[key];
    });
    return out;
  }

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  // Resolves true when the code reached the clipboard.
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return legacyCopy(text);
        }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function selectText(el) {
    try {
      var range = document.createRange();
      range.selectNodeContents(el);
      var selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    } catch (e) {
      /* selection is a best-effort fallback */
    }
  }

  // Shopify stores the code on the session and applies it at checkout, then
  // sends the shopper to `next` (a safe store path) or back to the page they were on.
  function discountUrl(code, next) {
    var back = next || (window.location.pathname || '/') + (window.location.search || '');
    if (typeof platform.discountUrl === 'function') return platform.discountUrl(code, back);
    return '/discount/' + encodeURIComponent(code) + '?redirect=' + encodeURIComponent(back);
  }

  function appendCoupon(parent, campaign) {
    if (!campaign.discount_code || !parent) return;
    var code = document.createElement('button');
    code.type = 'button';
    code.className = 'aip-code';
    code.textContent = campaign.discount_code;
    code.addEventListener('click', function () {
      recordEvent(campaign.id, 'coupon_copied');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(campaign.discount_code).catch(function () {});
      }
    });
    parent.appendChild(code);
  }

  function openPopup(campaign) {
    if (opened[campaign.id] || onScreen) return;
    opened[campaign.id] = true;
    var group = liftGroup(campaign);
    if (group) enterLiftTest(campaign, group);
    if (group === 'holdout') {
      // Held back like a shown popup (same frequency rules); the screen stays free.
      recordShown(campaign.id);
      return;
    }
    campaign = withAmounts(campaign);
    onScreen = campaign.id;
    recordShown(campaign.id);
    recordEvent(campaign.id, 'popup_shown');
    var settled = false;

    var mobileView = window.matchMedia('(max-width: 640px)').matches;
    var display = effectiveDisplay(campaign, mobileView);
    var modal = display === 'modal';
    var bar = display === 'bar_top' || display === 'bar_bottom';
    var overlay = document.createElement('div');
    overlay.className =
      'aip-overlay aip-overlay--' + displayPosition(display, campaign.position) +
      ' aip-display--' + display;
    overlay.setAttribute('role', 'dialog');
    if (modal) overlay.setAttribute('aria-modal', 'true');
    var previousFocus = document.activeElement;
    var pushedPadding = null;

    var closeBtn;
    var form;
    var email;
    var submit;
    var msg;
    var game = null;
    var timerEl = null;
    var expired = false;
    var teaser = null;
    var designed = campaign.design && window.AIPRenderDesign && window.AIPRenderDesign.render;

    if (designed) {
      var parts = window.AIPRenderDesign.render(overlay, {
        design: campaign.design,
        headline: campaign.headline || campaign.title || '',
        incentive: campaign.incentive || '',
        prize: campaign.discount_label || '',
        cta: campaign.cta || '',
        size: campaign.size || 'medium',
        mobile: mobileView,
        shape: bar ? 'bar' : 'card',
        amounts: campaign.amounts,
        progress: typeof campaign.progress === 'number' ? campaign.progress : null,
        game: { segments: campaign.game_segments, seed: campaign.id },
        consent: consentFor(campaign),
      });
      closeBtn = parts.closeBtn;
      game = parts.game || null;
      timerEl = parts.timer || null;
      form = parts.form;
      email = parts.email;
      submit = parts.submit;
      msg = parts.msg;
      if (parts.card && !untouchedColors(campaign)) {
        applyCampaignColors(parts.card, campaign);
      }
    } else {
      var card = document.createElement('div');
      card.className = 'aip-card aip-card--' + (campaign.size || 'medium');
      if (campaign.color_container) card.style.background = campaign.color_container;
      if (campaign.color_text) card.style.color = campaign.color_text;

      closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'aip-close';
      closeBtn.setAttribute('aria-label', 'Close');
      closeBtn.textContent = '×';

      var headline = document.createElement('h2');
      headline.className = 'aip-headline';
      headline.textContent = campaign.headline || campaign.title || '';

      var incentive = document.createElement('p');
      incentive.className = 'aip-incentive';
      incentive.textContent = campaign.incentive || '';

      form = document.createElement('form');
      form.className = 'aip-form';

      email = document.createElement('input');
      email.className = 'aip-input';
      email.type = 'email';
      email.name = 'email';
      email.required = true;
      email.autocomplete = 'email';
      email.placeholder = 'you@example.com';

      submit = document.createElement('button');
      submit.type = 'submit';
      submit.className = 'aip-submit';
      submit.textContent = campaign.cta || 'Continue';
      if (campaign.color_button) {
        submit.style.background = campaign.color_button;
        submit.style.color = contrastingText(campaign.color_button);
      }

      msg = document.createElement('p');
      msg.className = 'aip-msg';
      msg.hidden = true;

      form.appendChild(email);
      form.appendChild(window.AIPRenderDesign.marketingConsentField(false, consentFor(campaign)));
      form.appendChild(submit);
      form.appendChild(msg);

      card.appendChild(closeBtn);
      card.appendChild(headline);
      if (campaign.incentive) card.appendChild(incentive);
      card.appendChild(form);
      overlay.appendChild(card);
    }

    appendBranding(overlay);
    var heading = overlay.querySelector('.aip-design-headline, .aip-headline');
    if (heading) {
      heading.id = 'aip-heading-' + campaign.id;
      overlay.setAttribute('aria-labelledby', heading.id);
    }

    document.body.appendChild(overlay);
    attach();

    var countdown = timerEl ? window.AIPRenderDesign.timerSeconds(timerEl.textContent) : 0;
    if (countdown > 0) {
      window.AIPRenderDesign.startCountdown(timerEl, timerEndsAt(campaign.id, countdown), expire);
    }

    function onKey(ev) {
      if (ev.key === 'Escape' || ev.key === 'Esc') {
        dismiss();
        return;
      }
      if (modal && ev.key === 'Tab') trapTab(overlay, ev);
    }

    // Shown (again): listeners on, top bar pushes the page down, modal takes focus.
    function attach() {
      document.addEventListener('keydown', onKey);
      requestAnimationFrame(function () {
        overlay.classList.add('is-open');
        if (display === 'bar_top' && pushedPadding === null) {
          pushedPadding = document.body.style.paddingTop;
          var current = parseFloat(window.getComputedStyle(document.body).paddingTop) || 0;
          var card = overlay.querySelector('.aip-design-card') || overlay.querySelector('.aip-card');
          document.body.style.paddingTop = current + (card ? card.offsetHeight : 0) + 'px';
        }
        if (modal) focusFirst(overlay);
      });
    }

    function detach() {
      document.removeEventListener('keydown', onKey);
      if (pushedPadding !== null) {
        document.body.style.paddingTop = pushedPadding;
        pushedPadding = null;
      }
      if (modal && previousFocus && previousFocus.focus) {
        try {
          previousFocus.focus({ preventScroll: true });
        } catch (e) {
          previousFocus.focus();
        }
      }
    }

    function dismiss() {
      if (overlay.getAttribute('data-aip-closing') === '1') return;
      overlay.setAttribute('data-aip-closing', '1');
      overlay.classList.remove('is-open');
      recordEvent(campaign.id, 'popup_dismissed');
      if (!settled) recordDismissed(campaign.id);
      detach();
      // A teaser keeps an unconverted popup one click away for the rest of this page view.
      var keep = campaign.teaser && !settled && !bar;
      setTimeout(function () {
        if (keep && !expired) {
          overlay.hidden = true;
          showTeaser();
        } else if (overlay.parentNode) {
          overlay.parentNode.removeChild(overlay);
        }
        releaseScreen(campaign.id);
      }, 200);
    }

    // The countdown hit zero: the offer is over, so the popup (and its teaser)
    // goes away without counting as a dismissal. Converted visitors keep their view.
    function expire() {
      if (settled || expired) return;
      expired = true;
      if (teaser && teaser.el.parentNode) teaser.el.parentNode.removeChild(teaser.el);
      if (overlay.getAttribute('data-aip-closing') !== '1') {
        overlay.setAttribute('data-aip-closing', '1');
        overlay.classList.remove('is-open');
        detach();
      }
      setTimeout(function () {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        releaseScreen(campaign.id);
      }, 200);
    }

    function showTeaser() {
      var tab = createTeaser(campaign, displayPosition(display, campaign.position));
      teaser = tab;
      tab.open.addEventListener('click', function () {
        // Another campaign's popup is open: the teaser waits for it to close.
        if (onScreen) return;
        onScreen = campaign.id;
        if (tab.el.parentNode) tab.el.parentNode.removeChild(tab.el);
        overlay.hidden = false;
        overlay.removeAttribute('data-aip-closing');
        previousFocus = document.activeElement;
        attach();
      });
      tab.close.addEventListener('click', function () {
        if (tab.el.parentNode) tab.el.parentNode.removeChild(tab.el);
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      });
      document.body.appendChild(tab.el);
    }

    // Swap the popup content for the success view. Returns false when the
    // renderer is missing so callers can keep the old inline message.
    function showSuccess(kind) {
      var renderSuccess = window.AIPRenderDesign && window.AIPRenderDesign.renderSuccess;
      var card = overlay.querySelector('.aip-design-card') || overlay.querySelector('.aip-card');
      if (!renderSuccess || !card) return false;
      var text = messagesFor(campaign);
      var code = campaign.discount_code || '';
      var custom = campaign.color_button && (!campaign.design || !untouchedColors(campaign));
      var accent = custom ? campaign.color_button : '';
      var success = renderSuccess(card, {
        kind: kind,
        code: code,
        reward: campaign.discount_label || (game && game.prize) || '',
        messages: text,
        design: campaign.design,
        accent: accent || undefined,
        onAccent: accent ? contrastingText(accent) : undefined,
      });
      if (success.copyBtn) {
        var resetTimer = null;
        success.copyBtn.addEventListener('click', function () {
          recordEvent(campaign.id, 'coupon_copied');
          copyText(code).then(function (ok) {
            if (!ok) {
              if (success.codeValue) selectText(success.codeValue);
              success.copyBtn.textContent = text.copy_failed;
              return;
            }
            success.copyBtn.textContent = '\u2713 ' + text.copied;
            success.copyBtn.classList.add('is-copied');
            if (resetTimer) clearTimeout(resetTimer);
            resetTimer = setTimeout(function () {
              success.copyBtn.textContent = text.copy;
              success.copyBtn.classList.remove('is-copied');
            }, 2000);
          });
        });
      }
      if (success.applyBtn) {
        success.applyBtn.addEventListener('click', function () {
          recordEvent(campaign.id, 'coupon_applied');
          success.applyBtn.disabled = true;
          window.location.assign(discountUrl(code));
        });
      }
      success.backBtn.addEventListener('click', dismiss);
      try {
        success.title.focus({ preventScroll: true });
      } catch (e) {
        success.title.focus();
      }
      return true;
    }

    // Second form step after a new lead (phone + SMS consent, or a preference
    // question). Resolves when it is sent or skipped; games and one-line bars keep
    // their one-step flow.
    function runSecondStep(lead) {
      var step = campaign.second_step;
      var renderStep = window.AIPRenderDesign && window.AIPRenderDesign.renderSecondStep;
      var card = overlay.querySelector('.aip-design-card') || overlay.querySelector('.aip-card');
      if (!step || game || bar || !renderStep || !card || !lead || !lead.id || !lead.lead_token) {
        return Promise.resolve();
      }
      var text = messagesFor(campaign);
      text.sms_consent = withShopName(text.sms_consent);
      var custom = campaign.color_button && (!campaign.design || !untouchedColors(campaign));
      var accent = custom ? campaign.color_button : '';
      var parts = renderStep(card, {
        step: step,
        messages: text,
        design: campaign.design,
        accent: accent || undefined,
        onAccent: accent ? contrastingText(accent) : undefined,
        dialCode: dialCodeFor(cfg.country),
      });
      try {
        parts.title.focus({ preventScroll: true });
      } catch (e) {
        parts.title.focus();
      }
      return new Promise(function (resolve) {
        var done = false;
        function finish() {
          if (done) return;
          done = true;
          resolve();
        }
        function fail(message) {
          parts.submit.disabled = false;
          parts.msg.hidden = false;
          parts.msg.textContent = message;
        }
        parts.skip.addEventListener('click', finish);
        parts.form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var payload = { lead_token: lead.lead_token };
          if (step.kind === 'phone') {
            var raw = parts.phone ? parts.phone.value : '';
            var digits = raw.replace(/\D/g, '');
            if (!/^\s*(\+|00)/.test(raw) || digits.length < 7 || digits.length > 17) {
              fail(text.phone_invalid);
              return;
            }
            if (!parts.consent || !parts.consent.checked) {
              fail(text.sms_consent_required);
              return;
            }
            payload.phone = raw;
            payload.sms_consent = true;
            payload.sms_consent_text = parts.consentText ? parts.consentText.textContent : '';
          } else {
            var picked = '';
            for (var c = 0; c < parts.choices.length; c += 1) {
              if (parts.choices[c].checked) picked = parts.choices[c].value;
            }
            if (!picked) {
              fail(text.answer_required);
              return;
            }
            payload.answer = picked;
          }
          parts.submit.disabled = true;
          parts.msg.hidden = true;
          postJson('/leads/' + encodeURIComponent(lead.id) + '/step', payload)
            .then(function (res) {
              // 404/409: the step closed (token used or expired); do not hold the visitor.
              if (res.ok || res.status === 404 || res.status === 409) {
                finish();
                return;
              }
              return res
                .json()
                .catch(function () {
                  return null;
                })
                .then(function (body) {
                  var code = body && body.error && body.error.code;
                  if (code === 'storefront.invalid_phone') fail(text.phone_invalid);
                  else if (code === 'storefront.sms_consent_required') fail(text.sms_consent_required);
                  else if (code === 'storefront.invalid_answer') fail(text.answer_required);
                  else fail(text.error);
                });
            })
            .catch(function () {
              fail(text.error);
            });
        });
      });
    }

    if (closeBtn) closeBtn.addEventListener('click', dismiss);
    overlay.addEventListener('click', function (ev) {
      if (modal && ev.target === overlay) dismiss();
    });
    var closeActions = overlay.querySelectorAll('[data-aip-action="close_popup"]');
    for (var ca = 0; ca < closeActions.length; ca += 1) {
      closeActions[ca].addEventListener('click', dismiss);
    }

    // Game skins spin to the campaign's coupon before the success view.
    function playGame() {
      if (!game || !hasCoupon(campaign)) return Promise.resolve();
      if (submit) submit.classList.add('is-game');
      return game.play();
    }

    if (!form || !email || !submit || !msg) {
      if (submit) {
        submit.addEventListener('click', function () {
          recordEvent(campaign.id, 'cta_clicked');
          var stamped = stampCampaign(campaign.id);
          var ctaUrl = safeCtaUrl(campaign.cta_url);
          if (ctaUrl) {
            // A link, with or without a code: a single-variant set goes into the
            // cart first (then the cart opens), the code is applied on the way.
            settled = true;
            recordConverted(campaign.id, hasCoupon(campaign) ? 'coupon' : 'link');
            submit.disabled = true;
            var coupon = hasCoupon(campaign) ? ownCode(campaign, null) : Promise.resolve(null);
            Promise.all([playGame(), coupon]).then(function (res) {
              // Closed during the game: nothing goes into the cart.
              if (overlay.getAttribute('data-aip-closing') === '1') return;
              var code = res[1];
              addSetToCart(campaign).then(function (added) {
                var next = added ? storeRoot() + 'cart' : ctaUrl;
                if (code) recordEvent(campaign.id, 'coupon_applied');
                goToCtaUrl(function () {
                  return code ? discountUrl(code, next) : next;
                }, stamped);
              });
            });
          } else if (hasCoupon(campaign)) {
            settled = true;
            recordConverted(campaign.id, 'coupon');
            submit.disabled = true;
            Promise.all([playGame(), ownCode(campaign, null)]).then(function () {
              if (overlay.getAttribute('data-aip-closing') === '1') return;
              if (!showSuccess('coupon')) {
                submit.hidden = true;
                appendCoupon(submit.parentNode || overlay, campaign);
              }
            });
          } else {
            dismiss();
          }
        });
      }
      return;
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var consentInput = form.querySelector('input[name="marketing_consent"]');
      if (!consentInput || !consentInput.checked) {
        submit.disabled = false;
        msg.hidden = false;
        msg.classList.add('aip-err');
        msg.textContent = messagesFor(campaign).consent_required;
        return;
      }
      var consentSpan = consentInput.parentElement
        ? consentInput.parentElement.querySelector('span')
        : null;
      // What the shopper agreed to, with the privacy page it linked.
      var consentLink = consentSpan ? consentSpan.querySelector('a') : null;
      var consentText = consentSpan ? consentSpan.textContent : '';
      if (consentLink && consentLink.href) consentText += ' (' + consentLink.href + ')';
      submit.disabled = true;
      msg.hidden = true;
      msg.classList.remove('aip-err');
      postJson('/leads', {
        campaign_id: campaign.id,
        email: email.value,
        page_url: window.location.href,
        source: 'popup',
        consent: true,
        consent_text: consentText,
        visitor_id: visitorId(),
      })
        .then(function (res) {
          if (!res.ok && res.status !== 409) {
            throw new Error('lead_failed');
          }
          settled = true;
          recordConverted(campaign.id, 'lead');
          stampCampaign(campaign.id);
          email.disabled = true;
          // A new lead brings its own code; a known email (409) asks for the visitor's code.
          var leadBody = res.ok
            ? res.json().catch(function () {
                return null;
              })
            : Promise.resolve(null);
          var coded = leadBody.then(function (body) {
            return ownCode(campaign, body && body.discount_code);
          });
          var stepped = leadBody.then(runSecondStep);
          Promise.all([playGame(), coded, stepped]).then(function () {
            if (overlay.getAttribute('data-aip-closing') === '1') return;
            if (showSuccess('lead')) return;
            var text = messagesFor(campaign);
            msg.hidden = false;
            if (campaign.discount_code) {
              appendCoupon(form, campaign);
              msg.textContent = text.lead_body_code;
            } else {
              msg.textContent = text.lead_title;
            }
            submit.hidden = true;
          });
        })
        .catch(function () {
          submit.disabled = false;
          msg.hidden = false;
          msg.classList.add('aip-err');
          msg.textContent = messagesFor(campaign).error;
        });
    });
  }

  function hasCoupon(campaign) {
    return Boolean(campaign.discount_code || campaign.unique_codes);
  }

  // Unique-code campaigns hand each visitor their own code instead of a shared one.
  function ownCode(campaign, fromLead) {
    if (!campaign.unique_codes) return Promise.resolve(campaign.discount_code);
    if (fromLead) {
      campaign.discount_code = fromLead;
      return Promise.resolve(fromLead);
    }
    return postJson('/code', { campaign_id: campaign.id, visitor_id: visitorId() })
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (body) {
        if (body && body.discount_code) campaign.discount_code = body.discount_code;
        return campaign.discount_code;
      })
      .catch(function () {
        return campaign.discount_code;
      });
  }

  function appendBranding(overlay) {
    if (!branding || !branding.label) return;
    var host = overlay.querySelector('.aip-design-body') || overlay.querySelector('.aip-card');
    if (!host) return;
    var badge;
    if (branding.url && /^https:\/\//.test(branding.url)) {
      badge = document.createElement('a');
      badge.href = branding.url;
      badge.target = '_blank';
      badge.rel = 'noopener';
    } else {
      badge = document.createElement('span');
    }
    badge.className = 'aip-branding';
    badge.textContent = branding.label;
    host.appendChild(badge);
  }

  var DISPLAYS = { modal: 1, slide_in: 1, bar_top: 1, bar_bottom: 1 };

  // Phones show the desktop display unless the merchant picked one for phones;
  // `sheet` is the bottom panel. Mirrors effectiveDisplay in src/core/types/campaign.ts.
  function effectiveDisplay(campaign, mobile) {
    var desktop = DISPLAYS[campaign.display] ? campaign.display : 'modal';
    if (!mobile) return desktop;
    var forced = campaign.display_mobile;
    if (forced === 'sheet') return 'sheet';
    if (forced && forced !== 'auto' && DISPLAYS[forced]) return forced;
    return desktop;
  }

  // Bars ignore the grid position; a slide-in never sits in the middle of the page.
  function displayPosition(display, position) {
    var value = position || 'center';
    if (display === 'bar_top') return 'top_center';
    if (display === 'bar_bottom' || display === 'sheet') return 'bottom_center';
    if (display !== 'slide_in' || value.indexOf('center') !== 0) return value;
    return value === 'center_left' ? 'bottom_left' : 'bottom_right';
  }

  var FOCUSABLE =
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
    'textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

  function visibleFocusables(root) {
    var nodes = root.querySelectorAll(FOCUSABLE);
    var out = [];
    for (var i = 0; i < nodes.length; i += 1) {
      if (!nodes[i].hidden && nodes[i].offsetParent !== null) out.push(nodes[i]);
    }
    return out;
  }

  function focusFirst(root) {
    var items = visibleFocusables(root);
    var target = root.querySelector('input[type="email"]') || items[0];
    if (!target) return;
    try {
      target.focus({ preventScroll: true });
    } catch (e) {
      target.focus();
    }
  }

  // Keep Tab inside a modal popup.
  function trapTab(root, ev) {
    var items = visibleFocusables(root);
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    var active = document.activeElement;
    if (!root.contains(active)) {
      ev.preventDefault();
      first.focus();
    } else if (ev.shiftKey && active === first) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && active === last) {
      ev.preventDefault();
      first.focus();
    }
  }

  function createTeaser(campaign, position) {
    var el = document.createElement('div');
    el.className =
      'aip-teaser aip-teaser--' + (String(position).indexOf('left') !== -1 ? 'left' : 'right');
    if (campaign.color_button) {
      el.style.background = campaign.color_button;
      el.style.color = contrastingText(campaign.color_button);
    }
    var open = document.createElement('button');
    open.type = 'button';
    open.className = 'aip-teaser-open';
    var label = String(campaign.headline || campaign.title || '');
    open.textContent = label.length > 40 ? label.slice(0, 39) + '\u2026' : label;
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'aip-teaser-close';
    close.setAttribute('aria-label', 'Close');
    close.textContent = '\u00d7';
    el.appendChild(open);
    el.appendChild(close);
    return { el: el, open: open, close: close };
  }

  function sameHex(a, b) {
    return String(a || '').toLowerCase() === String(b || '').toLowerCase();
  }

  function untouchedColors(campaign) {
    var stocks = [
      { container: '#ffffff', button: '#047857', text: '#111827' },
      { container: '#1a1030', button: '#fb7185', text: '#ffffff' },
    ];
    for (var i = 0; i < stocks.length; i += 1) {
      var stock = stocks[i];
      if (
        sameHex(campaign.color_container, stock.container) &&
        sameHex(campaign.color_button, stock.button) &&
        sameHex(campaign.color_text, stock.text)
      ) {
        return true;
      }
    }
    return false;
  }

  function applyCampaignColors(card, campaign) {
    if (campaign.color_container) card.style.backgroundColor = campaign.color_container;
    if (campaign.color_text) {
      card.style.color = campaign.color_text;
      var nodes = card.querySelectorAll(
        '.aip-design-headline, .aip-design-incentive, .aip-design-timer, .aip-design-dismiss',
      );
      for (var i = 0; i < nodes.length; i += 1) nodes[i].style.color = campaign.color_text;
    }
    if (campaign.color_button) {
      var wheel = card.querySelector('.aip-game');
      var renderer = window.AIPRenderDesign;
      if (wheel && renderer && renderer.setGamePrimary) {
        renderer.setGamePrimary(wheel, campaign.color_button);
      }
      var submit = card.querySelector('.aip-design-submit');
      if (submit) {
        submit.style.background = campaign.color_button;
        submit.style.color = contrastingText(campaign.color_button);
        // The skin's hover colours belong to its own button colour.
        submit.removeAttribute('data-aip-hover');
      }
    }
  }

  function contrastingText(hex) {
    var raw = String(hex || '').replace('#', '');
    var full =
      raw.length === 3
        ? raw
            .split('')
            .map(function (c) {
              return c + c;
            })
            .join('')
        : raw;
    if (full.length !== 6) return '#ffffff';
    var r = parseInt(full.slice(0, 2), 16);
    var g = parseInt(full.slice(2, 4), 16);
    var b = parseInt(full.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return '#ffffff';
    return (r * 299 + g * 587 + b * 114) / 1000 >= 150 ? '#111827' : '#ffffff';
  }

  function scrollDepth() {
    var doc = document.documentElement;
    var max = Math.max(doc.scrollHeight - window.innerHeight, 1);
    return Math.min(100, ((window.pageYOffset || doc.scrollTop || 0) / max) * 100);
  }

  // Opens once the page is scrolled far enough; immediately when no depth is set.
  function afterScroll(percent, done) {
    if (!percent || scrollDepth() >= percent) {
      done();
      return;
    }
    function onScroll() {
      if (scrollDepth() < percent) return;
      window.removeEventListener('scroll', onScroll);
      done();
    }
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Phones have no mouse leaving the window: a quick scroll back up reads as leaving.
  function armTouchExit(onExit) {
    var lastY = window.pageYOffset || 0;
    var lastAt = Date.now();
    var deepest = lastY;
    window.addEventListener(
      'scroll',
      function () {
        var y = window.pageYOffset || 0;
        var at = Date.now();
        deepest = Math.max(deepest, y);
        var up = lastY - y;
        var fast = up > window.innerHeight * 0.3 && at - lastAt < 500;
        if (fast && deepest > window.innerHeight * 0.5) onExit();
        if (at - lastAt > 200) {
          lastY = y;
          lastAt = at;
        }
      },
      { passive: true },
    );
  }

  function armTrigger(campaign) {
    var trigger = campaign.trigger || 'exit_intent';
    var t = campaign.targeting || {};
    var delay = typeof t.delay_seconds === 'number' ? t.delay_seconds * 1000 : delayMs(trigger);
    var scroll = typeof t.scroll_percent === 'number' ? t.scroll_percent : 0;

    function open() {
      requestOpen(campaign);
    }

    if (isExitIntent(trigger)) {
      var armed = false;
      var exit = function () {
        if (armed) return;
        armed = true;
        requestOpen(campaign);
      };
      // Leaving the window (no element under the pointer) through the top edge.
      // Browsers often report the last in-page position, a few px inside the top
      // edge rather than at or above 0, so allow a small band.
      document.addEventListener('mouseout', function (ev) {
        if (ev.relatedTarget || ev.toElement) return;
        if (ev.clientY > EXIT_EDGE_PX) return;
        exit();
      });
      if (isMobile()) armTouchExit(exit);
      if (delay > 0) {
        setTimeout(function () {
          afterScroll(scroll, open);
        }, delay);
      }
      return;
    }

    setTimeout(function () {
      afterScroll(scroll, open);
    }, Math.max(delay, 800));
  }

  function shopifyLocale() {
    if (typeof cfg.locale === 'string' && cfg.locale) return cfg.locale;
    try {
      return (window.Shopify && window.Shopify.locale) || '';
    } catch (e) {
      return '';
    }
  }

  var THRESHOLD_TRIGGERS = { cart_below_threshold: true };

  function needsCartCheck(campaign) {
    return (
      THRESHOLD_TRIGGERS[campaign.trigger] === true &&
      !!campaign.threshold &&
      Number(campaign.threshold.amount) > 0
    );
  }

  function formatMoney(cents, currency) {
    var amount = cents / 100;
    try {
      return new Intl.NumberFormat(document.documentElement.lang || undefined, {
        style: 'currency',
        currency: currency,
        minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch (e) {
      return amount.toFixed(2) + ' ' + currency;
    }
  }

  // Resolve the cart against the threshold. The threshold is in the shop's
  // currency; Shopify.currency.rate converts it to the cart's presentment currency.
  // Resolves null when the cart is empty or already over the threshold.
  // One /cart.js read per page, shared by every threshold campaign.
  var cartRead = null;
  function readCart() {
    if (!cartRead && typeof platform.readCart === 'function') {
      // Resolves a cart shaped like /cart.js ({ item_count, total_price in cents, currency }) or null.
      cartRead = Promise.resolve()
        .then(platform.readCart)
        .catch(function () {
          return null;
        });
    }
    if (!cartRead) {
      cartRead = fetch('/cart.js', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
        .then(function (res) {
          return res.ok ? res.json() : null;
        })
        .catch(function () {
          return null;
        });
    }
    return cartRead;
  }

  function cartAmounts(campaign) {
    return readCart()
      .then(function (cart) {
        if (!cart || !(Number(cart.item_count) > 0)) return null;
        var shopCurrency = (window.Shopify && window.Shopify.currency) || {};
        var rate = Number(shopCurrency.rate) || 1;
        var target = Math.round(Number(campaign.threshold.amount) * rate * 100);
        var total = Number(cart.total_price) || 0;
        if (!(target > 0) || total >= target) return null;
        var currency = cart.currency || shopCurrency.active || campaign.threshold.currency;
        if (!currency) return null;
        return {
          amounts: {
            remaining: formatMoney(target - total, currency),
            threshold: formatMoney(target, currency),
          },
          progress: total / target,
        };
      })
      .catch(function () {
        return null;
      });
  }

  function withAmounts(campaign) {
    var fill = window.AIPRenderDesign && window.AIPRenderDesign.fillAmounts;
    if (!campaign.amounts || !fill) return campaign;
    var copy = {};
    Object.keys(campaign).forEach(function (key) {
      copy[key] = campaign[key];
    });
    copy.headline = fill(campaign.headline, campaign.amounts);
    copy.incentive = fill(campaign.incentive, campaign.amounts);
    copy.cta = fill(campaign.cta, campaign.amounts);
    return copy;
  }

  function boot() {
    var locale = shopifyLocale();
    var path = '/config';
    if (locale) path += '?locale=' + encodeURIComponent(locale);
    fetch(proxyUrl(path), {
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
    })
      .then(function (res) {
        if (!res.ok) throw new Error('config_failed');
        return res.json();
      })
      .then(function (data) {
        branding = (data && data.branding) || null;
        var now = Date.now();
        touchVisit(now);
        eligibleCampaigns((data && data.campaigns) || []).forEach(function (campaign) {
          if (!needsCartCheck(campaign)) {
            armTrigger(campaign);
            return;
          }
          cartAmounts(campaign).then(function (result) {
            if (!result) return;
            campaign.amounts = result.amounts;
            campaign.progress = result.progress;
            armTrigger(campaign);
          });
        });
      })
      .catch(function () {
        /* silent — storefront must never break the shop */
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
