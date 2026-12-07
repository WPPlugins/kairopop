/** Phase 3–4 campaign — mirrors API / demo buildConfig contract. */

export type CampaignStatus = 'draft' | 'active' | 'paused' | 'archived';

export interface CampaignConfig {
  signal_id?: string | null;
  need?: string | null;
  offer_id: string;
  template_id?: string | null;
  format: string;
  title: string;
  headline: string;
  cta: string;
  incentive: string;
  trigger: string;
  schedule: string;
  audience: string;
  size?: string;
  position?: string;
  color_container?: string;
  color_button?: string;
  color_text?: string;
  store?: string | null;
  runtime?: string | null;
  design_id?: string | null;
  /** Storefront path the CTA opens, e.g. `/collections/gift-sets`. */
  cta_url?: string | null;
  /** Privacy page the email consent links; the store's Shopify policy when empty. */
  privacy_url?: string | null;
  /** Cart threshold in the shop currency, for `cart_below_threshold`. */
  threshold_amount?: number | null;
  threshold_currency?: string | null;
  /** Slice count for game skins (3–10); the skin default when unset. */
  game_segments?: number | null;
  /** Each visitor gets their own code added to the campaign's discount (paid plans). */
  unique_codes?: boolean | null;
  /** Draft that will challenge this live campaign in an A/B test when published. */
  experiment_control_id?: string | null;
  devices?: string | null;
  countries?: string[] | null;
  countries_mode?: string | null;
  sources?: string[] | null;
  utm_source?: string | null;
  utm_campaign?: string | null;
  delay_seconds?: number | null;
  scroll_percent?: number | null;
  starts_on?: string | null;
  ends_on?: string | null;
  /** Share held back to measure lift (paid plans); null or 0 means off. */
  holdout_percent?: number | null;
  /** Second form step after the email. */
  second_step?: SecondStepKind | null;
  second_step_question?: string | null;
  second_step_options?: string[] | null;
  /** How the popup sits on the page; only `modal` dims the page. */
  display?: string | null;
  /** Phones: `auto` (or unset) follows `display`, other values force one presentation. */
  display_mobile?: string | null;
  /** After closing, keep a small tab that reopens the popup (not for bars). */
  teaser?: boolean | null;
}

export type SecondStepKind = 'off' | 'phone' | 'question';

export const SECOND_STEP_OPTIONS = [
  { value: 'off', labelKey: 'flow.config.secondStep.kinds.off' },
  { value: 'phone', labelKey: 'flow.config.secondStep.kinds.phone' },
  { value: 'question', labelKey: 'flow.config.secondStep.kinds.question' },
] as const;

/** Mirrors MIN_OPTIONS / MAX_OPTIONS / MAX_OPTION / MAX_QUESTION in the API. */
export const SECOND_STEP_LIMITS = { minOptions: 2, maxOptions: 4, option: 40, question: 140 };

export interface SecondStepValue {
  second_step: SecondStepKind;
  second_step_question: string;
  /** Always four slots in the editor; empty ones are dropped on save. */
  second_step_options: string[];
}

export function secondStepFromConfig(cfg: Partial<CampaignConfig> | undefined): SecondStepValue {
  const kind = cfg?.second_step === 'phone' || cfg?.second_step === 'question' ? cfg.second_step : 'off';
  const options = [...(cfg?.second_step_options ?? [])];
  while (options.length < SECOND_STEP_LIMITS.maxOptions) options.push('');
  return {
    second_step: kind,
    second_step_question: cfg?.second_step_question ?? '',
    second_step_options: options.slice(0, SECOND_STEP_LIMITS.maxOptions),
  };
}

/** Overrides for the API; null when a question step is missing its question or answers. */
export function secondStepOverrides(value: SecondStepValue): CampaignConfigOverrides | null {
  const options = Array.from(
    new Set(value.second_step_options.map((option) => option.trim()).filter(Boolean)),
  );
  const question = value.second_step_question.trim();
  if (value.second_step === 'question' && (!question || options.length < SECOND_STEP_LIMITS.minOptions)) {
    return null;
  }
  return {
    second_step: value.second_step,
    second_step_question: question || null,
    second_step_options: options,
  };
}

/** The saved step as the storefront gets it (mirrors runtime_second_step in the API). */
export function previewSecondStep(cfg: Partial<CampaignConfig> | undefined): SecondStepSpec | null {
  if (cfg?.second_step === 'phone') {
    return { kind: 'phone' };
  }
  if (cfg?.second_step === 'question') {
    const options = (cfg.second_step_options ?? []).map((option) => option.trim()).filter(Boolean);
    const question = cfg.second_step_question?.trim() ?? '';
    if (question && options.length >= SECOND_STEP_LIMITS.minOptions) {
      return { kind: 'question', question, options };
    }
  }
  return null;
}

/** What the storefront renders after the email (`second_step` in the runtime config). */
export interface SecondStepSpec {
  kind: 'phone' | 'question';
  question?: string;
  options?: string[];
}

/** Who sees the popup and when. Empty lists and null mean "no filter". */
export interface CampaignTargeting {
  devices: 'all' | 'mobile' | 'desktop';
  countries: string[];
  countries_mode: 'include' | 'exclude';
  sources: string[];
  utm_source: string | null;
  utm_campaign: string | null;
  delay_seconds: number | null;
  scroll_percent: number | null;
  starts_on: string | null;
  ends_on: string | null;
}

export const DEVICE_OPTIONS = [
  { value: 'all', labelKey: 'flow.config.targeting.devices.all' },
  { value: 'mobile', labelKey: 'flow.config.targeting.devices.mobile' },
  { value: 'desktop', labelKey: 'flow.config.targeting.devices.desktop' },
] as const;

export const COUNTRY_MODE_OPTIONS = [
  { value: 'include', labelKey: 'flow.config.targeting.countryModes.include' },
  { value: 'exclude', labelKey: 'flow.config.targeting.countryModes.exclude' },
] as const;

/** Mirrors SOURCE_VALUES in the API and classifySource in the runtime. */
export const SOURCE_OPTIONS = [
  'ai_assistant',
  'search',
  'social',
  'email',
  'paid',
  'referral',
  'direct',
] as const;

export function targetingFromConfig(cfg: Partial<CampaignConfig> | undefined): CampaignTargeting {
  const devices = cfg?.devices === 'mobile' || cfg?.devices === 'desktop' ? cfg.devices : 'all';
  return {
    devices,
    countries: cfg?.countries ?? [],
    countries_mode: cfg?.countries_mode === 'exclude' ? 'exclude' : 'include',
    sources: cfg?.sources ?? [],
    utm_source: cfg?.utm_source ?? null,
    utm_campaign: cfg?.utm_campaign ?? null,
    delay_seconds: cfg?.delay_seconds ?? null,
    scroll_percent: cfg?.scroll_percent ?? null,
    starts_on: cfg?.starts_on ?? null,
    ends_on: cfg?.ends_on ?? null,
  };
}

/** "tr, DE nl" → ["TR", "DE", "NL"]; null when an entry is not a two-letter code. */
export function parseCountries(raw: string): string[] | null {
  const parts = raw
    .split(/[\s,;]+/)
    .map((part) => part.trim().toUpperCase())
    .filter(Boolean);
  if (parts.some((part) => !/^[A-Z]{2}$/.test(part))) return null;
  return Array.from(new Set(parts));
}

/** Formatted money for `{remaining}` / `{threshold}` in popup copy. */
export interface DesignAmounts {
  remaining: string;
  threshold: string;
}

/** Triggers that only fire while the cart is below `threshold_amount`. */
export const THRESHOLD_TRIGGERS: readonly string[] = ['cart_below_threshold'];

/** Offers whose reward usually works better as an automatic Shopify discount than a code. */
export const AUTOMATIC_DISCOUNT_OFFERS: readonly string[] = [
  'off-aov-bundle',
  'off-aov-quantity',
  'off-urgency-flash',
];

/**
 * Set offers: the button leads to a set the merchant built in Shopify (a Shopify
 * Bundles product or a collection). A single-variant set goes straight into the cart.
 */
export const SET_OFFERS: readonly string[] = ['off-aov-bundle', 'off-margin-set'];

/** Threshold offers whose reward is a gift the merchant sets up as a Shopify discount. */
export const GIFT_THRESHOLD_OFFERS: readonly string[] = ['off-margin-gift', 'off-aov-gift'];

export interface PopupSkinStyle {
  color?: string;
  background?: string;
  size?: number;
  weight?: number | string;
  align?: string;
  radius?: string;
  padding?: string | number;
  margin?: string | number;
  position?: string;
  width?: string | number;
  height?: string | number;
  left?: string;
  transform?: string;
  transformOrigin?: string;
  /** Unitless multiplier, e.g. 1.4. */
  lineHeight?: number;
  /** Pixels at medium size; scaled with the popup size. */
  letterSpacing?: number;
  textTransform?: string;
  /** Literal CSS border, e.g. `1px solid #d1d5db`. */
  border?: string;
  /** Literal CSS box-shadow. */
  shadow?: string;
  fontFamily?: string;
  /** Colours are token names or hex; shadow is literal CSS. */
  hover?: { color?: string; background?: string; shadow?: string };
}

export interface PopupSkinSlot {
  id: string;
  role: string;
  text?: string;
  asset?: string;
  game?: string;
  /** Game slots: default slice count and label font sizes in SVG units. */
  segments?: number;
  labelSize?: number;
  hubSize?: number;
  /** Game slots: localized slice copy added by the API. */
  labels?: { rate: string; neutral: string[]; hub: string; scratch?: string };
  placeholder?: string;
  style?: PopupSkinStyle;
}

export interface PopupDesign {
  schemaVersion?: string;
  id: string;
  name?: string;
  layout: string;
  tokens?: {
    fontFamily?: string;
    colors?: Record<string, string>;
    radii?: Record<string, number>;
  };
  card?: {
    background?: string;
    radius?: string;
    maxWidth?: number;
    padding?: string | number;
    shadow?: string;
    /** Share of the split row given to the media column, between 0 and 1. */
    mediaRatio?: number;
  };
  assets?: Record<string, { src?: string; fit?: string }>;
  slots?: PopupSkinSlot[];
  groups?: {
    id: string;
    slots?: string[];
    style?: { padding?: string | number; justifyContent?: string };
  }[];
  variants?: {
    mobile?: {
      layout?: string;
      card?: PopupDesign['card'];
      slots?: Record<string, { style?: PopupSkinStyle }>;
    };
  };
  behavior?: {
    actions?: Record<string, { type?: string }>;
  };
}

export interface OfferDesignOption {
  id: string;
  name: string;
  default: boolean;
  design: PopupDesign;
}

export interface EmbedStatus {
  enabled: boolean;
  theme_editor_url: string;
  checked: boolean;
  detail?: string | null;
}

export interface Campaign {
  id: string;
  store_id: string;
  offer_id: string;
  signal_id?: string | null;
  need?: string | null;
  template_id?: string | null;
  /** Catalog / popup title (localized on read). */
  title: string;
  /** Merchant-facing name, fixed in the store language; editable. */
  name: string;
  /** Per-store sequence shown as #N. */
  number: number;
  status: CampaignStatus | string;
  discount_code_gid?: string | null;
  discount_code?: string | null;
  /** What the discount gives, in the popup language ("25% off"); null when unknown. */
  discount_label?: string | null;
  discount_reward?: DiscountReward | null;
  /** Untouched catalog incentive; null once the merchant wrote their own. */
  incentive_template?: IncentiveTemplate | null;
  config: CampaignConfig;
  created_at?: string | null;
  updated_at?: string | null;
  archived_at?: string | null;
  /** Last time it went paused; kept while archived, cleared on publish. */
  paused_at?: string | null;
  embed?: EmbedStatus | null;
}

/** Goal categories the list can filter by (labels: `companion.signal.type.*`). */
export const CAMPAIGN_CATEGORIES = [
  'cart_abandonment',
  'conversion',
  'aov',
  'list_growth',
  'low_stock',
  'retention',
  'margin',
] as const;

export type CampaignSort =
  | '-updated_at'
  | 'updated_at'
  | '-created_at'
  | 'created_at'
  | 'name'
  | '-name'
  | '-number'
  | 'number';

/** Query for `GET /campaigns/search`. No status = everything except archived. */
export interface CampaignSearchParams {
  status?: CampaignStatus;
  q?: string;
  /** Goal category (template category, e.g. `cart_abandonment`). */
  category?: string;
  has_discount?: boolean;
  /** Inclusive days, `YYYY-MM-DD`. */
  created_from?: string;
  created_to?: string;
  /** Paused before this day, `YYYY-MM-DD` (stale paused campaigns). */
  paused_before?: string;
  sort?: CampaignSort;
  limit?: number;
  offset?: number;
}

export interface CampaignSearchResult {
  items: Campaign[];
  total: number;
  limit: number;
  offset: number;
  /** Per-status totals under the same search and filters. */
  counts: Partial<Record<CampaignStatus, number>>;
}

/** `details` of a `campaign.duplicate` publish refusal: the existing twin. */
export interface DuplicateCampaignConflict {
  campaign_id: string;
  number: number;
  name: string;
  status: CampaignStatus;
}

export interface BulkArchiveResult {
  archived: Campaign[];
  /** Not paused, left untouched. */
  skipped: Campaign[];
}

/** Merchant-facing label: the stored name, falling back for older payloads. */
export function campaignName(campaign: Pick<Campaign, 'name' | 'title' | 'config'>): string {
  return campaign.name || campaign.title || campaign.config.headline;
}

export interface CampaignConfigOverrides {
  headline?: string;
  cta?: string;
  incentive?: string;
  trigger?: string;
  schedule?: string;
  audience?: string;
  size?: string;
  position?: string;
  color_container?: string;
  color_button?: string;
  color_text?: string;
  title?: string;
  template_id?: string;
  design_id?: string;
  cta_url?: string;
  /** null clears it (the store's Shopify privacy policy is linked instead). */
  privacy_url?: string | null;
  threshold_amount?: number;
  game_segments?: number;
  unique_codes?: boolean;
  devices?: string;
  countries?: string[];
  countries_mode?: string;
  sources?: string[];
  // null clears a saved filter.
  utm_source?: string | null;
  utm_campaign?: string | null;
  delay_seconds?: number | null;
  scroll_percent?: number | null;
  starts_on?: string | null;
  ends_on?: string | null;
  holdout_percent?: number;
  second_step?: SecondStepKind;
  second_step_question?: string | null;
  second_step_options?: string[];
  display?: string;
  display_mobile?: string;
  teaser?: boolean;
}

const CTA_URL_PATTERN = /^\/(?![/\\])[^\s\\]*$/;

/**
 * Turn merchant input into a path on the shop, or `null` when it is not one.
 * A full URL keeps only its path, query and hash; the API rejects other hosts anyway.
 */
export function normalizeCtaUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return '';
  let path = value;
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      path = `${url.pathname}${url.search}${url.hash}`;
    } catch {
      return null;
    }
  }
  if (path.length > 512 || !CTA_URL_PATTERN.test(path)) return null;
  return path;
}

const HTTPS_URL_PATTERN = /^https:\/\/[^\s/?#]+\.[^\s/?#]+([/?#]\S*)?$/;

/**
 * Merchant privacy page for the email consent: a store path or an https page
 * (it may live off the store). `''` when empty, `null` when it is neither.
 */
export function normalizePrivacyUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return '';
  if (value.length > 512) return null;
  if (HTTPS_URL_PATTERN.test(value) || CTA_URL_PATTERN.test(value)) return value;
  return null;
}

export interface CreateCampaignInput {
  offer_id: string;
  signal_id?: string | null;
  need?: string | null;
  overrides?: CampaignConfigOverrides;
  discount_code_gid?: string | null;
  discount_code?: string | null;
  /** Publish this draft as the challenger of that live campaign (A/B test). */
  experiment_control_id?: string | null;
}

export interface LiftGroup {
  visitors: number;
  ordering_visitors: number;
  orders: number;
  revenue: number;
  rate: number;
}

/** Orders from visitors who saw the popup vs. a held-back control group. */
export interface CampaignLift {
  holdout_percent: number;
  plan_allows: boolean;
  ready: boolean;
  exposed: LiftGroup;
  holdout: LiftGroup;
  lift: number | null;
  ci_low: number | null;
  ci_high: number | null;
  significant: boolean;
  incremental_orders: number | null;
  incremental_revenue: number | null;
  min_holdout_visitors: number;
}

export const HOLDOUT_OPTIONS = [
  { value: '0', labelKey: 'flow.config.holdout.options.off' },
  { value: '5', labelKey: 'flow.config.holdout.options.5' },
  { value: '10', labelKey: 'flow.config.holdout.options.10' },
  { value: '20', labelKey: 'flow.config.holdout.options.20' },
] as const;

export type ExperimentArm = 'control' | 'challenger';

export interface ExperimentArmResult {
  campaign_id: string;
  shown: number;
  conversions: number;
  rate: number;
}

/** A/B test between a live campaign (control) and a redesign (challenger). */
export interface CampaignExperiment {
  id: string;
  status: 'running' | 'decided' | 'stopped';
  /** Which arm the campaign being viewed is. */
  arm: ExperimentArm;
  split: number;
  control_campaign_id: string;
  challenger_campaign_id: string;
  winner_campaign_id: string | null;
  started_at: string | null;
  ended_at: string | null;
  evaluation: {
    state: 'collecting' | 'winner' | 'no_difference';
    metric: 'leads' | 'engagement' | 'orders';
    control: ExperimentArmResult;
    challenger: ExperimentArmResult;
    winner: ExperimentArm | null;
    p_value: number | null;
    lift: number | null;
    days_running: number;
    min_shown_per_arm: number;
  } | null;
}

export interface UpdateCampaignInput {
  overrides?: CampaignConfigOverrides;
  template_id?: string | null;
  design_id?: string | null;
  discount_code_gid?: string | null;
  discount_code?: string | null;
  clear_discount?: boolean;
  title?: string;
}

export interface PublishCampaignResult {
  campaign: Campaign;
  embed: EmbedStatus;
}

export interface CampaignLead {
  id: string;
  store_id: string;
  campaign_id: string;
  email: string;
  source: string;
  detail?: string | null;
  page_url?: string | null;
  created_at?: string | null;
  /** Second form step. */
  phone?: string | null;
  sms_consent_at?: string | null;
  answer?: string | null;
}

/** Two-step form funnel: leads that also finished the second step. */
export interface CampaignSecondStepStats {
  kind: SecondStepKind;
  completed: number;
  leads: number;
}

export interface CampaignFunnelStep {
  label: string;
  value: number;
}

export interface CampaignStatMetric {
  label: string;
  value: string;
  tone: string;
}

export interface CampaignLeadsStats {
  leads: number;
  popup_shown: number;
  popup_dismissed: number;
  cta_clicked?: number;
  coupon_copied?: number;
  coupon_applied?: number;
  orders?: number;
  revenue?: number;
  lead_rate?: number;
  lead_rate_label?: string;
  verdict?: string;
  summary?: string;
  funnel?: CampaignFunnelStep[];
  metrics?: CampaignStatMetric[];
}

export interface CampaignLeadsPayload {
  leads: CampaignLead[];
  total: number;
  stats: CampaignLeadsStats;
  second_step?: CampaignSecondStepStats | null;
  unique_codes?: CampaignCodeStats | null;
}

/** Per-visitor codes: handed out, used at checkout, still in the pool. */
export interface CampaignCodeStats {
  issued: number;
  redeemed: number;
  available: number;
}

export interface DiscountCodeOption {
  gid: string;
  title: string;
  code: string;
  status: string;
  typename?: string;
  /** What the discount gives, in the store language ("25% off"); null when unknown. */
  label?: string | null;
  reward?: DiscountReward | null;
  /** Shopify counts this per code: 1 makes every unique code single-use. */
  usage_limit?: number | null;
  once_per_customer?: boolean;
}

/** A code discount created from the campaign flow (POST /discounts). */
export interface NewDiscountInput {
  kind: 'percentage' | 'fixed_amount' | 'free_shipping';
  code: string;
  value?: number | null;
  currency?: string | null;
  minimum_subtotal?: number | null;
  ends_at?: string | null;
  once_per_customer: boolean;
  single_use: boolean;
  combines_with_order?: boolean;
  combines_with_product?: boolean;
  combines_with_shipping?: boolean;
}

/** What a Shopify discount gives; null for buy X get Y and app discounts. */
export interface DiscountReward {
  type: 'percentage' | 'fixed_amount' | 'free_shipping';
  value?: number;
  currency?: string;
}

/** Catalog incentive in the popup language and the value it names, if any. */
export interface IncentiveTemplate {
  text: string;
  kind: 'rate' | 'free_shipping' | null;
}

export interface PopupTemplate {
  id: string;
  category: string;
  name: string;
  description: string;
  offer_id: string;
}

export const TRIGGER_OPTIONS = [
  { value: 'exit_intent_cart', labelKey: 'flow.config.triggers.exit_intent_cart' },
  { value: 'cart_idle_45s', labelKey: 'flow.config.triggers.cart_idle_45s' },
  { value: 'cart_page', labelKey: 'flow.config.triggers.cart_page' },
  { value: 'return_visitor_cart', labelKey: 'flow.config.triggers.return_visitor_cart' },
  { value: 'return_visitor', labelKey: 'flow.config.triggers.return_visitor' },
  { value: 'homepage_delay_8s', labelKey: 'flow.config.triggers.homepage_delay_8s' },
  { value: 'homepage_delay_5s', labelKey: 'flow.config.triggers.homepage_delay_5s' },
  { value: 'exit_intent', labelKey: 'flow.config.triggers.exit_intent' },
  { value: 'product_page', labelKey: 'flow.config.triggers.product_page' },
  { value: 'cart_below_threshold', labelKey: 'flow.config.triggers.cart_below_threshold' },
  { value: 'collection_page', labelKey: 'flow.config.triggers.collection_page' },
] as const;

export const SCHEDULE_OPTIONS = [
  { value: 'always_on', labelKey: 'flow.config.schedules.always_on' },
  { value: 'business_hours', labelKey: 'flow.config.schedules.business_hours' },
  { value: 'campaign_window', labelKey: 'flow.config.schedules.campaign_window' },
] as const;

export const AUDIENCE_OPTIONS = [
  { value: 'all_visitors', labelKey: 'flow.config.audiences.all_visitors' },
  { value: 'new_visitors', labelKey: 'flow.config.audiences.new_visitors' },
  { value: 'cart_holders', labelKey: 'flow.config.audiences.cart_holders' },
  { value: 'returning', labelKey: 'flow.config.audiences.returning' },
] as const;

export const SIZE_OPTIONS = [
  { value: 'small', labelKey: 'flow.config.sizes.small' },
  { value: 'medium', labelKey: 'flow.config.sizes.medium' },
  { value: 'large', labelKey: 'flow.config.sizes.large' },
] as const;

export const DISPLAY_OPTIONS = [
  { value: 'modal', labelKey: 'flow.config.displays.modal' },
  { value: 'slide_in', labelKey: 'flow.config.displays.slide_in' },
  { value: 'bar_top', labelKey: 'flow.config.displays.bar_top' },
  { value: 'bar_bottom', labelKey: 'flow.config.displays.bar_bottom' },
] as const;

/** What the merchant picks for phones: the desktop displays plus the bottom sheet after the popup. */
export const PHONE_DISPLAY_OPTIONS = [
  DISPLAY_OPTIONS[0],
  { value: 'sheet', labelKey: 'flow.config.displays.sheet' },
  ...DISPLAY_OPTIONS.slice(1),
] as const;

/**
 * Stored phone values. `auto` (older drafts, or no value) follows the desktop display;
 * the editor shows it as what it resolves to.
 */
export const DISPLAY_MOBILE_VALUES: readonly string[] = [
  'auto',
  ...PHONE_DISPLAY_OPTIONS.map((o) => o.value),
];

export type PopupDisplay = (typeof DISPLAY_OPTIONS)[number]['value'];
export type PopupDisplayMobile = 'auto' | (typeof PHONE_DISPLAY_OPTIONS)[number]['value'];

export const BAR_DISPLAYS: readonly string[] = ['bar_top', 'bar_bottom'];

export function isBarDisplay(display: string | null | undefined): boolean {
  return BAR_DISPLAYS.includes(display || '');
}

export function safeDisplay(value: string | null | undefined): PopupDisplay {
  return DISPLAY_OPTIONS.some((o) => o.value === value) ? (value as PopupDisplay) : 'modal';
}

export function safeDisplayMobile(value: string | null | undefined): PopupDisplayMobile {
  return DISPLAY_MOBILE_VALUES.includes(value ?? '')
    ? (value as PopupDisplayMobile)
    : 'auto';
}

/** What a device renders: a display, or `sheet`, the phone's bottom panel. */
export type ShownDisplay = PopupDisplay | 'sheet';

/**
 * Presentation a device actually gets: phones show the desktop display unless the
 * merchant picked one for phones (`sheet` is the bottom panel). Mirrors
 * `effectiveDisplay` in popups-runtime.js.
 */
export function effectiveDisplay(
  display: string | null | undefined,
  displayMobile: string | null | undefined,
  mobile: boolean,
): ShownDisplay {
  const desktop = safeDisplay(display);
  if (!mobile) return desktop;
  const forced = safeDisplayMobile(displayMobile);
  return forced === 'auto' ? desktop : forced;
}

export const POSITION_CELLS = [
  { value: 'top_left', labelKey: 'flow.config.positions.top_left' },
  { value: 'top_center', labelKey: 'flow.config.positions.top_center' },
  { value: 'top_right', labelKey: 'flow.config.positions.top_right' },
  { value: 'center_left', labelKey: 'flow.config.positions.center_left' },
  { value: 'center', labelKey: 'flow.config.positions.center' },
  { value: 'center_right', labelKey: 'flow.config.positions.center_right' },
  { value: 'bottom_left', labelKey: 'flow.config.positions.bottom_left' },
  { value: 'bottom_center', labelKey: 'flow.config.positions.bottom_center' },
  { value: 'bottom_right', labelKey: 'flow.config.positions.bottom_right' },
] as const;

export type PopupSize = (typeof SIZE_OPTIONS)[number]['value'];
export type PopupPosition = (typeof POSITION_CELLS)[number]['value'];

export interface PopupAppearance {
  size: PopupSize;
  position: PopupPosition;
  color_container: string;
  color_button: string;
  color_text: string;
}

export function defaultAppearance(format?: string): PopupAppearance {
  const gamified = format === 'gamified';
  return {
    size: 'medium',
    position: 'center',
    color_container: gamified ? '#1a1030' : '#ffffff',
    color_button: gamified ? '#fb7185' : '#047857',
    color_text: gamified ? '#ffffff' : '#111827',
  };
}

export function appearanceFromConfig(
  cfg: Pick<
    CampaignConfig,
    'format' | 'size' | 'position' | 'color_container' | 'color_button' | 'color_text'
  >,
  format?: string,
): PopupAppearance {
  const fallback = defaultAppearance(format || cfg.format);
  const size = SIZE_OPTIONS.some((o) => o.value === cfg.size)
    ? (cfg.size as PopupSize)
    : fallback.size;
  const position = POSITION_CELLS.some((o) => o.value === cfg.position)
    ? (cfg.position as PopupPosition)
    : fallback.position;
  return {
    size,
    position,
    color_container: cfg.color_container || fallback.color_container,
    color_button: cfg.color_button || fallback.color_button,
    color_text: cfg.color_text || fallback.color_text,
  };
}

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function sameHex(a?: string, b?: string): boolean {
  return (a || '').toLowerCase() === (b || '').toLowerCase();
}

function designToken(design: PopupDesign | null | undefined, name?: string): string {
  if (!name) return '';
  if (name.startsWith('#')) return HEX_COLOR_RE.test(name) ? name : '';
  const value = design?.tokens?.colors?.[name] || '';
  return HEX_COLOR_RE.test(value) ? value : '';
}

/** True when all three colors are still the untouched standard or gamified defaults. */
export function isStockAppearance(
  colors: Pick<PopupAppearance, 'color_container' | 'color_button' | 'color_text'>,
): boolean {
  return [defaultAppearance('standard'), defaultAppearance('gamified')].some(
    (stock) =>
      sameHex(colors.color_container, stock.color_container) &&
      sameHex(colors.color_button, stock.color_button) &&
      sameHex(colors.color_text, stock.color_text),
  );
}

/** Use saved colors, or the template palette when the campaign was never recolored. */
export function appearanceForDesign(
  cfg: Pick<
    CampaignConfig,
    'format' | 'size' | 'position' | 'color_container' | 'color_button' | 'color_text'
  >,
  format?: string,
  design?: PopupDesign | null,
): PopupAppearance {
  const base = appearanceFromConfig(cfg, format);
  if (!design || !isStockAppearance(base)) return base;
  const container = designToken(design, design.card?.background) || designToken(design, 'canvas');
  const button = designToken(design, 'primary');
  const text = designToken(design, 'text');
  return {
    ...base,
    color_container: container || base.color_container,
    color_button: button || base.color_button,
    color_text: text || base.color_text,
  };
}

export function contrastingText(hex: string): string {
  const raw = hex.replace('#', '');
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((c) => `${c}${c}`)
          .join('')
      : raw;
  if (full.length !== 6) return '#111827';
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return '#111827';
  return (r * 299 + g * 587 + b * 114) / 1000 >= 150 ? '#111827' : '#ffffff';
}
