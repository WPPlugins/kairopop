import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  archiveCampaign,
  bulkArchiveCampaigns,
  createCampaign,
  createDiscount,
  deleteCampaign,
  duplicateCampaign,
  getCampaign,
  exportCampaignLeads,
  finishExperiment,
  getCampaignExperiment,
  getCampaignLift,
  getEmbedStatus,
  listCampaignLeads,
  listCampaigns,
  listDiscounts,
  listDesigns,
  listTemplates,
  pauseCampaign,
  publishCampaign,
  renameCampaign,
  searchCampaigns,
  unarchiveCampaign,
  updateCampaign,
} from '@core/api/campaigns';
import { useApiClient } from '@core/hooks/use-api-client';
import { useCurrentStore } from '@core/hooks/use-current-store';
import { canonicalizeLocale } from '@core/i18n';
import { isAppLocale } from '@core/i18n/locales';
import type {
  CampaignSearchParams,
  CreateCampaignInput,
  DiscountCodeOption,
  ExperimentArm,
  NewDiscountInput,
  UpdateCampaignInput,
} from '@core/types/campaign';

/** Up to 50 most recent campaigns, archived ones excluded. */
export function useCampaigns(enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['campaigns', 'recent'],
    enabled,
    queryFn: () => listCampaigns(client),
    staleTime: 15_000,
  });
}

/** Server-side page for the campaign list; keeps the previous page while typing. */
export function useCampaignSearch(params: CampaignSearchParams, enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['campaigns', 'search', params],
    enabled,
    queryFn: () => searchCampaigns(client, params),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

export function useDiscounts(enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['discounts'],
    enabled,
    queryFn: () => listDiscounts(client),
    staleTime: 60_000,
  });
}

export function useCampaignLift(campaignId: string | null | undefined, enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['campaign-lift', campaignId],
    enabled: enabled && Boolean(campaignId),
    queryFn: () => getCampaignLift(client, campaignId as string),
    staleTime: 60_000,
  });
}

export function useCampaignExperiment(campaignId: string | null | undefined, enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['campaign-experiment', campaignId],
    enabled: enabled && Boolean(campaignId),
    queryFn: () => getCampaignExperiment(client, campaignId as string),
    staleTime: 30_000,
  });
}

export function useFinishExperiment() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { experimentId: string; keep: ExperimentArm | null }) =>
      finishExperiment(client, input.experimentId, input.keep),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['campaign-experiment'] }),
        queryClient.invalidateQueries({ queryKey: ['campaigns'] }),
        queryClient.invalidateQueries({ queryKey: ['companion'] }),
      ]);
    },
  });
}

export function useCreateDiscount() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewDiscountInput) => createDiscount(client, input),
    onSuccess: (created) => {
      // Show the new discount in the picker right away; Shopify's list catches up later.
      queryClient.setQueryData<DiscountCodeOption[]>(['discounts'], (current) => [
        created,
        ...(current ?? []).filter((item) => item.gid !== created.gid),
      ]);
    },
  });
}

export function useTemplates(category?: string | null, enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['templates', category ?? 'all'],
    enabled,
    queryFn: () => listTemplates(client, category ?? undefined),
    staleTime: 5 * 60_000,
  });
}

export function useOfferDesigns(offerId?: string | null, enabled = true) {
  const client = useApiClient();
  const { i18n } = useTranslation();
  const { data: store } = useCurrentStore();
  const uiLocale = isAppLocale(i18n.language) ? i18n.language : null;
  const locale = canonicalizeLocale(store?.locale) ?? uiLocale;
  return useQuery({
    queryKey: ['designs', offerId ?? 'none', locale ?? 'en'],
    enabled: Boolean(offerId) && enabled,
    queryFn: () => listDesigns(client, offerId as string, locale),
    staleTime: 5 * 60_000,
  });
}

export function useEmbedStatus(enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['embed-status'],
    enabled,
    queryFn: () => getEmbedStatus(client),
    staleTime: 30_000,
  });
}

export function useCampaignLeads(campaignId: string | null | undefined, enabled = true) {
  const client = useApiClient();
  return useQuery({
    queryKey: ['campaign-leads', campaignId],
    enabled: Boolean(campaignId) && enabled,
    queryFn: () => listCampaignLeads(client, campaignId as string),
    staleTime: 10_000,
  });
}

export function useExportCampaignLeads() {
  const client = useApiClient();
  return useMutation({
    mutationFn: async (campaignId: string) => {
      const file = await exportCampaignLeads(client, campaignId);
      saveBlob(file.blob, file.filename ?? 'leads.xlsx');
    },
  });
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function useCreateCampaign() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateCampaignInput) => createCampaign(client, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });
}

export function useUpdateCampaign() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateCampaignInput }) =>
      updateCampaign(client, id, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });
}

export function usePublishCampaign() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, allowDuplicate = false }: { id: string; allowDuplicate?: boolean }) =>
      publishCampaign(client, id, allowDuplicate),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      void queryClient.invalidateQueries({ queryKey: ['companion'] });
      void queryClient.invalidateQueries({ queryKey: ['embed-status'] });
    },
  });
}

export function usePauseCampaign() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => pauseCampaign(client, id),
    onSuccess: (_data, id) => {
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      void queryClient.invalidateQueries({ queryKey: ['companion'] });
      void queryClient.invalidateQueries({ queryKey: ['campaign-leads', id] });
    },
  });
}

export function useDeleteCampaign() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCampaign(client, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      void queryClient.invalidateQueries({ queryKey: ['companion'] });
    },
  });
}

export function useRenameCampaign() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => renameCampaign(client, id, name),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });
}

/** Paused → archived. The API rejects drafts and active campaigns. */
export function useArchiveCampaign() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => archiveCampaign(client, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      void queryClient.invalidateQueries({ queryKey: ['companion'] });
    },
  });
}

/** Archived → paused; going live again is a separate publish. */
export function useUnarchiveCampaign() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unarchiveCampaign(client, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      void queryClient.invalidateQueries({ queryKey: ['companion'] });
    },
  });
}

/** New draft copied from any campaign (settings, discount, name + suffix). */
export function useDuplicateCampaign() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => duplicateCampaign(client, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });
}

/** Archives the paused ones among `ids`; others come back as skipped. */
export function useBulkArchiveCampaigns() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => bulkArchiveCampaigns(client, ids),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      void queryClient.invalidateQueries({ queryKey: ['companion'] });
    },
  });
}

/** Load one campaign on demand (e.g. to open a duplicate's twin). */
export function useFetchCampaign() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return (id: string) =>
    queryClient.fetchQuery({
      queryKey: ['campaigns', 'one', id],
      queryFn: () => getCampaign(client, id),
      staleTime: 5_000,
    });
}
