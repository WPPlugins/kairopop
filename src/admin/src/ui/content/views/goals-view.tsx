import { useState } from '@wordpress/element';
import { help, Icon } from '@wordpress/icons';
import { errorMessage } from '@core/api/error-message';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import { useCompanionFeed, useResolveGoal } from '@core/hooks/use-companion';
import type { ManualGoal } from '@core/types/companion';
import { WorkspaceHead } from '@ui/content/workspace-head';
import { t } from '@ui/i18n';

function goalsMeta( count: number ): string {
	return t( 'flow.overview.goalsMeta', { count } );
}

function GoalList( {
	goals,
	pending,
	onPick,
}: {
	goals: ManualGoal[];
	pending: boolean;
	onPick: ( goalId: string ) => void;
} ) {
	return (
		<div className="popups-content__goal-list">
			{ goals.map( ( goal ) => (
				<GoalItem
					key={ goal.id }
					goal={ goal }
					pending={ pending }
					onPick={ onPick }
				/>
			) ) }
		</div>
	);
}

/** Row = pick button + help toggle side by side; a button cannot nest a button. */
function GoalItem( {
	goal,
	pending,
	onPick,
}: {
	goal: ManualGoal;
	pending: boolean;
	onPick: ( goalId: string ) => void;
} ) {
	const [ open, setOpen ] = useState( false );
	const descriptionId = `goal-help-${ goal.id }`;
	const helpLabel = open
		? t( 'flow.overview.goalHelpHide' )
		: t( 'flow.overview.goalHelpShow' );

	return (
		<div className="popups-content__goal-item">
			<button
				type="button"
				className="popups-content__goal-pick"
				disabled={ pending }
				onClick={ () => onPick( goal.id ) }
			>
				<span className="popups-content__goal-label">
					{ goal.label }
				</span>
				<span className="popups-content__goal-hint">{ goal.hint }</span>
			</button>
			{ goal.description ? (
				<button
					type="button"
					className="popups-content__goal-help"
					aria-expanded={ open }
					aria-controls={ descriptionId }
					aria-label={ helpLabel }
					title={ helpLabel }
					onClick={ () => setOpen( ( value ) => ! value ) }
				>
					<Icon icon={ help } size={ 20 } />
				</button>
			) : null }
			{ goal.description ? (
				<p
					id={ descriptionId }
					className="popups-content__goal-description"
					hidden={ ! open }
				>
					{ goal.description }
				</p>
			) : null }
		</div>
	);
}

export function GoalsView() {
	const companion = useCompanionFeed();
	const resolveGoal = useResolveGoal();
	const { selectGoalSignal, goBack } = useCampaignFlow();
	const goals = companion.data?.goals ?? [];
	const storeGoals = goals.filter( ( goal ) => goal.kind !== 'strategic' );
	const strategicGoals = goals.filter(
		( goal ) => goal.kind === 'strategic'
	);

	const pickGoal = ( goalId: string ) => {
		resolveGoal
			.mutateAsync( goalId )
			.then( ( result ) =>
				selectGoalSignal(
					result.signal,
					result.offers,
					result.description
				)
			)
			.catch( () => undefined );
	};

	return (
		<div className="popups-content__body">
			<WorkspaceHead
				kicker={ t( 'flow.overview.kicker' ) }
				title={ t( 'overview.filters.category' ) }
				description={ t( 'flow.overview.description' ) }
				onBack={ goBack }
			/>
			{ resolveGoal.error ? (
				<p className="popups-content__form-error" role="alert">
					{ errorMessage( resolveGoal.error ) }
				</p>
			) : null }
			<div className="popups-content__section-head">
				<h3>{ t( 'flow.overview.storeGoalsHeading' ) }</h3>
				<span className="popups-content__section-meta">
					{ goalsMeta( storeGoals.length ) }
				</span>
			</div>
			<GoalList
				goals={ storeGoals }
				pending={ resolveGoal.isPending }
				onPick={ pickGoal }
			/>
			{ strategicGoals.length > 0 ? (
				<>
					<div className="popups-content__section-head popups-content__section-head--follow">
						<h3>{ t( 'flow.overview.strategicGoalsHeading' ) }</h3>
						<span className="popups-content__section-meta">
							{ goalsMeta( strategicGoals.length ) }
						</span>
					</div>
					<GoalList
						goals={ strategicGoals }
						pending={ resolveGoal.isPending }
						onPick={ pickGoal }
					/>
				</>
			) : null }
		</div>
	);
}
