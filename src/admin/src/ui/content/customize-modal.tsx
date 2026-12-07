import { useEffect, useRef, useState } from '@wordpress/element';
import type { ChangeEvent, FormEvent } from 'react';
import { errorMessage } from '@core/api/error-message';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import { useOfferDesigns, useUpdateCampaign } from '@core/hooks/use-campaigns';
import {
	DISPLAY_OPTIONS,
	PHONE_DISPLAY_OPTIONS,
	POSITION_CELLS,
	SIZE_OPTIONS,
	appearanceForDesign,
	effectiveDisplay,
	isBarDisplay,
	safeDisplay,
	safeDisplayMobile,
	type Campaign,
	type CampaignConfigOverrides,
	type PopupDisplay,
	type PopupDisplayMobile,
	type PopupPosition,
	type PopupSize,
} from '@core/types/campaign';
import type { CompanionOffer } from '@core/types/companion';
import { GAME_SEGMENTS_MAX, GAME_SEGMENTS_MIN } from '@popup-embed/game-shared';
import { CanvasPopup } from '@ui/content/canvas-popup';
import { ContentModal } from '@ui/content/content-modal';
import { DeviceToggle, type PreviewDevice } from '@ui/content/device-toggle';
import { FieldHead } from '@ui/content/field-info';
import { OptionRadios } from '@ui/content/option-radios';
import { optionLabel } from '@ui/flow/option-label';
import { t } from '@ui/i18n';

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const SEGMENT_OPTIONS = Array.from(
	{ length: GAME_SEGMENTS_MAX - GAME_SEGMENTS_MIN + 1 },
	( _, i ) => GAME_SEGMENTS_MIN + i
);

/** The catalogue offer, or one rebuilt from the saved config for the preview. */
export function offerFromCampaign(
	campaign: Campaign,
	offer: CompanionOffer | null
): CompanionOffer {
	if ( offer ) {
		return offer;
	}
	const cfg = campaign.config;
	return {
		id: cfg.offer_id || campaign.offer_id,
		format: cfg.format || 'standard',
		title: cfg.title || campaign.title,
		headline: cfg.headline,
		description: '',
		cta: cfg.cta,
		incentive: cfg.incentive,
		trigger: cfg.trigger,
		tags: [],
	};
}

function toColorInput( hex: string ): string {
	const raw = hex.replace( '#', '' );
	if ( raw.length === 3 ) {
		return `#${ raw
			.split( '' )
			.map( ( c ) => `${ c }${ c }` )
			.join( '' ) }`;
	}
	return HEX_COLOR_RE.test( hex ) ? hex : '#000000';
}

function ColorField( {
	id,
	label,
	value,
	onChange,
}: {
	id: string;
	label: string;
	value: string;
	onChange: ( next: string ) => void;
} ) {
	return (
		<div className="popups-content__color-row">
			<input
				type="color"
				aria-label={ label }
				value={ toColorInput( value ) }
				onChange={ ( e ) => onChange( e.target.value ) }
			/>
			<label htmlFor={ id }>{ label }</label>
			<input
				id={ id }
				value={ value }
				onChange={ ( e ) => onChange( e.target.value ) }
				spellCheck={ false }
				pattern="^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$"
			/>
		</div>
	);
}

export function CustomizeModal( {
	offer,
	campaign,
	onClose,
}: {
	offer: CompanionOffer | null;
	campaign: Campaign;
	onClose: () => void;
} ) {
	const { setSelectedCampaign, pushAssistant } = useCampaignFlow();
	const updateCampaign = useUpdateCampaign();
	const cfg = campaign.config;
	const previewOffer = offerFromCampaign( campaign, offer );
	const designs = useOfferDesigns( campaign.offer_id || cfg.offer_id );
	const currentDesign =
		( designs.data ?? [] ).find( ( item ) => item.id === cfg.design_id ) ??
		( designs.data ?? [] ).find( ( item ) => item.default ) ??
		null;
	const initial = appearanceForDesign(
		cfg,
		previewOffer.format,
		currentDesign?.design
	);
	const gameSlot = currentDesign?.design.slots?.find(
		( slot ) => slot.role === 'game' && slot.game
	);
	const defaultSegments =
		cfg.game_segments ?? gameSlot?.segments ?? GAME_SEGMENTS_MAX;

	const [ headline, setHeadline ] = useState( cfg.headline ?? '' );
	const [ cta, setCta ] = useState( cfg.cta ?? '' );
	const [ incentive, setIncentive ] = useState( cfg.incentive ?? '' );
	const [ size, setSize ] = useState< PopupSize >( initial.size );
	const [ position, setPosition ] = useState< PopupPosition >(
		initial.position
	);
	const [ colorContainer, setColorContainer ] = useState(
		initial.color_container
	);
	const [ colorButton, setColorButton ] = useState( initial.color_button );
	const [ colorText, setColorText ] = useState( initial.color_text );
	const [ segments, setSegments ] = useState( defaultSegments );
	const [ display, setDisplay ] = useState< PopupDisplay >(
		safeDisplay( cfg.display )
	);
	const [ displayMobile, setDisplayMobile ] = useState< PopupDisplayMobile >(
		safeDisplayMobile( cfg.display_mobile )
	);
	const [ teaser, setTeaser ] = useState( cfg.teaser === true );
	const [ device, setDevice ] = useState< PreviewDevice >( 'desktop' );
	const [ error, setError ] = useState< string | null >( null );
	const headlineRef = useRef< HTMLInputElement >( null );
	const ctaRef = useRef< HTMLInputElement >( null );
	const incentiveRef = useRef< HTMLInputElement >( null );

	// Designs load after the modal opens; the appearance then comes from the skin.
	const designKey = currentDesign?.id ?? null;
	useEffect( () => {
		const next = appearanceForDesign(
			cfg,
			previewOffer.format,
			currentDesign?.design
		);
		setSize( next.size );
		setPosition( next.position );
		setColorContainer( next.color_container );
		setColorButton( next.color_button );
		setColorText( next.color_text );
		setSegments( defaultSegments );
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ designKey ] );

	const appearance = {
		size,
		position,
		color_container: HEX_COLOR_RE.test( colorContainer )
			? colorContainer
			: initial.color_container,
		color_button: HEX_COLOR_RE.test( colorButton )
			? colorButton
			: initial.color_button,
		color_text: HEX_COLOR_RE.test( colorText )
			? colorText
			: initial.color_text,
	};

	// Games need room to play; bars are only offered for flat skins.
	const displayOptions = gameSlot
		? DISPLAY_OPTIONS.filter( ( option ) => ! isBarDisplay( option.value ) )
		: DISPLAY_OPTIONS;
	const phoneOptions = gameSlot
		? PHONE_DISPLAY_OPTIONS.filter(
				( option ) => ! isBarDisplay( option.value )
			)
		: PHONE_DISPLAY_OPTIONS;
	const mobile = device === 'mobile';
	const shownDisplay = effectiveDisplay( display, displayMobile, mobile );
	const bar = isBarDisplay( shownDisplay );
	// The display field edits the device the preview shows.
	const phoneDisplay = effectiveDisplay( display, displayMobile, true );

	function handleTextChange(
		event: ChangeEvent< HTMLInputElement >,
		setValue: ( value: string ) => void
	) {
		event.target.setCustomValidity( '' );
		setValue( event.target.value );
	}

	async function handleSubmit( event: FormEvent ) {
		event.preventDefault();
		if ( updateCampaign.isPending ) {
			return;
		}
		setError( null );

		// Native `required` accepts whitespace-only values; flag them on the field itself
		// instead of letting the API reject them with an error at the bottom of the panel.
		const blankInput = [ headlineRef, ctaRef, incentiveRef ]
			.map( ( ref ) => ref.current )
			.find( ( input ) => input && input.value.trim() === '' );
		if ( blankInput ) {
			blankInput.setCustomValidity(
				t( 'flow.preview.customizeModal.requiredField' )
			);
			blankInput.reportValidity();
			blankInput.focus();
			return;
		}
		if (
			! HEX_COLOR_RE.test( colorContainer ) ||
			! HEX_COLOR_RE.test( colorButton ) ||
			! HEX_COLOR_RE.test( colorText )
		) {
			setError( t( 'flow.preview.customizeModal.invalidColor' ) );
			return;
		}

		const overrides: CampaignConfigOverrides = {
			headline: headline.trim(),
			cta: cta.trim(),
			incentive: incentive.trim(),
			size,
			position,
			color_container: colorContainer,
			color_button: colorButton,
			color_text: colorText,
			display,
			display_mobile: displayMobile,
			teaser: teaser && ! isBarDisplay( display ),
			...( gameSlot ? { game_segments: segments } : {} ),
		};

		try {
			const updated = await updateCampaign.mutateAsync( {
				id: campaign.id,
				body: { overrides },
			} );
			setSelectedCampaign( updated );
			pushAssistant( t( 'flow.preview.customizeSaved' ) );
			onClose();
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	return (
		<ContentModal
			titleId="customize-modal-title"
			title={ t( 'flow.preview.customizeModal.title' ) }
			subtitle={ t( 'flow.preview.customizeModal.subtitle' ) }
			className="popups-content__customize-modal"
			onClose={ onClose }
		>
			<form
				className="popups-content__customize-shell"
				onSubmit={ ( e ) => void handleSubmit( e ) }
			>
				<div
					className={ `popups-content__customize-canvas${
						mobile
							? ' popups-content__customize-canvas--mobile'
							: ''
					}` }
					aria-label={ t(
						'flow.preview.customizeModal.previewLabel'
					) }
				>
					<div className="popups-content__customize-device">
						<DeviceToggle value={ device } onChange={ setDevice } />
					</div>
					<div
						className="popups-content__customize-popup-layer"
						data-position={ position }
						data-display={ shownDisplay }
					>
						<CanvasPopup
							offer={ previewOffer }
							headline={ headline || previewOffer.headline }
							incentive={ incentive || previewOffer.incentive }
							cta={ cta || previewOffer.cta }
							appearance={ appearance }
							design={ currentDesign?.design }
							threshold={ {
								amount: cfg.threshold_amount,
								currency: cfg.threshold_currency,
							} }
							gameSegments={ gameSlot ? segments : null }
							gameSeed={ campaign.id }
							discountLabel={ campaign.discount_label }
							display={ shownDisplay }
							mobile={ mobile }
							privacyUrl={ cfg.privacy_url }
						/>
					</div>
				</div>
				<aside className="popups-content__customize-panel">
					<div className="popups-content__config-form popups-content__customize-panel-form">
						<div className="popups-content__field">
							<FieldHead
								htmlFor="customize-headline"
								label={ t( 'flow.config.fields.headline' ) }
							/>
							<input
								id="customize-headline"
								ref={ headlineRef }
								value={ headline }
								onChange={ ( e ) =>
									handleTextChange( e, setHeadline )
								}
								required
							/>
						</div>
						<div className="popups-content__field">
							<FieldHead
								htmlFor="customize-cta"
								label={ t( 'flow.config.fields.cta' ) }
							/>
							<input
								id="customize-cta"
								ref={ ctaRef }
								value={ cta }
								onChange={ ( e ) =>
									handleTextChange( e, setCta )
								}
								required
							/>
						</div>
						<div className="popups-content__field">
							<FieldHead
								htmlFor="customize-incentive"
								label={ t( 'flow.config.fields.incentive' ) }
								info={ t( 'flow.config.incentiveHint' ) }
							/>
							<input
								id="customize-incentive"
								ref={ incentiveRef }
								value={ incentive }
								onChange={ ( e ) =>
									handleTextChange( e, setIncentive )
								}
								required
							/>
						</div>
						{ gameSlot ? (
							<div className="popups-content__field">
								<FieldHead
									htmlFor="customize-game-segments"
									label={ t(
										'flow.config.fields.gameSegments'
									) }
									info={ t(
										'wordpress.customizeModal.numberOfSlicesInThe'
									) }
								/>
								<select
									id="customize-game-segments"
									value={ segments }
									onChange={ ( e ) =>
										setSegments( Number( e.target.value ) )
									}
								>
									{ SEGMENT_OPTIONS.map( ( count ) => (
										<option key={ count } value={ count }>
											{ count }
										</option>
									) ) }
								</select>
							</div>
						) : null }
						<div className="popups-content__field">
							<FieldHead
								label={ t( 'flow.config.fields.display' ) }
								info={ t( 'flow.config.displayMobileHint' ) }
							/>
							{ mobile ? (
								<OptionRadios
									name="customize-display-mobile"
									label={ t( 'flow.config.fields.display' ) }
									options={ phoneOptions }
									value={ phoneDisplay }
									onChange={ ( next ) =>
										setDisplayMobile(
											next as PopupDisplayMobile
										)
									}
								/>
							) : (
								<OptionRadios
									name="customize-display"
									label={ t( 'flow.config.fields.display' ) }
									options={ displayOptions }
									value={ display }
									onChange={ ( next ) =>
										setDisplay( next as PopupDisplay )
									}
								/>
							) }
						</div>
						{ ! isBarDisplay( display ) ? (
							<label className="popups-content__checkbox-field">
								<input
									type="checkbox"
									checked={ teaser }
									onChange={ ( e ) =>
										setTeaser( e.target.checked )
									}
								/>
								<span>
									{ t( 'flow.config.fields.teaser' ) }
								</span>
							</label>
						) : null }
						<div className="popups-content__field" hidden={ bar }>
							<FieldHead
								label={ t( 'flow.config.fields.size' ) }
							/>
							<OptionRadios
								name="customize-size"
								label={ t( 'flow.config.fields.size' ) }
								options={ SIZE_OPTIONS }
								value={ size }
								onChange={ ( next ) =>
									setSize( next as PopupSize )
								}
							/>
						</div>
						<div className="popups-content__field" hidden={ bar }>
							<FieldHead
								label={ t( 'flow.config.fields.position' ) }
							/>
							<div
								className="popups-content__position-grid"
								role="radiogroup"
								aria-label={ t(
									'flow.config.fields.position'
								) }
							>
								{ POSITION_CELLS.map( ( cell ) => {
									const selected = cell.value === position;
									return (
										<label
											key={ cell.value }
											className={ `popups-content__position-cell${
												selected ? ' is-selected' : ''
											}` }
											title={ optionLabel(
												cell.labelKey
											) }
										>
											<input
												type="radio"
												name="customize-position"
												value={ cell.value }
												checked={ selected }
												onChange={ () =>
													setPosition( cell.value )
												}
											/>
											<span className="popups-content__sr-only">
												{ optionLabel( cell.labelKey ) }
											</span>
										</label>
									);
								} ) }
							</div>
						</div>
						<div className="popups-content__field">
							<FieldHead
								label={ t( 'flow.config.fields.color' ) }
							/>
							<div className="popups-content__color-list">
								<ColorField
									id="customize-color-container"
									label={ t(
										'flow.config.fields.colorContainer'
									) }
									value={ colorContainer }
									onChange={ setColorContainer }
								/>
								<ColorField
									id="customize-color-button"
									label={ t(
										'flow.config.fields.colorButton'
									) }
									value={ colorButton }
									onChange={ setColorButton }
								/>
								<ColorField
									id="customize-color-text"
									label={ t(
										'flow.config.fields.colorText'
									) }
									value={ colorText }
									onChange={ setColorText }
								/>
							</div>
						</div>
					</div>
					{ error ? (
						<p
							className="popups-content__form-error popups-content__customize-error"
							role="alert"
						>
							{ error }
						</p>
					) : null }
					<div className="popups-content__modal-actions">
						<button
							type="button"
							className="popups-content__btn popups-content__btn--ghost"
							onClick={ onClose }
						>
							{ t( 'flow.preview.customizeModal.cancel' ) }
						</button>
						<button
							type="submit"
							className="popups-content__btn popups-content__btn--primary"
							disabled={ updateCampaign.isPending }
						>
							{ t( 'flow.preview.customizeModal.save' ) }
						</button>
					</div>
				</aside>
			</form>
		</ContentModal>
	);
}
