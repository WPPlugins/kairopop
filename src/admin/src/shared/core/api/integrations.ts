import type { ApiClient } from '@core/api/client';

export interface IntegrationDestination {
  id: string;
  name: string;
}

export interface StoreIntegration {
  provider: string;
  connected: boolean;
  enabled: boolean;
  status: string | null;
  destination_id: string | null;
  destination_name: string | null;
  masked_key: string | null;
  last_error: string | null;
  last_failure_kind: string | null;
}

export interface ShopifyCustomerSyncStatus {
  scope_granted: boolean;
  sent: number;
  pending: number;
  failed: number;
  last_error: string | null;
  last_synced_at: string | null;
}

export interface IntegrationCredentials {
  api_key: string;
  api_url?: string | null;
}

export async function fetchIntegrations(
  client: ApiClient,
): Promise<{ items: StoreIntegration[] }> {
  return client.request('/api/v1/integrations');
}

export async function fetchShopifyCustomerSync(
  client: ApiClient,
): Promise<ShopifyCustomerSyncStatus> {
  return client.request('/api/v1/integrations/shopify-customers');
}

export async function verifyIntegration(
  client: ApiClient,
  provider: string,
  credentials: IntegrationCredentials,
): Promise<{ destinations: IntegrationDestination[] }> {
  return client.request(`/api/v1/integrations/${provider}/verify`, {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export async function saveIntegration(
  client: ApiClient,
  provider: string,
  body: IntegrationCredentials & { destination_id: string; destination_name: string },
): Promise<StoreIntegration> {
  return client.request(`/api/v1/integrations/${provider}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export async function setIntegrationEnabled(
  client: ApiClient,
  provider: string,
  enabled: boolean,
): Promise<StoreIntegration> {
  return client.request(`/api/v1/integrations/${provider}`, {
    method: 'PATCH',
    body: JSON.stringify({ enabled }),
  });
}

export async function deleteIntegration(client: ApiClient, provider: string): Promise<void> {
  await client.request(`/api/v1/integrations/${provider}`, { method: 'DELETE' });
}
