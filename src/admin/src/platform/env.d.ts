/** Config the PHP page prints before the app (Kairopop_Admin_Page::config()). */
interface KairopopAdminConfig {
	apiUrl: string;
	shop: string;
	homeUrl: string;
	pageUrl: string;
	locale: string;
	currency: string;
	version: string;
	assets: { url: string; nonce: string };
	disconnect: { url: string; nonce: string };
}

interface Window {
	kairopopAdmin: KairopopAdminConfig;
}

/** The copied core reads Vite's env; webpack defines the keys it uses. */
interface ImportMetaEnv {
	readonly VITE_API_BASE_URL?: string;
	readonly VITE_I18N_PSEUDO?: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
