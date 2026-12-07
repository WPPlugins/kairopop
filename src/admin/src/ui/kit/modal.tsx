import { Modal as WPModal } from '@wordpress/components';
import type { ReactNode } from 'react';
import { Button } from '@ui/kit/button';

interface ModalAction {
	content: string;
	onAction: () => void;
	loading?: boolean;
	disabled?: boolean;
	destructive?: boolean;
}

/** A dialog in the app's look; WordPress's Modal handles focus and Escape. */
export function Modal( {
	open,
	title,
	onClose,
	primaryAction,
	secondaryActions = [],
	children,
}: {
	open: boolean;
	title: string;
	onClose: () => void;
	primaryAction?: ModalAction;
	secondaryActions?: ModalAction[];
	children: ReactNode;
} ) {
	if ( ! open ) {
		return null;
	}
	return (
		<WPModal
			title={ title }
			onRequestClose={ onClose }
			className="kairopop-modal"
			overlayClassName="kairopop-app-overlay"
		>
			<div className="kairopop-modal__body">{ children }</div>
			{ ( primaryAction || secondaryActions.length > 0 ) && (
				<div className="kairopop-modal__footer">
					{ secondaryActions.map( ( action ) => (
						<Button
							key={ action.content }
							loading={ action.loading }
							disabled={ action.disabled }
							onClick={ action.onAction }
						>
							{ action.content }
						</Button>
					) ) }
					{ primaryAction && (
						<Button
							variant="primary"
							tone={
								primaryAction.destructive
									? 'critical'
									: undefined
							}
							loading={ primaryAction.loading }
							disabled={ primaryAction.disabled }
							onClick={ primaryAction.onAction }
						>
							{ primaryAction.content }
						</Button>
					) }
				</div>
			) }
		</WPModal>
	);
}
