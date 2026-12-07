import { useEffect, useMemo, useState } from '@wordpress/element';
import type { FormEvent } from 'react';
import {
	fillAmountPlaceholders,
	hasAmountPlaceholder,
	previewAmounts,
} from '@core/amounts';
import { errorMessage } from '@core/api/error-message';
import { fillIncentive } from '@core/rewards';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import { useBillingAccount } from '@core/hooks/use-billing';
import { useCompanionFeed } from '@core/hooks/use-companion';
import {
	useDiscounts,
	useOfferDesigns,
	useUpdateCampaign,
} from '@core/hooks/use-campaigns';
import {
	AUDIENCE_OPTIONS,
	GIFT_THRESHOLD_OFFERS,
	HOLDOUT_OPTIONS,
	SCHEDULE_OPTIONS,
	SET_OFFERS,
	THRESHOLD_TRIGGERS,
	TRIGGER_OPTIONS,
	campaignName,
	normalizeCtaUrl,
	normalizePrivacyUrl,
	secondStepFromConfig,
	secondStepOverrides,
	targetingFromConfig,
	type CampaignConfigOverrides,
	type PopupDesign,
} from '@core/types/campaign';
import type { CompanionOffer } from '@core/types/companion';
import { CollapsibleSection } from '@ui/content/collapsible-section';
import { ContentModal } from '@ui/content/content-modal';
import {
	CreateCouponModal,
	couponCreatedMessage,
} from '@ui/content/create-coupon-modal';
import { FieldHead, FieldInfo } from '@ui/content/field-info';
import { NextActionLabel } from '@ui/content/next-action-label';
import { OptionRadios } from '@ui/content/option-radios';
import { PathPicker } from '@ui/content/path-picker';
import { SecondStepFields } from '@ui/content/second-step-fields';
import {
	DateWindowFields,
	TargetingFields,
} from '@ui/content/targeting-fields';
import {
	hasTargetingFilters,
	targetingSummary,
} from '@ui/content/targeting-summary';
import { TriggerPicker } from '@ui/content/trigger-picker';
import { WorkspaceHead } from '@ui/content/workspace-head';
import { CanvasPopup } from '@ui/content/canvas-popup';
import { optionLabel } from '@ui/flow/option-label';
import { t } from '@ui/i18n';

/** WooCommerce → Marketing → Coupons, next to this page in wp-admin. */
function couponsUrl(): string {
	return new URL(
		'edit.php?post_type=shop_coupon',
		window.kairopopAdmin.pageUrl
	).toString();
}

function slotCopy(
	design: PopupDesign | undefined,
	role: string
): string | undefined {
	const raw = design?.slots?.find( ( slot ) => slot.role === role )?.text;
	if ( ! raw ) {
		return undefined;
	}
	const text = raw.replace( /\s+/g, ' ' ).trim();
	return text || undefined;
}

export function ConfigView( { offer }: { offer: CompanionOffer | null } ) {
	const {
		selectedCampaign,
		setSelectedCampaign,
		goToPreview,
		goBack,
		pushAssistant,
	} = useCampaignFlow();
	const updateCampaign = useUpdateCampaign();
	const discounts = useDiscounts( Boolean( selectedCampaign ) );
	const companion = useCompanionFeed( Boolean( selectedCampaign ) );
	const catalog = useMemo(
		() => companion.data?.offers ?? [],
		[ companion.data?.offers ]
	);

	const cfg = selectedCampaign?.config;
	const [ headline, setHeadline ] = useState(
		cfg?.headline ?? offer?.headline ?? ''
	);
	const [ cta, setCta ] = useState( cfg?.cta ?? offer?.cta ?? '' );
	const [ incentive, setIncentive ] = useState(
		cfg?.incentive ?? offer?.incentive ?? ''
	);
	// Catalog incentive follows the picked coupon until the merchant types their own.
	const [ incentiveEdited, setIncentiveEdited ] = useState( false );
	const [ trigger, setTrigger ] = useState(
		cfg?.trigger ?? offer?.trigger ?? 'exit_intent'
	);
	const [ schedule, setSchedule ] = useState( cfg?.schedule ?? 'always_on' );
	const [ audience, setAudience ] = useState(
		cfg?.audience ?? 'all_visitors'
	);
	const [ targeting, setTargeting ] = useState( () =>
		targetingFromConfig( cfg )
	);
	const [ countriesValid, setCountriesValid ] = useState( true );
	// Unset means off; the merchant opts in.
	const [ holdout, setHoldout ] = useState(
		String( cfg?.holdout_percent ?? 0 )
	);
	const [ secondStep, setSecondStep ] = useState( () =>
		secondStepFromConfig( cfg )
	);
	const [ discountGid, setDiscountGid ] = useState(
		selectedCampaign?.discount_code_gid ?? ''
	);
	const [ ctaUrl, setCtaUrl ] = useState( cfg?.cta_url ?? '' );
	const [ ctaUrlInvalid, setCtaUrlInvalid ] = useState( false );
	const [ privacyUrl, setPrivacyUrl ] = useState( cfg?.privacy_url ?? '' );
	const [ privacyUrlInvalid, setPrivacyUrlInvalid ] = useState( false );
	const [ thresholdAmount, setThresholdAmount ] = useState(
		cfg?.threshold_amount !== null && cfg?.threshold_amount !== undefined
			? String( cfg.threshold_amount )
			: ''
	);
	const [ thresholdInvalid, setThresholdInvalid ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );
	const [ templateModalOpen, setTemplateModalOpen ] = useState( false );
	const [ newCouponOpen, setNewCouponOpen ] = useState( false );
	const [ uniqueCodes, setUniqueCodes ] = useState(
		cfg?.unique_codes === true
	);
	const billing = useBillingAccount( Boolean( selectedCampaign ) );
	const uniqueCodesUnlocked =
		billing.data?.features.includes( 'unique_codes' ) ?? false;
	const liftUnlocked =
		billing.data?.features.includes( 'lift_measurement' ) ?? false;

	useEffect( () => {
		if ( ! selectedCampaign ) {
			return;
		}
		const next = selectedCampaign.config;
		setHeadline( next.headline ?? '' );
		setCta( next.cta ?? '' );
		setIncentive( next.incentive ?? '' );
		setIncentiveEdited( false );
		setTrigger( next.trigger ?? 'exit_intent' );
		setSchedule( next.schedule ?? 'always_on' );
		setAudience( next.audience ?? 'all_visitors' );
		setTargeting( targetingFromConfig( next ) );
		setCountriesValid( true );
		setHoldout( String( next.holdout_percent ?? 0 ) );
		setSecondStep( secondStepFromConfig( next ) );
		setDiscountGid( selectedCampaign.discount_code_gid ?? '' );
		setCtaUrl( next.cta_url ?? '' );
		setCtaUrlInvalid( false );
		setPrivacyUrl( next.privacy_url ?? '' );
		setPrivacyUrlInvalid( false );
		setThresholdAmount(
			next.threshold_amount !== null &&
				next.threshold_amount !== undefined
				? String( next.threshold_amount )
				: ''
		);
		setThresholdInvalid( false );
		setUniqueCodes( next.unique_codes === true );
	}, [ selectedCampaign ] );

	const triggerOptions = useMemo( () => {
		const known = TRIGGER_OPTIONS.some(
			( option ) => option.value === trigger
		);
		return known
			? [ ...TRIGGER_OPTIONS ]
			: [ { value: trigger, labelKey: trigger }, ...TRIGGER_OPTIONS ];
	}, [ trigger ] );

	const previewOffer = useMemo( () => {
		if ( offer ) {
			return offer;
		}
		const id =
			selectedCampaign?.offer_id ?? selectedCampaign?.config.offer_id;
		return catalog.find( ( item ) => item.id === id ) ?? null;
	}, [ catalog, offer, selectedCampaign ] );

	const offerId =
		selectedCampaign?.offer_id ?? selectedCampaign?.config.offer_id ?? null;
	const designs = useOfferDesigns( offerId, Boolean( selectedCampaign ) );
	const currentDesignId =
		selectedCampaign?.config.design_id ??
		designs.data?.find( ( item ) => item.default )?.id ??
		null;
	const currentDesign =
		( designs.data ?? [] ).find(
			( item ) => item.id === currentDesignId
		) ?? null;
	const offerTitle = previewOffer?.title || selectedCampaign?.title || '';
	const discountPolicy = previewOffer?.discount ?? 'optional';
	const gameDesign = Boolean(
		currentDesign?.design.slots?.some(
			( slot ) => slot.role === 'game' && slot.game
		)
	);
	// The second step follows an email form; games keep their one-step flow.
	const emailForm =
		! gameDesign &&
		Boolean(
			currentDesign?.design.slots?.some(
				( slot ) => slot.role === 'email'
			)
		);
	// The prize the game lands on in the preview: the unsaved pick, then the saved one.
	const pickedDiscount = ( discounts.data ?? [] ).find(
		( d ) => d.gid === discountGid
	);
	const hasDiscount = discountPolicy !== 'none' && Boolean( discountGid );
	let previewDiscountLabel: string | null = null;
	let previewReward = null;
	if ( hasDiscount ) {
		previewDiscountLabel = pickedDiscount
			? ( pickedDiscount.label ?? null )
			: ( selectedCampaign?.discount_label ?? null );
		previewReward = pickedDiscount
			? ( pickedDiscount.reward ?? null )
			: ( selectedCampaign?.discount_reward ?? null );
	}
	const incentiveTemplate = selectedCampaign?.incentive_template;
	const shownIncentive =
		incentiveTemplate && ! incentiveEdited
			? fillIncentive(
					incentiveTemplate,
					previewReward,
					previewDiscountLabel
				)
			: incentive;
	const usesThreshold = THRESHOLD_TRIGGERS.includes( trigger );
	const giftOffer = Boolean(
		offerId && GIFT_THRESHOLD_OFFERS.includes( offerId )
	);
	const parsedThreshold = Number( thresholdAmount.replace( ',', '.' ) );
	const previewThreshold = {
		amount:
			Number.isFinite( parsedThreshold ) && parsedThreshold > 0
				? parsedThreshold
				: null,
		currency: cfg?.threshold_currency ?? null,
	};
	// Email forms submit the address; their button never opens a link.
	const setOffer = Boolean( offerId && SET_OFFERS.includes( offerId ) );
	const ctaOpensLink =
		setOffer ||
		! currentDesign?.design.slots?.some(
			( slot ) => slot.role === 'email'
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

	async function handleSubmit( event: FormEvent ) {
		event.preventDefault();
		if ( ! selectedCampaign || updateCampaign.isPending ) {
			return;
		}
		setError( null );

		const normalizedCtaUrl = normalizeCtaUrl( ctaUrl );
		if ( normalizedCtaUrl === null ) {
			setCtaUrlInvalid( true );
			return;
		}
		const normalizedPrivacyUrl = normalizePrivacyUrl( privacyUrl );
		if ( normalizedPrivacyUrl === null ) {
			setPrivacyUrlInvalid( true );
			return;
		}
		if ( usesThreshold && previewThreshold.amount === null ) {
			setThresholdInvalid( true );
			return;
		}
		if ( ! countriesValid ) {
			setError( t( 'flow.config.targeting.countriesInvalid' ) );
			return;
		}
		const stepOverrides = emailForm
			? secondStepOverrides( secondStep )
			: {};
		if ( stepOverrides === null ) {
			setError( t( 'flow.config.secondStep.invalid' ) );
			return;
		}

		const overrides: CampaignConfigOverrides = {
			cta_url: normalizedCtaUrl,
			privacy_url: normalizedPrivacyUrl || null,
			...( usesThreshold && previewThreshold.amount !== null
				? {
						threshold_amount:
							Math.round( previewThreshold.amount * 100 ) / 100,
					}
				: {} ),
			headline: headline.trim(),
			cta: cta.trim(),
			incentive: shownIncentive.trim(),
			trigger,
			schedule,
			audience,
			unique_codes:
				uniqueCodes && uniqueCodesUnlocked && Boolean( discountGid ),
			...targeting,
			// Dates only count for the date-window schedule.
			starts_on:
				schedule === 'campaign_window' ? targeting.starts_on : null,
			ends_on: schedule === 'campaign_window' ? targeting.ends_on : null,
			...( liftUnlocked ? { holdout_percent: Number( holdout ) } : {} ),
			...stepOverrides,
		};

		// Offers without a code drop any code an older draft still carries.
		const clearDiscount = ! discountGid || discountPolicy === 'none';

		try {
			const updated = await updateCampaign.mutateAsync( {
				id: selectedCampaign.id,
				body: {
					overrides,
					discount_code_gid: clearDiscount
						? null
						: ( pickedDiscount?.gid ?? discountGid ),
					discount_code: clearDiscount
						? null
						: ( pickedDiscount?.code ?? null ),
					clear_discount: clearDiscount,
				},
			} );
			setSelectedCampaign( updated );
			pushAssistant(
				t( 'flow.config.savedAssistant', {
					title: campaignName( updated ),
				} )
			);
			goToPreview();
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	async function applyDesign( designId: string ) {
		if ( ! selectedCampaign || updateCampaign.isPending ) {
			return;
		}
		setError( null );
		const skin = ( designs.data ?? [] ).find(
			( item ) => item.id === designId
		);
		// A headline that shows the cart amount would lose it to a fixed template headline.
		const headlineFromTemplate = hasAmountPlaceholder( headline )
			? undefined
			: slotCopy( skin?.design, 'headline' );
		const ctaFromTemplate = slotCopy( skin?.design, 'cta' );
		// Supporting text stays as the offer set it: a template's first description
		// is often a full sentence and would not fit the short label.
		const overrides: CampaignConfigOverrides = {};
		if ( headlineFromTemplate ) {
			overrides.headline = headlineFromTemplate;
		}
		if ( ctaFromTemplate ) {
			overrides.cta = ctaFromTemplate;
		}
		try {
			const updated = await updateCampaign.mutateAsync( {
				id: selectedCampaign.id,
				body: {
					design_id: designId,
					overrides: Object.keys( overrides ).length
						? overrides
						: undefined,
				},
			} );
			if ( headlineFromTemplate ) {
				setHeadline( headlineFromTemplate );
			}
			if ( ctaFromTemplate ) {
				setCta( ctaFromTemplate );
			}
			setSelectedCampaign( updated );
			setTemplateModalOpen( false );
			pushAssistant(
				t( 'flow.config.templateApplied', {
					name: skin?.name ?? designId,
				} )
			);
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	function pickPath( path: string ) {
		setCtaUrl( path );
		setCtaUrlInvalid( false );
	}

	const designCount = designs.data?.length ?? 0;
	const holdoutLabel = optionLabel(
		HOLDOUT_OPTIONS.find( ( option ) => option.value === holdout )
			?.labelKey ?? 'flow.config.holdout.options.off'
	);
	const currency =
		companion.data?.store.currency ??
		cfg?.threshold_currency ??
		window.kairopopAdmin.currency;

	return (
		<div className="popups-content__body">
			<WorkspaceHead
				kicker={ t( 'flow.config.kicker' ) }
				title={
					offerTitle
						? t( 'flow.config.titleWithOffer', {
								offer: offerTitle,
							} )
						: t( 'flow.config.title' )
				}
				description={ t( 'flow.config.description' ) }
				onBack={ goBack }
			/>

			<div className="popups-content__card popups-content__template-picker">
				<div className="popups-content__template-picker-layout">
					{ previewOffer ? (
						<div
							className="popups-content__template-picker-preview"
							aria-label={ t( 'flow.config.previewLabel' ) }
						>
							<div className="popups-content__template-picker-preview-scale">
								<CanvasPopup
									offer={ previewOffer }
									headline={
										headline || previewOffer.headline
									}
									incentive={
										shownIncentive || previewOffer.incentive
									}
									cta={ cta || previewOffer.cta }
									design={ currentDesign?.design }
									threshold={ previewThreshold }
									gameSegments={ cfg?.game_segments }
									gameSeed={ selectedCampaign.id }
									discountLabel={ previewDiscountLabel }
									privacyUrl={
										normalizePrivacyUrl( privacyUrl ) ||
										null
									}
								/>
							</div>
						</div>
					) : (
						<div
							className="popups-content__template-picker-preview popups-content__template-picker-preview--empty"
							aria-hidden
						>
							<span>{ t( 'flow.config.previewLabel' ) }</span>
						</div>
					) }
					<div className="popups-content__template-picker-info">
						<div className="popups-content__template-picker-head">
							<div>
								<h3>{ t( 'flow.config.templateHeading' ) }</h3>
								<p className="popups-content__template-picker-hint">
									{ t( 'flow.config.templateHint', {
										count: designCount,
									} ) }
								</p>
							</div>
							<button
								type="button"
								className="popups-content__btn popups-content__btn--ghost popups-content__btn--sm"
								disabled={ ! designCount }
								onClick={ () => setTemplateModalOpen( true ) }
							>
								{ t( 'flow.config.selectTemplate' ) }
							</button>
						</div>
						<div className="popups-content__template-picker-current">
							{ currentDesign ? (
								<>
									<strong>{ currentDesign.name }</strong>
									<span>
										{ headline
											? fillAmountPlaceholders(
													headline,
													previewAmounts(
														previewThreshold
													)
												)
											: currentDesign.name }
									</span>
								</>
							) : (
								<span className="popups-content__template-picker-empty">
									{ t( 'flow.config.templateEmpty' ) }
								</span>
							) }
						</div>
					</div>
				</div>
			</div>

			<form
				className="popups-content__config-form"
				onSubmit={ ( e ) => void handleSubmit( e ) }
			>
				<section className="popups-content__plan-section">
					<div className="popups-content__field">
						<FieldHead
							htmlFor="cfg-headline"
							label={ t( 'flow.config.fields.headline' ) }
							info={
								usesThreshold
									? t( 'flow.config.amountPlaceholdersHint' )
									: null
							}
						/>
						<input
							id="cfg-headline"
							value={ headline }
							onChange={ ( e ) => setHeadline( e.target.value ) }
							required
						/>
					</div>
					<div className="popups-content__field">
						<FieldHead
							htmlFor="cfg-cta"
							label={ t( 'flow.config.fields.cta' ) }
						/>
						<input
							id="cfg-cta"
							value={ cta }
							onChange={ ( e ) => setCta( e.target.value ) }
							required
						/>
					</div>
					{ ctaOpensLink ? (
						<div className="popups-content__field">
							<FieldHead
								htmlFor="cfg-cta-url"
								label={
									setOffer
										? t( 'flow.config.fields.setLink' )
										: t( 'flow.config.fields.ctaUrl' )
								}
								info={
									setOffer
										? t(
												'wordpress.configView.pickTheSetProductOr'
											)
										: t(
												'wordpress.configView.thePageTheButtonOpens'
											)
								}
							/>
							<input
								id="cfg-cta-url"
								value={ ctaUrl }
								placeholder="/product-category/gifts/"
								aria-invalid={ ctaUrlInvalid }
								onChange={ ( e ) => {
									setCtaUrl( e.target.value );
									setCtaUrlInvalid( false );
								} }
							/>
							<div className="popups-content__field-actions">
								<PathPicker
									kind="product"
									label={ t(
										'flow.config.ctaUrlPickProduct'
									) }
									onPick={ pickPath }
								/>
								<PathPicker
									kind="category"
									label={ t(
										'wordpress.configView.chooseCategory'
									) }
									onPick={ pickPath }
								/>
							</div>
							{ ctaUrlInvalid ? (
								<p className="popups-content__form-error">
									{ t(
										'wordpress.configView.enterAPathOnYour'
									) }
								</p>
							) : null }
							{ setOffer && ! ctaUrl.trim() ? (
								<div className="popups-content__field-note">
									<p>
										{ t(
											'wordpress.configView.pickTheSetAProduct'
										) }
									</p>
								</div>
							) : null }
						</div>
					) : null }
					<div className="popups-content__field">
						<FieldHead
							htmlFor="cfg-incentive"
							label={ t( 'flow.config.fields.incentive' ) }
							info={ t( 'flow.config.incentiveHint' ) }
						/>
						<input
							id="cfg-incentive"
							value={ shownIncentive }
							onChange={ ( e ) => {
								setIncentive( e.target.value );
								setIncentiveEdited( true );
							} }
							required
						/>
					</div>
				</section>

				<section className="popups-content__plan-section">
					<div className="popups-content__field">
						<FieldHead
							label={ t( 'flow.config.fields.trigger' ) }
						/>
						<TriggerPicker
							key={ selectedCampaign.id }
							options={ triggerOptions }
							value={ trigger }
							offerDefault={ previewOffer?.trigger }
							onChange={ setTrigger }
						/>
					</div>
					{ usesThreshold ? (
						<div className="popups-content__field">
							<FieldHead
								htmlFor="cfg-threshold"
								label={ t( 'flow.config.fields.threshold' ) }
								info={ t( 'flow.config.thresholdHint' ) }
							/>
							<div className="popups-content__field-row">
								<input
									id="cfg-threshold"
									type="number"
									inputMode="decimal"
									min="0"
									step="0.01"
									value={ thresholdAmount }
									aria-invalid={ thresholdInvalid }
									onChange={ ( e ) => {
										setThresholdAmount( e.target.value );
										setThresholdInvalid( false );
									} }
								/>
								{ cfg?.threshold_currency ? (
									<span className="popups-content__field-suffix">
										{ cfg.threshold_currency }
									</span>
								) : null }
							</div>
							{ thresholdInvalid ? (
								<p className="popups-content__form-error">
									{ t( 'flow.config.thresholdInvalid' ) }
								</p>
							) : null }
							{ giftOffer ? (
								<div className="popups-content__field-note">
									<p>
										{ t(
											'wordpress.configView.thePopupOnlyAnnouncesThe'
										) }
									</p>
									<a href={ couponsUrl() }>
										{ t(
											'wordpress.configView.openCoupons'
										) }
									</a>
								</div>
							) : null }
						</div>
					) : null }
					<div className="popups-content__field">
						<FieldHead
							label={ t( 'flow.config.fields.schedule' ) }
						/>
						<OptionRadios
							name="schedule"
							label={ t( 'flow.config.fields.schedule' ) }
							options={ SCHEDULE_OPTIONS }
							value={ schedule }
							onChange={ setSchedule }
						/>
					</div>
					{ schedule === 'campaign_window' ? (
						<DateWindowFields
							value={ targeting }
							onChange={ setTargeting }
						/>
					) : null }
				</section>

				<section className="popups-content__plan-section">
					<div className="popups-content__field">
						<FieldHead
							label={ t( 'flow.config.fields.audience' ) }
						/>
						<OptionRadios
							name="audience"
							label={ t( 'flow.config.fields.audience' ) }
							options={ AUDIENCE_OPTIONS }
							value={ audience }
							onChange={ setAudience }
						/>
					</div>
					{ /* Keyed by campaign so each draft opens with its own folded/unfolded state. */ }
					<CollapsibleSection
						key={ `targeting-${ selectedCampaign.id }` }
						title={ t( 'flow.config.targeting.heading' ) }
						info={ t( 'flow.config.targeting.hint' ) }
						summary={ targetingSummary( targeting ) }
						defaultOpen={ hasTargetingFilters( targeting ) }
					>
						<TargetingFields
							key={ selectedCampaign.id }
							value={ targeting }
							onChange={ setTargeting }
							onCountriesValid={ setCountriesValid }
						/>
					</CollapsibleSection>
					{ emailForm ? (
						<CollapsibleSection
							key={ `privacy-${ selectedCampaign.id }` }
							title={ t( 'flow.config.privacy.heading' ) }
							info={ t(
								'wordpress.configView.theEmailConsentBoxLinks'
							) }
							summary={
								privacyUrl.trim() ||
								t( 'flow.config.privacy.storePolicy' )
							}
							defaultOpen={ Boolean( privacyUrl.trim() ) }
						>
							<div className="popups-content__field">
								<FieldHead
									htmlFor="cfg-privacy-url"
									label={ t( 'flow.config.privacy.label' ) }
								/>
								<input
									id="cfg-privacy-url"
									value={ privacyUrl }
									placeholder="/privacy-policy/"
									aria-invalid={ privacyUrlInvalid }
									onChange={ ( e ) => {
										setPrivacyUrl( e.target.value );
										setPrivacyUrlInvalid( false );
									} }
								/>
								{ privacyUrlInvalid ? (
									<p className="popups-content__form-error">
										{ t(
											'wordpress.configView.enterAPathOnYour2'
										) }
									</p>
								) : null }
							</div>
						</CollapsibleSection>
					) : null }
					{ emailForm ? (
						<CollapsibleSection
							key={ `step-${ selectedCampaign.id }` }
							title={ t( 'flow.config.secondStep.heading' ) }
							info={ t( 'flow.config.secondStep.hint' ) }
							summary={ optionLabel(
								`flow.config.secondStep.kinds.${ secondStep.second_step }`
							) }
							defaultOpen={ secondStep.second_step !== 'off' }
						>
							<SecondStepFields
								value={ secondStep }
								onChange={ setSecondStep }
							/>
						</CollapsibleSection>
					) : null }
					{ liftUnlocked ? (
						<CollapsibleSection
							key={ `holdout-${ selectedCampaign.id }` }
							title={ t( 'flow.config.holdout.label' ) }
							info={ t( 'flow.config.holdout.hint' ) }
							summary={ holdoutLabel }
							defaultOpen={ holdout !== '0' }
						>
							<OptionRadios
								name="holdout"
								label={ t( 'flow.config.holdout.label' ) }
								options={ HOLDOUT_OPTIONS }
								value={ holdout }
								onChange={ setHoldout }
							/>
						</CollapsibleSection>
					) : null }
				</section>

				{ discountPolicy !== 'none' ? (
					<section className="popups-content__plan-section">
						<div className="popups-content__field">
							<FieldHead
								htmlFor="cfg-discount"
								label={ t(
									'wordpress.campaignDetailView.coupon'
								) }
								info={ t(
									'wordpress.configView.pickAnExistingWoocommerceCoupon'
								) }
							/>
							<select
								id="cfg-discount"
								value={ discountGid }
								onChange={ ( e ) =>
									setDiscountGid( e.target.value )
								}
							>
								<option value="">
									{ t(
										'wordpress.campaignDetailView.noCoupon'
									) }
								</option>
								{ ( discounts.data ?? [] ).map( ( d ) => (
									<option key={ d.gid } value={ d.gid }>
										{ d.code }
										{ d.title && d.title !== d.code
											? ` — ${ d.title }`
											: '' }
										{ d.status && d.status !== 'ACTIVE'
											? ` (${ d.status })`
											: '' }
									</option>
								) ) }
							</select>
							<div className="popups-content__field-actions popups-content__field-actions--spaced">
								<button
									type="button"
									className="popups-content__btn popups-content__btn--ghost"
									onClick={ () => setNewCouponOpen( true ) }
								>
									{ t(
										'wordpress.configView.createANewCoupon'
									) }
								</button>
								<a
									className="popups-content__btn popups-content__btn--ghost"
									href={ couponsUrl() }
								>
									{ t(
										'wordpress.configView.manageCoupons'
									) }
								</a>
							</div>
							<div className="popups-content__checkbox-row">
								<label className="popups-content__checkbox-field">
									<input
										type="checkbox"
										checked={
											uniqueCodes && uniqueCodesUnlocked
										}
										disabled={
											! uniqueCodesUnlocked ||
											! discountGid
										}
										onChange={ ( e ) =>
											setUniqueCodes( e.target.checked )
										}
									/>
									<span>
										{ t( 'flow.config.uniqueCodes.label' ) }
									</span>
								</label>
								{ uniqueCodesUnlocked ? (
									<FieldInfo
										text={ t(
											'wordpress.configView.eachVisitorGetsASingle'
										) }
									/>
								) : null }
							</div>
							{ uniqueCodesUnlocked ? null : (
								<p className="popups-content__field-hint">
									{ t( 'flow.config.uniqueCodes.paid' ) }
								</p>
							) }
							{ uniqueCodes &&
							uniqueCodesUnlocked &&
							pickedDiscount &&
							pickedDiscount.usage_limit !== 1 ? (
								<p
									className="popups-content__field-warning"
									role="status"
								>
									{ t(
										'wordpress.configView.thisCouponHasNoSingle'
									) }
								</p>
							) : null }
							{ gameDesign && ! discountGid ? (
								<p
									className="popups-content__field-warning"
									role="status"
								>
									{ t(
										'wordpress.configView.gamePopupsAlwaysRevealThe'
									) }
								</p>
							) : null }
							{ ! gameDesign &&
							discountPolicy === 'required' &&
							! discountGid ? (
								<p
									className="popups-content__field-warning"
									role="status"
								>
									{ t(
										'wordpress.configView.thisPopupPromisesADiscount'
									) }
								</p>
							) : null }
							{ discounts.isError ? (
								<p className="popups-content__form-error">
									{ t(
										'wordpress.configView.couldNotLoadYourCoupons'
									) }
								</p>
							) : null }
						</div>
					</section>
				) : null }
				{ designs.isError ? (
					<p className="popups-content__form-error">
						{ t( 'flow.config.templateError' ) }
					</p>
				) : null }

				{ error ? (
					<p className="popups-content__form-error" role="alert">
						{ error }
					</p>
				) : null }

				<div className="popups-content__tab-actions">
					<button
						type="submit"
						className="popups-content__btn popups-content__btn--primary"
						disabled={ updateCampaign.isPending }
					>
						<NextActionLabel>
							{ t( 'flow.config.continuePreview' ) }
						</NextActionLabel>
					</button>
				</div>
			</form>

			{ newCouponOpen ? (
				<CreateCouponModal
					incentive={ shownIncentive }
					minimumSubtotal={
						usesThreshold ? previewThreshold.amount : null
					}
					currency={ currency }
					singleUse={ uniqueCodes }
					onCreated={ ( created ) => {
						setDiscountGid( created.gid );
						setNewCouponOpen( false );
						pushAssistant( couponCreatedMessage( created.code ) );
					} }
					onClose={ () => setNewCouponOpen( false ) }
				/>
			) : null }

			{ templateModalOpen ? (
				<ContentModal
					titleId="template-modal-title"
					title={ t( 'flow.config.selectTemplate' ) }
					className="popups-content__template-modal"
					headerClassName="popups-content__template-modal-header"
					onClose={ () => setTemplateModalOpen( false ) }
				>
					<div className="popups-content__template-modal-grid">
						{ ( designs.data ?? [] ).map( ( skin ) => {
							const selected = skin.id === currentDesign?.id;
							return (
								<button
									key={ skin.id }
									type="button"
									className={ `popups-content__template-grid-card${
										selected ? ' is-selected' : ''
									}` }
									aria-pressed={ selected }
									disabled={ updateCampaign.isPending }
									onClick={ () =>
										void applyDesign( skin.id )
									}
								>
									<div
										className="popups-content__template-grid-card-preview"
										// The preview is a picture inside the button; its own controls stay out of reach.
										{ ...{ inert: '' } }
									>
										{ previewOffer ? (
											<CanvasPopup
												offer={ previewOffer }
												design={ skin.design }
												compact
												original
												threshold={ previewThreshold }
											/>
										) : null }
									</div>
									<span className="popups-content__template-grid-card-name">
										{ skin.name }
									</span>
								</button>
							);
						} ) }
					</div>
				</ContentModal>
			) : null }
		</div>
	);
}
