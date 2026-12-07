import type { ApiClient } from '@core/api/client';
import type { CompanionFeed, GoalResolveResult } from '@core/types/companion';

export async function fetchCompanionFeed(client: ApiClient): Promise<CompanionFeed> {
  return client.request<CompanionFeed>('/api/v1/companion');
}

export async function resolveManualGoal(
  client: ApiClient,
  goalId: string,
): Promise<GoalResolveResult> {
  return client.request<GoalResolveResult>(
    `/api/v1/companion/goals/${encodeURIComponent(goalId)}`,
  );
}
