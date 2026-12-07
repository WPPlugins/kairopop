import type { ReactNode } from 'react';

/** Trailing arrow for footer actions that advance to the next workflow step. */
export function NextActionLabel( { children }: { children: ReactNode } ) {
	return (
		<span className="popups-content__next-label">
			{ children }
			<span
				className="popups-content__next-label-icon"
				aria-hidden="true"
			>
				→
			</span>
		</span>
	);
}
