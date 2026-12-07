import { useMemo, useState } from '@wordpress/element';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateStoreLocale, updateStorePageLayout } from '@core/api/store';
import { useApiClient } from '@core/hooks/use-api-client';
import { useCurrentStore } from '@core/hooks/use-current-store';
import {
	DEFAULT_LOCALE,
	LOCALE_NATIVE_NAMES,
	SUPPORTED_LOCALES,
	canonicalizeLocale,
	isAppLocale,
	type AppLocale,
} from '@core/i18n';
import {
	persistLocaleOverride,
	persistPageLayoutOverride,
} from '@core/store/store-prefs';
import {
	resolvePageLayout,
	type PageLayout,
	type Store,
} from '@core/types/store';
import {
	BlockStack,
	Button,
	Card,
	InlineStack,
	Select,
	Spinner,
	Text,
} from '@ui/kit';
import { t } from '@ui/i18n';

function Loading( { label }: { label: string } ) {
	return (
		<Card>
			<InlineStack gap="200" blockAlign="center">
				<Spinner />
				<Text tone="subdued">{ label }</Text>
			</InlineStack>
		</Card>
	);
}

/** The flag that fades two seconds after a save, as in the Shopify app. */
function useSavedFlag() {
	const [ saved, setSaved ] = useState( false );
	return {
		saved,
		clear: () => setSaved( false ),
		flash: () => {
			setSaved( true );
			window.setTimeout( () => setSaved( false ), 2000 );
		},
	};
}

/**
 * Store language: the screens switch to it (app.tsx), and Companion's findings
 * and offers, new campaign names and the default popup texts are written in it.
 */
export function LanguageSection() {
	const client = useApiClient();
	const queryClient = useQueryClient();
	const { data: store, isLoading } = useCurrentStore();
	const flag = useSavedFlag();

	const currentLocale: AppLocale =
		canonicalizeLocale( store?.locale ) ?? DEFAULT_LOCALE;

	const options = useMemo(
		() =>
			SUPPORTED_LOCALES.map( ( locale ) => ( {
				label: LOCALE_NATIVE_NAMES[ locale ],
				value: locale,
			} ) ),
		[]
	);

	const saveLocale = useMutation( {
		mutationFn: ( locale: AppLocale ) =>
			updateStoreLocale( client, locale ),
		onMutate: ( locale ) => persistLocaleOverride( locale ),
		onSuccess: ( updated ) => {
			queryClient.setQueryData( [ 'store', 'current' ], updated );
			// Companion's findings and offers come back in the new language.
			void queryClient.invalidateQueries( { queryKey: [ 'companion' ] } );
			flag.flash();
		},
	} );

	if ( isLoading || ! store ) {
		return <Loading label={ t( 'settings.language.loading' ) } />;
	}

	return (
		<Card>
			<BlockStack gap="400">
				<BlockStack gap="100">
					<Text as="h2" variant="headingMd">
						{ t( 'settings.language.title' ) }
					</Text>
					<Text tone="subdued">
						{ t(
							'wordpress.accountSettingsSections.companionSFindingsAndOffers'
						) }
					</Text>
				</BlockStack>
				<div className="kairopop-settings-select">
					<Select
						label={ t( 'settings.language.label' ) }
						options={ options }
						value={ currentLocale }
						disabled={ saveLocale.isPending }
						onChange={ ( value ) => {
							if (
								! isAppLocale( value ) ||
								value === currentLocale
							) {
								return;
							}
							flag.clear();
							saveLocale.mutate( value );
						} }
					/>
				</div>
				{ saveLocale.isError ? (
					<Text tone="critical">
						{ t( 'settings.language.saveFailed' ) }
					</Text>
				) : null }
				{ flag.saved ? (
					<Text as="span" variant="bodySm" tone="success">
						{ t( 'settings.language.saved' ) }
					</Text>
				) : null }
			</BlockStack>
		</Card>
	);
}

export function LayoutSection() {
	const client = useApiClient();
	const queryClient = useQueryClient();
	const { data: store, isLoading } = useCurrentStore();
	const flag = useSavedFlag();

	const currentLayout = resolvePageLayout( store?.page_layout );

	const options: Array< {
		value: PageLayout;
		label: string;
		helpText: string;
	} > = [
		{
			value: 'default',
			label: t( 'settings.layout.optionDefault' ),
			helpText: t( 'settings.layout.optionDefaultHelp' ),
		},
		{
			value: 'companion_left',
			label: t( 'settings.layout.optionLeft' ),
			helpText: t( 'settings.layout.optionLeftHelp' ),
		},
		{
			value: 'companion_right',
			label: t( 'settings.layout.optionRight' ),
			helpText: t( 'settings.layout.optionRightHelp' ),
		},
	];

	const saveLayout = useMutation( {
		mutationFn: ( layout: PageLayout ) =>
			updateStorePageLayout(
				client,
				layout === 'default' ? null : layout
			),
		onMutate: ( layout ) => {
			persistPageLayoutOverride( layout );
			queryClient.setQueryData(
				[ 'store', 'current' ],
				( current: Store | undefined ) =>
					current
						? {
								...current,
								page_layout:
									layout === 'default' ? null : layout,
							}
						: current
			);
		},
		onSuccess: ( updated ) => {
			queryClient.setQueryData( [ 'store', 'current' ], updated );
			flag.flash();
		},
	} );

	if ( isLoading || ! store ) {
		return <Loading label={ t( 'settings.layout.loading' ) } />;
	}

	return (
		<Card>
			<BlockStack gap="400">
				<BlockStack gap="100">
					<Text as="h2" variant="headingMd">
						{ t( 'settings.layout.title' ) }
					</Text>
					<Text tone="subdued">
						{ t( 'settings.layout.description' ) }
					</Text>
				</BlockStack>
				<div
					className="layout-option-grid"
					role="radiogroup"
					aria-label={ t( 'settings.layout.label' ) }
				>
					{ options.map( ( option ) => {
						const selected = option.value === currentLayout;
						return (
							<button
								key={ option.value }
								type="button"
								role="radio"
								aria-checked={ selected }
								aria-label={ option.label }
								disabled={ saveLayout.isPending }
								className={
									selected
										? 'layout-option layout-option-selected'
										: 'layout-option'
								}
								onClick={ () => {
									if ( selected ) {
										return;
									}
									flag.clear();
									saveLayout.mutate( option.value );
								} }
							>
								<LayoutPreviewDiagram layout={ option.value } />
								<span className="layout-option-copy">
									<Text as="span" fontWeight="semibold">
										{ option.label }
									</Text>
									<Text
										as="span"
										variant="bodySm"
										tone="subdued"
									>
										{ option.helpText }
									</Text>
								</span>
							</button>
						);
					} ) }
				</div>
				{ saveLayout.isError ? (
					<Text tone="critical">
						{ t( 'settings.layout.saveFailed' ) }
					</Text>
				) : null }
				{ flag.saved ? (
					<Text as="span" variant="bodySm" tone="success">
						{ t( 'settings.layout.saved' ) }
					</Text>
				) : null }
			</BlockStack>
		</Card>
	);
}

/** WordPress only: the connected site and the disconnect form (Kairopop_Admin_Page::handle_disconnect). */
export function ConnectionSection() {
	const config = window.kairopopAdmin;
	return (
		<Card>
			<BlockStack gap="400">
				<BlockStack gap="100">
					<Text as="h2" variant="headingMd">
						{ t( 'wordpress.accountSettingsSections.connection' ) }
					</Text>
					<Text tone="subdued">
						{ t(
							'wordpress.accountSettingsSections.yourStoreIsConnectedTo'
						) }
					</Text>
				</BlockStack>
				<div className="popups-content__summary-grid">
					<div>
						<strong>
							{ t( 'wordpress.accountSettingsSections.store' ) }
						</strong>
						<span>
							<code>{ config.homeUrl }</code>
						</span>
					</div>
					<div>
						<strong>
							{ t(
								'wordpress.accountSettingsSections.pluginVersion'
							) }
						</strong>
						<span>{ config.version }</span>
					</div>
				</div>
				<form
					method="post"
					action={ config.disconnect.url }
					onSubmit={ ( event ) => {
						// eslint-disable-next-line no-alert -- the same confirm wp-admin uses for destructive actions.
						const sure = window.confirm(
							t(
								'wordpress.accountSettingsSections.disconnectYourStoreFromKairopop'
							)
						);
						if ( ! sure ) {
							event.preventDefault();
						}
					} }
				>
					<input
						type="hidden"
						name="_wpnonce"
						value={ config.disconnect.nonce }
					/>
					<Button submit tone="critical">
						{ t(
							'wordpress.accountSettingsSections.disconnectStore'
						) }
					</Button>
				</form>
			</BlockStack>
		</Card>
	);
}

function LayoutPreviewDiagram( { layout }: { layout: PageLayout } ) {
	const content = (
		<div className="layout-preview-content">
			<span className="layout-preview-bar" />
			<span className="layout-preview-bar layout-preview-bar-short" />
		</div>
	);
	if ( layout === 'companion_left' || layout === 'companion_right' ) {
		return (
			<div className="layout-preview" aria-hidden="true">
				<div className="layout-preview-frame layout-preview-split">
					{ layout === 'companion_left' ? (
						<div className="layout-preview-companion" />
					) : null }
					{ content }
					{ layout === 'companion_right' ? (
						<div className="layout-preview-companion" />
					) : null }
				</div>
			</div>
		);
	}
	return (
		<div className="layout-preview" aria-hidden="true">
			<div className="layout-preview-frame layout-preview-stacked">
				<div className="layout-preview-companion layout-preview-companion-wide" />
				<div className="layout-preview-content layout-preview-content-short">
					<span className="layout-preview-bar" />
					<span className="layout-preview-bar layout-preview-bar-short" />
				</div>
			</div>
		</div>
	);
}
