import { useState } from '@wordpress/element';
import { fillAmountPlaceholders, previewAmounts } from '@core/amounts';
import { errorMessage } from '@core/api/error-message';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import { useCreateCampaign } from '@core/hooks/use-campaigns';
import type { CompanionOffer, CompanionSignal } from '@core/types/companion';
import { WorkspaceHead } from '@ui/content/workspace-head';
import { t } from '@ui/i18n';

const OFFER_VISUAL_KIND: Record< string, string > = {
	'off-exit-help': 'help',
	'off-cart-gift': 'gift',
	'off-aov-gift': 'gift',
	'off-aov-progress': 'gift',
	'off-margin-gift': 'gift',
	'off-merch-new': 'merch',
	'off-merch-back': 'merch',
	'off-cvr-bestsellers': 'merch',
	'off-cvr-social': 'social',
	'off-cart-time': 'threshold',
	'off-cvr-shipping': 'threshold',
	'off-aov-shipping': 'threshold',
	'off-aov-bundle': 'threshold',
	'off-margin-set': 'threshold',
	'off-margin-ship': 'threshold',
	'off-cart-scarcity': 'scarcity',
	'off-urgency-stock': 'scarcity',
	'off-stock-few': 'scarcity',
	'off-cvr-timed': 'timed',
	'off-cart-countdown': 'timed',
	'off-urgency-flash': 'timed',
	'off-urgency-hold': 'timed',
};

function offerVisualKind( offer: CompanionOffer ): string {
	return OFFER_VISUAL_KIND[ offer.id ] ?? 'classic';
}

export function SolutionsView( {
	signal,
	offers,
}: {
	signal: CompanionSignal;
	offers: CompanionOffer[];
} ) {
	const {
		selectedOfferId,
		goalDescription,
		experimentControlId,
		selectOffer,
		openDraft,
		goBack,
		pushAssistant,
	} = useCampaignFlow();
	const createCampaign = useCreateCampaign();
	const [ error, setError ] = useState< string | null >( null );

	async function handleSelect( offer: CompanionOffer ) {
		if ( createCampaign.isPending ) {
			return;
		}
		setError( null );
		selectOffer( offer );
		try {
			const campaign = await createCampaign.mutateAsync( {
				offer_id: offer.id,
				signal_id: signal.id,
				need: signal.need,
				...( experimentControlId
					? { experiment_control_id: experimentControlId }
					: {} ),
			} );
			openDraft( campaign, offer.id );
		} catch ( err ) {
			const message = errorMessage(
				err,
				'errors.campaign.create_failed'
			);
			setError( message );
			pushAssistant( message );
		}
	}

	return (
		<div className="popups-content__body">
			<WorkspaceHead
				kicker={ t( 'flow.solutions.kicker' ) }
				title={ signal.need }
				description={
					goalDescription ??
					t( 'flow.solutions.description', { need: signal.need } )
				}
				onBack={ goBack }
			/>
			{ error ? (
				<p className="popups-content__form-error" role="alert">
					{ error }
				</p>
			) : null }
			<div className="popups-content__offer-list">
				{ offers.map( ( offer ) => {
					const kind = offerVisualKind( offer );
					const selected = offer.id === selectedOfferId;
					return (
						<button
							key={ offer.id }
							type="button"
							className={ `popups-content__offer-card${
								selected ? ' is-selected' : ''
							}` }
							disabled={ createCampaign.isPending }
							onClick={ () => void handleSelect( offer ) }
						>
							<div
								className="popups-content__offer-visual"
								aria-hidden
							>
								<div
									className={ `popups-content__offer-thumb popups-content__offer-thumb--${ kind }` }
								/>
								<span className="popups-content__offer-visual-label">
									{ kind }
								</span>
							</div>
							<div className="popups-content__offer-body">
								<h3>{ offer.title }</h3>
								<p className="popups-content__offer-headline">
									{ fillAmountPlaceholders(
										offer.headline,
										previewAmounts()
									) }
								</p>
								<p>{ offer.description }</p>
								<div className="popups-content__offer-meta">
									<span
										className={ `popups-content__badge popups-content__badge--${
											offer.format === 'gamified'
												? 'gamified'
												: 'standard'
										}` }
									>
										{ offer.format === 'gamified'
											? t( 'flow.solutions.gamified' )
											: t( 'flow.solutions.standard' ) }
									</span>
									<span className="popups-content__pill">
										{ offer.incentive }
									</span>
									{ ( offer.tags ?? [] )
										.filter(
											( tag ) =>
												! [
													'standard',
													'gamified',
												].includes( tag.toLowerCase() )
										)
										.map( ( tag ) => (
											<span
												key={ tag }
												className="popups-content__pill"
											>
												{ tag }
											</span>
										) ) }
								</div>
							</div>
							<span
								className="popups-content__offer-chevron"
								aria-hidden
							>
								›
							</span>
						</button>
					);
				} ) }
			</div>
			{ createCampaign.isPending ? (
				<p className="popups-content__selected-hint">
					{ t( 'flow.solutions.creatingDraft' ) }
				</p>
			) : null }
		</div>
	);
}
