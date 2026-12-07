import { Dropdown } from '@wordpress/components';
import { useEffect, useMemo, useState } from '@wordpress/element';
import { formatMoney } from '@core/amounts';
import { duplicateConflict } from '@core/api/campaigns';
import { errorMessage } from '@core/api/error-message';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import {
	useArchiveCampaign,
	useCampaignLeads,
	useDuplicateCampaign,
	useExportCampaignLeads,
	useFetchCampaign,
	useOfferDesigns,
	usePauseCampaign,
	usePublishCampaign,
	useRenameCampaign,
	useUnarchiveCampaign,
} from '@core/hooks/use-campaigns';
import { useCompanionFeed } from '@core/hooks/use-companion';
import {
	AUDIENCE_OPTIONS,
	campaignName,
	SCHEDULE_OPTIONS,
	THRESHOLD_TRIGGERS,
	TRIGGER_OPTIONS,
	type CampaignLead,
	type DuplicateCampaignConflict,
} from '@core/types/campaign';
import { campaignStatusLabel } from '@ui/companion/labels';
import { DuplicateNotice } from '@ui/content/duplicate-notice';
import { ExperimentPanel } from '@ui/content/experiment-panel';
import { LiftPanel } from '@ui/content/lift-panel';
import { WorkspaceHead } from '@ui/content/workspace-head';
import { optionLabel } from '@ui/flow/option-label';
import { formatNumber } from '@ui/format';
import { Button, TextField } from '@ui/kit';
import { t } from '@ui/i18n';

function labelOf(
	options: ReadonlyArray< { value: string; labelKey: string } >,
	value: string | null | undefined
): string {
	const option = options.find( ( item ) => item.value === value );
	return option ? optionLabel( option.labelKey ) : value || '—';
}

export function CampaignDetailView() {
	const {
		selectedCampaign,
		setSelectedCampaign,
		openCampaignDetail,
		reopenDraft,
		goBack,
		pushAssistant,
	} = useCampaignFlow();
	const leads = useCampaignLeads(
		selectedCampaign?.id,
		Boolean( selectedCampaign )
	);
	const companion = useCompanionFeed( Boolean( selectedCampaign ) );
	const pause = usePauseCampaign();
	const publish = usePublishCampaign();
	const exportLeads = useExportCampaignLeads();
	const rename = useRenameCampaign();
	const archive = useArchiveCampaign();
	const unarchive = useUnarchiveCampaign();
	const copy = useDuplicateCampaign();
	const fetchCampaign = useFetchCampaign();
	const [ conflict, setConflict ] =
		useState< DuplicateCampaignConflict | null >( null );
	const [ nameDraft, setNameDraft ] = useState< string | null >( null );
	const [ error, setError ] = useState< string | null >( null );

	// Opening another campaign (e.g. a duplicate's twin) reuses this view.
	useEffect( () => {
		setNameDraft( null );
		setConflict( null );
	}, [ selectedCampaign?.id ] );

	const designs = useOfferDesigns(
		selectedCampaign?.offer_id || selectedCampaign?.config.offer_id,
		Boolean( selectedCampaign )
	);

	const stats = leads.data?.stats;
	const rows = leads.data?.leads ?? [];
	const total = leads.data?.total ?? 0;
	const secondStep = leads.data?.second_step ?? null;
	const codeStats = leads.data?.unique_codes ?? null;
	const hasStepColumns =
		Boolean( secondStep ) ||
		rows.some( ( lead ) => lead.phone || lead.answer );
	const metrics = stats?.metrics;
	const funnel = useMemo( () => stats?.funnel ?? [], [ stats ] );
	const maxFunnel = funnel.length
		? Math.max( ...funnel.map( ( f ) => f.value ) )
		: 0;

	if ( ! selectedCampaign ) {
		return (
			<div className="popups-content__body">
				<p className="popups-content__selected-hint">
					{ t( 'flow.config.missingDraft' ) }
				</p>
			</div>
		);
	}

	const campaign = selectedCampaign;
	const cfg = campaign.config;
	const design =
		( designs.data ?? [] ).find( ( item ) => item.id === cfg.design_id ) ??
		( designs.data ?? [] ).find( ( item ) => item.default ) ??
		null;
	const threshold =
		THRESHOLD_TRIGGERS.includes( cfg.trigger ) &&
		cfg.threshold_amount &&
		cfg.threshold_currency
			? formatMoney( cfg.threshold_amount, cfg.threshold_currency )
			: null;
	const settings: Array< {
		key: string;
		label: string;
		value: string;
		code?: boolean;
	} > = [
		{
			key: 'headline',
			label: t( 'flow.config.fields.headline' ),
			value: cfg.headline || '—',
		},
		{
			key: 'incentive',
			label: t( 'flow.config.fields.incentive' ),
			value: cfg.incentive || '—',
		},
		{
			key: 'cta',
			label: t( 'flow.config.fields.cta' ),
			value: cfg.cta || '—',
		},
		{
			key: 'ctaUrl',
			label: t( 'flow.config.fields.ctaUrl' ),
			value: cfg.cta_url || '—',
			code: Boolean( cfg.cta_url ),
		},
		...( threshold
			? [
					{
						key: 'threshold',
						label: t( 'flow.config.fields.threshold' ),
						value: threshold,
					},
				]
			: [] ),
		{
			key: 'schedule',
			label: t( 'flow.config.fields.schedule' ),
			value: labelOf( SCHEDULE_OPTIONS, cfg.schedule ),
		},
		{
			key: 'audience',
			label: t( 'flow.config.fields.audience' ),
			value: labelOf( AUDIENCE_OPTIONS, cfg.audience ),
		},
		{
			key: 'discount',
			label: t( 'wordpress.campaignDetailView.coupon' ),
			value:
				campaign.discount_code ||
				t( 'wordpress.campaignDetailView.noCoupon' ),
			code: Boolean( campaign.discount_code ),
		},
		{
			key: 'design',
			label: t( 'flow.detail.design' ),
			value: design?.name || '—',
		},
	];

	async function handleExportLeads() {
		setError( null );
		try {
			await exportLeads.mutateAsync( campaign.id );
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	async function handlePause() {
		setError( null );
		try {
			const updated = await pause.mutateAsync( campaign.id );
			setSelectedCampaign( updated );
			pushAssistant(
				t( 'flow.detail.pausedAssistant', {
					title: campaignName( updated ),
				} )
			);
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	async function handleResume( allowDuplicate = false ) {
		setError( null );
		setConflict( null );
		try {
			const result = await publish.mutateAsync( {
				id: campaign.id,
				allowDuplicate,
			} );
			setSelectedCampaign( result.campaign );
			pushAssistant(
				t( 'flow.detail.resumedAssistant', {
					title: campaignName( result.campaign ),
				} )
			);
		} catch ( err ) {
			const twin = duplicateConflict( err );
			if ( twin ) {
				setConflict( twin );
			} else {
				setError( errorMessage( err ) );
			}
		}
	}

	async function handleOpenTwin() {
		if ( ! conflict ) {
			return;
		}
		try {
			const twin = await fetchCampaign( conflict.campaign_id );
			setConflict( null );
			openCampaignDetail( twin );
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	async function handleCopy() {
		setError( null );
		try {
			const draft = await copy.mutateAsync( campaign.id );
			pushAssistant(
				t( 'flow.detail.copiedAssistant', {
					title: campaignName( draft ),
				} )
			);
			reopenDraft( draft );
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	async function handleRename() {
		if ( nameDraft === null || ! nameDraft.trim() ) {
			return;
		}
		setError( null );
		try {
			const updated = await rename.mutateAsync( {
				id: campaign.id,
				name: nameDraft.trim(),
			} );
			setSelectedCampaign( updated );
			setNameDraft( null );
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	async function handleArchive() {
		setError( null );
		try {
			const updated = await archive.mutateAsync( campaign.id );
			setSelectedCampaign( updated );
			pushAssistant(
				t( 'flow.detail.archivedAssistant', {
					title: campaignName( updated ),
				} )
			);
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	async function handleUnarchive() {
		setError( null );
		try {
			const updated = await unarchive.mutateAsync( campaign.id );
			setSelectedCampaign( updated );
			pushAssistant(
				t( 'flow.detail.unarchivedAssistant', {
					title: campaignName( updated ),
				} )
			);
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	return (
		<div className="popups-content__body">
			<WorkspaceHead
				kicker={ t( 'flow.detail.kicker' ) }
				title={ `#${ campaign.number } · ${ campaignName( campaign ) }` }
				description={ stats?.summary || t( 'flow.detail.description' ) }
				onBack={ goBack }
			/>

			{ nameDraft === null ? (
				<div>
					<Button
						variant="plain"
						onClick={ () =>
							setNameDraft( campaignName( campaign ) )
						}
					>
						{ t( 'flow.detail.rename' ) }
					</Button>
				</div>
			) : (
				<form
					className="popups-content__detail-rename"
					onSubmit={ ( event ) => {
						event.preventDefault();
						void handleRename();
					} }
				>
					<TextField
						label={ t( 'flow.detail.renameLabel' ) }
						value={ nameDraft }
						onChange={ setNameDraft }
						maxLength={ 120 }
						focusOnMount
					/>
					<Button
						variant="primary"
						submit
						loading={ rename.isPending }
						disabled={ ! nameDraft.trim() }
					>
						{ t( 'flow.detail.renameSave' ) }
					</Button>
					<Button onClick={ () => setNameDraft( null ) }>
						{ t( 'flow.detail.renameCancel' ) }
					</Button>
				</form>
			) }

			{ campaign.status === 'archived' ? (
				<p className="popups-content__archived-notice">
					{ t( 'flow.detail.archivedNotice' ) }
				</p>
			) : null }

			<div className="popups-content__detail-meta">
				<span>
					{ t( 'flow.detail.status' ) }:{ ' ' }
					<strong>{ campaignStatusLabel( campaign.status ) }</strong>
				</span>
				<span className="popups-content__detail-trigger">
					{ t( 'flow.detail.trigger' ) }:{ ' ' }
					<strong>{ labelOf( TRIGGER_OPTIONS, cfg.trigger ) }</strong>
					<Dropdown
						className="kairopop-detail-settings"
						contentClassName="kairopop-popover"
						// Focus moves into the popover so Escape closes it.
						popoverProps={ {
							placement: 'bottom-start',
							focusOnMount: true,
						} }
						renderToggle={ ( { isOpen, onToggle } ) => (
							<Button
								variant="plain"
								pressed={ isOpen }
								onClick={ onToggle }
							>
								{ t( 'flow.detail.viewSettings' ) }
							</Button>
						) }
						renderContent={ () => (
							<div className="popups-content__settings-popover">
								<h3>{ t( 'flow.detail.settingsHeading' ) }</h3>
								<div className="popups-content__summary-grid">
									{ settings.map( ( item ) => (
										<div key={ item.key }>
											<strong>{ item.label }</strong>
											<span>
												{ item.code ? (
													<code>{ item.value }</code>
												) : (
													item.value
												) }
											</span>
										</div>
									) ) }
								</div>
							</div>
						) }
					/>
				</span>
			</div>

			{ metrics?.length ? (
				<div className="popups-content__metric-grid">
					{ metrics.map( ( m ) => (
						<div
							key={ m.label }
							className={ `popups-content__metric tone-${ m.tone }` }
						>
							<span className="popups-content__metric-label">
								{ m.label }
							</span>
							<span className="popups-content__metric-value">
								{ m.value }
							</span>
						</div>
					) ) }
				</div>
			) : (
				<div className="popups-content__summary-grid">
					<div>
						<strong>{ t( 'flow.detail.stats.shown' ) }</strong>
						<span>
							{ stats ? formatNumber( stats.popup_shown ) : '—' }
						</span>
					</div>
					<div>
						<strong>{ t( 'flow.detail.stats.dismissed' ) }</strong>
						<span>
							{ stats
								? formatNumber( stats.popup_dismissed )
								: '—' }
						</span>
					</div>
					<div>
						<strong>{ t( 'flow.detail.stats.leads' ) }</strong>
						<span>
							{ stats ? formatNumber( stats.leads ) : '—' }
						</span>
					</div>
					<div>
						<strong>{ t( 'flow.detail.stats.clicks' ) }</strong>
						<span>
							{ stats?.cta_clicked !== undefined
								? formatNumber( stats.cta_clicked )
								: '—' }
						</span>
					</div>
					<div>
						<strong>{ t( 'flow.detail.stats.orders' ) }</strong>
						<span>
							{ stats?.orders !== undefined
								? formatNumber( stats.orders )
								: '—' }
						</span>
					</div>
					{ stats?.lead_rate_label ? (
						<div>
							<strong>{ t( 'flow.detail.stats.cvr' ) }</strong>
							<span>{ stats.lead_rate_label }</span>
						</div>
					) : null }
					{ codeStats ? (
						<div>
							<strong>
								{ t( 'flow.detail.stats.uniqueCodes' ) }
							</strong>
							<span>
								{ t( 'flow.detail.stats.uniqueCodesValue', {
									issued: formatNumber( codeStats.issued ),
									redeemed: formatNumber(
										codeStats.redeemed
									),
									available: formatNumber(
										codeStats.available
									),
								} ) }
							</span>
						</div>
					) : null }
					{ secondStep ? (
						<div>
							<strong>
								{ t( 'flow.detail.stats.secondStep' ) }
							</strong>
							<span>
								{ secondStep.leads > 0
									? t( 'flow.detail.stats.secondStepValue', {
											completed: formatNumber(
												secondStep.completed
											),
											rate: Math.round(
												( secondStep.completed /
													secondStep.leads ) *
													100
											),
										} )
									: '—' }
							</span>
						</div>
					) : null }
				</div>
			) }

			<ExperimentPanel campaignId={ campaign.id } />
			{ campaign.status !== 'draft' ? (
				<LiftPanel
					campaignId={ campaign.id }
					currency={
						companion.data?.store.currency ??
						window.kairopopAdmin.currency
					}
				/>
			) : null }

			{ funnel.length > 0 ? (
				<div
					className="popups-content__card"
					style={ { marginTop: 14 } }
				>
					<h3>{ t( 'flow.detail.funnelHeading' ) }</h3>
					{ funnel.map( ( step ) => {
						const width = maxFunnel
							? Math.max( 8, ( step.value / maxFunnel ) * 100 )
							: 0;
						return (
							<div
								key={ step.label }
								className="popups-content__funnel-row"
							>
								<span style={ { fontSize: 12 } }>
									{ step.label }
								</span>
								<div className="popups-content__funnel-track">
									<i style={ { width: `${ width }%` } } />
								</div>
								<span
									style={ {
										fontSize: 12,
										color: 'var(--popups-muted)',
									} }
								>
									{ formatNumber( step.value ) }
								</span>
							</div>
						);
					} ) }
				</div>
			) : null }

			<div className="popups-content__section-head">
				<h3>{ t( 'flow.detail.leadsHeading' ) }</h3>
				<div className="popups-content__section-head-actions">
					<span className="popups-content__section-meta">
						{ t( 'flow.detail.leadsMeta', {
							count: formatNumber( total ),
						} ) }
					</span>
					{ total > 0 ? (
						<Button
							size="slim"
							loading={ exportLeads.isPending }
							onClick={ () => void handleExportLeads() }
						>
							{ t( 'flow.detail.exportLeads' ) }
						</Button>
					) : null }
				</div>
			</div>

			{ leads.isLoading ? (
				<div className="popups-content__campaign-empty">
					{ t( 'common.loading' ) }
				</div>
			) : null }
			{ ! leads.isLoading && rows.length === 0 ? (
				<div className="popups-content__campaign-empty">
					{ t( 'flow.detail.leadsEmpty' ) }
				</div>
			) : null }
			{ rows.length > 0 ? (
				<div className="popups-content__leads-table-wrap">
					<table className="popups-content__leads-table">
						<thead>
							<tr>
								<th>{ t( 'flow.detail.col.email' ) }</th>
								<th>{ t( 'flow.detail.col.source' ) }</th>
								{ hasStepColumns ? (
									<th>
										{ t( 'flow.detail.col.secondStep' ) }
									</th>
								) : null }
								<th>{ t( 'flow.detail.col.created' ) }</th>
							</tr>
						</thead>
						<tbody>
							{ rows.map( ( lead: CampaignLead ) => (
								<tr key={ lead.id }>
									<td>{ lead.email }</td>
									<td>{ lead.source }</td>
									{ hasStepColumns ? (
										<td>
											{ lead.phone || lead.answer || '—' }
										</td>
									) : null }
									<td>
										{ lead.created_at
											? new Date(
													lead.created_at
												).toLocaleString(
													window.kairopopAdmin.locale
												)
											: '—' }
									</td>
								</tr>
							) ) }
						</tbody>
					</table>
				</div>
			) : null }
			{ total > rows.length && rows.length > 0 ? (
				<p className="popups-content__field-hint">
					{ t(
						'wordpress.campaignDetailView.showingTheLatestOfLead',
						{
							count: total,
							value1: formatNumber( rows.length ),
							value2: formatNumber( total ),
						}
					) }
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
					onOpen={ () => void handleOpenTwin() }
					onPublishAnyway={ () => void handleResume( true ) }
					onDismiss={ () => setConflict( null ) }
				/>
			) : null }

			<div className="popups-content__tab-actions">
				{ campaign.status === 'active' ? (
					<>
						<Button
							loading={ pause.isPending }
							onClick={ () => void handlePause() }
						>
							{ t( 'flow.detail.pause' ) }
						</Button>
						<span className="popups-content__action-hint">
							{ t( 'flow.detail.archiveHint' ) }
						</span>
					</>
				) : null }
				{ campaign.status === 'paused' ? (
					<>
						<Button
							loading={ archive.isPending }
							onClick={ () => void handleArchive() }
						>
							{ t( 'flow.detail.archive' ) }
						</Button>
						<Button
							variant="primary"
							loading={ publish.isPending }
							onClick={ () => void handleResume() }
						>
							{ t( 'flow.detail.resume' ) }
						</Button>
					</>
				) : null }
				{ campaign.status === 'archived' ? (
					<Button
						loading={ unarchive.isPending }
						onClick={ () => void handleUnarchive() }
					>
						{ t( 'flow.detail.unarchive' ) }
					</Button>
				) : null }
				<Button
					loading={ copy.isPending }
					onClick={ () => void handleCopy() }
				>
					{ t( 'flow.detail.copy' ) }
				</Button>
			</div>
		</div>
	);
}
