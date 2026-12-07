import type { ContentMode } from '@core/types/companion';
import { t } from '@ui/i18n';

type StepKey = 'goal' | 'evidence' | 'offer' | 'plan' | 'preview' | 'publish';

const STEP_BY_MODE: Partial< Record< ContentMode, StepKey > > = {
	overview: 'goal',
	signal: 'evidence',
	solutions: 'offer',
	config: 'plan',
	preview: 'preview',
	result: 'publish',
};

function stepLabel( step: StepKey ): string {
	switch ( step ) {
		case 'goal':
			return t( 'flow.steps.goal' );
		case 'evidence':
			return t( 'flow.steps.evidence' );
		case 'offer':
			return t( 'flow.steps.offer' );
		case 'plan':
			return t( 'flow.steps.plan' );
		case 'preview':
			return t( 'flow.steps.preview' );
		case 'publish':
			return t( 'flow.steps.publish' );
	}
}

export function WorkflowSteps( {
	mode,
	manualGoalFlow,
}: {
	mode: ContentMode;
	manualGoalFlow: boolean;
} ) {
	if ( mode === 'home' || mode === 'account' ) {
		return null;
	}

	// A goal picked by the user has no store evidence to review, so that step is hidden.
	const steps: StepKey[] =
		manualGoalFlow || mode === 'overview'
			? [ 'goal', 'offer', 'plan', 'preview', 'publish' ]
			: [ 'goal', 'evidence', 'offer', 'plan', 'preview', 'publish' ];
	const activeStep = STEP_BY_MODE[ mode ];

	return (
		<div className="popups-content__workflow">
			<div className="popups-content__steps" id="steps">
				{ steps.map( ( step ) => (
					<span
						key={ step }
						className={ `popups-content__step${
							step === activeStep ? ' is-on' : ''
						}` }
						aria-current={
							step === activeStep ? 'step' : undefined
						}
					>
						{ stepLabel( step ) }
					</span>
				) ) }
			</div>
		</div>
	);
}
