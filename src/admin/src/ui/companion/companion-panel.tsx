import { useState } from '@wordpress/element';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import { useBillingAccount } from '@core/hooks/use-billing';
import { useCampaigns } from '@core/hooks/use-campaigns';
import { useCompanionFeed } from '@core/hooks/use-companion';
import { useCurrentStore } from '@core/hooks/use-current-store';
import type { CompanionSignal } from '@core/types/companion';
import { CompanionChatPanel } from '@ui/companion/companion-chat-panel';
import {
	CompanionHeader,
	type CompanionMode,
} from '@ui/companion/companion-header';
import { SignalList } from '@ui/companion/signal-list';
import { t } from '@ui/i18n';

interface ChatSeed {
	key: number;
	prompt: string | null;
}

export function CompanionPanel() {
	const [ mode, setMode ] = useState< CompanionMode >( 'feed' );
	const [ chatSeed, setChatSeed ] = useState< ChatSeed >( {
		key: 0,
		prompt: null,
	} );
	const { data: store } = useCurrentStore();
	const companion = useCompanionFeed( Boolean( store ) );
	const campaigns = useCampaigns( Boolean( store ) );
	const {
		selectedSignal,
		acceptedSignalIds,
		selectSignal,
		quickApproveSignal,
		startExperiment,
		openCampaignDetail,
	} = useCampaignFlow();
	const billing = useBillingAccount( Boolean( store ) );
	const abTests = billing.data?.features.includes( 'ab_tests' ) ?? false;

	const signals = companion.data?.signals ?? [];
	const offers = companion.data?.offers ?? [];
	const goals = companion.data?.goals ?? [];
	const quickPrompts = [
		t( 'companion.feed.quickPriority' ),
		t( 'companion.feed.quickCart' ),
		t( 'companion.feed.quickGoal' ),
	];

	const openChat = ( prompt: string | null = null ) => {
		setChatSeed( ( current ) => ( { key: current.key + 1, prompt } ) );
		setMode( 'chat' );
	};

	const handleOpenCampaign = ( signal: CompanionSignal ) => {
		const campaign = ( campaigns.data ?? [] ).find(
			( item ) => item.id === signal.campaign_id
		);
		if ( campaign ) {
			openCampaignDetail( campaign );
			return;
		}
		selectSignal( signal );
	};

	let feed = null;
	if ( companion.isError ) {
		feed = (
			<p className="popups-companion__empty">
				{ t( 'wordpress.companionPanel.companionCouldNotLoadCheck' ) }
			</p>
		);
	} else if ( ! companion.isLoading ) {
		feed = (
			<SignalList
				signals={ signals }
				selectedSignalId={ selectedSignal?.id }
				acceptedSignalIds={ acceptedSignalIds }
				onReview={ selectSignal }
				onQuickApprove={ quickApproveSignal }
				onOpenCampaign={ handleOpenCampaign }
				onStartExperiment={ abTests ? startExperiment : undefined }
			/>
		);
	}

	return (
		<>
			<CompanionHeader
				scanning={ companion.isLoading }
				lastScannedAt={ companion.data?.last_scanned_at }
				introMessage={ companion.data?.intro_message }
				mode={ mode }
				onToggleMode={ () =>
					setMode( mode === 'chat' ? 'feed' : 'chat' )
				}
			/>
			<div className="popups-companion__shell">
				{ mode === 'chat' ? (
					<CompanionChatPanel
						key={ chatSeed.key }
						signals={ signals }
						offers={ offers }
						goals={ goals }
						initialPrompt={ chatSeed.prompt }
						onOpenCampaign={ handleOpenCampaign }
					/>
				) : (
					<>
						<div className="popups-companion__scroll">
							<div className="popups-companion__stack">
								{ feed }
							</div>
						</div>
						<div className="companion-footer">
							<div className="prompt-chips">
								{ quickPrompts.map( ( prompt ) => (
									<button
										key={ prompt }
										type="button"
										className="prompt-chip prompt-chip-action"
										onClick={ () => openChat( prompt ) }
									>
										{ prompt }
									</button>
								) ) }
							</div>
							<p className="companion-footer-hint">
								{ t( 'companion.feed.chatHint' ) }
							</p>
						</div>
					</>
				) }
			</div>
		</>
	);
}
