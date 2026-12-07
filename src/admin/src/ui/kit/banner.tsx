import { Icon, check, close, info, caution } from '@wordpress/icons';
import type { ReactNode } from 'react';
import { Button } from '@ui/kit/button';
import { t } from '@ui/i18n';

interface BannerAction {
	content: string;
	onAction: () => void;
	loading?: boolean;
	disabled?: boolean;
}

const ICONS = { info, success: check, warning: caution, critical: caution };

/** A notice inside the app: white card, toned icon tile, optional actions. */
export function Banner( {
	tone = 'info',
	title,
	action,
	secondaryAction,
	onDismiss,
	children,
}: {
	tone?: 'info' | 'success' | 'warning' | 'critical';
	title?: string;
	action?: BannerAction;
	secondaryAction?: BannerAction;
	onDismiss?: () => void;
	children?: ReactNode;
} ) {
	const urgent = tone === 'critical' || tone === 'warning';
	return (
		<div
			className={ `kairopop-banner kairopop-banner--${ tone }` }
			role={ urgent ? 'alert' : 'status' }
		>
			<span className="kairopop-banner__icon" aria-hidden>
				<Icon icon={ ICONS[ tone ] } />
			</span>
			<div className="kairopop-banner__body">
				{ title && (
					<h2 className="kairopop-banner__title">{ title }</h2>
				) }
				{ children }
				{ ( action || secondaryAction ) && (
					<div className="kairopop-banner__actions">
						{ action && (
							<Button
								loading={ action.loading }
								disabled={ action.disabled }
								onClick={ action.onAction }
							>
								{ action.content }
							</Button>
						) }
						{ secondaryAction && (
							<Button
								variant="tertiary"
								loading={ secondaryAction.loading }
								disabled={ secondaryAction.disabled }
								onClick={ secondaryAction.onAction }
							>
								{ secondaryAction.content }
							</Button>
						) }
					</div>
				) }
			</div>
			{ onDismiss && (
				<span className="kairopop-banner__dismiss">
					<Button
						variant="tertiary"
						size="slim"
						icon={ close }
						accessibilityLabel={ t( 'wordpress.banner.dismiss' ) }
						onClick={ onDismiss }
					/>
				</span>
			) }
		</div>
	);
}
