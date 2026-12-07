import { useEffect, useState } from '@wordpress/element';
import { canonicalizeLocale, i18n } from '@core/i18n';
import { useCurrentStore } from '@core/hooks/use-current-store';
import { CompanionLayout } from '@ui/companion/companion-layout';
import { HelpPage } from '@ui/help/help-page';
import { AssistantConsentPage } from '@ui/integrations/assistant-consent-page';
import { IntegrationsPage } from '@ui/integrations/integrations-page';
import {
	RouterProvider,
	VIEWS,
	isPlainClick,
	useRouter,
	viewUrl,
	type View,
} from '@ui/router';
import { QuotaBanner } from '@ui/subscription/quota-banner';
import { SubscriptionPage } from '@ui/subscription/subscription-page';
import { changeAdminLocale } from '@ui/i18n';
import { useFillHeight } from '@ui/use-fill-height';

/** The Kairopop submenus switch sections in place instead of reloading the page. */
function useSubmenuLinks() {
	const { navigate } = useRouter();
	useEffect( () => {
		const menu = document.getElementById( 'toplevel_page_kairopop' );
		if ( ! menu ) {
			return;
		}
		const onClick = ( event: MouseEvent ) => {
			const link = ( event.target as Element ).closest( 'a' );
			if (
				! link ||
				! isPlainClick( event as unknown as React.MouseEvent )
			) {
				return;
			}
			const view = VIEWS.find(
				( item ) => viewUrl( item ) === link.href
			);
			if ( view ) {
				event.preventDefault();
				navigate( view );
			}
		};
		menu.addEventListener( 'click', onClick );
		return () => menu.removeEventListener( 'click', onClick );
	}, [ navigate ] );
}

function Route( { view }: { view: View } ) {
	const { connectRequest, navigate } = useRouter();
	switch ( view ) {
		case 'home':
			return <CompanionLayout />;
		case 'settings':
			return <CompanionLayout settings />;
		case 'integrations':
			return <IntegrationsPage />;
		case 'subscription':
			return <SubscriptionPage />;
		case 'help':
			return <HelpPage />;
		case 'connect':
			return connectRequest ? (
				<AssistantConsentPage
					request={ connectRequest }
					onDone={ () => navigate( 'integrations' ) }
				/>
			) : (
				<IntegrationsPage />
			);
	}
}

function Frame() {
	const { view } = useRouter();
	const ref = useFillHeight< HTMLDivElement >();
	useSubmenuLinks();

	return (
		<div className="kairopop-app kairopop-wrap" ref={ ref }>
			<div className="app-frame">
				<QuotaBanner />
				<div className="app-frame__routes">
					{ /* Settings shares Home's layout but is its own screen, like the Shopify app's route. */ }
					<Route key={ view } view={ view } />
				</div>
			</div>
		</div>
	);
}

/** The screens follow the store's language (Settings), like the Shopify app. */
function useStoreUiLocale() {
	const { data: store } = useCurrentStore();
	const [ locale, setLocale ] = useState( i18n.language );
	const wanted = canonicalizeLocale( store?.locale );
	useEffect( () => {
		if ( ! wanted || wanted === locale ) {
			return;
		}
		changeAdminLocale( wanted )
			.catch( () => undefined )
			.then( () => setLocale( i18n.language ) );
	}, [ wanted, locale ] );
	return locale;
}

export function App() {
	const locale = useStoreUiLocale();
	return (
		<RouterProvider>
			{ /* Remounts so every string is read again in the new language. */ }
			<Frame key={ locale } />
		</RouterProvider>
	);
}
