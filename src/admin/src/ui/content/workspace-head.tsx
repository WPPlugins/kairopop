import { arrowLeft } from '@wordpress/icons';
import { Button } from '@ui/kit';
import { t } from '@ui/i18n';

export function WorkspaceHead( {
	kicker,
	title,
	description,
	onBack,
}: {
	kicker?: string;
	title: string;
	description?: string;
	onBack?: () => void;
} ) {
	return (
		<div className="popups-content__head">
			<div className="popups-content__head-main">
				{ kicker ? (
					<p className="popups-content__kicker">{ kicker }</p>
				) : null }
				<h2>{ title }</h2>
				{ description ? <p>{ description }</p> : null }
			</div>
			{ onBack ? (
				<Button
					variant="secondary"
					icon={ arrowLeft }
					onClick={ onBack }
				>
					{ t( 'common.back' ) }
				</Button>
			) : null }
		</div>
	);
}
