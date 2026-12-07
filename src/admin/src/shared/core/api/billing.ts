import type { ApiClient } from '@core/api/client';
import i18n from '@core/i18n';

/** The one-time trial every new store starts on; not a Shopify plan. */
export const TRIAL_PLAN_HANDLE = 'trial';

/** Billing account and plan catalog for the subscription page. */
export interface BillingAccount {
  plan_handle: string | null;
  plan_name: string | null;
  interval: string | null;
  status: string;
  trial_ends_at: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  credits_remaining: number;
  credits_total: number;
  /** When this period's leftovers expire and the plan's quota is granted again. Null on the trial. */
  credits_renew_at: string | null;
  upgrade_required: boolean;
  /** Purchased credits: they never expire and are spent after `credits_remaining`. */
  extra_credits_remaining: number;
  /** Extra credits are sold on live monthly paid plans only. */
  credit_packs_available: boolean;
  pricing_plans_url: string;
  billing_mode?: 'direct' | 'shopify_pricing';
  features: string[];
}

export interface BillingPlan {
  handle: string;
  name: string;
  monthly_credit_quota: number;
  interval: string;
  price_usd: number;
  features: string[];
}

export interface CreditPack {
  handle: string;
  credits: number;
  price_usd: number;
}

export interface BuyCreditPackResult {
  granted: boolean;
  credits_remaining: number;
  extra_credits_remaining: number;
  upgrade_required: boolean;
}

export interface ActivatePlanResult {
  plan_handle: string | null;
  status: string;
  credits_remaining: number;
  credits_total: number;
  upgrade_required: boolean;
}

export async function fetchBillingAccount(client: ApiClient): Promise<BillingAccount> {
  return client.request<BillingAccount>('/api/v1/billing/account');
}

export interface BillingPlanList {
  items: BillingPlan[];
  credit_packs: CreditPack[];
}

export async function fetchBillingPlans(client: ApiClient): Promise<BillingPlanList> {
  return client.request<BillingPlanList>('/api/v1/billing/plans');
}

/** `requestId` stays the same across retries of one purchase so it is charged once. */
export async function buyCreditPack(
  client: ApiClient,
  packHandle: string,
  requestId: string,
): Promise<BuyCreditPackResult> {
  return client.request<BuyCreditPackResult>('/api/v1/billing/credit-packs', {
    method: 'POST',
    body: JSON.stringify({ pack_handle: packHandle, request_id: requestId }),
  });
}

export async function activateBillingPlan(
  client: ApiClient,
  planHandle: string,
): Promise<ActivatePlanResult> {
  return client.request<ActivatePlanResult>('/api/v1/billing/activate', {
    method: 'POST',
    body: JSON.stringify({ plan_handle: planHandle }),
  });
}

export function billingStatusLabel(status: string): string {
  const normalized = ['active', 'trialing', 'expired', 'cancelled', 'frozen', 'pending'].includes(
    status,
  )
    ? status
    : 'none';
  return i18n.t(`billing.status.${normalized}`);
}

export function billingStatusTone(
  status: string,
): 'success' | 'attention' | 'critical' | undefined {
  if (status === 'active' || status === 'trialing') return 'success';
  if (status === 'pending') return 'attention';
  if (status === 'expired' || status === 'cancelled' || status === 'frozen') return 'critical';
  return undefined;
}
