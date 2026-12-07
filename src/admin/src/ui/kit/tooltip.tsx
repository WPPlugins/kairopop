import { useId, useState } from '@wordpress/element';
import type { ReactNode } from 'react';

/** Shows `content` while its child is hovered or focused; the child is described by it. */
export function Tooltip( {
	content,
	children,
}: {
	content: string;
	children: ReactNode;
} ) {
	const id = useId();
	const [ open, setOpen ] = useState( false );
	return (
		<span className="kairopop-tooltip">
			<button
				type="button"
				className="kairopop-tooltip__trigger"
				aria-describedby={ id }
				onMouseEnter={ () => setOpen( true ) }
				onMouseLeave={ () => setOpen( false ) }
				onFocus={ () => setOpen( true ) }
				onBlur={ () => setOpen( false ) }
				onKeyDown={ ( event ) => {
					if ( event.key === 'Escape' ) {
						setOpen( false );
					}
				} }
			>
				{ children }
			</button>
			<span
				id={ id }
				role="tooltip"
				className="kairopop-tooltip__bubble"
				hidden={ ! open }
			>
				{ content }
			</span>
		</span>
	);
}
