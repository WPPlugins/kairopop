import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  activateBillingPlan,
  buyCreditPack,
  fetchBillingAccount,
  fetchBillingPlans,
} from '@core/api/billing';
import { useApiClient } from '@core/hooks/use-api-client';

export function useBillingAccount(enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['billing', 'account'],
    queryFn: () => fetchBillingAccount(client),
    enabled,
    staleTime: 30_000,
  });
}

export function useBillingPlans(enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['billing', 'plans'],
    queryFn: () => fetchBillingPlans(client),
    enabled,
    staleTime: 60_000,
  });
}

export function useActivatePlan() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (planHandle: string) => activateBillingPlan(client, planHandle),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['billing', 'account'] });
    },
  });
}

export function useBuyCreditPack() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ packHandle, requestId }: { packHandle: string; requestId: string }) =>
      buyCreditPack(client, packHandle, requestId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['billing', 'account'] });
    },
  });
}
