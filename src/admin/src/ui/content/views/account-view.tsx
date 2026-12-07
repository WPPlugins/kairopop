import { useCampaignFlow } from '@core/flow/campaign-flow';
import { WorkspaceHead } from '@ui/content/workspace-head';
import { BlockStack } from '@ui/kit';
import { useRouter } from '@ui/router';
import {
	ConnectionSection,
	LanguageSection,
	LayoutSection,
} from '@ui/settings/account-settings-sections';
import { t } from '@ui/i18n';

export function AccountView() {
	const { view, navigate } = useRouter();
	const { goBack } = useCampaignFlow();

	// The Settings submenu opens this screen directly; Back then goes Home.
	const handleBack = () => {
		if ( view === 'settings' ) {
			navigate( 'home' );
			return;
		}
		goBack();
	};

	return (
		<div className="popups-content__body">
			<WorkspaceHead
				kicker={ t( 'shell.account.menu' ) }
				title={ t( 'shell.account.settings' ) }
				description={ t( 'settings.headerDescription' ) }
				onBack={ handleBack }
			/>
			<div className="popups-content__account">
				<BlockStack gap="400">
					<LanguageSection />
					<LayoutSection />
					<ConnectionSection />
				</BlockStack>
			</div>
		</div>
	);
}
