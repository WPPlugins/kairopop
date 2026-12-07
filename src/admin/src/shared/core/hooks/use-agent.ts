import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  answerAgentConsent,
  createAgentToken,
  getAgentConsent,
  listAgentConnections,
  revokeAgentConnection,
} from '@core/api/agent';
import { useApiClient } from '@core/hooks/use-api-client';

export function useAgentConnections() {
  const client = useApiClient();
  return useQuery({
    queryKey: ['agent', 'connections'],
    queryFn: () => listAgentConnections(client),
    staleTime: 15_000,
  });
}

export function useCreateAgentToken() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; write: boolean }) => createAgentToken(client, body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['agent', 'connections'] });
    },
  });
}

export function useRevokeAgentConnection() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => revokeAgentConnection(client, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['agent', 'connections'] });
    },
  });
}

export function useAgentConsent(request: string) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['agent', 'consent', request],
    queryFn: () => getAgentConsent(client, request),
    retry: false,
  });
}

export function useAnswerAgentConsent(request: string) {
  const client = useApiClient();
  return useMutation({
    mutationFn: (answer: { approve: true; write: boolean } | { approve: false }) =>
      answerAgentConsent(client, request, answer),
  });
}
