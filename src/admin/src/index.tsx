/**
 * Kairopop admin app: mounts on #kairopop-admin (Kairopop_Admin_Page) while the store is connected.
 */
import { createRoot } from '@wordpress/element';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { loadStorePrefs } from '@core/store/store-prefs';
import { App } from '@ui/app';
import { initAdminI18n } from '@ui/i18n';
import './ui/styles/base.scss';
import './shared/styles/app-shell.css';
import './shared/styles/companion-panel.css';
import './shared/styles/content-panel.css';
import './shared/styles/account-settings-sections.css';
import './shared/styles/integrations-page.css';
import './shared/styles/assistants.css';
import './shared/styles/subscription-page.css';
import './shared/styles/help-page.css';
import './ui/styles/tokens.scss';
import './ui/styles/kit.scss';
import './ui/styles/panels.scss';
import './ui/styles/screen.scss';
import './ui/styles/wp-admin.scss';

const queryClient = new QueryClient( {
	defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
} );

const root = document.getElementById( 'kairopop-admin' );
if ( root ) {
	// The store's last known language, or the WordPress user's on first run.
	initAdminI18n( loadStorePrefs()?.locale ?? window.kairopopAdmin.locale )
		.catch( () => undefined )
		.then( () =>
			createRoot( root ).render(
				<QueryClientProvider client={ queryClient }>
					<App />
				</QueryClientProvider>
			)
		);
}
