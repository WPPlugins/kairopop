import type { DuplicateCampaignConflict } from '@core/types/campaign';
import { campaignStatusLabel } from '@ui/companion/labels';
import { Banner } from '@ui/kit';
import { t } from '@ui/i18n';

/**
 * Publish was refused because an active/paused campaign has the same settings.
 * Offers the twin first (reactivate it if paused, open it if active), then
 * publishing anyway.
 */
export function DuplicateNotice( {
	conflict,
	busy,
	onReactivate,
	onOpen,
	onPublishAnyway,
	onDismiss,
}: {
	conflict: DuplicateCampaignConflict;
	busy?: boolean;
	/** Shown for a paused twin; omit to only offer opening it. */
	onReactivate?: () => void;
	onOpen: () => void;
	onPublishAnyway: () => void;
	onDismiss: () => void;
} ) {
	const reactivate = conflict.status === 'paused' && onReactivate;

	return (
		<Banner
			tone="warning"
			title={ t( 'flow.duplicate.title', {
				number: conflict.number,
				name: conflict.name,
				status: campaignStatusLabel( conflict.status ),
			} ) }
			action={
				reactivate
					? {
							content: t( 'flow.duplicate.reactivate', {
								number: conflict.number,
							} ),
							onAction: reactivate,
							loading: busy,
						}
					: {
							content: t( 'flow.duplicate.open', {
								number: conflict.number,
							} ),
							onAction: onOpen,
							disabled: busy,
						}
			}
			secondaryAction={ {
				content: t( 'flow.duplicate.publishAnyway' ),
				onAction: onPublishAnyway,
			} }
			onDismiss={ onDismiss }
		>
			<p>{ t( 'flow.duplicate.body' ) }</p>
		</Banner>
	);
}
