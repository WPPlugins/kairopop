import { useEffect, useRef } from '@wordpress/element';
import type { ReactNode } from 'react';
import { t } from '@ui/i18n';

/**
 * The flow's own dialog (the Shopify app's overlay + card). It stays inside
 * `.kairopop-app` so the app's tokens and font apply; Escape and a click on the
 * backdrop close it, and focus moves in and back.
 */
export function ContentModal( {
	titleId,
	title,
	subtitle,
	className,
	headerClassName,
	onClose,
	children,
}: {
	titleId: string;
	title: string;
	subtitle?: string;
	className?: string;
	headerClassName?: string;
	onClose: () => void;
	children: ReactNode;
} ) {
	const cardRef = useRef< HTMLDivElement >( null );

	useEffect( () => {
		const opener = cardRef.current?.ownerDocument
			.activeElement as HTMLElement | null;
		const first = cardRef.current?.querySelector< HTMLElement >(
			'input, select, textarea, button:not(.popups-content__icon-btn)'
		);
		( first ?? cardRef.current )?.focus();
		const onKey = ( event: KeyboardEvent ) => {
			if ( event.key === 'Escape' ) {
				onClose();
			}
		};
		document.addEventListener( 'keydown', onKey );
		return () => {
			document.removeEventListener( 'keydown', onKey );
			opener?.focus();
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [] );

	return (
		// eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
		<div
			className="popups-content__modal-overlay"
			onClick={ ( event ) => {
				if ( event.target === event.currentTarget ) {
					onClose();
				}
			} }
		>
			<div
				ref={ cardRef }
				className={ [ 'popups-content__modal-card', className ]
					.filter( Boolean )
					.join( ' ' ) }
				role="dialog"
				aria-modal="true"
				aria-labelledby={ titleId }
				tabIndex={ -1 }
			>
				<header
					className={ [
						'popups-content__modal-header',
						headerClassName,
					]
						.filter( Boolean )
						.join( ' ' ) }
				>
					{ subtitle ? (
						<div>
							<h2 id={ titleId }>{ title }</h2>
							<p className="popups-content__modal-subtitle">
								{ subtitle }
							</p>
						</div>
					) : (
						<h2 id={ titleId }>{ title }</h2>
					) }
					<button
						type="button"
						className="popups-content__icon-btn"
						aria-label={ t( 'flow.config.closeModal' ) }
						onClick={ onClose }
					>
						×
					</button>
				</header>
				{ children }
			</div>
		</div>
	);
}
