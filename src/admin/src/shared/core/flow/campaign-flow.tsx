import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import i18n from '@core/i18n';
import { campaignName, type Campaign, type EmbedStatus } from '@core/types/campaign';
import type {
  CompanionOffer,
  CompanionSignal,
  ContentMode,
} from '@core/types/companion';

export interface CompanionMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
}

export type AccountSection = 'settings' | 'plan' | 'billing' | 'activity';

interface CampaignFlowState {
  contentMode: ContentMode;
  accountSection: AccountSection;
  selectedSignal: CompanionSignal | null;
  selectedOfferId: string | null;
  selectedCampaign: Campaign | null;
  /** Live campaign the next draft will challenge in an A/B test. */
  experimentControlId: string | null;
  lastEmbed: EmbedStatus | null;
  manualGoalFlow: boolean;
  goalOffers: CompanionOffer[] | null;
  goalDescription: string | null;
  acceptedSignalIds: Set<string>;
  messages: CompanionMessage[];
  startCreateCampaign: () => void;
  selectSignal: (signal: CompanionSignal) => void;
  approveSignal: () => void;
  quickApproveSignal: (signal: CompanionSignal) => void;
  /** Pick a redesign offer that will run against the signal's campaign as an A/B test. */
  startExperiment: (signal: CompanionSignal) => void;
  selectGoalSignal: (
    signal: CompanionSignal,
    offers?: CompanionOffer[],
    description?: string,
  ) => void;
  selectOffer: (offer: CompanionOffer) => void;
  openDraft: (campaign: Campaign, offerId?: string) => void;
  /** Reopen a saved draft from the campaign list; back from its plan returns home. */
  reopenDraft: (campaign: Campaign) => void;
  openCampaignDetail: (campaign: Campaign) => void;
  setSelectedCampaign: (campaign: Campaign | null) => void;
  goToPreview: () => void;
  goToConfig: () => void;
  completePublish: (campaign: Campaign, embed: EmbedStatus) => void;
  pushAssistant: (text: string) => void;
  pushUser: (text: string) => void;
  openAccount: (section?: AccountSection) => void;
  goHome: () => void;
  goBack: () => void;
}

const CampaignFlowContext = createContext<CampaignFlowState | null>(null);

function msgId() {
  return `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function CampaignFlowProvider({
  children,
  initialIntro,
}: {
  children: ReactNode;
  initialIntro?: string | null;
}) {
  const [contentMode, setContentMode] = useState<ContentMode>('home');
  const [accountSection, setAccountSection] = useState<AccountSection>('settings');
  const [selectedSignal, setSelectedSignal] = useState<CompanionSignal | null>(null);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  // Only valid while that signal stays selected; picking anything else drops it.
  const [experiment, setExperiment] = useState<{ signalId: string; campaignId: string } | null>(
    null,
  );
  const experimentControlId =
    experiment && selectedSignal?.id === experiment.signalId ? experiment.campaignId : null;
  const [lastEmbed, setLastEmbed] = useState<EmbedStatus | null>(null);
  const [manualGoalFlow, setManualGoalFlow] = useState(false);
  const [goalOffers, setGoalOffers] = useState<CompanionOffer[] | null>(null);
  const [goalDescription, setGoalDescription] = useState<string | null>(null);
  const [acceptedSignalIds, setAcceptedSignalIds] = useState<Set<string>>(() => new Set());
  const [messages, setMessages] = useState<CompanionMessage[]>([]);
  const [seededIntro, setSeededIntro] = useState(false);
  // A draft reopened from the list skipped the signal and offer steps, so back
  // from its plan must not walk into them.
  const [draftFromList, setDraftFromList] = useState(false);

  useEffect(() => {
    if (!initialIntro || seededIntro) return;
    setSeededIntro(true);
    setMessages((prev) =>
      prev.length === 0 ? [{ id: msgId(), role: 'assistant', text: initialIntro }] : prev,
    );
  }, [initialIntro, seededIntro]);

  const pushAssistant = useCallback((text: string) => {
    setMessages((prev) => [...prev, { id: msgId(), role: 'assistant', text }]);
  }, []);

  const pushUser = useCallback((text: string) => {
    setMessages((prev) => [...prev, { id: msgId(), role: 'user', text }]);
  }, []);

  const startCreateCampaign = useCallback(() => {
    setDraftFromList(false);
    setContentMode('overview');
    setSelectedSignal(null);
    setSelectedOfferId(null);
    setSelectedCampaign(null);
    setLastEmbed(null);
    setManualGoalFlow(false);
    setGoalOffers(null);
    setGoalDescription(null);
    pushAssistant(
      'Opened the new campaign flow. Pick a signal on the left, or choose a goal on the right.',
    );
  }, [pushAssistant]);

  const selectSignal = useCallback(
    (signal: CompanionSignal) => {
      setDraftFromList(false);
      setManualGoalFlow(false);
      setSelectedSignal(signal);
      setSelectedOfferId(null);
      setSelectedCampaign(null);
      setGoalOffers(null);
      setGoalDescription(null);
      setContentMode('signal');
      if (signal.type === 'campaign_status') {
        pushAssistant(`Selected “${signal.title}”. Campaign status is open on the right.`);
      } else {
        pushAssistant(
          `Selected “${signal.title}”. Evidence is open on the right — approve to see matching offers.`,
        );
      }
    },
    [pushAssistant],
  );

  const approveSignal = useCallback(() => {
    setSelectedSignal((current) => {
      if (!current) return current;
      setContentMode('solutions');
      setAcceptedSignalIds((prev) => new Set(prev).add(current.id));
      const count = current.offer_ids?.length ?? 0;
      pushAssistant(`${current.need}: ${count} offer plans ready. Pick one to continue.`);
      return current;
    });
  }, [pushAssistant]);

  const quickApproveSignal = useCallback(
    (signal: CompanionSignal) => {
      if (signal.type === 'campaign_status' && !(signal.offer_ids?.length > 0)) {
        selectSignal(signal);
        return;
      }
      setDraftFromList(false);
      setManualGoalFlow(false);
      setSelectedSignal(signal);
      setSelectedOfferId(null);
      setSelectedCampaign(null);
      setGoalOffers(null);
      setGoalDescription(null);
      setContentMode('solutions');
      setAcceptedSignalIds((prev) => new Set(prev).add(signal.id));
      const count = signal.offer_ids?.length ?? 0;
      pushAssistant(
        signal.type === 'campaign_status'
          ? `“${signal.title}” looks weak — ${count} redesign offers ready.`
          : `Selected “${signal.title}”. ${signal.need}: ${count} offer plans ready. Pick one to continue.`,
      );
    },
    [pushAssistant, selectSignal],
  );

  const startExperiment = useCallback(
    (signal: CompanionSignal) => {
      if (!signal.campaign_id) return;
      quickApproveSignal(signal);
      setExperiment({ signalId: signal.id, campaignId: signal.campaign_id });
      pushAssistant(i18n.t('flow.experiment.started', { title: signal.title }));
    },
    [pushAssistant, quickApproveSignal],
  );

  const selectGoalSignal = useCallback(
    (signal: CompanionSignal, offers?: CompanionOffer[], description?: string) => {
      setDraftFromList(false);
      setManualGoalFlow(true);
      setSelectedSignal(signal);
      setSelectedOfferId(null);
      setSelectedCampaign(null);
      setGoalOffers(offers ?? null);
      setGoalDescription(description || null);
      setContentMode('solutions');
      const count = offers?.length ?? signal.offer_ids?.length ?? 0;
      pushAssistant(`Goal mapped to “${signal.need}”. ${count} offers ready — pick one.`);
    },
    [pushAssistant],
  );

  /** Paths merge here: both signal accept and manual goal land on the same design rail. */
  const selectOffer = useCallback(
    (offer: CompanionOffer) => {
      setSelectedOfferId(offer.id);
      setSelectedSignal((current) => {
        if (current) {
          setAcceptedSignalIds((prev) => new Set(prev).add(current.id));
        }
        return current;
      });
      pushAssistant(
        `Selected “${offer.title}”. Prefilling the plan — review copy, trigger, and an existing discount code.`,
      );
    },
    [pushAssistant],
  );

  const openDraft = useCallback(
    (campaign: Campaign, offerId?: string) => {
      setDraftFromList(false);
      setSelectedCampaign(campaign);
      setSelectedOfferId(offerId ?? campaign.offer_id);
      // Keep manualGoalFlow: back from the offer step must return to the goal
      // step, not to evidence. Entry points (goHome, selectSignal) already reset it.
      setLastEmbed(null);
      setContentMode('config');
      pushAssistant(
        `Draft “${campaignName(campaign)}” is ready to review.`,
      );
    },
    [pushAssistant],
  );

  const reopenDraft = useCallback(
    (campaign: Campaign) => {
      setDraftFromList(true);
      setSelectedSignal(null);
      setManualGoalFlow(false);
      setGoalOffers(null);
      setGoalDescription(null);
      setSelectedCampaign(campaign);
      setSelectedOfferId(campaign.offer_id);
      setLastEmbed(null);
      setContentMode('config');
      pushAssistant(
        `Draft “${campaignName(campaign)}” is ready to review.`,
      );
    },
    [pushAssistant],
  );

  const openCampaignDetail = useCallback(
    (campaign: Campaign) => {
      setSelectedCampaign(campaign);
      setSelectedOfferId(campaign.offer_id);
      setManualGoalFlow(false);
      setContentMode('campaign-detail');
      pushAssistant(
        `Opened “${campaignName(campaign)}” — leads and live status are on the right.`,
      );
    },
    [pushAssistant],
  );

  const goToPreview = useCallback(() => {
    setContentMode('preview');
  }, []);

  const goToConfig = useCallback(() => {
    setContentMode('config');
  }, []);

  const completePublish = useCallback(
    (campaign: Campaign, embed: EmbedStatus) => {
      setSelectedCampaign(campaign);
      setLastEmbed(embed);
      setContentMode('result');
      setSelectedSignal(null);
      setGoalOffers(null);
      setGoalDescription(null);
      setManualGoalFlow(false);
    },
    [],
  );

  const openAccount = useCallback((section: AccountSection = 'settings') => {
    setAccountSection(section);
    setContentMode('account');
  }, []);

  const goHome = useCallback(() => {
    setDraftFromList(false);
    setContentMode('home');
    setSelectedSignal(null);
    setSelectedOfferId(null);
    setSelectedCampaign(null);
    setLastEmbed(null);
    setManualGoalFlow(false);
    setGoalOffers(null);
    setGoalDescription(null);
  }, []);

  const goBack = useCallback(() => {
    if (contentMode === 'account' || contentMode === 'campaign-detail') {
      goHome();
      return;
    }
    if (contentMode === 'result') {
      goHome();
      return;
    }
    if (contentMode === 'preview') {
      setContentMode('config');
      return;
    }
    if (contentMode === 'config') {
      if (draftFromList) {
        goHome();
        return;
      }
      // Keep the draft and the signal that produced this plan. Clearing either
      // one leaves the offer step with nothing to list.
      setContentMode('solutions');
      return;
    }
    if (contentMode === 'solutions') {
      if (manualGoalFlow) {
        setManualGoalFlow(false);
        setSelectedSignal(null);
        setSelectedOfferId(null);
        setSelectedCampaign(null);
        setGoalOffers(null);
        setGoalDescription(null);
        setContentMode('overview');
        return;
      }
      // Evidence reads the signal off the draft when the offer list was rebuilt
      // from the campaign. Clearing the draft here leaves the evidence step blank.
      if (!selectedSignal && selectedCampaign) {
        const signalId =
          selectedCampaign.signal_id || selectedCampaign.config.signal_id || selectedCampaign.id;
        const offerId = selectedCampaign.offer_id || selectedCampaign.config.offer_id;
        setSelectedSignal({
          id: signalId,
          type: 'conversion',
          priority: 0,
          confidence: 0,
          impact: 'medium',
          urgency: 'medium',
          title: selectedCampaign.title,
          need: selectedCampaign.need || selectedCampaign.config.need || selectedCampaign.title,
          reason: '',
          chips: [],
          offer_ids: offerId ? [offerId] : [],
        });
      }
      setSelectedOfferId(null);
      setContentMode('signal');
      return;
    }
    if (contentMode === 'signal') {
      setSelectedSignal(null);
      setContentMode('home');
      return;
    }
    if (contentMode === 'overview') {
      goHome();
    }
  }, [contentMode, draftFromList, goHome, manualGoalFlow, selectedCampaign, selectedSignal]);

  const value = useMemo(
    () => ({
      contentMode,
      accountSection,
      selectedSignal,
      selectedOfferId,
      selectedCampaign,
      experimentControlId,
      lastEmbed,
      manualGoalFlow,
      goalOffers,
      goalDescription,
      acceptedSignalIds,
      messages,
      startCreateCampaign,
      selectSignal,
      approveSignal,
      quickApproveSignal,
      startExperiment,
      selectGoalSignal,
      selectOffer,
      openDraft,
      reopenDraft,
      openCampaignDetail,
      setSelectedCampaign,
      goToPreview,
      goToConfig,
      completePublish,
      pushAssistant,
      pushUser,
      openAccount,
      goHome,
      goBack,
    }),
    [
      contentMode,
      accountSection,
      selectedSignal,
      selectedOfferId,
      selectedCampaign,
      experimentControlId,
      lastEmbed,
      manualGoalFlow,
      goalOffers,
      goalDescription,
      acceptedSignalIds,
      messages,
      startCreateCampaign,
      selectSignal,
      approveSignal,
      quickApproveSignal,
      startExperiment,
      selectGoalSignal,
      selectOffer,
      openDraft,
      reopenDraft,
      openCampaignDetail,
      goToPreview,
      goToConfig,
      completePublish,
      pushAssistant,
      pushUser,
      openAccount,
      goHome,
      goBack,
    ],
  );

  return (
    <CampaignFlowContext.Provider value={value}>{children}</CampaignFlowContext.Provider>
  );
}

export function useCampaignFlow() {
  const ctx = useContext(CampaignFlowContext);
  if (!ctx) {
    throw new Error('useCampaignFlow must be used within CampaignFlowProvider');
  }
  return ctx;
}
