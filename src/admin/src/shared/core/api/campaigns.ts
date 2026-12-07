import { ApiError, type ApiClient, type DownloadedFile } from '@core/api/client';
import type {
  BulkArchiveResult,
  Campaign,
  CampaignExperiment,
  CampaignLift,
  ExperimentArm,
  CampaignLeadsPayload,
  CampaignSearchParams,
  CampaignSearchResult,
  CreateCampaignInput,
  DiscountCodeOption,
  DuplicateCampaignConflict,
  EmbedStatus,
  NewDiscountInput,
  OfferDesignOption,
  PopupTemplate,
  PublishCampaignResult,
  UpdateCampaignInput,
} from '@core/types/campaign';

export async function listCampaigns(
  client: ApiClient,
  status?: string,
): Promise<Campaign[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return client.request<Campaign[]>(`/api/v1/campaigns${qs}`);
}

export async function searchCampaigns(
  client: ApiClient,
  params: CampaignSearchParams,
): Promise<CampaignSearchResult> {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    qs.set(key, String(value));
  }
  const query = qs.toString();
  const suffix = query ? `?${query}` : '';
  return client.request<CampaignSearchResult>(`/api/v1/campaigns/search${suffix}`);
}

export async function getCampaign(client: ApiClient, id: string): Promise<Campaign> {
  return client.request<Campaign>(`/api/v1/campaigns/${encodeURIComponent(id)}`);
}

export async function createCampaign(
  client: ApiClient,
  body: CreateCampaignInput,
): Promise<Campaign> {
  return client.request<Campaign>('/api/v1/campaigns', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateCampaign(
  client: ApiClient,
  id: string,
  body: UpdateCampaignInput,
): Promise<Campaign> {
  return client.request<Campaign>(`/api/v1/campaigns/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export async function publishCampaign(
  client: ApiClient,
  id: string,
  allowDuplicate = false,
): Promise<PublishCampaignResult> {
  const qs = allowDuplicate ? '?allow_duplicate=true' : '';
  return client.request<PublishCampaignResult>(
    `/api/v1/campaigns/${encodeURIComponent(id)}/publish${qs}`,
    { method: 'POST' },
  );
}

/** The existing twin when publish was refused as a duplicate, else null. */
export function duplicateConflict(error: unknown): DuplicateCampaignConflict | null {
  if (!(error instanceof ApiError) || error.code !== 'campaign.duplicate') return null;
  const details = error.details as Partial<DuplicateCampaignConflict> | undefined;
  if (!details?.campaign_id) return null;
  return details as DuplicateCampaignConflict;
}

export async function duplicateCampaign(client: ApiClient, id: string): Promise<Campaign> {
  return client.request<Campaign>(`/api/v1/campaigns/${encodeURIComponent(id)}/duplicate`, {
    method: 'POST',
  });
}

export async function bulkArchiveCampaigns(
  client: ApiClient,
  campaignIds: string[],
): Promise<BulkArchiveResult> {
  return client.request<BulkArchiveResult>('/api/v1/campaigns/bulk-archive', {
    method: 'POST',
    body: JSON.stringify({ campaign_ids: campaignIds }),
  });
}

export async function pauseCampaign(client: ApiClient, id: string): Promise<Campaign> {
  return client.request<Campaign>(`/api/v1/campaigns/${encodeURIComponent(id)}/pause`, {
    method: 'POST',
  });
}

export async function renameCampaign(
  client: ApiClient,
  id: string,
  name: string,
): Promise<Campaign> {
  return client.request<Campaign>(`/api/v1/campaigns/${encodeURIComponent(id)}/name`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  });
}

export async function archiveCampaign(client: ApiClient, id: string): Promise<Campaign> {
  return client.request<Campaign>(`/api/v1/campaigns/${encodeURIComponent(id)}/archive`, {
    method: 'POST',
  });
}

export async function unarchiveCampaign(client: ApiClient, id: string): Promise<Campaign> {
  return client.request<Campaign>(`/api/v1/campaigns/${encodeURIComponent(id)}/unarchive`, {
    method: 'POST',
  });
}

export async function deleteCampaign(client: ApiClient, id: string): Promise<void> {
  await client.request<void>(`/api/v1/campaigns/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function listCampaignLeads(
  client: ApiClient,
  id: string,
): Promise<CampaignLeadsPayload> {
  return client.request<CampaignLeadsPayload>(
    `/api/v1/campaigns/${encodeURIComponent(id)}/leads`,
  );
}

export async function exportCampaignLeads(
  client: ApiClient,
  id: string,
): Promise<DownloadedFile> {
  return client.download(`/api/v1/campaigns/${encodeURIComponent(id)}/leads/export`);
}

export async function getEmbedStatus(client: ApiClient): Promise<EmbedStatus> {
  return client.request<EmbedStatus>('/api/v1/embed-status');
}

export async function listDiscounts(client: ApiClient): Promise<DiscountCodeOption[]> {
  return client.request<DiscountCodeOption[]>('/api/v1/discounts');
}

export async function getCampaignLift(client: ApiClient, campaignId: string): Promise<CampaignLift> {
  return client.request<CampaignLift>(`/api/v1/campaigns/${campaignId}/lift`);
}

export async function getCampaignExperiment(
  client: ApiClient,
  campaignId: string,
): Promise<CampaignExperiment | null> {
  return client.request<CampaignExperiment | null>(`/api/v1/campaigns/${campaignId}/experiment`);
}

export async function finishExperiment(
  client: ApiClient,
  experimentId: string,
  keep: ExperimentArm | null,
): Promise<CampaignExperiment> {
  return client.request<CampaignExperiment>(`/api/v1/experiments/${experimentId}/finish`, {
    method: 'POST',
    body: JSON.stringify({ keep }),
  });
}

export async function createDiscount(
  client: ApiClient,
  input: NewDiscountInput,
): Promise<DiscountCodeOption> {
  return client.request<DiscountCodeOption>('/api/v1/discounts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function listTemplates(
  client: ApiClient,
  category?: string,
): Promise<PopupTemplate[]> {
  const qs = category ? `?category=${encodeURIComponent(category)}` : '';
  return client.request<PopupTemplate[]>(`/api/v1/templates${qs}`);
}

export async function listDesigns(
  client: ApiClient,
  offerId: string,
  locale?: string | null,
): Promise<OfferDesignOption[]> {
  const params = new URLSearchParams({ offer_id: offerId });
  if (locale) params.set('locale', locale);
  return client.request<OfferDesignOption[]>(`/api/v1/designs?${params.toString()}`);
}
