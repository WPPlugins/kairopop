import type { CompanionSignal } from '@core/types/companion';
import { SignalCard } from '@ui/companion/signal-card';
import { t } from '@ui/i18n';

export function SignalList( {
	signals,
	selectedSignalId,
	acceptedSignalIds,
	onReview,
	onQuickApprove,
	onOpenCampaign,
	onStartExperiment,
}: {
	signals: CompanionSignal[];
	selectedSignalId?: string | null;
	acceptedSignalIds: Set< string >;
	onReview: ( signal: CompanionSignal ) => void;
	onQuickApprove: ( signal: CompanionSignal ) => void;
	onOpenCampaign?: ( signal: CompanionSignal ) => void;
	/** Weak campaign cards offer their redesigns as an A/B test (paid plans). */
	onStartExperiment?: ( signal: CompanionSignal ) => void;
} ) {
	const sorted = [ ...signals ].sort( ( a, b ) => b.priority - a.priority );

	if ( sorted.length === 0 ) {
		return (
			<p className="popups-companion__empty">
				{ t( 'companion.feed.emptyBody' ) }
			</p>
		);
	}

	return (
		<div className="popups-companion__section">
			<div className="popups-companion__section-head">
				<h3 className="popups-companion__section-title">
					{ t( 'companion.feed.foundForYou' ) }
					<span className="popups-companion__section-count">
						{ ` · ${ sorted.length }` }
					</span>
				</h3>
			</div>
			<div className="popups-companion__signal-list">
				{ sorted.map( ( signal ) => (
					<SignalCard
						key={ signal.id }
						signal={ signal }
						featured={
							signal.impact === 'high' &&
							! acceptedSignalIds.has( signal.id )
						}
						selected={ signal.id === selectedSignalId }
						done={ acceptedSignalIds.has( signal.id ) }
						onReview={ () => onReview( signal ) }
						onQuickApprove={ () => onQuickApprove( signal ) }
						onOpenCampaign={
							onOpenCampaign &&
							signal.type === 'campaign_status' &&
							signal.campaign_id
								? () => onOpenCampaign( signal )
								: undefined
						}
						onStartExperiment={
							onStartExperiment &&
							signal.type === 'campaign_status' &&
							signal.campaign_id &&
							! signal.experiment_id &&
							( signal.offer_ids?.length ?? 0 ) > 0
								? () => onStartExperiment( signal )
								: undefined
						}
					/>
				) ) }
			</div>
		</div>
	);
}
