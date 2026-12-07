/**
 * WordPress version of the Shopify app's store prefs: the shop comes from the
 * page config (window.kairopopAdmin) instead of the `?shop=` embed URL.
 */
import {
	resolvePageLayout,
	type PageLayout,
	type Store,
} from '@core/types/store';

const STORAGE_KEY = 'kairopop-admin:store-prefs';

export interface StorePrefs {
	shopDomain: string;
	pageLayout: PageLayout;
	locale: string | null;
	name: string | null;
}

interface StorePrefsFile {
	v: 1;
	lastShop: string | null;
	shops: Record< string, StorePrefs >;
}

function emptyFile(): StorePrefsFile {
	return { v: 1, lastShop: null, shops: {} };
}

function normalizeShop( value: string | null | undefined ): string | null {
	const shop = value?.trim().toLowerCase();
	return shop || null;
}

/** The connected site's host, as the API knows the store. */
export function readShopFromUrl(): string | null {
	return normalizeShop(
		typeof window !== 'undefined' ? window.kairopopAdmin?.shop : null
	);
}

function readFile(): StorePrefsFile {
	if ( typeof window === 'undefined' ) {
		return emptyFile();
	}
	try {
		const raw = window.localStorage.getItem( STORAGE_KEY );
		if ( ! raw ) {
			return emptyFile();
		}
		const parsed = JSON.parse( raw ) as Partial< StorePrefsFile >;
		if (
			parsed.v !== 1 ||
			! parsed.shops ||
			typeof parsed.shops !== 'object'
		) {
			return emptyFile();
		}
		return {
			v: 1,
			lastShop: normalizeShop( parsed.lastShop ),
			shops: parsed.shops,
		};
	} catch {
		return emptyFile();
	}
}

function writeFile( file: StorePrefsFile ) {
	if ( typeof window === 'undefined' ) {
		return;
	}
	try {
		window.localStorage.setItem( STORAGE_KEY, JSON.stringify( file ) );
	} catch {
		// ignore quota / private mode
	}
}

function prefsForShop(
	file: StorePrefsFile,
	shop: string | null
): StorePrefs | null {
	if ( ! shop ) {
		return null;
	}
	const prefs = file.shops[ shop ];
	if ( ! prefs || typeof prefs !== 'object' ) {
		return null;
	}
	return {
		shopDomain:
			typeof prefs.shopDomain === 'string' ? prefs.shopDomain : shop,
		pageLayout: resolvePageLayout( prefs.pageLayout ),
		locale: typeof prefs.locale === 'string' ? prefs.locale : null,
		name: typeof prefs.name === 'string' ? prefs.name : null,
	};
}

/** Last known layout/locale for this shop. Used before `/store` returns. */
export function loadStorePrefs( shop = readShopFromUrl() ): StorePrefs | null {
	const file = readFile();
	return prefsForShop( file, shop ) ?? prefsForShop( file, file.lastShop );
}

export function persistStorePrefs( store: Store ) {
	const shop = normalizeShop( store.shop_domain );
	if ( ! shop ) {
		return;
	}

	const file = readFile();
	file.lastShop = shop;
	file.shops[ shop ] = {
		shopDomain: store.shop_domain,
		pageLayout: resolvePageLayout( store.page_layout ),
		locale: store.locale ?? null,
		name: store.name ?? null,
	};
	writeFile( file );
}

function writeOverride(
	patch: Partial< Pick< StorePrefs, 'pageLayout' | 'locale' > >
) {
	const current = loadStorePrefs();
	if ( ! current ) {
		return;
	}
	const shop = normalizeShop( current.shopDomain ) ?? readShopFromUrl();
	if ( ! shop ) {
		return;
	}

	const file = readFile();
	file.lastShop = shop;
	file.shops[ shop ] = { ...current, ...patch };
	writeFile( file );
}

/** Write a layout choice immediately so a remount before PATCH returns stays correct. */
export function persistPageLayoutOverride( pageLayout: PageLayout ) {
	writeOverride( { pageLayout } );
}

/** Write a locale choice immediately so the next bootstrap skips the English flash. */
export function persistLocaleOverride( locale: string | null ) {
	writeOverride( { locale } );
}
