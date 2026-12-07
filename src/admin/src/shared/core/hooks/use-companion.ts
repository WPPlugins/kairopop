import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchCompanionFeed, resolveManualGoal } from '@core/api/companion';
import { useApiClient } from '@core/hooks/use-api-client';

export function useCompanionFeed(enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['companion'],
    enabled,
    queryFn: () => fetchCompanionFeed(client),
    // Keep the feed for the session. New steps read the cache; a scan or a
    // live campaign change invalidates this key.
    staleTime: Infinity,
  });
}

export function useResolveGoal() {
  const client = useApiClient();
  return useMutation({
    mutationFn: (goalId: string) => resolveManualGoal(client, goalId),
  });
}
