import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  type AppLocale,
} from '@core/i18n/locales';
import { reportMissingKey } from '@core/i18n/missing-key-telemetry';
import {
  readShopifyLocaleFromUrl,
  resolveFormatLocale,
  resolveUiLocale,
  type LocalePreferences,
} from '@core/i18n/resolve-locale';

export {
  DEFAULT_LOCALE,
  LOCALE_ALIASES,
  LOCALE_NATIVE_NAMES,
  SUPPORTED_LOCALES,
  isAppLocale,
  type AppLocale,
} from '@core/i18n/locales';
export {
  canonicalizeLocale,
  readShopifyLocaleFromUrl,
  resolveFormatLocale,
  resolveUiLocale,
  type LocalePreferences,
} from '@core/i18n/resolve-locale';
export {
  clearMissingI18nKeyTelemetry,
  getRecentMissingI18nKeys,
  onMissingI18nKey,
  type MissingKeyEvent,
} from '@core/i18n/missing-key-telemetry';

/** Pseudo-locale for untranslated-string QA (`npm run build:pseudo`). */
export const PSEUDO_LOCALE = 'pseudo' as const;
export type CatalogLocale = AppLocale | typeof PSEUDO_LOCALE;

const usePseudoLocale =
  import.meta.env.VITE_I18N_PSEUDO === 'true' ||
  import.meta.env.VITE_I18N_PSEUDO === '1';

const CATALOG_LOADERS: Record<
  CatalogLocale,
  () => Promise<{ default: Record<string, unknown> }>
> = {
  cs: () => import('@core/i18n/locales/cs.json'),
  da: () => import('@core/i18n/locales/da.json'),
  de: () => import('@core/i18n/locales/de.json'),
  en: () => import('@core/i18n/locales/en.json'),
  es: () => import('@core/i18n/locales/es.json'),
  fi: () => import('@core/i18n/locales/fi.json'),
  fr: () => import('@core/i18n/locales/fr.json'),
  it: () => import('@core/i18n/locales/it.json'),
  ja: () => import('@core/i18n/locales/ja.json'),
  ko: () => import('@core/i18n/locales/ko.json'),
  nb: () => import('@core/i18n/locales/nb.json'),
  nl: () => import('@core/i18n/locales/nl.json'),
  pl: () => import('@core/i18n/locales/pl.json'),
  'pt-BR': () => import('@core/i18n/locales/pt-BR.json'),
  'pt-PT': () => import('@core/i18n/locales/pt-PT.json'),
  sv: () => import('@core/i18n/locales/sv.json'),
  th: () => import('@core/i18n/locales/th.json'),
  tr: () => import('@core/i18n/locales/tr.json'),
  'zh-CN': () => import('@core/i18n/locales/zh-CN.json'),
  'zh-TW': () => import('@core/i18n/locales/zh-TW.json'),
  pseudo: () => import('@core/i18n/locales/pseudo.json'),
};

function hasCatalog(locale: string): locale is CatalogLocale {
  return locale in CATALOG_LOADERS;
}

async function loadCatalog(locale: CatalogLocale): Promise<Record<string, unknown>> {
  const loader = CATALOG_LOADERS[locale] ?? CATALOG_LOADERS[DEFAULT_LOCALE];
  try {
    const mod = await loader();
    return mod.default as Record<string, unknown>;
  } catch (error) {
    if (locale !== DEFAULT_LOCALE) {
      console.warn(`Catalog "${locale}" failed to load; falling back to en.`, error);
      const fallback = await CATALOG_LOADERS[DEFAULT_LOCALE]();
      return fallback.default as Record<string, unknown>;
    }
    throw error;
  }
}

function resolveCatalogLocale(uiLocale: AppLocale): CatalogLocale {
  if (usePseudoLocale) return PSEUDO_LOCALE;
  return hasCatalog(uiLocale) ? uiLocale : DEFAULT_LOCALE;
}

let initPromise: Promise<typeof i18n> | null = null;

export async function initI18n(prefs: LocalePreferences = {}): Promise<typeof i18n> {
  if (i18n.isInitialized) return i18n;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const uiLocale = resolveUiLocale(prefs);
    const catalogLocale = resolveCatalogLocale(uiLocale);
    const catalog = await loadCatalog(catalogLocale);
    const activeLng = usePseudoLocale ? PSEUDO_LOCALE : uiLocale;
    const resources: Record<string, { translation: Record<string, unknown> }> = {
      [catalogLocale]: { translation: catalog },
    };
    if (catalogLocale !== DEFAULT_LOCALE) {
      resources[DEFAULT_LOCALE] = {
        translation: await loadCatalog(DEFAULT_LOCALE),
      };
    }

    await i18n.use(initReactI18next).init({
      lng: activeLng,
      fallbackLng: DEFAULT_LOCALE,
      supportedLngs: [...SUPPORTED_LOCALES, PSEUDO_LOCALE],
      nonExplicitSupportedLngs: true,
      resources,
      interpolation: {
        escapeValue: false,
      },
      returnNull: false,
      saveMissing: true,
      missingKeyHandler: (lngs, ns, key) => {
        reportMissingKey(lngs, ns, key);
      },
      react: {
        useSuspense: false,
      },
    });

    return i18n;
  })();

  return initPromise;
}

async function ensureCatalogLoaded(locale: CatalogLocale): Promise<void> {
  if (!hasCatalog(locale) || i18n.hasResourceBundle(locale, 'translation')) return;
  const catalog = await loadCatalog(locale);
  i18n.addResourceBundle(locale, 'translation', catalog, true, true);
}

export async function changeAppLocale(locale: AppLocale): Promise<void> {
  const target: CatalogLocale = usePseudoLocale ? PSEUDO_LOCALE : locale;
  await ensureCatalogLoaded(target);
  if (target !== DEFAULT_LOCALE) {
    await ensureCatalogLoaded(DEFAULT_LOCALE);
  }
  await i18n.changeLanguage(target);
  syncDocumentLang(usePseudoLocale ? locale : target);
}

export function syncDocumentLang(
  locale: AppLocale | typeof PSEUDO_LOCALE = resolveUiLocale(),
): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale === PSEUDO_LOCALE ? DEFAULT_LOCALE : locale;
  }
}

export function defaultLocalePreferences(
  storeLocale: string | null = null,
): LocalePreferences {
  return {
    storeLocale,
    shopifyLocale: readShopifyLocaleFromUrl(),
    navigatorLanguage: typeof navigator !== 'undefined' ? navigator.language : null,
  };
}

export function getFormatLocale(prefs?: LocalePreferences): string {
  return resolveFormatLocale(prefs ?? defaultLocalePreferences());
}

export { i18n };
export default i18n;
