/**
 * Sections live in the `view` query arg (`admin.php?page=kairopop&view=settings`),
 * the same URLs as the submenus Kairopop_Admin_Page adds, so the back button and
 * bookmarks work like the rest of wp-admin. Within Home the campaign flow keeps
 * its own state, as in the Shopify app; `campaign=<id>` only opens a campaign
 * once (CampaignLinkSync), like the Shopify app's deep links.
 */
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from '@wordpress/element';
import { addQueryArgs, getQueryArg, removeQueryArgs } from '@wordpress/url';
import type { MouseEvent, ReactNode } from 'react';

export const VIEWS = [
	'home',
	'settings',
	'integrations',
	'subscription',
	'help',
	// MCP consent (`&request=…`); no submenu, the API's store picker links here.
	'connect',
] as const;
export type View = ( typeof VIEWS )[ number ];

export interface Route {
	view: View;
	campaignId: string | null;
	/** Pending assistant connection, on the connect view. */
	connectRequest: string | null;
}

function currentRoute(): Route {
	const value = getQueryArg( window.location.href, 'view' );
	const view = ( VIEWS as readonly unknown[] ).includes( value )
		? ( value as View )
		: 'home';
	const campaign = getQueryArg( window.location.href, 'campaign' );
	const request = getQueryArg( window.location.href, 'request' );
	return {
		view,
		campaignId:
			view === 'home' && typeof campaign === 'string' && campaign
				? campaign
				: null,
		connectRequest:
			view === 'connect' && typeof request === 'string' && request
				? request
				: null,
	};
}

export function viewUrl( view: View, campaignId?: string | null ): string {
	const args: Record< string, string > = {};
	if ( view !== 'home' ) {
		args.view = view;
	}
	if ( view === 'home' && campaignId ) {
		args.campaign = campaignId;
	}
	return addQueryArgs( window.kairopopAdmin.pageUrl, args );
}

/** Moves wp-admin's "current" submenu mark to the section shown, after in-app navigation. */
function markSubmenu( view: View ) {
	const menu = document.getElementById( 'toplevel_page_kairopop' );
	const target = viewUrl( view );
	menu?.querySelectorAll< HTMLAnchorElement >( '.wp-submenu a' ).forEach(
		( link ) => {
			const current = link.href === target;
			link.classList.toggle( 'current', current );
			link.parentElement?.classList.toggle( 'current', current );
			if ( current ) {
				link.setAttribute( 'aria-current', 'page' );
			} else {
				link.removeAttribute( 'aria-current' );
			}
		}
	);
}

interface RouterValue extends Route {
	navigate: ( view: View, campaignId?: string | null ) => void;
	/** Drops `campaign` from the URL once it has been opened. */
	clearCampaign: () => void;
}

const RouterContext = createContext< RouterValue | null >( null );

export function RouterProvider( { children }: { children: ReactNode } ) {
	const [ route, setRoute ] = useState< Route >( currentRoute );

	useEffect( () => {
		const onPop = () => setRoute( currentRoute() );
		window.addEventListener( 'popstate', onPop );
		return () => window.removeEventListener( 'popstate', onPop );
	}, [] );

	useEffect( () => markSubmenu( route.view ), [ route.view ] );

	const navigate = useCallback(
		( view: View, campaignId: string | null = null ) => {
			const next = {
				view,
				campaignId: view === 'home' ? campaignId : null,
				connectRequest: null,
			};
			window.history.pushState(
				null,
				'',
				viewUrl( view, next.campaignId )
			);
			setRoute( next );
		},
		[]
	);

	const clearCampaign = useCallback( () => {
		window.history.replaceState(
			null,
			'',
			removeQueryArgs( window.location.href, 'campaign' )
		);
		setRoute( ( current ) => ( { ...current, campaignId: null } ) );
	}, [] );

	const value = useMemo(
		() => ( { ...route, navigate, clearCampaign } ),
		[ route, navigate, clearCampaign ]
	);
	return (
		<RouterContext.Provider value={ value }>
			{ children }
		</RouterContext.Provider>
	);
}

export function useRouter(): RouterValue {
	const value = useContext( RouterContext );
	if ( ! value ) {
		throw new Error( 'useRouter needs RouterProvider' );
	}
	return value;
}

/** A plain click stays in the app; modified clicks open the link as usual. */
export function isPlainClick( event: MouseEvent ): boolean {
	return ! (
		event.metaKey ||
		event.ctrlKey ||
		event.shiftKey ||
		event.altKey ||
		event.button !== 0
	);
}
