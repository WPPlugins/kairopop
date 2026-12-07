import { useState } from '@wordpress/element';
import { fillAmountPlaceholders, previewAmounts } from '@core/amounts';
import { duplicateConflict } from '@core/api/campaigns';
import { errorMessage } from '@core/api/error-message';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import {
	useDeleteCampaign,
	useFetchCampaign,
	useOfferDesigns,
	usePublishCampaign,
} from '@core/hooks/use-campaigns';
import {
	appearanceForDesign,
	campaignName,
	effectiveDisplay,
	isBarDisplay,
	previewSecondStep,
	safeDisplay,
	type DuplicateCampaignConflict,
} from '@core/types/campaign';
import type { CompanionOffer } from '@core/types/companion';
import { campaignStatusLabel } from '@ui/companion/labels';
import { CanvasPopup } from '@ui/content/canvas-popup';
import { CustomizeModal, offerFromCampaign } from '@ui/content/customize-modal';
import { DeviceToggle, type PreviewDevice } from '@ui/content/device-toggle';
import { DuplicateNotice } from '@ui/content/duplicate-notice';
import { NextActionLabel } from '@ui/content/next-action-label';
import { WorkspaceHead } from '@ui/content/workspace-head';
import { optionLabel } from '@ui/flow/option-label';
import { Button } from '@ui/kit';
import { t } from '@ui/i18n';

type Screen = 'popup' | 'step2' | 'success';

export function PreviewView( { offer }: { offer: CompanionOffer | null } ) {
	const {
		selectedCampaign,
		selectedSignal,
		completePublish,
		openCampaignDetail,
		goBack,
		pushAssistant,
	} = useCampaignFlow();
	const publish = usePublishCampaign();
	const removeDraft = useDeleteCampaign();
	const fetchCampaign = useFetchCampaign();
	const [ error, setError ] = useState< string | null >( null );
	const [ conflict, setConflict ] =
		useState< DuplicateCampaignConflict | null >( null );
	const [ customizeOpen, setCustomizeOpen ] = useState( false );
	const [ screen, setScreen ] = useState< Screen >( 'popup' );
	const [ device, setDevice ] = useState< PreviewDevice >( 'desktop' );
	const designs = useOfferDesigns(
		selectedCampaign?.offer_id || selectedCampaign?.config.offer_id,
		Boolean( selectedCampaign )
	);

	if ( ! selectedCampaign ) {
		return (
			<div className="popups-content__body">
				<p className="popups-content__selected-hint">
					{ t( 'flow.config.missingDraft' ) }
				</p>
			</div>
		);
	}

	const cfg = selectedCampaign.config;
	const previewOffer = offerFromCampaign( selectedCampaign, offer );
	const headline = cfg.headline || offer?.headline || selectedCampaign.title;
	const incentive = cfg.incentive || offer?.incentive || '';
	const cta = cfg.cta || offer?.cta || '';
	const trigger = cfg.trigger || offer?.trigger || '';
	const threshold = {
		amount: cfg.threshold_amount,
		currency: cfg.threshold_currency,
	};
	const currentDesign =
		( designs.data ?? [] ).find( ( item ) => item.id === cfg.design_id ) ??
		( designs.data ?? [] ).find( ( item ) => item.default ) ??
		null;
	const appearance = appearanceForDesign(
		cfg,
		cfg.format,
		currentDesign?.design
	);
	const mobile = device === 'mobile';
	const shownDisplay = effectiveDisplay(
		cfg.display,
		cfg.display_mobile,
		mobile
	);
	// The storefront shows a success view after an email signup, or after the
	// button reveals a coupon. Without either there is nothing to preview.
	const collectsEmail = Boolean(
		currentDesign?.design.slots?.some( ( slot ) => slot.role === 'email' )
	);
	let successKind: 'coupon' | 'lead' | null = null;
	if ( collectsEmail ) {
		successKind = 'lead';
	} else if ( selectedCampaign.discount_code ) {
		successKind = 'coupon';
	}
	const showSuccess = screen === 'success' && successKind !== null;
	const gameDesign = Boolean(
		currentDesign?.design.slots?.some( ( slot ) => slot.role === 'game' )
	);
	// Games and one-line bars keep the one-step flow on the storefront.
	const stepSpec =
		collectsEmail && ! gameDesign && ! isBarDisplay( shownDisplay )
			? previewSecondStep( cfg )
			: null;
	const showStep = screen === 'step2' && stepSpec !== null;

	async function handlePublish( allowDuplicate = false ) {
		if ( ! selectedCampaign ) {
			return;
		}
		setError( null );
		setConflict( null );
		try {
			const result = await publish.mutateAsync( {
				id: selectedCampaign.id,
				allowDuplicate,
			} );
			pushAssistant(
				t( 'wordpress.previewView.published', {
					value: result.campaign.title || headline,
				} )
			);
			completePublish( result.campaign, result.embed );
		} catch ( err ) {
			const twin = duplicateConflict( err );
			if ( twin ) {
				setConflict( twin );
			} else {
				setError( errorMessage( err ) );
			}
		}
	}

	/** Bring the paused twin back instead and drop this identical draft. */
	async function handleReactivateTwin() {
		if ( ! selectedCampaign || ! conflict ) {
			return;
		}
		setError( null );
		try {
			const result = await publish.mutateAsync( {
				id: conflict.campaign_id,
				allowDuplicate: true,
			} );
			setConflict( null );
			await removeDraft
				.mutateAsync( selectedCampaign.id )
				.catch( () => undefined );
			pushAssistant(
				t( 'flow.detail.resumedAssistant', {
					title: campaignName( result.campaign ),
				} )
			);
			completePublish( result.campaign, result.embed );
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	async function handleOpenTwin() {
		if ( ! conflict ) {
			return;
		}
		try {
			openCampaignDetail( await fetchCampaign( conflict.campaign_id ) );
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	const screenTab = ( id: Screen, label: string, selected: boolean ) => (
		<button
			type="button"
			role="tab"
			aria-selected={ selected }
			className={ selected ? 'is-active' : undefined }
			onClick={ () => setScreen( id ) }
		>
			{ label }
		</button>
	);

	return (
		<div className="popups-content__body">
			<WorkspaceHead
				kicker={ t( 'flow.preview.kicker' ) }
				title={ fillAmountPlaceholders(
					headline,
					previewAmounts( threshold )
				) }
				description={
					offer?.description || t( 'flow.preview.description' )
				}
				onBack={ goBack }
			/>

			<div className="popups-content__preview-layout">
				<div className="popups-content__preview-stage">
					<div className="popups-content__preview-stage-tools">
						<DeviceToggle value={ device } onChange={ setDevice } />
						{ successKind ? (
							<div
								className="popups-content__segmented"
								role="tablist"
								aria-label={ t( 'flow.preview.screenLabel' ) }
							>
								{ screenTab(
									'popup',
									t( 'flow.preview.screenPopup' ),
									! showSuccess && ! showStep
								) }
								{ stepSpec
									? screenTab(
											'step2',
											t( 'flow.preview.screenStep2' ),
											showStep
										)
									: null }
								{ screenTab(
									'success',
									t( 'flow.preview.screenSuccess' ),
									showSuccess
								) }
							</div>
						) : null }
					</div>
					{ /* The phone is drawn at its real size and scaled down as a whole, so it
					    sits at the same zoom as the desktop page instead of twice its size. */ }
					<div
						className={
							mobile ? 'popups-content__phone-stage' : undefined
						}
					>
						<div
							className={ `popups-content__storefront-mock${
								mobile
									? ' popups-content__storefront-mock--mobile'
									: ''
							}` }
							aria-label={ t( 'flow.preview.kicker' ) }
						>
							<div
								className="popups-content__storefront-chrome"
								aria-hidden
							>
								<span />
								<span />
								<span />
							</div>
							<div
								className="popups-content__fake-nav"
								aria-hidden
							/>
							<div
								className="popups-content__fake-hero"
								aria-hidden
							/>
							<div
								className="popups-content__fake-rows"
								aria-hidden
							>
								<i />
								<i />
								<i />
							</div>
							<div
								className="popups-content__storefront-design"
								data-position={ appearance.position }
								data-display={ shownDisplay }
							>
								<CanvasPopup
									offer={ previewOffer }
									headline={ headline }
									incentive={ incentive }
									cta={ cta }
									appearance={ appearance }
									design={ currentDesign?.design }
									threshold={ threshold }
									success={ showSuccess ? successKind : null }
									secondStep={ showStep ? stepSpec : null }
									discountCode={
										selectedCampaign.discount_code
									}
									discountLabel={
										selectedCampaign.discount_label
									}
									gameSegments={ cfg.game_segments }
									gameSeed={ selectedCampaign.id }
									display={ shownDisplay }
									mobile={ mobile }
									privacyUrl={ cfg.privacy_url }
								/>
							</div>
						</div>
					</div>
				</div>

				<div className="popups-content__preview-summary">
					<h3>{ t( 'flow.preview.summaryHeading' ) }</h3>
					<div className="popups-content__summary-grid">
						<div>
							<strong>
								{ t( 'flow.preview.summary.format' ) }
							</strong>
							<span>
								{ cfg.format === 'gamified'
									? t( 'flow.solutions.gamified' )
									: t( 'flow.solutions.standard' ) }
							</span>
						</div>
						<div>
							<strong>
								{ t( 'flow.preview.summary.display' ) }
							</strong>
							<span>
								{ optionLabel(
									`flow.config.displays.${ safeDisplay(
										cfg.display
									) }`
								) }
							</span>
						</div>
						<div>
							<strong>
								{ t( 'flow.preview.summary.incentive' ) }
							</strong>
							<span>{ incentive }</span>
						</div>
						<div>
							<strong>{ t( 'flow.preview.summary.cta' ) }</strong>
							<span>{ cta }</span>
						</div>
						<div>
							<strong>
								{ t( 'flow.preview.triggerLabel' ) }
							</strong>
							<span>
								{ optionLabel(
									`flow.config.triggers.${ trigger }`
								) }
							</span>
						</div>
						<div>
							<strong>
								{ t( 'flow.preview.summary.need' ) }
							</strong>
							<span>
								{ selectedSignal?.need ||
									selectedCampaign.need ||
									'—' }
							</span>
						</div>
						<div>
							<strong>
								{ t( 'wordpress.campaignDetailView.coupon' ) }
							</strong>
							<span>
								{ selectedCampaign.discount_code ||
									t(
										'wordpress.campaignDetailView.noCoupon'
									) }
							</span>
						</div>
						<div>
							<strong>
								{ t( 'flow.preview.summary.status' ) }
							</strong>
							<span>
								{ campaignStatusLabel(
									selectedCampaign.status
								) }
							</span>
						</div>
					</div>
				</div>
			</div>

			{ cfg.experiment_control_id ? (
				<p className="popups-content__field-note" role="note">
					{ t( 'flow.experiment.publishNote' ) }
				</p>
			) : null }
			{ error ? (
				<p className="popups-content__form-error" role="alert">
					{ error }
				</p>
			) : null }
			{ conflict ? (
				<DuplicateNotice
					conflict={ conflict }
					busy={ publish.isPending }
					onReactivate={ () => void handleReactivateTwin() }
					onOpen={ () => void handleOpenTwin() }
					onPublishAnyway={ () => void handlePublish( true ) }
					onDismiss={ () => setConflict( null ) }
				/>
			) : null }

			<div className="popups-content__tab-actions">
				<Button onClick={ () => setCustomizeOpen( true ) }>
					{ t( 'flow.preview.customize' ) }
				</Button>
				<button
					type="button"
					className="popups-content__btn popups-content__btn--primary"
					disabled={ publish.isPending }
					onClick={ () => void handlePublish() }
				>
					<NextActionLabel>
						{ t( 'flow.preview.publish' ) }
					</NextActionLabel>
				</button>
			</div>

			{ customizeOpen ? (
				<CustomizeModal
					offer={ offer }
					campaign={ selectedCampaign }
					onClose={ () => setCustomizeOpen( false ) }
				/>
			) : null }
		</div>
	);
}
