import type { ReactNode } from 'react';

export type BadgeTone =
	'info' | 'success' | 'warning' | 'critical' | 'attention' | 'magic';

export function Badge( {
	children,
	tone,
	size = 'medium',
}: {
	children: ReactNode;
	tone?: BadgeTone;
	size?: 'small' | 'medium';
} ) {
	return (
		<span
			className={ [
				'kairopop-badge',
				tone ? `kairopop-badge--${ tone }` : '',
				size === 'small' ? 'kairopop-badge--small' : '',
			]
				.filter( Boolean )
				.join( ' ' ) }
		>
			{ children }
		</span>
	);
}
