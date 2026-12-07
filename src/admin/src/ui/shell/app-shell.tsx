import type { ReactNode } from 'react';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import { useResolvedPageLayout } from '@core/hooks/use-current-store';
import { t } from '@ui/i18n';

/** Companion panel and content panel side by side (or stacked), per the store's page layout setting. */
export function AppShell( {
	companion,
	content,
}: {
	companion: ReactNode;
	content: ReactNode;
} ) {
	const resolved = useResolvedPageLayout();
	const { contentMode } = useCampaignFlow();
	// First visit with no cache: keep the left split so the stacked
	// default does not flash before /store (or prefs) resolve.
	const pageLayout = resolved ?? 'companion_left';
	const isHome = contentMode === 'home';
	const hideCompanion = pageLayout === 'default' && ! isHome;

	return (
		<div className="popups-shell" data-layout={ pageLayout }>
			<div
				className="popups-shell__panels"
				data-layout={ pageLayout }
				data-home={ isHome ? 'true' : 'false' }
			>
				{ hideCompanion ? null : (
					<section
						className="popups-shell__panel popups-companion"
						aria-label={ t( 'wordpress.appShell.aiCompanion' ) }
					>
						{ companion }
					</section>
				) }
				<section
					className="popups-shell__panel popups-content"
					aria-label={ t( 'overview.contentPanelTitle' ) }
				>
					{ content }
				</section>
			</div>
		</div>
	);
}
