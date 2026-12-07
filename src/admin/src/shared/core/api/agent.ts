import type { ApiClient } from '@core/api/client';

export interface AgentConnection {
  id: string;
  kind: 'api_token' | 'assistant';
  name: string;
  prefix: string;
  scopes: string[];
  created_at: string | null;
  last_used_at: string | null;
}

export interface CreatedAgentToken extends AgentConnection {
  /** Shown once; the API keeps only a hash. */
  token: string;
}

export interface AgentConsent {
  client_name: string;
  redirect_host: string;
  requested_scopes: string[];
  shop: string;
}

export async function listAgentConnections(
  client: ApiClient,
): Promise<{ items: AgentConnection[] }> {
  return client.request('/api/v1/agent/connections');
}

export async function createAgentToken(
  client: ApiClient,
  body: { name: string; write: boolean },
): Promise<CreatedAgentToken> {
  return client.request('/api/v1/agent/tokens', { method: 'POST', body: JSON.stringify(body) });
}

export async function revokeAgentConnection(client: ApiClient, id: string): Promise<void> {
  await client.request(`/api/v1/agent/connections/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function getAgentConsent(client: ApiClient, request: string): Promise<AgentConsent> {
  return client.request(`/api/v1/agent/oauth/requests/${encodeURIComponent(request)}`);
}

export async function answerAgentConsent(
  client: ApiClient,
  request: string,
  answer: { approve: true; write: boolean } | { approve: false },
): Promise<{ redirect_url: string }> {
  const key = encodeURIComponent(request);
  if (!answer.approve) {
    return client.request(`/api/v1/agent/oauth/requests/${key}/deny`, { method: 'POST' });
  }
  return client.request(`/api/v1/agent/oauth/requests/${key}/approve`, {
    method: 'POST',
    body: JSON.stringify({ write: answer.write }),
  });
}

/** MCP endpoint assistants connect to (same origin as the API). */
export function mcpServerUrl(): string {
  const base = import.meta.env.VITE_API_BASE_URL || window.location.origin;
  return `${base.replace(/\/$/, '')}/mcp`;
}
