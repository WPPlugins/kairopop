import { useEffect, useRef } from '@wordpress/element';
import {
	CampaignFlowProvider,
	useCampaignFlow,
} from '@core/flow/campaign-flow';
import { useFetchCampaign } from '@core/hooks/use-campaigns';
import { useCompanionFeed } from '@core/hooks/use-companion';
import { useCurrentStore } from '@core/hooks/use-current-store';
import { CompanionPanel } from '@ui/companion/companion-panel';
import { ContentPanel } from '@ui/content/content-panel';
import { useRouter } from '@ui/router';
import { AppShell } from '@ui/shell/app-shell';

function SettingsRouteSync( { enabled }: { enabled: boolean } ) {
	const { openAccount } = useCampaignFlow();
	useEffect( () => {
		if ( enabled ) {
			openAccount( 'settings' );
		}
	}, [ enabled, openAccount ] );
	return null;
}

/** `?campaign=<id>` opens that campaign once (a draft in the flow, the rest in their detail). */
function CampaignLinkSync() {
	const { campaignId, clearCampaign } = useRouter();
	const { openCampaignDetail, reopenDraft } = useCampaignFlow();
	const fetchCampaign = useFetchCampaign();
	const handled = useRef< string | null >( null );

	useEffect( () => {
		if ( ! campaignId || handled.current === campaignId ) {
			return;
		}
		handled.current = campaignId;
		void fetchCampaign( campaignId )
			.then( ( campaign ) =>
				campaign.status === 'draft'
					? reopenDraft( campaign )
					: openCampaignDetail( campaign )
			)
			.catch( () => undefined )
			.finally( clearCampaign );
	}, [
		campaignId,
		clearCampaign,
		fetchCampaign,
		openCampaignDetail,
		reopenDraft,
	] );

	return null;
}

/** Home and Settings: the Companion panel drives the flow shown in the content panel. */
export function CompanionLayout( {
	settings = false,
}: {
	settings?: boolean;
} ) {
	const { data: store } = useCurrentStore();
	const companion = useCompanionFeed( Boolean( store ) );

	return (
		<CampaignFlowProvider initialIntro={ companion.data?.intro_message }>
			<SettingsRouteSync enabled={ settings } />
			<CampaignLinkSync />
			<AppShell
				companion={ <CompanionPanel /> }
				content={ <ContentPanel /> }
			/>
		</CampaignFlowProvider>
	);
}
