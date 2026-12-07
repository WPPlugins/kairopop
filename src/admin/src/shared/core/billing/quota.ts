import type { BillingAccount } from '@core/api/billing';

export type QuotaState = 'ok' | 'low' | 'exhausted' | 'inactive';

/** Warn once a fifth of the period's impressions is left. */
export const LOW_QUOTA_SHARE = 0.2;

const LIVE_STATUSES = new Set(['active', 'trialing']);

/** How close the store is to popups stopping. Mirrors `can_serve` in billing/credits.py. */
export function quotaState(
  account: Pick<
    BillingAccount,
    'status' | 'plan_handle' | 'credits_remaining' | 'credits_total' | 'extra_credits_remaining'
  >,
): QuotaState {
  if (!LIVE_STATUSES.has(account.status) || !account.plan_handle) return 'inactive';
  // Extra credits are spent after the plan's, so both count toward what is left.
  const left = account.credits_remaining + (account.extra_credits_remaining ?? 0);
  if (left <= 0) return 'exhausted';
  if (account.credits_total > 0 && left / account.credits_total <= LOW_QUOTA_SHARE) {
    return 'low';
  }
  return 'ok';
}

export function usedPercent(total: number, remaining: number): number {
  if (total <= 0) return 0;
  const used = Math.max(0, total - remaining);
  return Math.min(100, Math.round((used / total) * 100));
}
