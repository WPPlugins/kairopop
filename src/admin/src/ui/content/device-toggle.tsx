import { t } from '@ui/i18n';

export type PreviewDevice = 'desktop' | 'mobile';

/** Desktop / phone switch above popup previews. */
export function DeviceToggle( {
	value,
	onChange,
}: {
	value: PreviewDevice;
	onChange: ( next: PreviewDevice ) => void;
} ) {
	return (
		<div
			className="popups-content__segmented"
			role="tablist"
			aria-label={ t( 'flow.preview.deviceLabel' ) }
		>
			{ ( [ 'desktop', 'mobile' ] as const ).map( ( device ) => (
				<button
					key={ device }
					type="button"
					role="tab"
					aria-selected={ value === device }
					className={ value === device ? 'is-active' : undefined }
					onClick={ () => onChange( device ) }
				>
					{ device === 'desktop'
						? t( 'flow.preview.devices.desktop' )
						: t( 'flow.preview.devices.mobile' ) }
				</button>
			) ) }
		</div>
	);
}
