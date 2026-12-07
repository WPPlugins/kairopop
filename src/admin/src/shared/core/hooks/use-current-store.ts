import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchCurrentStore } from '@core/api/store';
import { useApiClient } from '@core/hooks/use-api-client';
import { loadStorePrefs } from '@core/store/store-prefs';
import { resolvePageLayout, type PageLayout } from '@core/types/store';

export function useCurrentStore() {
  const client = useApiClient();

  return useQuery({
    queryKey: ['store', 'current'],
    queryFn: () => fetchCurrentStore(client),
    staleTime: 60_000,
  });
}

/**
 * Resolved Companion layout. Uses the last cached preference while `/store` is
 * in flight so a remount does not flash the stacked default shell.
 * Returns null only when nothing is known yet (first visit).
 */
export function useResolvedPageLayout(): PageLayout | null {
  const { data: store } = useCurrentStore();
  const cached = useMemo(() => loadStorePrefs(), []);
  if (store) return resolvePageLayout(store.page_layout);
  return cached?.pageLayout ?? null;
}
