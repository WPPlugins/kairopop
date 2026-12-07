import {
  DEFAULT_LOCALE,
  LOCALE_ALIASES,
  isAppLocale,
  type AppLocale,
} from '@core/i18n/locales';

export type LocalePreferences = {
  storeLocale?: string | null;
  shopifyLocale?: string | null;
  navigatorLanguage?: string | null;
};

function normalizeTag(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/_/g, '-');
  if (!trimmed) return null;
  return trimmed;
}

export function canonicalizeLocale(raw: string | null | undefined): AppLocale | null {
  const tag = normalizeTag(raw);
  if (!tag) return null;

  if (isAppLocale(tag)) return tag;
  if (LOCALE_ALIASES[tag]) return LOCALE_ALIASES[tag];

  const lower = tag.toLowerCase();
  for (const [alias, locale] of Object.entries(LOCALE_ALIASES)) {
    if (alias.toLowerCase() === lower) return locale;
  }

  const primary = tag.split('-')[0] ?? '';
  if (isAppLocale(primary)) return primary;
  if (LOCALE_ALIASES[primary]) return LOCALE_ALIASES[primary];

  const primaryLower = primary.toLowerCase();
  for (const [alias, locale] of Object.entries(LOCALE_ALIASES)) {
    if (alias.toLowerCase() === primaryLower) return locale;
  }

  return null;
}

export function resolveUiLocale(prefs: LocalePreferences = {}): AppLocale {
  return canonicalizeLocale(prefs.storeLocale) ?? DEFAULT_LOCALE;
}

export function resolveFormatLocale(prefs: LocalePreferences = {}): string {
  const fromShopify = normalizeTag(prefs.shopifyLocale);
  if (fromShopify) return fromShopify;

  const fromNavigator = normalizeTag(
    prefs.navigatorLanguage ??
      (typeof navigator !== 'undefined' ? navigator.language : null),
  );
  if (fromNavigator) return fromNavigator;

  return DEFAULT_LOCALE;
}

export function readShopifyLocaleFromUrl(
  search = typeof window !== 'undefined' ? window.location.search : '',
): string | null {
  try {
    return new URLSearchParams(search).get('locale');
  } catch {
    return null;
  }
}
