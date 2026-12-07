import type { DiscountReward, IncentiveTemplate } from '@core/types/campaign';

/** The number of a percentage in catalog copy: "%15", "15%", "10 %", "初回15%オフ". */
const RATE_NUMBER = /(?<![\d.,])\d{1,2}(?:[.,]\d+)?(?=\s?%)|(?<=%)\d{1,2}(?:[.,]\d+)?/;
const LABEL_NUMBER = /\d+(?:[.,]\d+)?/;

/**
 * Catalog incentive restated with the discount's value, as the API does
 * (rewards.py `fill_incentive`): a percentage swaps only the number, any
 * other reward replaces copy that names a different value with its label.
 */
export function fillIncentive(
  template: IncentiveTemplate,
  reward: DiscountReward | null | undefined,
  label: string | null | undefined,
): string {
  if (!reward || !label) return template.text;
  if (template.kind === 'rate') {
    if (reward.type !== 'percentage') return label;
    // The label already carries the number in the popup's own format ("12,5").
    const number = LABEL_NUMBER.exec(label)?.[0];
    return number ? template.text.replace(RATE_NUMBER, number) : template.text;
  }
  if (template.kind === 'free_shipping' && reward.type !== 'free_shipping') return label;
  return template.text;
}

/** "10% off" (or "%10") in the offer copy → 10, so a new discount starts where the campaign is. */
export function percentFromIncentive(incentive: string | undefined): number | null {
  const match = /(\d{1,2})\s*%|%\s*(\d{1,2})/.exec(incentive ?? '');
  const raw = match?.[1] ?? match?.[2];
  return raw ? Number(raw) : null;
}
