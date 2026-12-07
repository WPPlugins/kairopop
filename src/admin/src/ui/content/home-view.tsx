/**
 * Home of the content panel: the "Content panel" welcome with "Create new
 * campaign", then the existing campaigns with status tabs, search, filters,
 * sort and pages (the Shopify app's IndexFilters, rebuilt with the kit).
 */
import { useEffect, useState } from '@wordpress/element';
import {
	Icon,
	chevronLeft,
	chevronRight,
	chevronDown,
	chevronUpDown,
	funnel,
	search as searchIcon,
	trash,
} from '@wordpress/icons';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import {
	useBulkArchiveCampaigns,
	useCampaignSearch,
	useDeleteCampaign,
} from '@core/hooks/use-campaigns';
import { getFormatLocale } from '@core/i18n';
import {
	CAMPAIGN_CATEGORIES,
	campaignName,
	type Campaign,
	type CampaignSearchParams,
	type CampaignSort,
	type CampaignStatus,
} from '@core/types/campaign';
import { campaignStatusLabel, signalTypeLabel } from '@ui/companion/labels';
import {
	Banner,
	Button,
	ChoiceMenu,
	Modal,
	TextField,
	type Choice,
} from '@ui/kit';
import { t } from '@ui/i18n';

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;
/** `null` = the default view: everything except archived. */
const TAB_STATUSES: ReadonlyArray< CampaignStatus | null > = [
	null,
	'active',
	'paused',
	'draft',
	'archived',
];
const CREATED_PRESETS = [ '7', '30', '90' ] as const;
const STALE_PRESETS = [ '30', '90' ] as const;
/** Paused this long → suggested for archiving. */
const STALE_DAYS = 30;
const PAUSED_TAB = TAB_STATUSES.indexOf( 'paused' );
const SORT_KEYS = [ 'updated_at', 'created_at', 'name', 'number' ] as const;
type SortKey = ( typeof SORT_KEYS )[ number ];

function daysAgo( days: number ): string {
	const day = new Date();
	day.setDate( day.getDate() - days );
	const pad = ( value: number ) => String( value ).padStart( 2, '0' );
	return `${ day.getFullYear() }-${ pad( day.getMonth() + 1 ) }-${ pad(
		day.getDate()
	) }`;
}

function toApiSort( selected: string ): CampaignSort {
	const [ key, direction ] = selected.split( ' ' );
	return `${ direction === 'desc' ? '-' : '' }${ key }` as CampaignSort;
}

function sortLabel( key: SortKey ): string {
	switch ( key ) {
		case 'updated_at':
			return t( 'overview.sort.updated_at' );
		case 'created_at':
			return t( 'overview.filters.created' );
		case 'name':
			return t( 'overview.sort.name' );
		case 'number':
			return t( 'overview.sort.number' );
	}
}

function directionLabel( key: SortKey, direction: 'asc' | 'desc' ): string {
	if ( key === 'name' ) {
		return direction === 'asc'
			? t( 'overview.sort.nameAsc' )
			: t( 'overview.sort.nameDesc' );
	}
	if ( key === 'number' ) {
		return direction === 'asc'
			? t( 'overview.sort.numberAsc' )
			: t( 'overview.sort.numberDesc' );
	}
	return direction === 'asc'
		? t( 'overview.sort.updated_atAsc' )
		: t( 'overview.sort.updated_atDesc' );
}

// Built on render: at module load the translations are not loaded yet.
function sortChoices(): Choice[] {
	return SORT_KEYS.flatMap( ( key ) =>
		( [ 'desc', 'asc' ] as const ).map( ( direction ) => ( {
			value: `${ key } ${ direction }`,
			label: `${ sortLabel( key ) } · ${ directionLabel( key, direction ) }`,
		} ) )
	);
}

function createdLabel( days: number ): string {
	return t( 'overview.filters.createdLastDays', { count: days } );
}

function staleLabel( days: number ): string {
	return t( 'overview.filters.staleOlderThan', { count: days } );
}

interface FilterDef {
	key: string;
	label: string;
	choices: Choice[];
	value: string | undefined;
	set: ( value: string | undefined ) => void;
}

/** A filter pill: its name, or "name: choice" once applied; opens its choices. */
function FilterPill( { filter }: { filter: FilterDef } ) {
	const applied = filter.choices.find(
		( choice ) => choice.value === filter.value
	);
	return (
		<span
			className={ `kairopop-filter-pill${ applied ? ' is-applied' : '' }` }
		>
			<ChoiceMenu
				title={ filter.label }
				choices={ filter.choices }
				selected={ filter.value }
				onChange={ filter.set }
				renderToggle={ ( { isOpen, onToggle } ) => (
					<button
						type="button"
						className="kairopop-filter-pill__toggle"
						aria-expanded={ isOpen }
						onClick={ onToggle }
					>
						{ applied
							? `${ filter.label }: ${ applied.label }`
							: filter.label }
						<Icon icon={ chevronDown } size={ 16 } />
					</button>
				) }
			/>
			{ applied && (
				<button
					type="button"
					className="kairopop-filter-pill__remove"
					aria-label={ t( 'wordpress.homeView.removeFilter', {
						value: filter.label,
					} ) }
					onClick={ () => filter.set( undefined ) }
				>
					×
				</button>
			) }
		</span>
	);
}

export function HomeView( { onCreate }: { onCreate: () => void } ) {
	const { reopenDraft, openCampaignDetail } = useCampaignFlow();
	const removeDraft = useDeleteCampaign();

	const [ tab, setTab ] = useState( 0 );
	const [ filtering, setFiltering ] = useState( false );
	const [ queryValue, setQueryValue ] = useState( '' );
	const [ search, setSearch ] = useState( '' );
	const [ category, setCategory ] = useState< string >();
	const [ discount, setDiscount ] = useState< string >();
	const [ created, setCreated ] = useState< string >();
	const [ stale, setStale ] = useState< string >();
	const [ staleDismissed, setStaleDismissed ] = useState( false );
	const [ confirmArchive, setConfirmArchive ] = useState( false );
	const [ archivedNotice, setArchivedNotice ] = useState< string | null >(
		null
	);
	const bulkArchive = useBulkArchiveCampaigns();
	const [ sortSelected, setSortSelected ] = useState( 'updated_at desc' );
	const [ page, setPage ] = useState( 0 );

	useEffect( () => {
		const handle = window.setTimeout(
			() => setSearch( queryValue.trim() ),
			SEARCH_DEBOUNCE_MS
		);
		return () => window.clearTimeout( handle );
	}, [ queryValue ] );

	// Any change to the query starts again from the first page.
	useEffect( () => {
		setPage( 0 );
	}, [ tab, search, category, discount, created, stale, sortSelected ] );

	const status = TAB_STATUSES[ tab ];
	const params: CampaignSearchParams = {
		status: status ?? undefined,
		q: search || undefined,
		category,
		has_discount: discount === undefined ? undefined : discount === 'yes',
		created_from: created ? daysAgo( Number( created ) ) : undefined,
		paused_before: stale ? daysAgo( Number( stale ) ) : undefined,
		sort: toApiSort( sortSelected ),
		limit: PAGE_SIZE,
		offset: page * PAGE_SIZE,
	};
	const campaigns = useCampaignSearch( params );
	const rows = campaigns.data?.items ?? [];
	const total = campaigns.data?.total ?? 0;
	const counts = campaigns.data?.counts;
	const start = page * PAGE_SIZE;

	const staleQuery = useCampaignSearch(
		{ status: 'paused', paused_before: daysAgo( STALE_DAYS ), limit: 100 },
		! staleDismissed
	);
	const staleRows = staleQuery.data?.items ?? [];
	const staleTotal = staleQuery.data?.total ?? 0;

	// Deleting the last row of a page leaves it empty; step back.
	useEffect( () => {
		if ( campaigns.data && rows.length === 0 && page > 0 ) {
			setPage( ( value ) => value - 1 );
		}
	}, [ campaigns.data, rows.length, page ] );

	const tabCount = ( value: CampaignStatus | null ) => {
		if ( ! counts ) {
			return undefined;
		}
		if ( value ) {
			return counts[ value ] ?? 0;
		}
		return (
			( counts.active ?? 0 ) +
			( counts.paused ?? 0 ) +
			( counts.draft ?? 0 )
		);
	};

	const filters: FilterDef[] = [
		{
			key: 'category',
			label: t( 'overview.filters.category' ),
			choices: CAMPAIGN_CATEGORIES.map( ( value ) => ( {
				value,
				label: signalTypeLabel( value, value ),
			} ) ),
			value: category,
			set: setCategory,
		},
		{
			key: 'discount',
			label: t( 'overview.filters.discount' ),
			choices: [
				{ value: 'yes', label: t( 'overview.filters.discountYes' ) },
				{
					value: 'no',
					label: t( 'overview.filters.discountNo' ),
				},
			],
			value: discount,
			set: setDiscount,
		},
		{
			key: 'stale',
			label: t( 'overview.filters.stale' ),
			choices: STALE_PRESETS.map( ( days ) => ( {
				value: days,
				label: staleLabel( Number( days ) ),
			} ) ),
			value: stale,
			set: setStale,
		},
		{
			key: 'created',
			label: t( 'overview.filters.created' ),
			choices: CREATED_PRESETS.map( ( days ) => ( {
				value: days,
				label: createdLabel( Number( days ) ),
			} ) ),
			value: created,
			set: setCreated,
		},
	];
	const appliedCount = filters.filter( ( filter ) => filter.value ).length;
	const filtered = Boolean( search ) || appliedCount > 0;

	function showStale() {
		setTab( PAUSED_TAB );
		setStale( String( STALE_DAYS ) );
		setFiltering( true );
	}

	async function archiveStale() {
		setConfirmArchive( false );
		try {
			const result = await bulkArchive.mutateAsync(
				staleRows.map( ( row ) => row.id )
			);
			setArchivedNotice(
				t( 'overview.stale.archived', {
					count: result.archived.length,
				} )
			);
		} catch {
			setArchivedNotice( t( 'errors.generic' ) );
		}
	}

	function clearAll() {
		setCategory( undefined );
		setDiscount( undefined );
		setCreated( undefined );
		setStale( undefined );
		setQueryValue( '' );
		setSearch( '' );
	}

	function handleOpen( campaign: Campaign ) {
		if ( campaign.status === 'draft' ) {
			reopenDraft( campaign );
			return;
		}
		openCampaignDetail( campaign );
	}

	let emptyText: string = t( 'overview.emptyBody' );
	if ( filtered ) {
		emptyText = t( 'overview.noMatches' );
	} else if ( status === 'archived' ) {
		emptyText = t( 'overview.archivedEmpty' );
	}

	let list;
	if ( campaigns.isLoading ) {
		list = (
			<div className="popups-content__campaign-empty">
				{ t( 'common.loading' ) }
			</div>
		);
	} else if ( campaigns.isError ) {
		list = (
			<div className="popups-content__campaign-empty">
				{ t( 'errors.generic' ) }
			</div>
		);
	} else if ( rows.length === 0 ) {
		list = (
			<div className="popups-content__campaign-empty">{ emptyText }</div>
		);
	} else {
		list = (
			<>
				<ul className="popups-content__campaign-list">
					{ rows.map( ( campaign ) => {
						const isDraft = campaign.status === 'draft';
						return (
							<li
								key={ campaign.id }
								className={ `popups-content__campaign-row${
									isDraft ? ' is-draft' : ''
								}` }
							>
								<button
									type="button"
									className="popups-content__campaign-open"
									onClick={ () => handleOpen( campaign ) }
								>
									<div className="popups-content__campaign-row-main">
										<strong>
											<span className="popups-content__campaign-number">
												#{ campaign.number }
											</span>{ ' ' }
											{ campaignName( campaign ) }
										</strong>
										<span>
											{ campaign.need ||
												campaign.config.need ||
												campaign.offer_id }
											{ campaign.created_at &&
												` · ${ new Date(
													campaign.created_at
												).toLocaleDateString(
													getFormatLocale()
												) }` }
										</span>
									</div>
									<span
										className={ `popups-content__campaign-status is-${ campaign.status }` }
									>
										{ campaignStatusLabel(
											campaign.status
										) }
									</span>
								</button>
								{ isDraft && (
									<button
										type="button"
										className="popups-content__campaign-delete"
										aria-label={ t(
											'overview.deleteDraft'
										) }
										disabled={
											removeDraft.isPending &&
											removeDraft.variables ===
												campaign.id
										}
										onClick={ () =>
											removeDraft.mutate( campaign.id )
										}
									>
										<Icon icon={ trash } size={ 20 } />
									</button>
								) }
							</li>
						);
					} ) }
				</ul>
				{ removeDraft.isError && (
					<p className="popups-content__campaign-delete-error">
						{ t( 'errors.generic' ) }
					</p>
				) }
				{ total > PAGE_SIZE && (
					<nav
						className="popups-content__campaign-pagination kairopop-pagination"
						aria-label={ t( 'wordpress.homeView.campaignPages' ) }
					>
						<Button
							variant="tertiary"
							icon={ chevronLeft }
							accessibilityLabel={ t(
								'wordpress.homeView.previous'
							) }
							disabled={ page === 0 }
							onClick={ () => setPage( page - 1 ) }
						/>
						<span className="kairopop-pagination__label">
							{ t( 'overview.pageRange', {
								start: start + 1,
								end: start + rows.length,
								total,
							} ) }
						</span>
						<Button
							variant="tertiary"
							icon={ chevronRight }
							accessibilityLabel={ t(
								'wordpress.homeView.next'
							) }
							disabled={ start + rows.length >= total }
							onClick={ () => setPage( page + 1 ) }
						/>
					</nav>
				) }
			</>
		);
	}

	return (
		<div className="popups-content__body is-idle">
			<div className="popups-content__idle">
				<div className="popups-content__idle-icon" aria-hidden>
					✦
				</div>
				<h2>{ t( 'overview.contentPanelTitle' ) }</h2>
				<p>{ t( 'overview.description' ) }</p>
				<Button variant="primary" onClick={ onCreate }>
					{ t( 'overview.newCampaign' ) }
				</Button>
			</div>
			<div className="popups-content__campaign-section">
				<div className="popups-content__section-head">
					<h3>{ t( 'overview.campaignsHeading' ) }</h3>
					<span className="popups-content__section-meta">
						{ t( 'overview.campaignsMeta', { count: total } ) }
					</span>
				</div>
				{ archivedNotice && (
					<div className="popups-content__campaign-banner">
						<Banner onDismiss={ () => setArchivedNotice( null ) }>
							<p>{ archivedNotice }</p>
						</Banner>
					</div>
				) }
				{ ! staleDismissed && staleTotal > 0 && (
					<div className="popups-content__campaign-banner">
						<Banner
							tone="info"
							title={ t( 'overview.stale.title', {
								days: STALE_DAYS,
								count: staleTotal,
							} ) }
							action={ {
								content: archiveAllLabel( staleRows.length ),
								onAction: () => setConfirmArchive( true ),
								loading: bulkArchive.isPending,
							} }
							secondaryAction={ {
								content: t( 'overview.stale.show' ),
								onAction: showStale,
							} }
							onDismiss={ () => setStaleDismissed( true ) }
						>
							<p>{ t( 'overview.stale.body' ) }</p>
						</Banner>
					</div>
				) }
				<Modal
					open={ confirmArchive }
					onClose={ () => setConfirmArchive( false ) }
					title={ t( 'overview.stale.confirmTitle', {
						count: staleRows.length,
					} ) }
					primaryAction={ {
						content: archiveAllLabel( staleRows.length ),
						onAction: () => void archiveStale(),
					} }
					secondaryActions={ [
						{
							content: t( 'integrations.cancel' ),
							onAction: () => setConfirmArchive( false ),
						},
					] }
				>
					<p>{ t( 'overview.stale.confirmBody' ) }</p>
				</Modal>
				<div className="popups-content__campaign-filters kairopop-index-filters">
					{ filtering ? (
						<div className="kairopop-index-filters__search">
							<div className="kairopop-index-filters__field">
								<TextField
									type="search"
									label={ t(
										'wordpress.homeView.searchCampaigns'
									) }
									labelHidden
									value={ queryValue }
									placeholder={ t(
										'overview.searchPlaceholder'
									) }
									onChange={ setQueryValue }
								/>
							</div>
							<Button
								variant="tertiary"
								onClick={ () => {
									clearAll();
									setFiltering( false );
								} }
							>
								{ t( 'integrations.cancel' ) }
							</Button>
						</div>
					) : (
						<div className="kairopop-index-filters__bar">
							<div
								className="kairopop-index-filters__tabs"
								role="tablist"
								aria-label={ t(
									'companion.signal.type.campaign_status'
								) }
							>
								{ TAB_STATUSES.map( ( value, index ) => {
									const count = tabCount( value );
									return (
										<button
											key={ value ?? 'current' }
											type="button"
											role="tab"
											aria-selected={ tab === index }
											className={ `kairopop-index-filters__tab${
												tab === index
													? ' is-selected'
													: ''
											}` }
											onClick={ () => setTab( index ) }
										>
											{ value
												? campaignStatusLabel( value )
												: t( 'help.filters.all' ) }
											{ count !== undefined && (
												<span className="kairopop-index-filters__count">
													{ count }
												</span>
											) }
										</button>
									);
								} ) }
							</div>
							<div className="kairopop-index-filters__tools">
								<button
									type="button"
									className="kairopop-index-filters__tool"
									aria-label={ t(
										'wordpress.homeView.searchAndFilterCampaigns'
									) }
									onClick={ () => setFiltering( true ) }
								>
									<Icon icon={ searchIcon } size={ 20 } />
									<Icon icon={ funnel } size={ 20 } />
								</button>
								<ChoiceMenu
									title={ t( 'wordpress.homeView.sortBy' ) }
									choices={ sortChoices() }
									selected={ sortSelected }
									onChange={ setSortSelected }
									renderToggle={ ( { isOpen, onToggle } ) => (
										<button
											type="button"
											className="kairopop-index-filters__tool"
											aria-label={ t(
												'wordpress.homeView.sortCampaigns'
											) }
											aria-expanded={ isOpen }
											onClick={ onToggle }
										>
											<Icon
												icon={ chevronUpDown }
												size={ 20 }
											/>
										</button>
									) }
								/>
							</div>
						</div>
					) }
					{ ( filtering || appliedCount > 0 ) && (
						<div className="kairopop-index-filters__pills">
							{ filters.map( ( filter ) => (
								<FilterPill
									key={ filter.key }
									filter={ filter }
								/>
							) ) }
							{ appliedCount > 0 && (
								<Button variant="plain" onClick={ clearAll }>
									{ t( 'wordpress.homeView.clearAll' ) }
								</Button>
							) }
						</div>
					) }
				</div>
				{ list }
			</div>
		</div>
	);
}

function archiveAllLabel( count: number ): string {
	return t( 'overview.stale.archiveAll', { count } );
}
