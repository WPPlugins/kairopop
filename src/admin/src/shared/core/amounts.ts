import i18n, { getFormatLocale } from '@core/i18n';
import type { DesignAmounts } from '@core/types/campaign';

/** Cart share shown in admin previews; the storefront uses the real cart. */
export const PREVIEW_PROGRESS = 0.7;

export interface CampaignThreshold {
  amount?: number | null;
  currency?: string | null;
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(getFormatLocale(), {
      style: 'currency',
      currency,
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/**
 * Money for `{remaining}` / `{threshold}` in previews. With no threshold the
 * placeholders become plain words, matching what the API sends the storefront.
 */
export function previewAmounts(threshold?: CampaignThreshold | null): DesignAmounts {
  const amount = threshold?.amount;
  const currency = threshold?.currency;
  if (!amount || amount <= 0 || !currency) {
    return {
      remaining: i18n.t('amounts.remaining'),
      threshold: i18n.t('amounts.threshold'),
    };
  }
  const remaining = Math.round(amount * (1 - PREVIEW_PROGRESS) * 100) / 100;
  return {
    remaining: formatMoney(remaining, currency),
    threshold: formatMoney(amount, currency),
  };
}

export function hasAmountPlaceholder(text: string): boolean {
  return /\{(remaining|threshold)\}/.test(text);
}

export function fillAmountPlaceholders(text: string, amounts: DesignAmounts): string {
  return text.replace(/\{remaining\}/g, amounts.remaining).replace(/\{threshold\}/g, amounts.threshold);
}
