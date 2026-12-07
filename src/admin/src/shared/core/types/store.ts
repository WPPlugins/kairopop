export type PageLayout = 'default' | 'companion_left' | 'companion_right';

const PAGE_LAYOUTS: readonly PageLayout[] = [
  'default',
  'companion_left',
  'companion_right',
];

/** Map API null/unknown values to a concrete layout preference. */
export function resolvePageLayout(value: string | null | undefined): PageLayout {
  if (value && (PAGE_LAYOUTS as readonly string[]).includes(value)) {
    return value as PageLayout;
  }
  return 'default';
}

export interface Store {
  id: string;
  shop_domain: string;
  name: string | null;
  status: string;
  /** Persisted UI language preference; null/undefined → English. */
  locale: string | null;
  /** Companion rail placement; null/undefined → stacked default. */
  page_layout: string | null;
  /** Required Admin API scopes the merchant has not approved yet. */
  missing_scopes?: string[];
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}
