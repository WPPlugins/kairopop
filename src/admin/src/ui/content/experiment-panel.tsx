import { errorMessage } from '@core/api/error-message';
import { getFormatLocale } from '@core/i18n';
import {
	useCampaignExperiment,
	useFinishExperiment,
} from '@core/hooks/use-campaigns';
import type {
	CampaignExperiment,
	ExperimentArm,
	ExperimentArmResult,
} from '@core/types/campaign';
import { formatNumber } from '@ui/format';
import { t } from '@ui/i18n';

function formatRate( rate: number ): string {
	return new Intl.NumberFormat( getFormatLocale(), {
		style: 'percent',
		maximumFractionDigits: 1,
	} ).format( rate );
}

function armLabel( arm: ExperimentArm ): string {
	return arm === 'control'
		? t( 'flow.experiment.arms.control' )
		: t( 'flow.experiment.arms.challenger' );
}

function metricLabel( metric: string ): string {
	switch ( metric ) {
		case 'leads':
			return t( 'flow.experiment.metrics.leads' );
		case 'engagement':
			return t( 'flow.experiment.metrics.engagement' );
		case 'orders':
			return t( 'flow.experiment.metrics.orders' );
		default:
			return metric;
	}
}

/** A/B test status for the campaign detail: both arms side by side and the merchant's decision. */
export function ExperimentPanel( { campaignId }: { campaignId: string } ) {
	const experiment = useCampaignExperiment( campaignId );
	if ( ! experiment.data ) {
		return null;
	}
	return <ExperimentCard experiment={ experiment.data } />;
}

function ExperimentCard( { experiment }: { experiment: CampaignExperiment } ) {
	const finish = useFinishExperiment();
	const evaluation = experiment.evaluation;
	const running = experiment.status === 'running';
	let winnerArm: ExperimentArm | null = null;
	if ( experiment.winner_campaign_id === experiment.control_campaign_id ) {
		winnerArm = 'control';
	} else if (
		experiment.winner_campaign_id === experiment.challenger_campaign_id
	) {
		winnerArm = 'challenger';
	}

	function arm(
		name: ExperimentArm,
		result: ExperimentArmResult | undefined
	) {
		const leading = evaluation?.winner === name;
		return (
			<div
				className={ `popups-content__experiment-arm${
					leading ? ' is-leading' : ''
				}` }
			>
				<strong>
					{ armLabel( name ) }
					{ experiment.arm === name
						? ` · ${ t( 'flow.experiment.thisCampaign' ) }`
						: '' }
				</strong>
				<span className="popups-content__experiment-rate">
					{ result ? formatRate( result.rate ) : '—' }
				</span>
				<span className="popups-content__experiment-meta">
					{ t( 'flow.experiment.armMeta', {
						conversions: formatNumber( result?.conversions ?? 0 ),
						shown: formatNumber( result?.shown ?? 0 ),
					} ) }
				</span>
			</div>
		);
	}

	let status: string;
	if ( ! running ) {
		status = winnerArm
			? t( 'flow.experiment.kept', { arm: armLabel( winnerArm ) } )
			: t( 'flow.experiment.stopped' );
	} else if ( evaluation?.state === 'winner' && evaluation.winner ) {
		status = t( 'flow.experiment.winner', {
			arm: armLabel( evaluation.winner ),
			lift:
				evaluation.lift !== null
					? formatRate( Math.abs( evaluation.lift ) )
					: '—',
		} );
	} else if ( evaluation?.state === 'no_difference' ) {
		status = t( 'flow.experiment.noDifference', {
			days: evaluation.days_running,
		} );
	} else {
		status = t( 'flow.experiment.collecting', {
			shown: formatNumber(
				Math.min(
					evaluation?.control.shown ?? 0,
					evaluation?.challenger.shown ?? 0
				)
			),
			target: formatNumber( evaluation?.min_shown_per_arm ?? 0 ),
		} );
	}

	const decide = ( keep: ExperimentArm | null ) =>
		finish.mutate( { experimentId: experiment.id, keep } );
	const keepClass = ( name: ExperimentArm ) =>
		`popups-content__btn ${
			evaluation?.winner === name
				? 'popups-content__btn--primary'
				: 'popups-content__btn--ghost'
		}`;

	return (
		<div
			className="popups-content__card popups-content__experiment"
			style={ { marginTop: 14 } }
		>
			<div className="popups-content__section-head">
				<h3>{ t( 'flow.experiment.heading' ) }</h3>
				<span className="popups-content__section-meta">
					{ evaluation ? metricLabel( evaluation.metric ) : '' }
				</span>
			</div>
			<div className="popups-content__experiment-arms">
				{ arm( 'control', evaluation?.control ) }
				{ arm( 'challenger', evaluation?.challenger ) }
			</div>
			<p className="popups-content__field-hint" role="status">
				{ status }
			</p>
			{ running ? (
				<div className="popups-content__field-actions">
					<button
						type="button"
						className={ keepClass( 'challenger' ) }
						disabled={ finish.isPending }
						onClick={ () => decide( 'challenger' ) }
					>
						{ t( 'flow.experiment.keepChallenger' ) }
					</button>
					<button
						type="button"
						className={ keepClass( 'control' ) }
						disabled={ finish.isPending }
						onClick={ () => decide( 'control' ) }
					>
						{ t( 'flow.experiment.keepControl' ) }
					</button>
					<button
						type="button"
						className="popups-content__btn popups-content__btn--ghost"
						disabled={ finish.isPending }
						onClick={ () => decide( null ) }
					>
						{ t( 'flow.experiment.stop' ) }
					</button>
				</div>
			) : null }
			{ finish.error ? (
				<p className="popups-content__form-error" role="alert">
					{ errorMessage( finish.error ) }
				</p>
			) : null }
		</div>
	);
}
