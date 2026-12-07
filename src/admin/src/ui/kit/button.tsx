import { Icon } from '@wordpress/icons';
import type { MouseEvent, ReactElement, ReactNode } from 'react';
import { Spinner } from '@ui/kit/spinner';

export interface ButtonProps {
	children?: ReactNode;
	variant?: 'primary' | 'secondary' | 'tertiary' | 'plain';
	size?: 'slim' | 'medium' | 'large';
	tone?: 'critical';
	/** An icon from `@wordpress/icons`. */
	icon?: ReactElement;
	/** Label for an icon-only button. */
	accessibilityLabel?: string;
	submit?: boolean;
	disabled?: boolean;
	loading?: boolean;
	pressed?: boolean;
	fullWidth?: boolean;
	className?: string;
	/** Renders a link; `external` opens it in a new tab. */
	url?: string;
	external?: boolean;
	onClick?: ( event: MouseEvent< HTMLButtonElement > ) => void;
}

/** The Shopify app's button look: dark primary, bevelled secondary, link-like plain. */
export function Button( {
	children,
	variant = 'secondary',
	size = 'medium',
	tone,
	icon,
	accessibilityLabel,
	submit = false,
	disabled = false,
	loading = false,
	pressed,
	fullWidth = false,
	className,
	url,
	external = false,
	onClick,
}: ButtonProps ) {
	const classes = [
		'kairopop-btn',
		`kairopop-btn--${ variant }`,
		size !== 'medium' ? `kairopop-btn--${ size }` : '',
		tone ? `kairopop-btn--${ tone }` : '',
		fullWidth ? 'kairopop-btn--full' : '',
		icon && ! children ? 'kairopop-btn--icon-only' : '',
		pressed ? 'is-pressed' : '',
		loading ? 'is-loading' : '',
		className ?? '',
	]
		.filter( Boolean )
		.join( ' ' );

	if ( url ) {
		return (
			<a
				href={ url }
				className={ classes }
				aria-label={ accessibilityLabel }
				{ ...( external
					? { target: '_blank', rel: 'noopener noreferrer' }
					: {} ) }
			>
				{ icon && <Icon icon={ icon } size={ 20 } /> }
				{ children }
			</a>
		);
	}

	return (
		<button
			type={ submit ? 'submit' : 'button' }
			className={ classes }
			disabled={ disabled || loading }
			aria-busy={ loading || undefined }
			aria-pressed={ pressed }
			aria-label={ accessibilityLabel }
			onClick={ onClick }
		>
			{ icon && <Icon icon={ icon } size={ 20 } /> }
			{ children }
			{ loading && <Spinner /> }
		</button>
	);
}
