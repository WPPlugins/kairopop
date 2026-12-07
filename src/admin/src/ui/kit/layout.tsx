import type { CSSProperties, ElementType, ReactNode } from 'react';

/** Polaris's space scale: 050 = 2px, 100 = 4px, … 500 = 20px. */
export type Gap = '0' | '050' | '100' | '200' | '300' | '400' | '500';

function space( gap: Gap ): string {
	return gap === '050' ? '2px' : `${ Number( gap ) / 25 }px`;
}

/** A vertical stack, like Polaris's BlockStack. */
export function BlockStack( {
	gap = '0',
	as: Tag = 'div',
	children,
}: {
	gap?: Gap;
	as?: ElementType;
	children: ReactNode;
} ) {
	return (
		<Tag className="kairopop-block" style={ { gap: space( gap ) } }>
			{ children }
		</Tag>
	);
}

/** A row that wraps, like Polaris's InlineStack. */
export function InlineStack( {
	gap = '0',
	align = 'start',
	blockAlign = 'stretch',
	wrap = true,
	children,
}: {
	gap?: Gap;
	align?: 'start' | 'center' | 'end' | 'space-between';
	blockAlign?: 'start' | 'center' | 'end' | 'baseline' | 'stretch';
	wrap?: boolean;
	children: ReactNode;
} ) {
	const style: CSSProperties = {
		alignItems:
			blockAlign === 'start' || blockAlign === 'end'
				? `flex-${ blockAlign }`
				: blockAlign,
		flexWrap: wrap ? 'wrap' : 'nowrap',
		gap: space( gap ),
		justifyContent:
			align === 'start' || align === 'end' ? `flex-${ align }` : align,
	};
	return (
		<div className="kairopop-inline" style={ style }>
			{ children }
		</div>
	);
}

/** A white surface with the Polaris card bevel. */
export function Card( {
	padding = '400',
	children,
}: {
	padding?: '0' | '400';
	children: ReactNode;
} ) {
	return (
		<div
			className={ `kairopop-card${
				padding === '0' ? ' kairopop-card--flush' : ''
			}` }
		>
			{ children }
		</div>
	);
}

/** Text in one of Polaris's variants and tones. */
export function Text( {
	as: Tag = 'p',
	variant = 'bodyMd',
	tone,
	fontWeight,
	id,
	children,
}: {
	as?: ElementType;
	variant?: 'headingXl' | 'headingLg' | 'headingMd' | 'bodyMd' | 'bodySm';
	tone?: 'subdued' | 'critical' | 'success';
	fontWeight?: 'semibold';
	id?: string;
	children: ReactNode;
} ) {
	const className = [
		'kairopop-text',
		`kairopop-text--${ variant }`,
		tone ? `kairopop-text--${ tone }` : '',
		fontWeight ? 'kairopop-text--semibold' : '',
	]
		.filter( Boolean )
		.join( ' ' );
	return (
		<Tag className={ className } id={ id }>
			{ children }
		</Tag>
	);
}

export function Divider() {
	return <hr className="kairopop-divider" />;
}

export function ProgressBar( {
	progress,
	tone = 'primary',
	label,
}: {
	progress: number;
	tone?: 'primary' | 'critical';
	label: string;
} ) {
	const value = Math.max( 0, Math.min( 100, progress ) );
	return (
		<div
			className={ `kairopop-progress kairopop-progress--${ tone }` }
			role="progressbar"
			aria-label={ label }
			aria-valuemin={ 0 }
			aria-valuemax={ 100 }
			aria-valuenow={ Math.round( value ) }
		>
			<span style={ { width: `${ value }%` } } />
		</div>
	);
}
