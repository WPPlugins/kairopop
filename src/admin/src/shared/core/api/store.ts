import type { ApiClient } from '@core/api/client';
import { persistStorePrefs } from '@core/store/store-prefs';
import type { PageLayout, Store } from '@core/types/store';

async function rememberStore(store: Store): Promise<Store> {
  persistStorePrefs(store);
  return store;
}

export async function fetchCurrentStore(client: ApiClient): Promise<Store> {
  return rememberStore(await client.request<Store>('/api/v1/store'));
}

export async function updateStoreLocale(
  client: ApiClient,
  locale: string | null,
): Promise<Store> {
  return rememberStore(
    await client.request<Store>('/api/v1/store', {
      method: 'PATCH',
      body: JSON.stringify({ locale }),
    }),
  );
}

export async function updateStorePageLayout(
  client: ApiClient,
  pageLayout: Exclude<PageLayout, 'default'> | null,
): Promise<Store> {
  return rememberStore(
    await client.request<Store>('/api/v1/store', {
      method: 'PATCH',
      body: JSON.stringify({ page_layout: pageLayout }),
    }),
  );
}
