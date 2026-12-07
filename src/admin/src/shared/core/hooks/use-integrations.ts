import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deleteIntegration,
  fetchIntegrations,
  fetchShopifyCustomerSync,
  saveIntegration,
  setIntegrationEnabled,
  verifyIntegration,
  type IntegrationCredentials,
} from '@core/api/integrations';
import { useApiClient } from '@core/hooks/use-api-client';

export function useIntegrations(enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['integrations'],
    queryFn: () => fetchIntegrations(client),
    enabled,
    staleTime: 15_000,
  });
}

export function useShopifyCustomerSync() {
  const client = useApiClient();
  return useQuery({
    queryKey: ['integrations', 'shopify-customers'],
    queryFn: () => fetchShopifyCustomerSync(client),
    staleTime: 15_000,
  });
}

export function useVerifyIntegration() {
  const client = useApiClient();
  return useMutation({
    mutationFn: (input: { provider: string; credentials: IntegrationCredentials }) =>
      verifyIntegration(client, input.provider, input.credentials),
  });
}

export function useSaveIntegration() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      provider: string;
      credentials: IntegrationCredentials;
      destination_id: string;
      destination_name: string;
    }) =>
      saveIntegration(client, input.provider, {
        ...input.credentials,
        destination_id: input.destination_id,
        destination_name: input.destination_name,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['integrations'] });
    },
  });
}

export function useSetIntegrationEnabled() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { provider: string; enabled: boolean }) =>
      setIntegrationEnabled(client, input.provider, input.enabled),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['integrations'] });
    },
  });
}

export function useDeleteIntegration() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (provider: string) => deleteIntegration(client, provider),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['integrations'] });
    },
  });
}
