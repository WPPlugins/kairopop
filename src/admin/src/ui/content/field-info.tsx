import { useInstanceId } from '@wordpress/compose';
import { t } from '@ui/i18n';

/**
 * ⓘ next to a field label; the explanation opens on hover or keyboard focus
 * instead of taking a line under the field. Place it inside `.popups-content__field-head`.
 */
export function FieldInfo( { text }: { text: string } ) {
	const id = `kairopop-info-${ useInstanceId( FieldInfo ) }`;
	return (
		<span className="popups-content__info">
			<button
				type="button"
				className="popups-content__info-btn"
				aria-label={ t( 'flow.config.moreInfo' ) }
				aria-describedby={ id }
			>
				<svg viewBox="0 0 20 20" aria-hidden focusable="false">
					<circle
						cx="10"
						cy="10"
						r="8.25"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.5"
					/>
					<path
						d="M10 9v5"
						stroke="currentColor"
						strokeWidth="1.6"
						strokeLinecap="round"
					/>
					<circle cx="10" cy="6.25" r="1" fill="currentColor" />
				</svg>
			</button>
			<span id={ id } role="tooltip" className="popups-content__info-tip">
				{ text }
			</span>
		</span>
	);
}

/** Label row with an optional ⓘ explanation. */
export function FieldHead( {
	htmlFor,
	label,
	info,
}: {
	htmlFor?: string;
	label: string;
	info?: string | null;
} ) {
	return (
		<div className="popups-content__field-head">
			{ htmlFor ? (
				<label htmlFor={ htmlFor }>{ label }</label>
			) : (
				<span className="popups-content__field-label">{ label }</span>
			) }
			{ info ? <FieldInfo text={ info } /> : null }
		</div>
	);
}
