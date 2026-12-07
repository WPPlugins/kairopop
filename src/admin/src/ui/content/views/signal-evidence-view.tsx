import { useMemo } from '@wordpress/element';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import { useCampaigns } from '@core/hooks/use-campaigns';
import { TRIGGER_OPTIONS, type Campaign } from '@core/types/campaign';
import type {
	CompanionSignal,
	EvidenceFunnelStep,
	EvidenceMetric,
	EvidenceSample,
} from '@core/types/companion';
import {
	campaignStatusLabel,
	impactLabel,
	urgencyLabel,
} from '@ui/companion/labels';
import { NextActionLabel } from '@ui/content/next-action-label';
import { WorkspaceHead } from '@ui/content/workspace-head';
import { optionLabel } from '@ui/flow/option-label';
import { formatRelative } from '@ui/format';
import { Button } from '@ui/kit';
import { t } from '@ui/i18n';

function asSamples( raw: unknown[] | undefined ): EvidenceSample[] {
	if ( ! raw?.length ) {
		return [];
	}
	return raw.map( ( item ) => {
		if ( ! item || typeof item !== 'object' ) {
			return {};
		}
		const row = item as Record< string, unknown >;
		return {
			title: typeof row.title === 'string' ? row.title : undefined,
			detail: typeof row.detail === 'string' ? row.detail : undefined,
			ago: typeof row.ago === 'string' ? row.ago : undefined,
		};
	} );
}

function MetricGrid( {
	metrics,
}: {
	metrics: Array< Omit< EvidenceMetric, 'tone' > & { tone: string } >;
} ) {
	if ( ! metrics.length ) {
		return null;
	}
	return (
		<div className="popups-content__evidence-metrics">
			{ metrics.map( ( m ) => (
				<div
					key={ m.label }
					className={ `popups-content__metric ${ m.tone }` }
				>
					<div className="popups-content__metric-k">{ m.label }</div>
					<div className="popups-content__metric-v">{ m.value }</div>
				</div>
			) ) }
		</div>
	);
}

function FunnelCard( {
	heading,
	funnel,
	className,
}: {
	heading: string;
	funnel: EvidenceFunnelStep[];
	className?: string;
} ) {
	if ( ! funnel.length ) {
		return null;
	}
	const maxFunnel = Math.max( ...funnel.map( ( f ) => f.value ) );
	return (
		<div
			className={ [ 'popups-content__card', className ]
				.filter( Boolean )
				.join( ' ' ) }
		>
			<h3>{ heading }</h3>
			<div className="popups-content__funnel">
				{ funnel.map( ( step ) => {
					const w = maxFunnel
						? Math.max( 8, ( step.value / maxFunnel ) * 100 )
						: 0;
					return (
						<div
							key={ step.label }
							className="popups-content__funnel-row"
						>
							<span>{ step.label }</span>
							<div className="popups-content__funnel-track">
								<i style={ { width: `${ w }%` } } />
							</div>
							<span className="popups-content__funnel-val">
								{ step.value }
							</span>
						</div>
					);
				} ) }
			</div>
		</div>
	);
}

function SamplesCard( {
	heading,
	samples,
}: {
	heading: string;
	samples: EvidenceSample[];
} ) {
	if ( ! samples.length ) {
		return null;
	}
	return (
		<div className="popups-content__card">
			<h3>{ heading }</h3>
			<ul className="popups-content__sample-list">
				{ samples.map( ( sample, i ) => (
					<li key={ `${ sample.title ?? 'sample' }-${ i }` }>
						<div>
							<strong>{ sample.title }</strong>
							<br />
							<span>{ sample.detail }</span>
						</div>
						{ sample.ago ? (
							<span className="popups-content__sample-ago">
								{ sample.ago }
							</span>
						) : null }
					</li>
				) ) }
			</ul>
		</div>
	);
}

function DiagnosticEvidence( { signal }: { signal: CompanionSignal } ) {
	const { approveSignal, goBack } = useCampaignFlow();
	const ev = signal.evidence;
	const reasons = ev?.reasons?.length
		? ev.reasons
		: [ signal.reason ].filter( Boolean );
	const samples = asSamples( ev?.samples );
	const funnel = ev?.funnel ?? [];
	const showPair = funnel.length > 0 || samples.length > 0;

	return (
		<div className="popups-content__body">
			<WorkspaceHead
				kicker={ t( 'flow.signal.kicker' ) }
				title={ ev?.headline || signal.title }
				description={ ev?.summary || signal.reason }
				onBack={ goBack }
			/>

			<div className="popups-content__evidence-pills">
				<span className="popups-content__pill">
					{ t( 'companion.signal.confidenceShort', {
						percent: Math.round( signal.confidence * 100 ),
					} ) }
				</span>
				<span className="popups-content__pill">
					{ impactLabel( signal.impact ) }
				</span>
				<span className="popups-content__pill">
					{ urgencyLabel( signal.urgency ) }
				</span>
				{ ev?.data_window ? (
					<span className="popups-content__pill is-muted">
						{ ev.data_window }
					</span>
				) : null }
			</div>

			{ reasons.length ? (
				<div className="popups-content__card popups-content__evidence-reasons-card">
					<h3>{ t( 'flow.signal.reasons' ) }</h3>
					<ul className="popups-content__evidence-reasons">
						{ reasons.map( ( reason ) => (
							<li key={ reason }>{ reason }</li>
						) ) }
					</ul>
					{ signal.hint ? (
						<p className="popups-content__evidence-hint">
							<span>{ t( 'flow.signal.suggestion' ) }</span>{ ' ' }
							{ signal.hint }
						</p>
					) : null }
				</div>
			) : null }

			<MetricGrid metrics={ ev?.metrics ?? [] } />

			{ showPair ? (
				<div className="popups-content__grid-2">
					<FunnelCard
						heading={ t( 'flow.signal.funnel' ) }
						funnel={ funnel }
					/>
					<SamplesCard
						heading={ t( 'flow.signal.samples' ) }
						samples={ samples }
					/>
				</div>
			) : null }

			{ ( signal.offer_ids?.length ?? 0 ) > 0 ? (
				<div className="popups-content__tab-actions">
					<Button variant="primary" onClick={ approveSignal }>
						<NextActionLabel>
							{ t( 'flow.signal.approve' ) }
						</NextActionLabel>
					</Button>
				</div>
			) : null }
		</div>
	);
}

function badgeTone( status: string ): string {
	if ( status === 'active' ) {
		return 'good';
	}
	return status === 'paused' ? 'warn' : 'neutral';
}

function CampaignStatusEvidence( {
	signal,
	campaign,
}: {
	signal: CompanionSignal;
	campaign: Campaign | null;
} ) {
	const { goBack, openCampaignDetail } = useCampaignFlow();
	const ev = signal.evidence;
	const funnel = ev?.funnel ?? [];
	const status = campaign?.status ?? '';
	const format = campaign?.config.format ?? '';
	const trigger = campaign?.config.trigger ?? '';
	const triggerOpt = TRIGGER_OPTIONS.find( ( opt ) => opt.value === trigger );

	return (
		<div className="popups-content__body">
			<WorkspaceHead
				kicker={ t( 'companion.signal.type.campaign_status' ) }
				title={ campaign?.title || ev?.headline || signal.title }
				description={ ev?.summary || signal.reason }
				onBack={ goBack }
			/>

			{ campaign ? (
				<div className="popups-content__campaign-detail-meta">
					<span
						className={ `popups-content__badge popups-content__badge--${ badgeTone(
							status
						) }` }
					>
						{ campaignStatusLabel( status ) }
					</span>
					<span className="popups-content__chip">
						{ format === 'gamified'
							? t( 'flow.solutions.gamified' )
							: t( 'flow.solutions.standard' ) }
					</span>
					{ trigger ? (
						<span className="popups-content__chip">
							{ triggerOpt
								? optionLabel( triggerOpt.labelKey )
								: trigger }
						</span>
					) : null }
					<span className="popups-content__section-meta">
						{ t( 'flow.signal.updated', {
							when:
								formatRelative( campaign.updated_at ?? null ) ??
								'—',
						} ) }
					</span>
				</div>
			) : null }

			<MetricGrid metrics={ ev?.metrics ?? [] } />

			<FunnelCard
				className="popups-content__campaign-funnel"
				heading={ t( 'flow.detail.funnelHeading' ) }
				funnel={ funnel }
			/>

			{ campaign ? (
				<div className="popups-content__tab-actions">
					<Button
						variant="primary"
						onClick={ () => openCampaignDetail( campaign ) }
					>
						<NextActionLabel>
							{ t( 'flow.signal.openCampaignDetail' ) }
						</NextActionLabel>
					</Button>
				</div>
			) : null }
		</div>
	);
}

export function SignalEvidenceView( { signal }: { signal: CompanionSignal } ) {
	const campaigns = useCampaigns( signal.type === 'campaign_status' );
	const linkedCampaign = useMemo( () => {
		if ( ! signal.campaign_id ) {
			return null;
		}
		return (
			( campaigns.data ?? [] ).find(
				( c ) => c.id === signal.campaign_id
			) ?? null
		);
	}, [ campaigns.data, signal.campaign_id ] );

	if ( signal.type === 'campaign_status' ) {
		return (
			<CampaignStatusEvidence
				signal={ signal }
				campaign={ linkedCampaign }
			/>
		);
	}
	return <DiagnosticEvidence signal={ signal } />;
}
