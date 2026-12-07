/**
 * WordPress version of the Shopify app's API client hook: calls go to the
 * plugin's admin proxy (`kairopop/v1/admin/*`) with the WP REST nonce, and the
 * plugin signs them for the current user (docs/baglanti-sozlesmesi.md).
 */
import { useMemo } from 'react';
import apiFetch from '@wordpress/api-fetch';
import { addQueryArgs } from '@wordpress/url';
import {
	ApiError,
	type ApiClient,
	type DownloadedFile,
} from '@core/api/client';
import { i18n } from '@core/i18n';

const API_PREFIX = '/api/v1/';
const DESIGN_ASSETS_PREFIX = '/api/v1/design-assets/';

function proxyPath( path: string ): string {
	if ( ! path.startsWith( API_PREFIX ) ) {
		throw new Error( `Unexpected API path: ${ path }` );
	}
	return `/kairopop/v1/admin/${ path.slice( API_PREFIX.length ) }`;
}

/**
 * Skin images come as API-relative paths (same origin in the Shopify app); here
 * they load through the plugin's admin proxy, with the REST nonce in the URL.
 */
function localAssetUrls< T >( value: T ): T {
	if ( typeof value === 'string' ) {
		if ( ! value.startsWith( DESIGN_ASSETS_PREFIX ) ) {
			return value;
		}
		const [ path, query = '' ] = value
			.slice( DESIGN_ASSETS_PREFIX.length )
			.split( '?' );
		const { url, nonce } = window.kairopopAdmin.assets;
		return addQueryArgs( url + path, {
			...Object.fromEntries( new URLSearchParams( query ) ),
			_wpnonce: nonce,
		} ) as T;
	}
	if ( Array.isArray( value ) ) {
		return value.map( localAssetUrls ) as T;
	}
	if ( value && typeof value === 'object' ) {
		return Object.fromEntries(
			Object.entries( value ).map( ( [ key, item ] ) => [
				key,
				localAssetUrls( item ),
			] )
		) as T;
	}
	return value;
}

/**
 * Errors from WordPress or the plugin itself (`{code, message}`, already translated),
 * as opposed to the API's `{error: {...}}`, reach the UI as their message.
 */
function wordPressError( body: unknown ): Error | null {
	if ( body && typeof body === 'object' && ! ( 'error' in body ) ) {
		const { message } = body as { message?: unknown };
		if ( typeof message === 'string' && message ) {
			return new Error( message );
		}
	}
	return null;
}

async function send( path: string, init: RequestInit ): Promise< Response > {
	try {
		return ( await apiFetch( {
			path: proxyPath( path ),
			method: init.method ?? 'GET',
			body: init.body as BodyInit | undefined,
			headers: { 'Content-Type': 'application/json' },
			parse: false,
		} ) ) as Response;
	} catch ( error ) {
		if ( error instanceof Response ) {
			let body: unknown;
			try {
				body = await error.json();
			} catch {
				throw new Error(
					i18n.t( 'errors.httpStatus', {
						prefix: i18n.t( 'errors.requestFailed' ),
						status: error.status,
					} )
				);
			}
			throw (
				wordPressError( body ) ??
				new ApiError(
					error.status,
					body as ConstructorParameters< typeof ApiError >[ 1 ]
				)
			);
		}
		throw error;
	}
}

function createWordPressClient(): ApiClient {
	async function request< T >(
		path: string,
		init: RequestInit = {}
	): Promise< T > {
		const response = await send( path, init );
		if ( response.status === 204 ) {
			return undefined as T;
		}
		return localAssetUrls( ( await response.json() ) as T );
	}

	async function download(
		path: string,
		init: RequestInit = {}
	): Promise< DownloadedFile > {
		const response = await send( path, init );
		const header = response.headers.get( 'Content-Disposition' );
		const match = header ? /filename="?([^";]+)"?/i.exec( header ) : null;
		return {
			blob: await response.blob(),
			filename: match ? match[ 1 ] : null,
		};
	}

	return { request, download };
}

const client = createWordPressClient();

export function useApiClient(): ApiClient {
	return useMemo( () => client, [] );
}
