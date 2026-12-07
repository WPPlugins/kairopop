import { useEffect, useRef } from '@wordpress/element';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import { useCompanionFeed } from '@core/hooks/use-companion';
import { useCurrentStore } from '@core/hooks/use-current-store';
import type { Campaign } from '@core/types/campaign';
import type { CompanionOffer, CompanionSignal } from '@core/types/companion';
import { HomeView } from '@ui/content/home-view';
import { AccountView } from '@ui/content/views/account-view';
import { CampaignDetailView } from '@ui/content/views/campaign-detail-view';
import { ConfigView } from '@ui/content/views/config-view';
import { GoalsView } from '@ui/content/views/goals-view';
import { PreviewView } from '@ui/content/views/preview-view';
import { ResultView } from '@ui/content/views/result-view';
import { SignalEvidenceView } from '@ui/content/views/signal-evidence-view';
import { SolutionsView } from '@ui/content/views/solutions-view';
import { WorkflowSteps } from '@ui/content/workflow-steps';

function offersForSignal(
	signal: CompanionSignal | null,
	catalog: CompanionOffer[],
	goalOffers: CompanionOffer[] | null
): CompanionOffer[] {
	if ( goalOffers && goalOffers.length > 0 ) {
		return goalOffers;
	}
	if ( ! signal ) {
		return [];
	}
	const byId = new Map( catalog.map( ( o ) => [ o.id, o ] ) );
	return ( signal.offer_ids || [] )
		.map( ( id ) => byId.get( id ) )
		.filter( Boolean ) as CompanionOffer[];
}

function signalIdOf(
	selected: CompanionSignal | null,
	campaign: Campaign | null
): string | null {
	return (
		selected?.id ||
		campaign?.signal_id ||
		campaign?.config.signal_id ||
		null
	);
}

/** The offer step keeps the list the merchant already saw, not a refreshed feed twin. */
function signalForOffers(
	selected: CompanionSignal | null,
	feed: CompanionSignal[],
	campaign: Campaign | null
): CompanionSignal | null {
	if ( selected?.offer_ids?.length ) {
		return selected;
	}
	const signalId = signalIdOf( selected, campaign );
	const fromFeed = signalId
		? feed.find( ( item ) => item.id === signalId )
		: undefined;
	if ( fromFeed?.offer_ids?.length ) {
		if ( ! selected ) {
			return fromFeed;
		}
		return {
			...fromFeed,
			title: selected.title || fromFeed.title,
			need: selected.need || fromFeed.need,
		};
	}
	if ( selected ) {
		return selected;
	}
	if ( ! campaign ) {
		return null;
	}
	const offerId = campaign.offer_id || campaign.config.offer_id;
	return {
		id: signalId || campaign.id,
		type: 'conversion',
		priority: 0,
		confidence: 0,
		impact: 'medium',
		urgency: 'medium',
		title: campaign.title,
		need: campaign.need || campaign.config.need || campaign.title,
		reason: '',
		chips: [],
		offer_ids: offerId ? [ offerId ] : [],
	};
}

/** Evidence uses the feed copy (it holds the metrics) even when the offer step used the draft. */
function signalForEvidence(
	selected: CompanionSignal | null,
	feed: CompanionSignal[],
	campaign: Campaign | null
): CompanionSignal | null {
	const base = signalForOffers( selected, feed, campaign );
	if ( ! base ) {
		return null;
	}
	const fromFeed =
		feed.find( ( item ) => item.id === base.id ) ||
		feed.find( ( item ) => item.id === signalIdOf( selected, campaign ) );
	if ( ! fromFeed ) {
		return base;
	}
	return {
		...base,
		...fromFeed,
		title: base.title || fromFeed.title,
		need: base.need || fromFeed.need,
		reason: base.reason || fromFeed.reason,
		hint: base.hint ?? fromFeed.hint,
		evidence: base.evidence ?? fromFeed.evidence,
		offer_ids: base.offer_ids?.length ? base.offer_ids : fromFeed.offer_ids,
		campaign_id: base.campaign_id ?? fromFeed.campaign_id,
	};
}

/** The right panel: home (campaigns), the campaign flow steps, a campaign, or settings. */
export function ContentPanel() {
	const { data: store } = useCurrentStore();
	const companion = useCompanionFeed( Boolean( store ) );
	const {
		contentMode,
		selectedSignal,
		selectedOfferId,
		selectedCampaign,
		goalOffers,
		manualGoalFlow,
		startCreateCampaign,
	} = useCampaignFlow();
	const scrollRef = useRef< HTMLDivElement >( null );

	useEffect( () => {
		scrollRef.current?.scrollTo( { top: 0 } );
	}, [ contentMode ] );

	const catalog = companion.data?.offers ?? [];
	const feedSignals = companion.data?.signals ?? [];
	const offerSignal = signalForOffers(
		selectedSignal,
		feedSignals,
		selectedCampaign
	);
	const evidenceSignal = signalForEvidence(
		selectedSignal,
		feedSignals,
		selectedCampaign
	);
	const offers = offersForSignal( offerSignal, catalog, goalOffers );
	const selectedOffer =
		catalog.find( ( o ) => o.id === selectedOfferId ) ||
		offers.find( ( o ) => o.id === selectedOfferId ) ||
		null;
	const showWorkflow =
		contentMode !== 'home' &&
		contentMode !== 'account' &&
		contentMode !== 'campaign-detail';

	return (
		<div className="popups-content__scroll" ref={ scrollRef }>
			{ showWorkflow && (
				<WorkflowSteps
					mode={ contentMode }
					manualGoalFlow={ manualGoalFlow }
				/>
			) }
			<div className="popups-content__workspace">
				{ contentMode === 'overview' && <GoalsView /> }
				{ contentMode === 'signal' && evidenceSignal && (
					<SignalEvidenceView signal={ evidenceSignal } />
				) }
				{ contentMode === 'solutions' && offerSignal && (
					<SolutionsView signal={ offerSignal } offers={ offers } />
				) }
				{ contentMode === 'config' && (
					<ConfigView offer={ selectedOffer } />
				) }
				{ contentMode === 'preview' && (
					<PreviewView offer={ selectedOffer } />
				) }
				{ contentMode === 'result' && <ResultView /> }
				{ contentMode === 'campaign-detail' && selectedCampaign && (
					<CampaignDetailView />
				) }
				{ contentMode === 'account' && <AccountView /> }
				{ contentMode === 'home' && (
					<HomeView onCreate={ startCreateCampaign } />
				) }
			</div>
		</div>
	);
}
