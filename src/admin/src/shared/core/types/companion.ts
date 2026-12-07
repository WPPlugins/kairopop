/** Phase 2 companion feed — store health, diagnostic signals, offers, manual goals. */

export type ImpactLevel = 'high' | 'medium' | 'low';
export type UrgencyLevel = 'high' | 'medium' | 'low';
export type MetricTone = 'good' | 'bad' | 'warn' | 'neutral';

export interface EvidenceMetric {
  label: string;
  value: string;
  tone: MetricTone;
}

export interface EvidenceFunnelStep {
  label: string;
  value: number;
}

export interface EvidenceSample {
  title?: string;
  detail?: string;
  ago?: string;
}

export interface SignalEvidence {
  headline: string;
  summary: string;
  metrics: EvidenceMetric[];
  funnel: EvidenceFunnelStep[];
  samples: EvidenceSample[];
  data_window?: string | null;
  reasons: string[];
}

export interface CompanionSignal {
  id: string;
  type: string;
  priority: number;
  confidence: number;
  impact: ImpactLevel | string;
  urgency: UrgencyLevel | string;
  title: string;
  need: string;
  reason: string;
  hint?: string | null;
  chips: string[];
  offer_ids: string[];
  evidence?: SignalEvidence | null;
  campaign_id?: string | null;
  /** Set on the card of a running A/B test (the card points at the control campaign). */
  experiment_id?: string | null;
}

export interface CompanionOffer {
  id: string;
  format: string;
  title: string;
  headline: string;
  description: string;
  cta: string;
  incentive: string;
  trigger: string;
  /** Whether the offer uses a Shopify discount code; missing means optional. */
  discount?: DiscountPolicy;
  tags: string[];
  prizes?: string[] | null;
}

export type DiscountPolicy = 'required' | 'optional' | 'none';

export interface ManualGoal {
  id: string;
  label: string;
  hint: string;
  description?: string;
  kind?: 'diagnostic' | 'strategic' | string;
}

export interface CompanionStoreSummary {
  name?: string | null;
  domain?: string | null;
  currency?: string | null;
  metrics?: Record<string, unknown> | null;
}

export interface CompanionFeed {
  status: 'idle' | 'scanning' | 'ready' | string;
  health_index: number | null;
  last_scanned_at: string | null;
  intro_message: string;
  store: CompanionStoreSummary;
  signals: CompanionSignal[];
  goals: ManualGoal[];
  offers: CompanionOffer[];
  campaign_count: number;
  suggestions: unknown[];
}

export interface GoalResolveResult {
  goal_id: string;
  description?: string;
  signal: CompanionSignal;
  offers: CompanionOffer[];
}

export type ContentMode =
  | 'home'
  | 'overview'
  | 'signal'
  | 'solutions'
  | 'config'
  | 'preview'
  | 'result'
  | 'campaign-detail'
  | 'account';

