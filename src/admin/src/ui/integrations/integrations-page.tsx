/**
 * Integrations, as in the Shopify app: connected email marketing tools as
 * cards, plus the AI assistants card. Connecting a tool needs a paid plan
 * (`all_integrations`), which WooCommerce stores cannot buy yet.
 */
import { useState } from '@wordpress/element';
import type {
	IntegrationDestination,
	StoreIntegration,
} from '@core/api/integrations';
import { errorMessage } from '@core/api/error-message';
import { useBillingAccount } from '@core/hooks/use-billing';
import {
	useDeleteIntegration,
	useIntegrations,
	useSaveIntegration,
	useSetIntegrationEnabled,
	useVerifyIntegration,
} from '@core/hooks/use-integrations';
import { AssistantsCard } from '@ui/integrations/assistants-card';
import {
	Badge,
	Banner,
	BlockStack,
	Button,
	Card,
	InlineStack,
	Modal,
	Select,
	Spinner,
	Text,
	TextField,
} from '@ui/kit';
import { useRouter } from '@ui/router';
import { usesStripe } from '@ui/subscription/use-stripe-billing';
import { t } from '@ui/i18n';

const PROVIDERS = [ 'klaviyo', 'brevo', 'activecampaign', 'mailchimp' ];

type ConnectRequest = { mode: 'create' } | { mode: 'update'; provider: string };

function providerName( provider: string ): string {
	switch ( provider ) {
		case 'klaviyo':
			return 'Klaviyo';
		case 'brevo':
			return 'Brevo';
		case 'activecampaign':
			return 'ActiveCampaign';
		case 'mailchimp':
			return 'Mailchimp';
		default:
			return provider;
	}
}

function failureLabel( kind: string ): string {
	switch ( kind ) {
		case 'temporary':
			return t( 'integrations.failureKind.temporary' );
		case 'rate_limited':
			return t( 'integrations.failureKind.rate_limited' );
		case 'auth':
			return t( 'integrations.failureKind.auth' );
		case 'validation':
			return t( 'integrations.failureKind.validation' );
		default:
			return t( 'integrations.failureKind.provider_error' );
	}
}

export function IntegrationsPage() {
	const { navigate } = useRouter();
	const account = useBillingAccount();
	const unlocked =
		account.data?.features.includes( 'all_integrations' ) ?? false;
	const integrations = useIntegrations( unlocked );
	const [ connect, setConnect ] = useState< ConnectRequest | null >( null );

	const loading = account.isLoading || ( unlocked && integrations.isLoading );
	const connected = ( integrations.data?.items ?? [] ).filter(
		( row ) => row.connected
	);
	const available = PROVIDERS.filter(
		( provider ) => ! connected.some( ( row ) => row.provider === provider )
	);

	return (
		<div className="integrations-page">
			<div className="integrations-page__inner">
				<BlockStack gap="500">
					<InlineStack
						align="space-between"
						blockAlign="start"
						gap="400"
					>
						<BlockStack gap="100">
							<Text as="h1" variant="headingLg">
								{ t( 'integrations.pageTitle' ) }
							</Text>
							<Text tone="subdued">
								{ t( 'integrations.pageDescription' ) }
							</Text>
						</BlockStack>
						{ unlocked && ! loading ? (
							<Button
								variant="primary"
								disabled={ available.length === 0 }
								onClick={ () =>
									setConnect( { mode: 'create' } )
								}
							>
								{ t( 'integrations.new' ) }
							</Button>
						) : null }
					</InlineStack>

					<AssistantsCard />

					{ loading ? <Spinner /> : null }
					{ account.isError || integrations.isError ? (
						<Banner tone="critical">
							{ t( 'errors.generic' ) }
						</Banner>
					) : null }

					{ ! loading && account.data && ! unlocked ? (
						<Card>
							<BlockStack gap="300">
								<Text as="h2" variant="headingMd">
									{ t( 'integrations.lockedTitle' ) }
								</Text>
								<Text>
									{ usesStripe( account.data )
										? t( 'integrations.lockedBody' )
										: t(
												'wordpress.integrationsPage.emailMarketingIntegrationsArePart'
											) }
								</Text>
								<div>
									<Button
										variant="primary"
										onClick={ () =>
											navigate( 'subscription' )
										}
									>
										{ t( 'integrations.upgrade' ) }
									</Button>
								</div>
							</BlockStack>
						</Card>
					) : null }

					{ unlocked &&
					integrations.data &&
					connected.length === 0 ? (
						<Card>
							<BlockStack gap="200">
								<Text as="h2" variant="headingMd">
									{ t( 'integrations.emptyTitle' ) }
								</Text>
								<Text tone="subdued">
									{ t( 'integrations.emptyBody' ) }
								</Text>
							</BlockStack>
						</Card>
					) : null }

					{ unlocked && connected.length > 0 ? (
						<div className="integrations-page__grid">
							{ connected.map( ( row ) => (
								<ConnectedCard
									key={ row.provider }
									row={ row }
									onUpdate={ () =>
										setConnect( {
											mode: 'update',
											provider: row.provider,
										} )
									}
								/>
							) ) }
						</div>
					) : null }
				</BlockStack>
			</div>

			{ connect ? (
				<ConnectModal
					providers={
						connect.mode === 'update'
							? [ connect.provider ]
							: available
					}
					initialProvider={
						connect.mode === 'update'
							? connect.provider
							: available[ 0 ]
					}
					title={
						connect.mode === 'update'
							? t( 'integrations.modalTitleUpdate' )
							: t( 'integrations.modalTitle' )
					}
					onClose={ () => setConnect( null ) }
				/>
			) : null }
		</div>
	);
}

function ConnectedCard( {
	row,
	onUpdate,
}: {
	row: StoreIntegration;
	onUpdate: () => void;
} ) {
	const toggle = useSetIntegrationEnabled();
	const remove = useDeleteIntegration();
	const busy = toggle.isPending || remove.isPending;
	const failure = toggle.error || remove.error;
	const name = providerName( row.provider );

	function onDisconnect() {
		// eslint-disable-next-line no-alert -- the same confirm wp-admin uses for destructive actions.
		const sure = window.confirm(
			t( 'wordpress.integrationsPage.disconnectNewEmailsStopGoing', {
				value: name,
			} )
		);
		if ( sure ) {
			remove.mutate( row.provider );
		}
	}

	let tone: 'critical' | 'success' | undefined;
	if ( row.status === 'error' ) {
		tone = 'critical';
	} else if ( row.enabled ) {
		tone = 'success';
	}

	return (
		<Card>
			<BlockStack gap="300">
				<InlineStack align="space-between" blockAlign="center">
					<Text as="h2" variant="headingMd">
						{ name }
					</Text>
					<Badge tone={ tone }>
						{ row.enabled
							? t( 'integrations.enabled' )
							: t( 'integrations.disabled' ) }
					</Badge>
				</InlineStack>

				<BlockStack gap="100">
					<Text>{ row.destination_name || row.destination_id }</Text>
					<Text variant="bodySm" tone="subdued">
						{ row.masked_key }
					</Text>
					{ row.last_failure_kind ? (
						<Text variant="bodySm" tone="critical">
							{ failureLabel( row.last_failure_kind ) }
							{ row.last_error ? ` — ${ row.last_error }` : '' }
						</Text>
					) : null }
				</BlockStack>

				<InlineStack gap="200">
					<Button
						disabled={ busy }
						onClick={ () =>
							toggle.mutate( {
								provider: row.provider,
								enabled: ! row.enabled,
							} )
						}
					>
						{ row.enabled
							? t( 'integrations.turnOff' )
							: t( 'integrations.turnOn' ) }
					</Button>
					<Button disabled={ busy } onClick={ onUpdate }>
						{ t( 'integrations.reconnect' ) }
					</Button>
					<Button
						tone="critical"
						disabled={ busy }
						onClick={ onDisconnect }
					>
						{ t( 'integrations.disconnect' ) }
					</Button>
				</InlineStack>

				{ failure ? (
					<Banner tone="critical">{ errorMessage( failure ) }</Banner>
				) : null }
			</BlockStack>
		</Card>
	);
}

function ConnectModal( {
	providers,
	initialProvider,
	title,
	onClose,
}: {
	providers: readonly string[];
	initialProvider: string;
	title: string;
	onClose: () => void;
} ) {
	const verify = useVerifyIntegration();
	const save = useSaveIntegration();
	const [ provider, setProvider ] = useState( initialProvider );
	const [ apiKey, setApiKey ] = useState( '' );
	const [ apiUrl, setApiUrl ] = useState( '' );
	const [ destinations, setDestinations ] = useState<
		IntegrationDestination[]
	>( [] );
	const [ destinationId, setDestinationId ] = useState( '' );

	const busy = verify.isPending || save.isPending;
	const failure = verify.error || save.error;
	const lockedProvider = providers.length === 1;
	const credentials = { api_key: apiKey, api_url: apiUrl || null };

	function resetDestinations() {
		setDestinations( [] );
		setDestinationId( '' );
	}

	async function onVerify() {
		try {
			const result = await verify.mutateAsync( {
				provider,
				credentials,
			} );
			setDestinations( result.destinations );
			setDestinationId( result.destinations[ 0 ]?.id ?? '' );
		} catch {
			// Shown from verify.error.
		}
	}

	async function onSave() {
		const destination = destinations.find(
			( item ) => item.id === destinationId
		);
		try {
			await save.mutateAsync( {
				provider,
				credentials,
				destination_id: destinationId,
				destination_name: destination?.name ?? '',
			} );
		} catch {
			return;
		}
		onClose();
	}

	return (
		<Modal open title={ title } onClose={ onClose }>
			<BlockStack gap="300">
				<Select
					label={ t( 'integrations.provider' ) }
					options={ providers.map( ( item ) => ( {
						label: providerName( item ),
						value: item,
					} ) ) }
					value={ provider }
					disabled={ lockedProvider || busy }
					onChange={ ( next ) => {
						setProvider( next );
						resetDestinations();
					} }
				/>
				{ provider === 'activecampaign' ? (
					<TextField
						label={ t( 'integrations.apiUrl' ) }
						type="url"
						value={ apiUrl }
						onChange={ ( next ) => {
							setApiUrl( next );
							resetDestinations();
						} }
					/>
				) : null }
				<TextField
					label={ t( 'integrations.apiKey' ) }
					type="password"
					value={ apiKey }
					onChange={ ( next ) => {
						setApiKey( next );
						resetDestinations();
					} }
				/>
				<div>
					<Button
						disabled={ ! apiKey || busy }
						loading={ verify.isPending }
						onClick={ () => void onVerify() }
					>
						{ t( 'integrations.verify' ) }
					</Button>
				</div>
				{ destinations.length > 0 ? (
					<Select
						label={ t( 'integrations.list' ) }
						options={ destinations.map( ( item ) => ( {
							label: item.name || item.id,
							value: item.id,
						} ) ) }
						value={ destinationId }
						onChange={ setDestinationId }
					/>
				) : null }
				{ verify.isSuccess && destinations.length === 0 ? (
					<Banner tone="warning">
						{ t( 'wordpress.integrationsPage.theKeyWorksButThe' ) }
					</Banner>
				) : null }
				{ destinationId ? (
					<InlineStack gap="200">
						<Button
							variant="primary"
							loading={ save.isPending }
							disabled={ busy }
							onClick={ () => void onSave() }
						>
							{ t( 'integrations.save' ) }
						</Button>
						<Button disabled={ busy } onClick={ onClose }>
							{ t( 'integrations.cancel' ) }
						</Button>
					</InlineStack>
				) : null }
				{ failure ? (
					<Banner tone="critical">{ errorMessage( failure ) }</Banner>
				) : null }
			</BlockStack>
		</Modal>
	);
}
