import { useLayoutEffect, useRef, useState } from '@wordpress/element';
import { Icon, comment } from '@wordpress/icons';
import { getFormatLocale } from '@core/i18n';
import { sparkle } from '@ui/icons/sparkle';
import { Badge, Button } from '@ui/kit';
import { t } from '@ui/i18n';

export type CompanionMode = 'feed' | 'chat';

function formatLastScannedAt( value: string | null, scanning: boolean ) {
	if ( scanning ) {
		return t( 'companion.header.updating' );
	}
	const then = value ? new Date( value ) : null;
	if ( ! then || Number.isNaN( then.getTime() ) ) {
		return t( 'companion.header.neverScanned' );
	}
	const minutes = Math.max(
		0,
		Math.floor( ( Date.now() - then.getTime() ) / 60_000 )
	);
	if ( minutes < 1 ) {
		return t( 'companion.header.justNow' );
	}
	if ( minutes < 60 ) {
		return t( 'companion.header.minutesAgo', { count: minutes } );
	}
	const hours = Math.floor( minutes / 60 );
	if ( hours < 24 ) {
		return t( 'companion.header.hoursAgo', { count: hours } );
	}
	const days = Math.floor( hours / 24 );
	if ( days < 7 ) {
		return t( 'companion.header.daysAgo', { count: days } );
	}
	return then.toLocaleDateString( getFormatLocale(), {
		day: 'numeric',
		month: 'short',
	} );
}

function snapToWord( text: string, length: number ) {
	const slice = text.slice( 0, length ).trimEnd();
	if ( length >= text.length ) {
		return slice;
	}
	const space = slice.lastIndexOf( ' ' );
	return space > 0 ? slice.slice( 0, space ) : slice;
}

/** The longest word-boundary prefix that, with "… Read more", fits in maxHeight; null when all fits. */
function fitPrefix(
	measure: HTMLElement,
	text: string,
	suffixLabel: string,
	maxHeight: number
) {
	const heightOf = ( prefix: string | null ) => {
		measure.replaceChildren();
		if ( prefix === null ) {
			measure.append( text );
			return measure.scrollHeight;
		}
		measure.append( prefix, '… ' );
		const link = document.createElement( 'span' );
		link.className = 'popups-companion__more';
		link.textContent = suffixLabel;
		measure.append( link );
		return measure.scrollHeight;
	};

	if ( heightOf( null ) <= maxHeight ) {
		return null;
	}

	let low = 0;
	let high = text.length;
	let best = '';
	while ( low <= high ) {
		const mid = Math.floor( ( low + high ) / 2 );
		const prefix = snapToWord( text, mid );
		if ( prefix.length === 0 ) {
			high = mid - 1;
			continue;
		}
		if ( heightOf( prefix ) <= maxHeight ) {
			best = prefix;
			low = mid + 1;
		} else {
			high = mid - 1;
		}
	}
	return best || snapToWord( text, Math.min( 24, text.length ) );
}

export function CompanionHeader( {
	lastScannedAt,
	introMessage,
	scanning,
	mode,
	onToggleMode,
}: {
	lastScannedAt?: string | null;
	introMessage?: string | null;
	scanning?: boolean;
	mode: CompanionMode;
	onToggleMode: () => void;
} ) {
	const copyRef = useRef< HTMLDivElement >( null );
	const measureRef = useRef< HTMLParagraphElement >( null );
	const [ expanded, setExpanded ] = useState( false );
	const [ prefix, setPrefix ] = useState< string | null >( null );
	const headerText = introMessage?.trim() || t( 'companion.header.subtitle' );
	const readMore = t( 'companion.header.readMore' );
	const moreLabel = expanded ? t( 'companion.header.readLess' ) : readMore;
	const truncated = ! expanded && prefix !== null;

	// Three lines, then "… Read more".
	useLayoutEffect( () => {
		const copyEl = copyRef.current;
		const measureEl = measureRef.current;
		if ( ! copyEl || ! measureEl ) {
			return;
		}

		const update = () => {
			if ( expanded ) {
				setPrefix( null );
				return;
			}
			measureEl.style.width = `${ copyEl.clientWidth }px`;
			const styles = getComputedStyle( measureEl );
			const fontSize = parseFloat( styles.fontSize ) || 12;
			const lineHeight =
				parseFloat( styles.lineHeight ) || fontSize * 1.4;
			setPrefix(
				fitPrefix( measureEl, headerText, readMore, lineHeight * 3 + 1 )
			);
		};

		update();
		const observer = new ResizeObserver( update );
		observer.observe( copyEl );
		return () => observer.disconnect();
	}, [ expanded, headerText, readMore ] );

	let tail: string | null = null;
	if ( truncated ) {
		tail = '… ';
	} else if ( expanded ) {
		tail = ' ';
	}

	return (
		<section className="popups-companion__header">
			<div className="popups-companion__hero-copy" ref={ copyRef }>
				<div className="popups-companion__hero-heading">
					<h2 className="popups-companion__title">
						<span
							className="popups-companion__title-icon"
							aria-hidden
						>
							<Icon icon={ sparkle } size={ 16 } />
						</span>
						{ t( 'companion.header.title' ) }
					</h2>
					<Badge size="small">
						{ formatLastScannedAt(
							lastScannedAt ?? null,
							Boolean( scanning )
						) }
					</Badge>
				</div>
				<p
					className="popups-companion__hero-text popups-companion__hero-text-measure"
					ref={ measureRef }
					aria-hidden
				/>
				<p className="popups-companion__hero-text">
					{ truncated ? prefix : headerText }
					{ tail }
					{ ( truncated || expanded ) && (
						<button
							type="button"
							className="popups-companion__more"
							aria-expanded={ expanded }
							onClick={ () =>
								setExpanded( ( current ) => ! current )
							}
						>
							{ moreLabel }
						</button>
					) }
				</p>
			</div>
			<div className="popups-companion__tools">
				<Button
					onClick={ onToggleMode }
					variant={ mode === 'chat' ? 'primary' : 'secondary' }
					icon={ comment }
				>
					{ mode === 'chat'
						? t( 'companion.header.suggestions' )
						: t( 'companion.header.chat' ) }
				</Button>
			</div>
		</section>
	);
}
