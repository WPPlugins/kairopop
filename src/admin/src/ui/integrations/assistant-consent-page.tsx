/**
 * OAuth consent for an MCP client, the WordPress twin of the Shopify app's
 * AssistantConsentPage. The API's store picker sends the merchant here
 * (`admin.php?page=kairopop&view=connect&request=…`); the answer returns them
 * to the assistant's redirect URI. Signed in to wp-admin, the plugin's signed
 * proxy identifies the store.
 */
import { useState } from '@wordpress/element';
import { errorMessage } from '@core/api/error-message';
import { useAgentConsent, useAnswerAgentConsent } from '@core/hooks/use-agent';
import {
	Banner,
	BlockStack,
	Button,
	Card,
	Checkbox,
	InlineStack,
	Spinner,
	Text,
} from '@ui/kit';
import { t } from '@ui/i18n';

export function AssistantConsentPage( {
	request,
	onDone,
}: {
	request: string;
	onDone: () => void;
} ) {
	const consent = useAgentConsent( request );
	const answer = useAnswerAgentConsent( request );
	const [ write, setWrite ] = useState( false );
	const canWrite =
		consent.data?.requested_scopes.includes( 'write' ) ?? false;

	async function respond( approve: boolean ) {
		try {
			const result = await answer.mutateAsync(
				approve ? { approve: true, write } : { approve: false }
			);
			window.location.assign( result.redirect_url );
		} catch {
			// Shown from answer.error.
		}
	}

	return (
		<div className="assistant-consent">
			<div className="assistant-consent__inner">
				<Card>
					{ consent.isLoading ? <Spinner /> : null }
					{ consent.isError ? (
						<BlockStack gap="300">
							<Banner tone="warning">
								{ errorMessage( consent.error ) }
							</Banner>
							<div>
								<Button onClick={ onDone }>
									{ t( 'assistants.consent.backToApp' ) }
								</Button>
							</div>
						</BlockStack>
					) : null }
					{ consent.data ? (
						<BlockStack gap="400">
							<Text as="h1" variant="headingLg">
								{ t( 'assistants.consent.title', {
									client: consent.data.client_name,
								} ) }
							</Text>
							<Text>
								{ t( 'assistants.consent.body', {
									client: consent.data.client_name,
									shop: consent.data.shop,
								} ) }
							</Text>
							<ul className="assistant-consent__scopes">
								<li>{ t( 'assistants.consent.read' ) }</li>
								{ write ? (
									<li>{ t( 'assistants.consent.write' ) }</li>
								) : null }
							</ul>
							{ canWrite ? (
								<Checkbox
									label={ t( 'assistants.allowWrite' ) }
									helpText={ t(
										'assistants.allowWriteHelp'
									) }
									checked={ write }
									onChange={ setWrite }
								/>
							) : null }
							{ consent.data.redirect_host ? (
								<Text variant="bodySm" tone="subdued">
									{ t( 'assistants.consent.redirect', {
										host: consent.data.redirect_host,
									} ) }
								</Text>
							) : null }
							{ answer.error ? (
								<Banner tone="critical">
									{ errorMessage( answer.error ) }
								</Banner>
							) : null }
							<InlineStack gap="200" align="end">
								<Button
									disabled={ answer.isPending }
									onClick={ () => void respond( false ) }
								>
									{ t( 'assistants.consent.deny' ) }
								</Button>
								<Button
									variant="primary"
									loading={ answer.isPending }
									onClick={ () => void respond( true ) }
								>
									{ t( 'assistants.consent.approve' ) }
								</Button>
							</InlineStack>
						</BlockStack>
					) : null }
				</Card>
			</div>
		</div>
	);
}
