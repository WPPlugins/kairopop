import {
  contrastingText,
  type DesignAmounts,
  type PopupDesign,
  type PopupSkinSlot,
  type PopupSkinStyle,
} from '@core/types/campaign';
import { clampSegments, setGamePrimary, type GameHandle } from './game-shared';
import { createScratch } from './game-scratch';
import { createSlot } from './game-slot';
import { createWheel } from './game-wheel';

export interface RenderDesignParts {
  card: HTMLElement;
  form: HTMLFormElement | null;
  email: HTMLInputElement | null;
  submit: HTMLButtonElement;
  closeBtn: HTMLButtonElement;
  msg: HTMLParagraphElement;
  ctaOnly: boolean;
  /** Playable game (wheel) when the skin has one. */
  game: GameHandle | null;
  /** First `timer` slot; its text is the countdown's starting time. */
  timer: HTMLElement | null;
}

export interface DesignColorOverrides {
  container?: string;
  button?: string;
  text?: string;
}

export interface RenderDesignOptions {
  design: PopupDesign | Record<string, unknown>;
  headline?: string;
  incentive?: string;
  cta?: string;
  size?: string;
  mobile?: boolean;
  preview?: boolean;
  colors?: DesignColorOverrides;
  /** Formatted money for `{remaining}` / `{threshold}` in any slot text. */
  amounts?: DesignAmounts;
  /** Cart progress toward the threshold, 0–1; hides `progress` slots when absent. */
  progress?: number | null;
  /** Game skins: merchant slice count and the seed that fixes the slice order. */
  game?: { segments?: number | null; seed?: string };
  /** What the campaign's discount gives ("25% off"): the prize the game lands on. */
  prize?: string | null;
  /** `bar`: one slim row (headline, offer, form or button) for top/bottom bars. */
  shape?: 'card' | 'bar';
  /** Email consent copy in the store language, with the privacy link. */
  consent?: ConsentCopy;
}

export interface ConsentCopy {
  /** Full consent sentence, store name filled in. */
  text: string;
  /** Merchant privacy page, else the store's Shopify privacy policy; no link when empty. */
  privacyUrl?: string | null;
  privacyLabel?: string;
}


function fillAmounts(text: string, amounts: DesignAmounts | undefined): string {
  if (!amounts || text.indexOf('{') === -1) return text;
  return text.replace(/\{remaining\}/g, amounts.remaining).replace(/\{threshold\}/g, amounts.threshold);
}

/** Seconds in a timer slot's `HH:MM:SS` / `MM:SS` text; 0 when it is not a clock. */
export function timerSeconds(text: string): number {
  const match = /^\s*(?:(\d{1,3}):)?(\d{1,2}):(\d{2})\s*$/.exec(text);
  if (!match) return 0;
  return Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

function formatTimer(seconds: number, withHours: boolean): string {
  const s = Math.max(0, seconds);
  const pad = (n: number) => (n < 10 ? '0' : '') + n;
  if (!withHours) return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

/**
 * Counts a timer slot down to `endsAt` (epoch ms) once a second, keeping the
 * slot's shape (with or without hours). Calls `onDone` once at zero and returns
 * a stop function. Mirrors `startCountdown` in popups-runtime.js.
 */
export function startCountdown(el: HTMLElement, endsAt: number, onDone?: () => void): () => void {
  const withHours = (el.textContent || '').split(':').length > 2;
  let interval: ReturnType<typeof setInterval> | null = null;
  const stop = () => {
    if (interval !== null) clearInterval(interval);
    interval = null;
  };
  const tick = () => {
    const left = Math.ceil((endsAt - Date.now()) / 1000);
    el.textContent = formatTimer(left, withHours);
    if (left > 0) return;
    stop();
    onDone?.();
  };
  interval = setInterval(tick, 1000);
  tick();
  return stop;
}

function progressBar(
  design: Skin,
  style: PopupSkinStyle | undefined,
  progress: number,
  scale: number,
): HTMLElement {
  const track = document.createElement('div');
  track.className = 'aip-design-progress';
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', '100');
  const pct = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  track.setAttribute('aria-valuenow', String(pct));
  const fill = document.createElement('div');
  fill.className = 'aip-design-progress-fill';
  fill.style.width = `${pct}%`;
  const fillColor = colorOf(design, style?.color);
  if (fillColor) fill.style.background = fillColor;
  const trackColor = colorOf(design, style?.background);
  if (trackColor) track.style.background = trackColor;
  const height = scaledPx(typeof style?.height === 'number' ? style.height : undefined, scale);
  if (height) track.style.height = height;
  const radius = radiusOf(design, style?.radius);
  if (radius) {
    track.style.borderRadius = radius;
    fill.style.borderRadius = radius;
  }
  const margin = paddingOf(style?.margin, scale);
  if (margin) track.style.margin = margin;
  track.appendChild(fill);
  return track;
}

/**
 * Email marketing consent: one unchecked box per email form, required on the
 * storefront. The text comes in the store language and is not merchant-editable;
 * the privacy link follows it when there is one. Mirrors `marketingConsentField`
 * in popups-runtime.js.
 */
function marketingConsentLabel(
  preview: boolean,
  consent: ConsentCopy | undefined,
): HTMLLabelElement {
  const lang = (document.documentElement.lang || '').toLowerCase();
  const text =
    consent?.text ||
    (lang.startsWith('tr')
      ? 'Pazarlama iletileri almayı kabul ediyorum.'
      : 'I agree to receive marketing emails.');
  const label = document.createElement('label');
  label.className = 'aip-design-check aip-marketing-consent';
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.name = 'marketing_consent';
  box.required = !preview;
  const span = document.createElement('span');
  span.textContent = text;
  if (consent?.privacyUrl) {
    const link = document.createElement('a');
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

const SCALE: Record<string, number> = { small: 0.85, medium: 1, large: 1.15 };

/** How much bigger the largest size renders than `size`; previews fit to the largest. */
export function sizeHeadroom(size: string | undefined): number {
  return SCALE.large / (SCALE[size || 'medium'] ?? 1);
}
const LAYOUTS = new Set(['center', 'split', 'split-reverse', 'image-background', 'stack']);
const WEB_FONTS: Record<string, string> = {
  Inter: 'Inter:wght@400;500;600;700;800;900',
  Montserrat: 'Montserrat:wght@400;500;600;700;800;900',
  'Bebas Neue': 'Bebas+Neue',
  Creepster: 'Creepster',
  Fredoka: 'Fredoka:wght@400;500;600;700',
};

const SYSTEM_FONT_STACK =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const SERIF_FONTS = new Set(['Georgia', 'Times New Roman']);

/** CSS font-family value with a generic fallback; also loads known web fonts. */
function fontStack(family: string): string {
  const name = family.trim();
  if (!name) return '';
  if (name === '-apple-system' || name === 'system-ui') return SYSTEM_FONT_STACK;
  ensureWebFont(name);
  const quoted = /^[\w-]+$/.test(name) ? name : `'${name.replace(/'/g, '')}'`;
  return `${quoted}, ${SERIF_FONTS.has(name) ? 'serif' : 'sans-serif'}`;
}

function ensureWebFont(family: string) {
  const query = WEB_FONTS[family];
  if (!query || typeof document === 'undefined') return;
  const id = `aip-font-${family.replace(/\s+/g, '-').toLowerCase()}`;
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${query}&display=swap`;
  document.head.appendChild(link);
}

type Skin = PopupDesign;

function applyMobile(design: Skin): Skin {
  const mobile = design.variants?.mobile;
  if (!mobile) return design;
  const slots = (design.slots ?? []).map((slot) => {
    const patch = mobile.slots?.[slot.id]?.style;
    if (!patch) return slot;
    return { ...slot, style: { ...slot.style, ...patch } };
  });
  return {
    ...design,
    layout: mobile.layout || design.layout,
    card: { ...design.card, ...mobile.card },
    slots,
  };
}

function colorOf(design: Skin, name: string | undefined): string {
  if (!name) return '';
  if (name.startsWith('#')) return name;
  return design.tokens?.colors?.[name] || '';
}

function radiusOf(design: Skin, name: string | number | undefined): string {
  if (typeof name === 'number') return `${name}px`;
  if (!name) return '';
  const token = design.tokens?.radii?.[name];
  if (typeof token === 'number') return `${token}px`;
  return name.endsWith('px') ? name : '';
}

/** Box value (padding, margin, size) in px, grown or shrunk with the popup size. */
function paddingOf(value: string | number | undefined, scale: number): string {
  if (typeof value === 'number') return `${Math.round(value * scale)}px`;
  if (!value || scale === 1) return value || '';
  return value.replace(/(\d*\.?\d+)px/g, (_, n: string) => `${Math.round(Number(n) * scale)}px`);
}

function scaledPx(value: number | undefined, scale: number): string {
  if (typeof value !== 'number') return '';
  return `${Math.round(value * scale)}px`;
}

const TEXT_TRANSFORMS = new Set(['uppercase', 'lowercase', 'capitalize', 'none']);

/** Text styles shared by every slot: unitless line height, px letter spacing. */
function applyTextStyle(el: HTMLElement, style: PopupSkinStyle, scale: number) {
  if (typeof style.lineHeight === 'number' && style.lineHeight > 0) {
    el.style.lineHeight = String(style.lineHeight);
  }
  if (typeof style.letterSpacing === 'number') {
    el.style.letterSpacing = `${Math.round(style.letterSpacing * scale * 100) / 100}px`;
  }
  if (style.textTransform && TEXT_TRANSFORMS.has(style.textTransform)) {
    el.style.textTransform = style.textTransform;
  }
}

const DISMISS_ICON =
  '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
  '<path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round"/></svg>';

/** A `close_popup` button reads as a text link with a close icon, never a filled button. */
function asDismissLink(button: HTMLButtonElement, align: string | undefined) {
  button.className = 'aip-design-dismiss';
  button.style.background = 'none';
  button.style.border = 'none';
  button.style.boxShadow = 'none';
  button.style.alignSelf =
    align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center';
  const label = document.createElement('span');
  label.textContent = button.textContent;
  button.innerHTML = DISMISS_ICON;
  button.appendChild(label);
}

function applyColorOverrides(card: HTMLElement, colors: DesignColorOverrides | undefined) {
  if (!colors) return;
  if (colors.container) card.style.backgroundColor = colors.container;
  if (colors.text) {
    card.style.color = colors.text;
    for (const node of card.querySelectorAll<HTMLElement>(
      '.aip-design-headline, .aip-design-incentive, .aip-design-timer, .aip-design-dismiss',
    )) {
      node.style.color = colors.text;
    }
  }
  if (colors.button) {
    const wheel = card.querySelector('.aip-game');
    if (wheel) setGamePrimary(wheel, colors.button);
    const submit = card.querySelector<HTMLElement>('.aip-design-submit');
    if (submit) {
      submit.style.background = colors.button;
      submit.style.color = contrastingText(colors.button);
      // The skin's hover colours belong to its own button colour.
      submit.removeAttribute('data-aip-hover');
    }
  }
}

function applySlotStyle(
  el: HTMLElement,
  design: Skin,
  style: PopupSkinStyle | undefined,
  scale: number,
) {
  if (!style) return;
  const color = colorOf(design, style.color);
  const background = colorOf(design, style.background);
  if (color) el.style.color = color;
  if (background) el.style.background = background;
  const size = scaledPx(style.size, scale);
  if (size) el.style.fontSize = size;
  if (style.weight != null && style.weight !== '') el.style.fontWeight = String(style.weight);
  if (style.align) el.style.textAlign = style.align;
  const radius = radiusOf(design, style.radius);
  if (radius) el.style.borderRadius = radius;
  const padding = paddingOf(style.padding, scale);
  if (padding) el.style.padding = padding;
  const margin = paddingOf(style.margin, scale);
  if (margin) el.style.margin = margin;
  if (typeof style.border === 'string' && style.border) el.style.border = style.border;
  if (typeof style.shadow === 'string' && style.shadow) el.style.boxShadow = style.shadow;
  if (typeof style.fontFamily === 'string') {
    const font = fontStack(style.fontFamily);
    if (font) el.style.fontFamily = font;
  }
  applyTextStyle(el, style, scale);
  applyHoverStyle(el, design, style.hover);
}

/** Hover colours go through CSS variables; design.css holds the :hover rules. */
function applyHoverStyle(el: HTMLElement, design: Skin, hover: PopupSkinStyle['hover']) {
  if (!hover) return;
  const keys: string[] = [];
  const color = colorOf(design, hover.color);
  if (color) {
    el.style.setProperty('--aip-hover-color', color);
    keys.push('color');
  }
  const background = colorOf(design, hover.background);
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

function applyLayoutStyle(el: HTMLElement, style: PopupSkinStyle | undefined, scale: number) {
  if (!style) return;
  if (style.position === 'relative' || style.position === 'static') {
    el.style.position = style.position;
  }
  const width = paddingOf(style.width, scale);
  if (width) el.style.width = width;
  const height = paddingOf(style.height, scale);
  if (height) el.style.height = height;
  if (style.left) el.style.left = style.left;
  if (style.transform) el.style.transform = style.transform;
  if (style.transformOrigin) el.style.transformOrigin = style.transformOrigin;
  const margin = paddingOf(style.margin, scale);
  if (margin) el.style.margin = margin;
}

export function render(
  parent: HTMLElement,
  opts: RenderDesignOptions,
): RenderDesignParts | null {
  const raw = (opts.design ?? {}) as Skin;
  if (opts.shape === 'bar') return renderBar(parent, raw, opts);
  const mobile = Boolean(opts.mobile);
  const design = mobile ? applyMobile(raw) : raw;
  const scale = SCALE[opts.size || 'medium'] ?? 1;
  const layoutName = String(design.layout || 'center');
  const layout = LAYOUTS.has(layoutName) ? layoutName : 'center';
  const split = layout === 'split' || layout === 'split-reverse';
  const slots = design.slots ?? [];
  const assets = design.assets ?? {};
  const cardSpec = design.card ?? {};

  parent.innerHTML = '';

  const card = document.createElement('div');
  card.className = `aip-design-card aip-design-card--${layout}${mobile ? ' aip-design-card--mobile' : ''}`;
  const tokenFont = design.tokens?.fontFamily ? fontStack(design.tokens.fontFamily) : '';
  if (tokenFont) card.style.fontFamily = tokenFont;
  card.style.background = colorOf(design, cardSpec.background) || '#ffffff';
  card.style.color = design.tokens?.colors?.text || '#111827';
  const radius = radiusOf(design, cardSpec.radius);
  if (radius) card.style.borderRadius = radius;
  if (cardSpec.shadow) card.style.boxShadow = cardSpec.shadow;
  if (typeof cardSpec.maxWidth === 'number') {
    const px = Math.round(cardSpec.maxWidth * scale);
    card.style.width = opts.preview ? `${px}px` : `min(100%, ${px}px)`;
    if (opts.preview) card.style.maxWidth = 'none';
  }
  // Desktop padding is too roomy on a phone; skins without their own mobile padding get half.
  const padding = paddingOf(
    cardSpec.padding,
    mobile && raw.variants?.mobile?.card?.padding == null ? scale / 2 : scale,
  );
  if (padding && !split) card.style.padding = padding;
  if (
    typeof cardSpec.mediaRatio === 'number' &&
    cardSpec.mediaRatio > 0 &&
    cardSpec.mediaRatio < 1
  ) {
    const mediaPct = Math.round(cardSpec.mediaRatio * 1000) / 10;
    card.style.setProperty('--aip-media-basis', `${mediaPct}%`);
    card.style.setProperty('--aip-body-basis', `${Math.round((100 - mediaPct) * 10) / 10}%`);
  }

  if (layout === 'image-background') {
    const bgSlot = slots.find((slot) => slot.role === 'image' || slot.role === 'game');
    const src = bgSlot?.asset ? assets[bgSlot.asset]?.src : '';
    if (src) {
      card.style.backgroundImage = `url("${src}")`;
      card.style.backgroundSize = (bgSlot?.asset && assets[bgSlot.asset]?.fit) || 'cover';
      card.style.backgroundPosition = 'center';
    }
  }

  const body = document.createElement('div');
  body.className = 'aip-design-body';
  if (padding && split) body.style.padding = padding;

  const media = document.createElement('div');
  media.className = 'aip-design-media';

  const form = document.createElement('form');
  form.className = 'aip-design-form';
  const msg = document.createElement('p');
  msg.className = 'aip-design-msg';
  msg.hidden = true;

  const flow: (HTMLElement | SVGSVGElement)[] = [];
  let emailEl: HTMLInputElement | null = null;
  let submitEl: HTMLButtonElement | null = null;
  let closeEl: HTMLButtonElement | null = null;
  let headlineUsed = false;
  let descriptionUsed = false;
  let ctaUsed = false;
  let gameFramed = false;
  let game: GameHandle | null = null;
  let timerEl: HTMLElement | null = null;

  const assetSrc = (slot: PopupSkinSlot) => (slot.asset ? assets[slot.asset]?.src || '' : '');

  for (const slot of slots) {
    if (slot.role === 'close') {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'aip-design-close';
      button.setAttribute('aria-label', 'Close');
      button.textContent = '×';
      applySlotStyle(button, design, slot.style, scale);
      closeEl = button;
      continue;
    }
    if ((slot.role === 'image' || slot.role === 'game') && layout === 'image-background') {
      continue;
    }
    if (slot.role === 'image' || slot.role === 'game') {
      let img: HTMLElement | SVGSVGElement;
      const create =
        slot.game === 'wheel'
          ? createWheel
          : slot.game === 'slot'
            ? createSlot
            : slot.game === 'scratch'
              ? createScratch
              : null;
      if (slot.role === 'game' && create && slot.labels) {
        game = create({
          segments: clampSegments(opts.game?.segments ?? slot.segments),
          labels: slot.labels,
          incentive: opts.incentive || '',
          prize: opts.prize || '',
          seed: opts.game?.seed || design.id || 'game',
          primary: design.tokens?.colors?.primary || '#E40000',
          labelSize: slot.labelSize,
          hubSize: slot.hubSize,
          frame: assetSrc(slot),
        });
        img = game.el;
      } else {
        const src = assetSrc(slot);
        if (!src) continue;
        const image = document.createElement('img');
        image.className =
          slot.role === 'game' ? 'aip-design-image aip-design-game' : 'aip-design-image';
        image.src = src;
        image.alt = '';
        const fit = slot.asset ? assets[slot.asset]?.fit : '';
        if (fit) image.style.objectFit = fit;
        img = image;
      }
      // Phones show the whole game above the form, sized to the screen: the desktop
      // crop (half a wheel beside the form) would overflow a narrow card.
      if (slot.role === 'game' && mobile) {
        flow.push(img);
        continue;
      }
      const layoutStyle = slot.role === 'game' ? slot.style : undefined;
      if (!layoutStyle) {
        if (split) media.appendChild(img);
        else flow.push(img);
        continue;
      }
      img.style.height =
        layoutStyle.height != null && layoutStyle.height !== '' ? '100%' : 'auto';
      const slotBox = document.createElement('div');
      slotBox.className = 'aip-design-slot';
      applyLayoutStyle(slotBox, layoutStyle, scale);
      slotBox.appendChild(img);
      const cropped =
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
        const clip = document.createElement('div');
        clip.className = 'aip-design-slot-frame';
        clip.appendChild(slotBox);
        flow.push(clip);
      }
      continue;
    }
    if (slot.role === 'headline' || slot.role === 'description' || slot.role === 'timer') {
      const el = document.createElement(slot.role === 'headline' ? 'h2' : 'p');
      el.className =
        slot.role === 'headline'
          ? 'aip-design-headline'
          : slot.role === 'timer'
            ? 'aip-design-timer'
            : 'aip-design-incentive';
      let text = slot.text || '';
      if (slot.role === 'headline' && !headlineUsed && opts.headline) text = opts.headline;
      if (slot.role === 'description' && !descriptionUsed && opts.incentive) text = opts.incentive;
      if (slot.role === 'headline') headlineUsed = true;
      if (slot.role === 'description') descriptionUsed = true;
      el.textContent = fillAmounts(text, opts.amounts);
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
      if (typeof opts.progress === 'number') {
        flow.push(progressBar(design, slot.style, opts.progress, scale));
      }
      continue;
    }
    if (slot.role === 'email') {
      const input = document.createElement('input');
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
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'aip-design-submit';
      let text = slot.text || 'Continue';
      if (!ctaUsed && opts.cta) text = opts.cta;
      ctaUsed = true;
      button.textContent = fillAmounts(text, opts.amounts);
      applySlotStyle(button, design, slot.style, scale);
      const action = design.behavior?.actions?.[slot.id]?.type;
      if (submitEl && action) button.setAttribute('data-aip-action', action);
      if (submitEl && action === 'close_popup') asDismissLink(button, slot.style?.align);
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
    submitEl.textContent = fillAmounts(opts.cta || 'Continue', opts.amounts);
    flow.push(submitEl);
  }
  if (emailEl) submitEl.type = 'submit';

  const place = (target: HTMLElement) => {
    let formInserted = false;
    for (const node of flow) {
      if (emailEl && node === submitEl && !formInserted) {
        form.appendChild(emailEl);
        form.appendChild(marketingConsentLabel(Boolean(opts.preview), opts.consent));
        form.appendChild(submitEl);
        form.appendChild(msg);
        if (opts.preview) form.addEventListener('submit', (ev) => ev.preventDefault());
        target.appendChild(form);
        formInserted = true;
        continue;
      }
      target.appendChild(node);
    }
  };

  if (gameFramed) {
    const headlineId = slots.find((slot) => slot.role === 'headline')?.id;
    const group = headlineId
      ? design.groups?.find((g) => g.slots?.includes(headlineId))
      : undefined;
    const groupPadding = paddingOf(group?.style?.padding, scale);
    if (groupPadding) body.style.padding = groupPadding;
    if (group?.style?.justifyContent) body.style.justifyContent = group.style.justifyContent;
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
    place(body);
  } else {
    place(body);
    card.appendChild(body);
  }
  applyColorOverrides(card, opts.colors);
  parent.appendChild(card);

  return {
    card,
    form: emailEl ? form : null,
    email: emailEl,
    submit: submitEl,
    closeBtn: closeEl,
    msg,
    ctaOnly: !emailEl,
    game,
    timer: timerEl,
  };
}

function closeButton(): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'aip-design-close';
  button.setAttribute('aria-label', 'Close');
  button.textContent = '×';
  return button;
}

/** A slot's colours, corners and font for the bar; its sizes and spacing are ignored. */
function applyBarTone(el: HTMLElement, design: Skin, style: PopupSkinStyle | undefined) {
  if (!style) return;
  const color = colorOf(design, style.color);
  const background = colorOf(design, style.background);
  if (color) el.style.color = color;
  if (background) el.style.background = background;
  if (style.weight != null && style.weight !== '') el.style.fontWeight = String(style.weight);
  const radius = radiusOf(design, style.radius);
  if (radius) el.style.borderRadius = radius;
  if (typeof style.border === 'string' && style.border) el.style.border = style.border;
  if (typeof style.fontFamily === 'string') {
    const font = fontStack(style.fontFamily);
    if (font) el.style.fontFamily = font;
  }
  if (style.textTransform && TEXT_TRANSFORMS.has(style.textTransform)) {
    el.style.textTransform = style.textTransform;
  }
}

/**
 * Bar presentation of any skin: the skin's artwork as a thumbnail (or its
 * background image), the first headline, description and CTA in one row, plus
 * the email form when the skin has one. Games, timers and slot sizes are dropped;
 * the skin's colours, corners and fonts stay. Mirrors `renderBar` in popups-runtime.js.
 */
function renderBar(parent: HTMLElement, design: Skin, opts: RenderDesignOptions): RenderDesignParts {
  const slots = design.slots ?? [];
  const colors = design.tokens?.colors ?? {};
  const assets = design.assets ?? {};
  const find = (role: string) => slots.find((slot) => slot.role === role);
  parent.innerHTML = '';

  const card = document.createElement('div');
  card.className = `aip-design-card aip-design-card--bar${opts.mobile ? ' aip-design-card--mobile' : ''}`;
  const tokenFont = design.tokens?.fontFamily ? fontStack(design.tokens.fontFamily) : '';
  if (tokenFont) card.style.fontFamily = tokenFont;
  card.style.background = colorOf(design, design.card?.background) || '#ffffff';
  card.style.color = colors.text || '#111827';

  const body = document.createElement('div');
  body.className = 'aip-design-body aip-design-bar-body';
  const text = document.createElement('div');
  text.className = 'aip-design-bar-text';

  const art = find('image');
  const artSrc = art?.asset ? assets[art.asset]?.src || '' : '';
  if (artSrc && design.layout === 'image-background') {
    card.style.backgroundImage = `url("${artSrc}")`;
    card.style.backgroundSize = 'cover';
    card.style.backgroundPosition = 'center';
  } else if (artSrc) {
    const image = document.createElement('img');
    image.className = 'aip-design-bar-image';
    image.src = artSrc;
    image.alt = '';
    body.appendChild(image);
  }

  const headlineSlot = find('headline');
  const headline = document.createElement('p');
  headline.className = 'aip-design-headline';
  headline.textContent = fillAmounts(opts.headline || headlineSlot?.text || '', opts.amounts);
  applyBarTone(headline, design, headlineSlot?.style);
  if (headline.textContent) text.appendChild(headline);
  const descriptionSlot = find('description');
  const description = opts.incentive || descriptionSlot?.text || '';
  if (description) {
    const incentive = document.createElement('p');
    incentive.className = 'aip-design-incentive';
    incentive.textContent = fillAmounts(description, opts.amounts);
    applyBarTone(incentive, design, descriptionSlot?.style);
    text.appendChild(incentive);
  }
  const progressSlot = find('progress');
  if (progressSlot && typeof opts.progress === 'number') {
    text.appendChild(progressBar(design, progressSlot.style, opts.progress, 1));
  }
  body.appendChild(text);

  const ctaSlot = find('cta');
  const submit = document.createElement('button');
  submit.type = 'button';
  submit.className = 'aip-design-submit';
  submit.textContent = fillAmounts(opts.cta || ctaSlot?.text || 'Continue', opts.amounts);
  const primary = colorOf(design, 'primary') || '#111827';
  submit.style.background = primary;
  submit.style.color = colors.onPrimary || contrastingText(primary);
  applyBarTone(submit, design, ctaSlot?.style);

  const msg = document.createElement('p');
  msg.className = 'aip-design-msg';
  msg.hidden = true;

  const emailSlot = find('email');
  let form: HTMLFormElement | null = null;
  let email: HTMLInputElement | null = null;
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
    form.appendChild(marketingConsentLabel(Boolean(opts.preview), opts.consent));
    form.appendChild(msg);
    if (opts.preview) form.addEventListener('submit', (ev) => ev.preventDefault());
    body.appendChild(form);
  } else {
    body.appendChild(submit);
    body.appendChild(msg);
  }

  const closeBtn = closeButton();
  card.appendChild(body);
  card.appendChild(closeBtn);
  applyColorOverrides(card, opts.colors);
  parent.appendChild(card);

  return { card, form, email, submit, closeBtn, msg, ctaOnly: !email, game: null, timer: null };
}

export interface SuccessMessages {
  coupon_title: string;
  coupon_body: string;
  lead_title: string;
  lead_body_code: string;
  lead_body: string;
  code_label: string;
  copy: string;
  copied: string;
  apply: string;
  back: string;
  close: string;
}

export interface RenderSuccessOptions {
  kind: 'coupon' | 'lead';
  code?: string | null;
  /** What the code gives ("25% off"), shown under the title. */
  reward?: string | null;
  messages: SuccessMessages;
  design?: PopupDesign | Record<string, unknown> | null;
  /** Button colour chosen by the merchant; the skin's primary colour otherwise. */
  accent?: string;
}

export interface RenderSuccessParts {
  view: HTMLElement;
  title: HTMLHeadingElement;
  copyBtn: HTMLButtonElement | null;
  applyBtn: HTMLButtonElement | null;
  backBtn: HTMLButtonElement;
  codeValue: HTMLElement | null;
}

const SUCCESS_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
  '<path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" ' +
  'stroke-linecap="round" stroke-linejoin="round"/></svg>';

function successButton(className: string, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  return button;
}

/**
 * The success view drops the skin artwork: the media column and any card
 * background image. The card narrows to fit the success content.
 */
function clearSuccessArtwork(card: HTMLElement) {
  const media = card.querySelector<HTMLElement>('.aip-design-media');
  if (media) media.hidden = true;
  card.style.backgroundImage = 'none';
  card.classList.add('aip-design-card--success');
}

/**
 * Replace the popup content with the success view, keeping the card and its
 * close button. Mirrors `renderSuccess` in popups-runtime.js.
 */
export function renderSuccess(card: HTMLElement, opts: RenderSuccessOptions): RenderSuccessParts {
  clearSuccessArtwork(card);
  const text = opts.messages;
  const code = opts.code || '';
  const colors = ((opts.design ?? {}) as Skin).tokens?.colors ?? {};
  const accent = opts.accent || colors.primary || '#111827';
  const onAccent = opts.accent ? contrastingText(opts.accent) : colors.onPrimary || '#ffffff';
  const target = card.querySelector<HTMLElement>('.aip-design-body') ?? card;
  for (const child of [...target.children]) {
    if (child.classList.contains('aip-design-close') || child.classList.contains('aip-close')) {
      continue;
    }
    child.remove();
  }

  const view = document.createElement('div');
  view.className = 'aip-success';
  view.setAttribute('role', 'status');
  view.setAttribute('aria-live', 'polite');

  const icon = document.createElement('div');
  icon.className = 'aip-success-icon';
  icon.style.background = accent;
  icon.style.color = onAccent;
  icon.innerHTML = SUCCESS_ICON;
  view.appendChild(icon);

  const title = document.createElement('h2');
  title.className = 'aip-success-title';
  title.tabIndex = -1;
  title.textContent = opts.kind === 'lead' ? text.lead_title : text.coupon_title;
  view.appendChild(title);

  if (code && opts.reward) {
    const reward = document.createElement('p');
    reward.className = 'aip-success-reward';
    reward.style.color = accent;
    reward.textContent = opts.reward;
    view.appendChild(reward);
  }

  const body = document.createElement('p');
  body.className = 'aip-success-body';
  if (opts.kind === 'lead') body.textContent = code ? text.lead_body_code : text.lead_body;
  else body.textContent = text.coupon_body;
  view.appendChild(body);

  let copyBtn: HTMLButtonElement | null = null;
  let applyBtn: HTMLButtonElement | null = null;
  let codeValue: HTMLElement | null = null;
  if (code) {
    const box = document.createElement('div');
    box.className = 'aip-success-code';
    box.style.borderColor = accent;
    const label = document.createElement('span');
    label.className = 'aip-success-code-label';
    label.textContent = text.code_label;
    codeValue = document.createElement('span');
    codeValue.className = 'aip-success-code-value';
    codeValue.textContent = code;
    const codeText = document.createElement('div');
    codeText.className = 'aip-success-code-text';
    codeText.append(label, codeValue);
    copyBtn = successButton('aip-success-copy', text.copy);
    copyBtn.style.color = accent;
    copyBtn.style.borderColor = accent;
    box.append(codeText, copyBtn);
    view.appendChild(box);

    applyBtn = successButton('aip-success-apply', text.apply);
    applyBtn.style.background = accent;
    applyBtn.style.color = onAccent;
    view.appendChild(applyBtn);
  }

  const backBtn = successButton(
    code ? 'aip-success-back' : 'aip-success-apply',
    code ? text.back : text.close,
  );
  if (!code) {
    backBtn.style.background = accent;
    backBtn.style.color = onAccent;
  }
  view.appendChild(backBtn);

  target.appendChild(view);
  return { view, title, copyBtn, applyBtn, backBtn, codeValue };
}

export interface SecondStepMessages {
  step2_phone_title: string;
  step2_phone_body: string;
  phone_label: string;
  sms_consent: string;
  step2_question_title: string;
  step2_submit: string;
  step2_skip: string;
}

/** `second_step` from the storefront config (see API docs/popup-display.md). */
export interface SecondStepSpec {
  kind: 'phone' | 'question';
  /** Merchant SMS consent text; the store-language default when empty. */
  question?: string;
  options?: string[];
}

export interface RenderSecondStepOptions {
  step: SecondStepSpec;
  messages: SecondStepMessages;
  design?: PopupDesign | Record<string, unknown> | null;
  accent?: string;
  /** Prefilled country calling code, e.g. "+90 ". */
  dialCode?: string;
  preview?: boolean;
}

export interface RenderSecondStepParts {
  view: HTMLElement;
  title: HTMLHeadingElement;
  form: HTMLFormElement;
  phone: HTMLInputElement | null;
  consent: HTMLInputElement | null;
  consentText: HTMLElement | null;
  choices: HTMLInputElement[];
  submit: HTMLButtonElement;
  skip: HTMLButtonElement;
  msg: HTMLElement;
}

/**
 * Optional second form step after the email: phone with its own SMS consent box
 * (unchecked), or one preference question. Replaces the popup content like the
 * success view. Mirrors `renderSecondStep` in popups-runtime.js.
 */
export function renderSecondStep(
  card: HTMLElement,
  opts: RenderSecondStepOptions,
): RenderSecondStepParts {
  clearSuccessArtwork(card);
  const text = opts.messages;
  const step = opts.step;
  const colors = ((opts.design ?? {}) as Skin).tokens?.colors ?? {};
  const accent = opts.accent || colors.primary || '#111827';
  const onAccent = opts.accent ? contrastingText(opts.accent) : colors.onPrimary || '#ffffff';
  const target = card.querySelector<HTMLElement>('.aip-design-body') ?? card;
  for (const child of [...target.children]) {
    if (child.classList.contains('aip-design-close') || child.classList.contains('aip-close')) {
      continue;
    }
    child.remove();
  }

  const view = document.createElement('div');
  view.className = 'aip-step2';

  const title = document.createElement('h2');
  title.className = 'aip-success-title';
  title.tabIndex = -1;
  view.appendChild(title);

  const form = document.createElement('form');
  form.className = 'aip-step2-form';
  form.noValidate = true;

  let phone: HTMLInputElement | null = null;
  let consent: HTMLInputElement | null = null;
  let consentText: HTMLElement | null = null;
  const choices: HTMLInputElement[] = [];

  if (step.kind === 'phone') {
    title.textContent = text.step2_phone_title;
    const body = document.createElement('p');
    body.className = 'aip-success-body';
    body.textContent = text.step2_phone_body;
    view.appendChild(body);

    const label = document.createElement('label');
    label.className = 'aip-step2-label';
    label.textContent = text.phone_label;
    phone = document.createElement('input');
    phone.className = 'aip-step2-input';
    phone.type = 'tel';
    phone.name = 'phone';
    phone.autocomplete = 'tel';
    phone.inputMode = 'tel';
    phone.value = opts.dialCode || '';
    phone.placeholder = '+1 555 123 4567';
    label.appendChild(phone);
    form.appendChild(label);

    const check = document.createElement('label');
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
    const group = document.createElement('div');
    group.className = 'aip-step2-choices';
    group.setAttribute('role', 'radiogroup');
    const question = document.createElement('p');
    question.className = 'aip-step2-question';
    question.id = `aip-step2-q-${Math.random().toString(36).slice(2, 8)}`;
    question.textContent = step.question || '';
    group.setAttribute('aria-labelledby', question.id);
    form.appendChild(question);
    for (const option of step.options || []) {
      const choice = document.createElement('label');
      choice.className = 'aip-step2-choice';
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'answer';
      radio.value = option;
      const span = document.createElement('span');
      span.textContent = option;
      choice.appendChild(radio);
      choice.appendChild(span);
      group.appendChild(choice);
      choices.push(radio);
    }
    form.appendChild(group);
  }

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'aip-success-apply';
  submit.textContent = text.step2_submit;
  submit.style.background = accent;
  submit.style.color = onAccent;
  form.appendChild(submit);

  const msg = document.createElement('p');
  msg.className = 'aip-design-msg aip-err';
  msg.hidden = true;
  msg.setAttribute('role', 'alert');
  form.appendChild(msg);
  view.appendChild(form);

  const skip = successButton('aip-success-back', text.step2_skip);
  view.appendChild(skip);

  target.appendChild(view);
  return { view, title, form, phone, consent, consentText, choices, submit, skip, msg };
}
