export function Spinner( {
	size = 'small',
	label,
}: {
	size?: 'small' | 'large';
	/** Announced to screen readers; without it the spinner is decorative. */
	label?: string;
} ) {
	return (
		<span
			className={ `kairopop-spinner${ size === 'large' ? ' kairopop-spinner--large' : '' }` }
			role={ label ? 'status' : undefined }
			aria-label={ label }
			aria-hidden={ label ? undefined : true }
		/>
	);
}
