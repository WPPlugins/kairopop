import { getFormatLocale } from '@core/i18n';
import { useCampaignLift } from '@core/hooks/use-campaigns';
import type { CampaignLift, LiftGroup } from '@core/types/campaign';
import { formatNumber } from '@ui/format';
import { t } from '@ui/i18n';

function formatRate( rate: number ): string {
	return new Intl.NumberFormat( getFormatLocale(), {
		style: 'percent',
		maximumFractionDigits: 2,
	} ).format( rate );
}

function formatPoints( value: number ): string {
	const points = new Intl.NumberFormat( getFormatLocale(), {
		maximumFractionDigits: 2,
	} ).format( value * 100 );
	return value > 0 ? `+${ points }` : points;
}

function formatMoney( amount: number, currency: string | null ): string {
	return new Intl.NumberFormat( getFormatLocale(), {
		...( currency ? { style: 'currency', currency } : {} ),
		maximumFractionDigits: 0,
	} ).format( amount );
}

/** Incremental orders from the held-back control group, for the campaign detail. */
export function LiftPanel( {
	campaignId,
	currency,
}: {
	campaignId: string;
	currency: string | null;
} ) {
	const lift = useCampaignLift( campaignId );
	if ( ! lift.data || ! lift.data.plan_allows ) {
		return null;
	}
	return <LiftCard lift={ lift.data } currency={ currency } />;
}

function LiftCard( {
	lift,
	currency,
}: {
	lift: CampaignLift;
	currency: string | null;
} ) {
	function group( label: string, data: LiftGroup ) {
		return (
			<div className="popups-content__experiment-arm">
				<strong>{ label }</strong>
				<span className="popups-content__experiment-rate">
					{ formatRate( data.rate ) }
				</span>
				<span className="popups-content__experiment-meta">
					{ t( 'flow.lift.groupMeta', {
						ordering: formatNumber( data.ordering_visitors ),
						visitors: formatNumber( data.visitors ),
					} ) }
				</span>
			</div>
		);
	}

	let summary: string;
	if ( lift.holdout_percent === 0 ) {
		summary = t( 'flow.lift.off' );
	} else if ( ! lift.ready ) {
		summary = t( 'flow.lift.collecting', {
			visitors: formatNumber( lift.holdout.visitors ),
			target: formatNumber( lift.min_holdout_visitors ),
			percent: lift.holdout_percent,
		} );
	} else if ( lift.significant && ( lift.lift ?? 0 ) > 0 ) {
		summary = t( 'flow.lift.positive', {
			orders: formatNumber( Math.round( lift.incremental_orders ?? 0 ) ),
			revenue: formatMoney( lift.incremental_revenue ?? 0, currency ),
			points: formatPoints( lift.lift ?? 0 ),
		} );
	} else if ( lift.significant ) {
		summary = t( 'flow.lift.negative', {
			points: formatPoints( lift.lift ?? 0 ),
		} );
	} else {
		summary = t( 'flow.lift.unclear', {
			low: formatPoints( lift.ci_low ?? 0 ),
			high: formatPoints( lift.ci_high ?? 0 ),
		} );
	}

	return (
		<div className="popups-content__card" style={ { marginTop: 14 } }>
			<div className="popups-content__section-head">
				<h3>{ t( 'flow.lift.heading' ) }</h3>
				<span className="popups-content__section-meta">
					{ lift.holdout_percent > 0
						? t( 'flow.lift.share', {
								percent: lift.holdout_percent,
							} )
						: '' }
				</span>
			</div>
			{ lift.holdout_percent > 0 ? (
				<div className="popups-content__experiment-arms">
					{ group( t( 'flow.lift.groups.exposed' ), lift.exposed ) }
					{ group( t( 'flow.lift.groups.holdout' ), lift.holdout ) }
				</div>
			) : null }
			<p className="popups-content__field-hint" role="status">
				{ summary }
			</p>
		</div>
	);
}
