/**
 * AI assistants: the MCP server address and the merchant's API tokens.
 * Assistants connecting through OAuth are approved on the connect view
 * (assistant-consent-page.tsx).
 */
import { useState } from '@wordpress/element';
import type { AgentConnection, CreatedAgentToken } from '@core/api/agent';
import { errorMessage } from '@core/api/error-message';
import {
	useAgentConnections,
	useCreateAgentToken,
	useRevokeAgentConnection,
} from '@core/hooks/use-agent';
import {
	Badge,
	Banner,
	BlockStack,
	Button,
	Card,
	Checkbox,
	InlineStack,
	Modal,
	Text,
	TextField,
} from '@ui/kit';
import { t } from '@ui/i18n';

function mcpServerUrl(): string {
	return `${ window.kairopopAdmin.apiUrl.replace( /\/$/, '' ) }/mcp`;
}

export function AssistantsCard() {
	const connections = useAgentConnections();
	const revoke = useRevokeAgentConnection();
	const [ creating, setCreating ] = useState( false );
	const url = mcpServerUrl();
	const items = connections.data?.items ?? [];

	return (
		<Card>
			<BlockStack gap="300">
				<InlineStack
					align="space-between"
					blockAlign="center"
					gap="200"
				>
					<Text as="h2" variant="headingMd">
						{ t( 'assistants.title' ) }
					</Text>
					<Button onClick={ () => setCreating( true ) }>
						{ t( 'assistants.createToken' ) }
					</Button>
				</InlineStack>
				<Text tone="subdued">
					{ t( 'wordpress.assistantsCard.letChatgptClaudeCursorOr' ) }
				</Text>
				<TextField
					label={ t( 'assistants.serverUrl' ) }
					value={ url }
					onChange={ () => undefined }
					readOnly
					helpText={ t( 'wordpress.assistantsCard.addThisUrlAsA' ) }
					connectedRight={ <CopyButton value={ url } /> }
				/>

				{ connections.isError ? (
					<Banner tone="critical">{ t( 'errors.generic' ) }</Banner>
				) : null }
				{ connections.data && items.length === 0 ? (
					<Text variant="bodySm" tone="subdued">
						{ t( 'assistants.empty' ) }
					</Text>
				) : null }
				{ items.length > 0 ? (
					<ul className="assistants__list">
						{ items.map( ( item ) => (
							<ConnectionRow
								key={ item.id }
								item={ item }
								busy={ revoke.isPending }
								onRevoke={ () => revoke.mutate( item.id ) }
							/>
						) ) }
					</ul>
				) : null }
				{ revoke.error ? (
					<Banner tone="critical">
						{ errorMessage( revoke.error ) }
					</Banner>
				) : null }
			</BlockStack>
			{ creating ? (
				<CreateTokenModal onClose={ () => setCreating( false ) } />
			) : null }
		</Card>
	);
}

function ConnectionRow( {
	item,
	busy,
	onRevoke,
}: {
	item: AgentConnection;
	busy: boolean;
	onRevoke: () => void;
} ) {
	const lastUsed = item.last_used_at
		? new Date( item.last_used_at ).toLocaleString(
				window.kairopopAdmin.locale
			)
		: null;
	const write = item.scopes.includes( 'write' );
	const name =
		item.name ||
		( item.kind === 'assistant'
			? t( 'assistants.unnamedAssistant' )
			: item.prefix );

	function confirmRevoke() {
		// eslint-disable-next-line no-alert -- the same confirm wp-admin uses for destructive actions.
		const sure = window.confirm(
			t( 'wordpress.assistantsCard.revokeAnythingUsingItLoses', {
				value: name,
			} )
		);
		if ( sure ) {
			onRevoke();
		}
	}

	return (
		<li className="assistants__row">
			<BlockStack gap="100">
				<InlineStack gap="200" blockAlign="center">
					<Text as="span" fontWeight="semibold">
						{ name }
					</Text>
					<Badge>
						{ item.kind === 'assistant'
							? t( 'assistants.kindAssistant' )
							: t( 'assistants.kindToken' ) }
					</Badge>
					<Badge tone={ write ? 'attention' : undefined }>
						{ write
							? t( 'assistants.scopeWrite' )
							: t( 'assistants.scopeRead' ) }
					</Badge>
				</InlineStack>
				<Text as="span" variant="bodySm" tone="subdued">
					{ lastUsed
						? t( 'assistants.lastUsed', { date: lastUsed } )
						: t( 'assistants.neverUsed' ) }
				</Text>
			</BlockStack>
			<Button
				tone="critical"
				variant="plain"
				disabled={ busy }
				onClick={ confirmRevoke }
			>
				{ t( 'assistants.revoke' ) }
			</Button>
		</li>
	);
}

function CopyButton( { value }: { value: string } ) {
	const [ copied, setCopied ] = useState( false );
	return (
		<Button
			onClick={ () => {
				void navigator.clipboard
					?.writeText( value )
					.then( () => setCopied( true ) );
			} }
		>
			{ copied ? t( 'assistants.copied' ) : t( 'assistants.copy' ) }
		</Button>
	);
}

function CreateTokenModal( { onClose }: { onClose: () => void } ) {
	const create = useCreateAgentToken();
	const [ name, setName ] = useState( '' );
	const [ write, setWrite ] = useState( false );
	const [ created, setCreated ] = useState< CreatedAgentToken | null >(
		null
	);

	async function onCreate() {
		try {
			setCreated(
				await create.mutateAsync( { name: name.trim(), write } )
			);
		} catch {
			// Shown from create.error.
		}
	}

	return (
		<Modal
			open
			title={ t( 'assistants.createToken' ) }
			onClose={ onClose }
			primaryAction={
				created
					? { content: t( 'assistants.done' ), onAction: onClose }
					: {
							content: t( 'assistants.create' ),
							loading: create.isPending,
							disabled: ! name.trim(),
							onAction: () => void onCreate(),
						}
			}
			secondaryActions={
				created
					? []
					: [
							{
								content: t( 'integrations.cancel' ),
								onAction: onClose,
							},
						]
			}
		>
			{ created ? (
				<BlockStack gap="300">
					<Banner tone="warning">
						{ t( 'assistants.tokenOnce' ) }
					</Banner>
					<TextField
						label={ t( 'assistants.kindToken' ) }
						value={ created.token }
						onChange={ () => undefined }
						readOnly
						connectedRight={
							<CopyButton value={ created.token } />
						}
					/>
					<Text variant="bodySm" tone="subdued">
						{ t( 'assistants.tokenUsage' ) }
					</Text>
				</BlockStack>
			) : (
				<BlockStack gap="300">
					<TextField
						label={ t( 'assistants.tokenName' ) }
						value={ name }
						onChange={ setName }
						placeholder={ t( 'assistants.tokenNamePlaceholder' ) }
						maxLength={ 120 }
					/>
					<Checkbox
						label={ t( 'assistants.allowWrite' ) }
						helpText={ t( 'assistants.allowWriteHelp' ) }
						checked={ write }
						onChange={ setWrite }
					/>
					{ create.error ? (
						<Banner tone="critical">
							{ errorMessage( create.error ) }
						</Banner>
					) : null }
				</BlockStack>
			) }
		</Modal>
	);
}
