import { useState } from '@wordpress/element';
import type { ReactNode } from 'react';
import { FieldInfo } from '@ui/content/field-info';

/**
 * A settings group that folds away. The header keeps a one-line summary of what
 * is set inside, so a closed group still says what it does. Children stay mounted
 * while closed, so their local state survives.
 */
export function CollapsibleSection( {
	title,
	summary,
	info,
	defaultOpen = false,
	children,
}: {
	title: string;
	summary: string;
	info?: string;
	defaultOpen?: boolean;
	children: ReactNode;
} ) {
	const [ open, setOpen ] = useState( defaultOpen );
	return (
		<details
			className="popups-content__collapsible"
			open={ open }
			onToggle={ ( event ) => setOpen( event.currentTarget.open ) }
		>
			<summary className="popups-content__collapsible-head">
				<span className="popups-content__collapsible-title">
					{ title }
				</span>
				{ info ? (
					// The ⓘ explains the group; clicking it must not fold the group.
					// eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
					<span onClick={ ( event ) => event.preventDefault() }>
						<FieldInfo text={ info } />
					</span>
				) : null }
				<span className="popups-content__collapsible-summary">
					{ summary }
				</span>
				<svg
					className="popups-content__collapsible-chevron"
					viewBox="0 0 20 20"
					aria-hidden
					focusable="false"
				>
					<path
						d="M7 5l5 5-5 5"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.8"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
			</summary>
			<div className="popups-content__collapsible-body">{ children }</div>
		</details>
	);
}
