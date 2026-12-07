import { useEffect, useState } from '@wordpress/element';
import type { CSSProperties } from 'react';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import { Button } from '@ui/kit';
import { t } from '@ui/i18n';

const PUBLISH_STEP_IDS = [
	'validate',
	'assets',
	'rules',
	'sync',
	'activate',
	'done',
] as const;

type PublishStepId = ( typeof PUBLISH_STEP_IDS )[ number ];

function stepCopy( id: PublishStepId ): { title: string; detail: string } {
	switch ( id ) {
		case 'validate':
			return {
				title: t( 'flow.result.steps.validate.title' ),
				detail: t( 'flow.result.steps.validate.detail' ),
			};
		case 'assets':
			return {
				title: t( 'flow.result.steps.assets.title' ),
				detail: t( 'flow.result.steps.assets.detail' ),
			};
		case 'rules':
			return {
				title: t( 'flow.result.steps.rules.title' ),
				detail: t( 'flow.result.steps.rules.detail' ),
			};
		case 'sync':
			return {
				title: t( 'wordpress.resultView.syncingToYourStore' ),
				detail: t( 'flow.result.steps.sync.detail' ),
			};
		case 'activate':
			return {
				title: t( 'flow.result.steps.activate.title' ),
				detail: t( 'flow.result.steps.activate.detail' ),
			};
		case 'done':
			return {
				title: t( 'flow.result.steps.done.title' ),
				detail: t( 'flow.result.steps.done.detail' ),
			};
	}
}

export function ResultView() {
	const { selectedCampaign, lastEmbed, goHome } = useCampaignFlow();
	const [ revealed, setRevealed ] = useState( false );
	const [ index, setIndex ] = useState( -1 );
	const [ complete, setComplete ] = useState( false );

	useEffect( () => {
		const reduceMotion = window.matchMedia(
			'(prefers-reduced-motion: reduce)'
		).matches;
		if ( reduceMotion ) {
			setRevealed( true );
			setIndex( PUBLISH_STEP_IDS.length );
			setComplete( true );
			return;
		}

		let timer = 0;
		let step = 0;
		const total = PUBLISH_STEP_IDS.length;
		const frame = requestAnimationFrame( () => setRevealed( true ) );

		function tick() {
			setIndex( step );
			if ( step >= total ) {
				timer = window.setTimeout( () => setComplete( true ), 480 );
				return;
			}
			step += 1;
			timer = window.setTimeout( tick, 900 );
		}

		timer = window.setTimeout( tick, 420 );
		return () => {
			cancelAnimationFrame( frame );
			window.clearTimeout( timer );
		};
	}, [] );

	if ( ! selectedCampaign ) {
		return (
			<div className="popups-content__body">
				<p className="popups-content__selected-hint">
					{ t( 'flow.config.missingDraft' ) }
				</p>
			</div>
		);
	}

	// The plugin adds the runtime to every page while connected; a false status
	// means the storefront could not be checked or the theme drops footer scripts.
	const embedMissing = lastEmbed !== null && lastEmbed.enabled === false;
	const progress =
		index < 0
			? 0
			: Math.min(
					100,
					Math.round( ( index / PUBLISH_STEP_IDS.length ) * 100 )
				);
	const stepsSettled = index >= PUBLISH_STEP_IDS.length;

	function stepClass( stepIndex: number ) {
		if ( ! revealed ) {
			return '';
		}
		if ( stepsSettled || stepIndex < index ) {
			return 'is-done';
		}
		if ( stepIndex === index ) {
			return 'is-active';
		}
		return 'is-pending';
	}

	return (
		<div className="popups-content__body is-publish">
			<div className="popups-content__publish">
				<div className="popups-content__publish-hero">
					<div
						className="popups-content__publish-ring"
						role="progressbar"
						aria-label={ t(
							'wordpress.resultView.publishProgress'
						) }
						aria-valuemin={ 0 }
						aria-valuemax={ 100 }
						aria-valuenow={ progress }
						style={ { '--pct': progress } as CSSProperties }
					>
						<div
							className={ `popups-content__publish-icon${
								complete ? ' is-complete' : ' is-pending'
							}` }
							aria-hidden="true"
						>
							<span>✓</span>
						</div>
					</div>
				</div>
				<ol
					className="popups-content__publish-steps"
					aria-label={ t( 'flow.result.stepsAria' ) }
				>
					{ PUBLISH_STEP_IDS.map( ( id, stepIndex ) => {
						const copy = stepCopy( id );
						return (
							<li
								key={ id }
								className={ `popups-content__publish-step ${ stepClass(
									stepIndex
								) }`.trim() }
								style={
									{ '--step-i': stepIndex } as CSSProperties
								}
							>
								<div className="popups-content__publish-step-body">
									<strong>{ copy.title }</strong>
									<span>{ copy.detail }</span>
								</div>
								<div
									className="popups-content__publish-step-status"
									aria-hidden="true"
								>
									<span className="popups-content__publish-step-check">
										✓
									</span>
								</div>
							</li>
						);
					} ) }
				</ol>
				{ complete ? (
					<p className="popups-content__publish-success">
						{ t( 'flow.result.success' ) }
					</p>
				) : null }
				{ complete && embedMissing ? (
					<div className="popups-content__embed-callout">
						<p>
							{ t(
								'wordpress.resultView.kairopopCouldNotConfirmThe'
							) }
						</p>
					</div>
				) : null }
				<div
					className="popups-content__tab-actions"
					hidden={ ! complete }
				>
					<Button variant="primary" onClick={ goHome }>
						{ t( 'flow.result.done' ) }
					</Button>
				</div>
			</div>
		</div>
	);
}
