/**
 * Pick a product or category for the button link, in place of Shopify's resource
 * picker: a button that opens a searchable list. Searches the WooCommerce Store
 * API (public catalogue data) and hands back the item's path on the site.
 */
import { useEffect, useState } from '@wordpress/element';
import apiFetch from '@wordpress/api-fetch';
import { addQueryArgs } from '@wordpress/url';
import { ContentModal } from '@ui/content/content-modal';
import { Spinner } from '@ui/kit';
import { t } from '@ui/i18n';

export type PathKind = 'product' | 'category';

interface StoreItem {
	id: number;
	name: string;
	permalink: string;
}

const SEARCH_DELAY_MS = 250;

/** `/product/hoodie/` or `/?product=hoodie`: what the storefront runtime compares. */
function pathOf( permalink: string ): string {
	const url = new URL( permalink );
	return `${ url.pathname }${ url.search }`;
}

function decode( text: string ): string {
	const node = document.createElement( 'textarea' );
	node.innerHTML = text;
	return node.value;
}

function PathList( {
	kind,
	title,
	onPick,
	onClose,
}: {
	kind: PathKind;
	title: string;
	onPick: ( path: string ) => void;
	onClose: () => void;
} ) {
	const [ search, setSearch ] = useState( '' );
	const [ items, setItems ] = useState< StoreItem[] | null >( null );

	useEffect( () => {
		const timer = window.setTimeout( () => {
			const path =
				kind === 'product'
					? addQueryArgs( '/wc/store/v1/products', {
							search,
							per_page: 20,
						} )
					: '/wc/store/v1/products/categories';
			apiFetch< StoreItem[] >( { path } )
				.then( ( rows ) => {
					const needle = search.trim().toLowerCase();
					setItems(
						kind === 'category' && needle
							? rows.filter( ( row ) =>
									decode( row.name )
										.toLowerCase()
										.includes( needle )
								)
							: rows
					);
				} )
				.catch( () => setItems( [] ) );
		}, SEARCH_DELAY_MS );
		return () => window.clearTimeout( timer );
	}, [ kind, search ] );

	return (
		<ContentModal
			titleId={ `path-picker-${ kind }` }
			title={ title }
			className="kairopop-path-picker"
			onClose={ onClose }
		>
			<div className="popups-content__config-form">
				<div className="popups-content__field">
					<label htmlFor={ `path-picker-${ kind }-search` }>
						{ t( 'flow.config.targeting.sources.search' ) }
					</label>
					<input
						id={ `path-picker-${ kind }-search` }
						type="search"
						value={ search }
						onChange={ ( e ) => setSearch( e.target.value ) }
					/>
				</div>
				{ items === null ? <Spinner /> : null }
				{ items?.length === 0 ? (
					<p className="popups-content__field-hint">
						{ t( 'wordpress.pathPicker.nothingFound' ) }
					</p>
				) : null }
				{ items?.length ? (
					<ul className="kairopop-path-picker__list">
						{ items.map( ( item ) => (
							<li key={ item.id }>
								<button
									type="button"
									onClick={ () => {
										onPick( pathOf( item.permalink ) );
										onClose();
									} }
								>
									<strong>{ decode( item.name ) }</strong>
									<span>{ pathOf( item.permalink ) }</span>
								</button>
							</li>
						) ) }
					</ul>
				) : null }
			</div>
		</ContentModal>
	);
}

export function PathPicker( {
	kind,
	label,
	onPick,
}: {
	kind: PathKind;
	label: string;
	onPick: ( path: string ) => void;
} ) {
	const [ open, setOpen ] = useState( false );
	return (
		<>
			<button
				type="button"
				className="popups-content__btn popups-content__btn--ghost popups-content__btn--sm"
				onClick={ () => setOpen( true ) }
			>
				{ label }
			</button>
			{ open ? (
				<PathList
					kind={ kind }
					title={ label }
					onPick={ onPick }
					onClose={ () => setOpen( false ) }
				/>
			) : null }
		</>
	);
}
