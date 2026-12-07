import {
	Icon,
	box,
	calendar,
	cart,
	caution,
	chartBar,
	currencyDollar,
	envelope,
	people,
	percent,
	published,
} from '@wordpress/icons';
import type { CompanionSignal } from '@core/types/companion';
import {
	confidenceLabel,
	impactLabel,
	signalTypeLabel,
} from '@ui/companion/labels';
import { Badge, Button, Tooltip, type BadgeTone } from '@ui/kit';
import { t } from '@ui/i18n';

function typeIcon( type: string ) {
	switch ( type ) {
		case 'cart_abandonment':
			return cart;
		case 'conversion':
			return chartBar;
		case 'aov':
			return currencyDollar;
		case 'low_stock':
			return box;
		case 'retention':
			return people;
		case 'margin':
			return percent;
		case 'list_growth':
			return envelope;
		case 'campaign_status':
			return published;
		case 'seasonal':
			return calendar;
		default:
			return caution;
	}
}

export function impactTone( impact: string ): BadgeTone {
	if ( impact === 'high' ) {
		return 'critical';
	}
	if ( impact === 'medium' ) {
		return 'warning';
	}
	return 'info';
}

function iconToneClass( type: string ): string {
	if ( type === 'cart_abandonment' ) {
		return 'popups-companion__signal-icon--risk';
	}
	if ( type === 'conversion' ) {
		return 'popups-companion__signal-icon--conversion';
	}
	return 'popups-companion__signal-icon--neutral';
}

export function SignalCard( {
	signal,
	featured = false,
	selected,
	done,
	onReview,
	onQuickApprove,
	onOpenCampaign,
	onStartExperiment,
}: {
	signal: CompanionSignal;
	featured?: boolean;
	selected: boolean;
	done: boolean;
	onReview: () => void;
	onQuickApprove: () => void;
	onOpenCampaign?: () => void;
	onStartExperiment?: () => void;
} ) {
	const isCampaignStatus = signal.type === 'campaign_status';
	const hasOffers = ( signal.offer_ids?.length ?? 0 ) > 0;
	const visibleChips = signal.chips.slice( 0, 3 );
	const extraChips = signal.chips.length - visibleChips.length;

	return (
		// The whole card opens the evidence for a mouse, as in the Shopify app; keyboard
		// users get the Review button, so the card itself is not a nested control.
		// eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
		<div
			className={ [
				'popups-companion__signal-card',
				featured ? 'is-featured' : '',
				selected ? 'is-selected' : '',
				done ? 'is-done' : '',
			]
				.filter( Boolean )
				.join( ' ' ) }
			onClick={ onReview }
		>
			<div className="popups-companion__signal-body">
				<div className="popups-companion__signal-meta">
					<span
						className={ `popups-companion__signal-icon ${ iconToneClass(
							signal.type
						) }` }
						aria-hidden
					>
						<Icon icon={ typeIcon( signal.type ) } size={ 16 } />
					</span>
					<Badge>
						{ signalTypeLabel( signal.type, signal.need ) }
					</Badge>
					<Badge tone={ impactTone( signal.impact ) }>
						{ impactLabel( signal.impact ) }
					</Badge>
					{ /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- keeps the tooltip from opening the card. */ }
					<span
						className="popups-companion__confidence"
						onClick={ ( event ) => event.stopPropagation() }
					>
						<Tooltip
							content={ t(
								'companion.signal.confidenceTooltip'
							) }
						>
							{ confidenceLabel( signal.confidence ) }
						</Tooltip>
					</span>
				</div>
				<div className="popups-companion__signal-copy">
					<h3
						className={ `popups-companion__signal-title${
							featured ? ' is-featured' : ''
						}` }
					>
						{ signal.title }
					</h3>
					<p className="popups-companion__finding">
						{ signal.reason }
					</p>
				</div>
				{ visibleChips.length > 0 && (
					<div className="popups-companion__chips">
						{ visibleChips.map( ( chip ) => (
							<span
								key={ chip }
								className="popups-companion__chip"
							>
								{ chip }
							</span>
						) ) }
						{ extraChips > 0 && (
							<span className="popups-companion__chip">
								+{ extraChips }
							</span>
						) }
					</div>
				) }
				{ signal.hint && (
					<p className="popups-companion__finding">{ signal.hint }</p>
				) }
				{ /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- only stops the card's click. */ }
				<div
					className="popups-companion__signal-actions"
					onClick={ ( event ) => event.stopPropagation() }
				>
					<Button variant="primary" size="slim" onClick={ onReview }>
						{ t( 'companion.signal.review' ) }
					</Button>
					{ isCampaignStatus && onOpenCampaign && (
						<Button size="slim" onClick={ onOpenCampaign }>
							{ t( 'companion.signal.campaignDetail' ) }
						</Button>
					) }
					{ ! isCampaignStatus && hasOffers && (
						<Button size="slim" onClick={ onQuickApprove }>
							{ t( 'companion.signal.approveOffers' ) }
						</Button>
					) }
					{ isCampaignStatus && hasOffers && (
						<Button size="slim" onClick={ onQuickApprove }>
							{ t( 'companion.signal.redesignOffers' ) }
						</Button>
					) }
					{ onStartExperiment && (
						<Button size="slim" onClick={ onStartExperiment }>
							{ t( 'companion.signal.startExperiment' ) }
						</Button>
					) }
				</div>
			</div>
		</div>
	);
}
