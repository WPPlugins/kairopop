import { useLayoutEffect, useRef } from '@wordpress/element';

/**
 * Sizes the app to the rest of the viewport, below the admin bar and whatever
 * WordPress or WooCommerce print above it (headers, notices), so the panels
 * scroll inside like the Shopify app's iframe instead of the page scrolling.
 */
export function useFillHeight< T extends HTMLElement >() {
	const ref = useRef< T >( null );

	useLayoutEffect( () => {
		const element = ref.current;
		if ( ! element ) {
			return;
		}
		const update = () => {
			const top = element.getBoundingClientRect().top + window.scrollY;
			element.style.setProperty(
				'--kairopop-app-height',
				`${ Math.max( 0, window.innerHeight - top ) }px`
			);
		};
		update();
		const observer = new ResizeObserver( update );
		observer.observe( document.body );
		window.addEventListener( 'resize', update );
		return () => {
			observer.disconnect();
			window.removeEventListener( 'resize', update );
		};
	}, [] );

	return ref;
}
