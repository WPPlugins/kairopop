/**
 * Popup preview drawn by the storefront's own renderer (popup-embed/render-design),
 * scaled into its frame. Port of the Shopify app's canvas-popup.
 */
import { useLayoutEffect, useMemo, useRef } from '@wordpress/element';
import {
	fillAmountPlaceholders,
	PREVIEW_PROGRESS,
	previewAmounts,
	type CampaignThreshold,
} from '@core/amounts';
import { useCurrentStore } from '@core/hooks/use-current-store';
import {
	isBarDisplay,
	isStockAppearance,
	type PopupAppearance,
	type PopupDesign,
	type PopupPosition,
	type PopupSize,
	type SecondStepSpec,
	type ShownDisplay,
} from '@core/types/campaign';
import type { CompanionOffer } from '@core/types/companion';
import {
	render as renderDesign,
	renderSecondStep,
	renderSuccess,
	sizeHeadroom,
	startCountdown,
	timerSeconds,
	type SuccessMessages,
} from '@popup-embed/render-design';
import '@popup-embed/design.css';
import { t } from '@ui/i18n';

/** Matches `.aip-display--slide_in` on phones in popups-runtime.css. */
const PHONE_SLIDE_IN_WIDTH = 340;

/**
 * Scale the popup into its frame. `headroom` > 1 fits the largest popup size
 * instead of the current one, so the sizes keep their relative size in the preview.
 */
function fitDesktopPreview(
	host: HTMLElement,
	position?: PopupPosition,
	headroom = 1
) {
	const frame = host.parentElement;
	const card = host.querySelector( '.aip-design-card' );
	if ( ! frame || ! ( card instanceof HTMLElement ) ) {
		return;
	}
	card.style.maxWidth = 'none';
	// The success view caps the card at 460px, so a wide skin's inline width
	// would leave the host wider than the card and push it off-center.
	const success = card.classList.contains( 'aip-design-card--success' );
	host.style.width = card.style.width && ! success ? card.style.width : '';
	const cardW = card.offsetWidth;
	const cardH = card.offsetHeight;
	const frameStyle = getComputedStyle( frame );
	const availW =
		frame.clientWidth -
		( parseFloat( frameStyle.paddingLeft ) || 0 ) -
		( parseFloat( frameStyle.paddingRight ) || 0 ) -
		16;
	const availH =
		frame.clientHeight -
		( parseFloat( frameStyle.paddingTop ) || 0 ) -
		( parseFloat( frameStyle.paddingBottom ) || 0 ) -
		16;
	if ( cardW <= 0 || cardH <= 0 || availW <= 0 || availH <= 0 ) {
		return;
	}
	const fitW = success ? cardW : cardW * headroom;
	const fitH = success ? cardH : cardH * headroom;
	const scale = Math.min( 1, availW / fitW, availH / fitH );
	const place = position && position !== 'center' ? position : null;
	if ( ! place ) {
		host.style.position = '';
		pinCenter( host );
		host.style.top = '';
		host.style.transformOrigin = '';
		host.style.transform = `translate(-50%, -50%) scale(${ scale })`;
		return;
	}
	let originX = 'center';
	if ( place.endsWith( 'left' ) ) {
		originX = 'left';
	} else if ( place.endsWith( 'right' ) ) {
		originX = 'right';
	}
	let originY = 'center';
	if ( place.startsWith( 'top' ) ) {
		originY = 'top';
	} else if ( place.startsWith( 'bottom' ) ) {
		originY = 'bottom';
	}
	host.style.position = 'relative';
	host.style.left = 'auto';
	host.style.right = 'auto';
	host.style.top = 'auto';
	host.style.transformOrigin = `${ originX } ${ originY }`;
	host.style.transform = `scale(${ scale })`;
}

/** Phone frame: the card takes the screen width; a slide-in stays a small corner card. */
function fitPhonePreview(
	host: HTMLElement,
	display: ShownDisplay | undefined
) {
	const frame = host.parentElement;
	const card = host.querySelector( '.aip-design-card' );
	if ( ! frame || ! ( card instanceof HTMLElement ) ) {
		return;
	}
	const frameStyle = getComputedStyle( frame );
	const availW =
		frame.clientWidth -
		( parseFloat( frameStyle.paddingLeft ) || 0 ) -
		( parseFloat( frameStyle.paddingRight ) || 0 );
	const availH =
		frame.clientHeight -
		( parseFloat( frameStyle.paddingTop ) || 0 ) -
		( parseFloat( frameStyle.paddingBottom ) || 0 );
	if ( availW <= 0 || availH <= 0 ) {
		return;
	}
	if ( ! card.dataset.aipWidth ) {
		card.dataset.aipWidth = card.style.width;
	}
	const skinW = parseFloat( card.dataset.aipWidth ) || availW;
	const slide = display === 'slide_in';
	const width = Math.min(
		availW,
		skinW,
		slide ? PHONE_SLIDE_IN_WIDTH : skinW
	);
	card.style.width = `${ width }px`;
	card.style.maxWidth = 'none';
	host.style.width = `${ width }px`;
	const scale = Math.min( 1, availH / ( card.offsetHeight || availH ) );
	host.style.transform = slide
		? `scale(${ scale })`
		: `translate(-50%, -50%) scale(${ scale })`;
	host.style.transformOrigin = slide ? 'right bottom' : 'center center';
	host.style.position = slide ? 'relative' : '';
	if ( slide ) {
		host.style.left = 'auto';
		host.style.right = 'auto';
	} else {
		pinCenter( host );
	}
	host.style.top = slide ? 'auto' : '';
}

/**
 * The centring transform above is LTR, but WordPress serves an RTL copy of the
 * stylesheet with `left: 50%` flipped to `right: 50%`; pin the left edge inline.
 */
function pinCenter( host: HTMLElement ) {
	host.style.left = '50%';
	host.style.right = 'auto';
}

function clearFit( host: HTMLElement ) {
	host.style.position = '';
	host.style.left = '';
	host.style.right = '';
	host.style.top = '';
	host.style.width = '';
	host.style.transformOrigin = '';
	host.style.transform = '';
}

/** Phone bottom sheet: at most 75% of the screen; a taller one is scaled down. */
function fitSheetPreview( host: HTMLElement ) {
	clearFit( host );
	const frame = host.parentElement;
	if ( ! frame ) {
		return;
	}
	const limit = frame.clientHeight * 0.75;
	const height = host.offsetHeight;
	if ( height <= 0 || limit <= 0 || height <= limit ) {
		return;
	}
	const scale = limit / height;
	host.style.width = `${ 100 / scale }%`;
	// Anchored left as in LTR, so the RTL stylesheet does not shift it.
	host.style.left = '0';
	host.style.right = 'auto';
	host.style.transformOrigin = 'left bottom';
	host.style.transform = `scale(${ scale })`;
}

/** Bars and the phone bottom sheet sit flush to an edge; CSS places them. */
function dockedMode( display: ShownDisplay | undefined ): string | null {
	if (
		display === 'bar_top' ||
		display === 'bar_bottom' ||
		display === 'sheet'
	) {
		return display;
	}
	return null;
}

function successMessages(): SuccessMessages {
	return {
		coupon_title: t( 'flow.preview.success.couponTitle' ),
		coupon_body: t( 'flow.preview.success.couponBody' ),
		lead_title: t( 'flow.preview.success.leadTitle' ),
		lead_body_code: t( 'flow.preview.success.leadBodyCode' ),
		lead_body: t( 'flow.preview.success.leadBody' ),
		code_label: t( 'overview.filters.discount' ),
		copy: t( 'flow.preview.success.copy' ),
		copied: t( 'flow.preview.success.copied' ),
		apply: t( 'flow.preview.success.apply' ),
		back: t( 'flow.preview.success.back' ),
		close: t( 'flow.config.closeModal' ),
	};
}

export function CanvasPopup( {
	offer,
	headline,
	incentive,
	cta,
	appearance,
	design,
	compact = false,
	original = false,
	threshold,
	success = null,
	discountCode = null,
	discountLabel = null,
	gameSegments = null,
	gameSeed,
	secondStep = null,
	display,
	mobile = false,
	privacyUrl = null,
}: {
	offer: CompanionOffer;
	headline?: string;
	incentive?: string;
	cta?: string;
	appearance?: PopupAppearance;
	design?: PopupDesign | null;
	compact?: boolean;
	/** Template thumbnails: the skin as designed, without the campaign's copy. */
	original?: boolean;
	threshold?: CampaignThreshold | null;
	success?: 'coupon' | 'lead' | null;
	discountCode?: string | null;
	discountLabel?: string | null;
	gameSegments?: number | null;
	gameSeed?: string;
	secondStep?: SecondStepSpec | null;
	display?: ShownDisplay;
	mobile?: boolean;
	privacyUrl?: string | null;
} ) {
	const store = useCurrentStore();
	const shopName = store.data?.name || store.data?.shop_domain || '';
	const consentText = t( 'flow.preview.emailConsent', { shop: shopName } );
	const privacyLabel = t( 'flow.preview.privacyLink' );
	const consentHref = privacyUrl || '#';
	const hostRef = useRef< HTMLDivElement >( null );
	const size: PopupSize = appearance?.size ?? 'medium';
	const position = appearance?.position;
	const container = appearance?.color_container;
	const button = appearance?.color_button;
	const text = appearance?.color_text;
	const themed = Boolean( appearance );
	const thresholdAmount = threshold?.amount;
	const thresholdCurrency = threshold?.currency;
	const amounts = useMemo(
		() =>
			previewAmounts( {
				amount: thresholdAmount,
				currency: thresholdCurrency,
			} ),
		[ thresholdAmount, thresholdCurrency ]
	);
	// Stable across renders with the same content, so the effect does not re-run.
	const stepKey = secondStep ? JSON.stringify( secondStep ) : '';
	const step = useMemo< SecondStepSpec | null >(
		() => ( stepKey ? ( JSON.parse( stepKey ) as SecondStepSpec ) : null ),
		[ stepKey ]
	);
	const docked = original ? null : dockedMode( display );
	const phone = mobile && ! original && ! compact;
	const shape = ! original && isBarDisplay( display ) ? 'bar' : 'card';

	useLayoutEffect( () => {
		const host = hostRef.current;
		if ( ! host || ! design ) {
			return;
		}
		const colors =
			themed &&
			! isStockAppearance( {
				color_container: container || '',
				color_button: button || '',
				color_text: text || '',
			} )
				? { container, button, text }
				: undefined;
		const parts = renderDesign(
			host,
			original
				? {
						design,
						size,
						preview: true,
						amounts,
						progress: PREVIEW_PROGRESS,
					}
				: {
						game: { segments: gameSegments, seed: gameSeed },
						consent: {
							text: consentText,
							privacyUrl: consentHref,
							privacyLabel,
						},
						prize: discountLabel,
						design,
						headline,
						incentive,
						cta,
						size,
						preview: true,
						colors,
						amounts,
						progress: PREVIEW_PROGRESS,
						mobile,
						shape,
					}
		);
		// Timer skins tick in the preview too; a re-render restarts it.
		const timer = ! step && ! success ? parts?.timer : null;
		const seconds = timer ? timerSeconds( timer.textContent || '' ) : 0;
		const stopCountdown =
			timer && seconds > 0
				? startCountdown( timer, Date.now() + seconds * 1000 )
				: null;
		const card = host.querySelector( '.aip-design-card' );
		if ( step && card instanceof HTMLElement ) {
			renderSecondStep( card, {
				step,
				messages: {
					step2_phone_title: t( 'flow.preview.step2.phoneTitle' ),
					step2_phone_body: t( 'flow.preview.step2.phoneBody' ),
					phone_label: t( 'flow.preview.step2.phoneLabel' ),
					sms_consent: t( 'flow.preview.step2.smsConsent', {
						shop: shopName,
					} ),
					step2_question_title: t(
						'flow.preview.step2.questionTitle'
					),
					step2_submit: t( 'flow.preview.step2.submit' ),
					step2_skip: t( 'flow.config.gamifiedDismiss' ),
				},
				design,
				accent: colors?.button,
				preview: true,
			} );
		} else if ( success && card instanceof HTMLElement ) {
			renderSuccess( card, {
				kind: success,
				code: discountCode,
				reward: discountLabel || parts?.game?.prize,
				messages: successMessages(),
				design,
				accent: colors?.button,
			} );
		}
		// A preview: the privacy link does not navigate.
		for ( const link of host.querySelectorAll( '.aip-consent-link' ) ) {
			link.addEventListener( 'click', ( event ) =>
				event.preventDefault()
			);
		}
		const closeBtn = host.querySelector( '.aip-design-close' );
		if ( closeBtn instanceof HTMLElement ) {
			closeBtn.hidden = compact;
		}
		const fit = () => {
			if ( docked === 'sheet' ) {
				fitSheetPreview( host );
			} else if ( docked ) {
				clearFit( host );
			} else if ( phone ) {
				fitPhonePreview( host, display );
			} else {
				fitDesktopPreview(
					host,
					original ? undefined : position,
					original || compact ? 1 : sizeHeadroom( size )
				);
			}
		};
		fit();
		const frame = host.parentElement;
		const observer = frame ? new ResizeObserver( fit ) : null;
		if ( frame && observer ) {
			observer.observe( frame );
		}
		const images = [ ...host.querySelectorAll( 'img' ) ];
		for ( const image of images ) {
			if ( ! image.complete ) {
				image.addEventListener( 'load', fit );
			}
		}
		document.fonts?.ready.then( fit );
		return () => {
			stopCountdown?.();
			observer?.disconnect();
			for ( const image of images ) {
				image.removeEventListener( 'load', fit );
			}
		};
	}, [
		design,
		headline,
		incentive,
		cta,
		size,
		compact,
		original,
		position,
		container,
		button,
		text,
		themed,
		amounts,
		success,
		discountCode,
		discountLabel,
		gameSegments,
		gameSeed,
		step,
		mobile,
		shape,
		docked,
		phone,
		display,
		consentText,
		consentHref,
		privacyLabel,
		shopName,
	] );

	if ( design ) {
		const classes = [ 'popups-content__design-host' ];
		if ( compact ) {
			classes.push( 'popups-content__design-host--compact' );
		}
		if ( docked ) {
			classes.push( `popups-content__design-host--${ docked }` );
		}
		if ( phone && display === 'slide_in' ) {
			classes.push( 'popups-content__design-host--phone-slide' );
		}
		return <div className={ classes.join( ' ' ) } ref={ hostRef } />;
	}

	// No skin for this offer: a plain card with the copy.
	const fill = ( value: string ) => fillAmountPlaceholders( value, amounts );
	return (
		<div className="popups-content__canvas-popup popups-content__canvas-popup--standard">
			<div className="popups-content__canvas-popup-inner popups-content__canvas-popup-inner--standard">
				<h3>{ fill( headline || offer.headline ) }</h3>
				<p className="popups-content__canvas-popup-body">
					{ incentive || offer.incentive }
				</p>
				<span className="popups-content__canvas-popup-cta">
					{ fill( cta || offer.cta ) }
				</span>
			</div>
		</div>
	);
}
