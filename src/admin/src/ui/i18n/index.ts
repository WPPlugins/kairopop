/**
 * The screens translate with the Shopify app's i18next setup and catalogs
 * (admin/src/shared/core/i18n, copied as is). WordPress-only strings and the
 * few Shopify ones worded differently here (coupons, WooCommerce) live in
 * ./locales and are layered over the Shopify catalog of the same language.
 */
import {
	DEFAULT_LOCALE,
	changeAppLocale,
	i18n,
	initI18n,
	type AppLocale,
} from '@core/i18n';

type Catalog = Record< string, unknown >;

const WORDPRESS_CATALOGS: Record<
	AppLocale,
	() => Promise< { default: Catalog } >
> = {
	cs: () => import( './locales/cs.json' ),
	da: () => import( './locales/da.json' ),
	de: () => import( './locales/de.json' ),
	en: () => import( './locales/en.json' ),
	es: () => import( './locales/es.json' ),
	fi: () => import( './locales/fi.json' ),
	fr: () => import( './locales/fr.json' ),
	it: () => import( './locales/it.json' ),
	ja: () => import( './locales/ja.json' ),
	ko: () => import( './locales/ko.json' ),
	nb: () => import( './locales/nb.json' ),
	nl: () => import( './locales/nl.json' ),
	pl: () => import( './locales/pl.json' ),
	'pt-BR': () => import( './locales/pt-BR.json' ),
	'pt-PT': () => import( './locales/pt-PT.json' ),
	sv: () => import( './locales/sv.json' ),
	th: () => import( './locales/th.json' ),
	tr: () => import( './locales/tr.json' ),
	'zh-CN': () => import( './locales/zh-CN.json' ),
	'zh-TW': () => import( './locales/zh-TW.json' ),
};

const layered = new Set< string >();

/** Adds the WordPress strings to the loaded Shopify catalog of `locale`. */
async function layerWordPressCatalog( locale: AppLocale ): Promise< void > {
	if ( layered.has( locale ) ) {
		return;
	}
	const loader =
		WORDPRESS_CATALOGS[ locale ] ?? WORDPRESS_CATALOGS[ DEFAULT_LOCALE ];
	const { default: catalog } = await loader();
	i18n.addResourceBundle( locale, 'translation', catalog, true, true );
	layered.add( locale );
}

async function layerActiveCatalogs(): Promise< void > {
	await layerWordPressCatalog( DEFAULT_LOCALE );
	await layerWordPressCatalog( i18n.language as AppLocale );
}

/** Starts i18next in the store's last known language (the site's on first run). */
export async function initAdminI18n( storeLocale: string | null ) {
	await initI18n( { storeLocale } );
	await layerActiveCatalogs();
}

/** Switches the screens to `locale`; the caller re-renders the app. */
export async function changeAdminLocale( locale: AppLocale ) {
	// Shopify's loader skips a language that already has a bundle, so its
	// catalog goes in first and the WordPress strings over it.
	await changeAppLocale( locale );
	await layerActiveCatalogs();
}

export function t( key: string, options?: Record< string, unknown > ): string {
	return i18n.t( key, options ) as string;
}
