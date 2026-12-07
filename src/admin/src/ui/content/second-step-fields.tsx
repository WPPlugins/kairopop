import {
	SECOND_STEP_LIMITS,
	SECOND_STEP_OPTIONS,
	type SecondStepKind,
	type SecondStepValue,
} from '@core/types/campaign';
import { FieldHead } from '@ui/content/field-info';
import { OptionRadios } from '@ui/content/option-radios';
import { t } from '@ui/i18n';

function answerLabel( n: number ): string {
	return t( 'flow.config.secondStep.optionAria', { n } );
}

/** Optional second form step after the email: phone with SMS consent, or one question. */
export function SecondStepFields( {
	value,
	onChange,
}: {
	value: SecondStepValue;
	onChange: ( next: SecondStepValue ) => void;
} ) {
	const set = ( patch: Partial< SecondStepValue > ) =>
		onChange( { ...value, ...patch } );

	function setOption( index: number, text: string ) {
		const options = [ ...value.second_step_options ];
		options[ index ] = text;
		set( { second_step_options: options } );
	}

	return (
		<>
			<div className="popups-content__field">
				<OptionRadios
					name="second-step"
					label={ t( 'flow.config.secondStep.heading' ) }
					options={ SECOND_STEP_OPTIONS }
					value={ value.second_step }
					onChange={ ( next ) =>
						set( { second_step: next as SecondStepKind } )
					}
				/>
			</div>

			{ value.second_step === 'question' ? (
				<>
					<div className="popups-content__field">
						<FieldHead
							htmlFor="cfg-step-question"
							label={ t(
								'flow.config.secondStep.questionLabel'
							) }
						/>
						<input
							id="cfg-step-question"
							type="text"
							maxLength={ SECOND_STEP_LIMITS.question }
							value={ value.second_step_question }
							placeholder={ t(
								'flow.config.secondStep.questionPlaceholder'
							) }
							onChange={ ( e ) =>
								set( { second_step_question: e.target.value } )
							}
						/>
					</div>
					<div className="popups-content__field">
						<FieldHead
							label={ t( 'flow.config.secondStep.optionsLabel' ) }
							info={ t( 'flow.config.secondStep.optionsHint' ) }
						/>
						{ value.second_step_options.map( ( option, index ) => (
							<input
								key={ index }
								type="text"
								maxLength={ SECOND_STEP_LIMITS.option }
								value={ option }
								aria-label={ answerLabel( index + 1 ) }
								placeholder={
									index < SECOND_STEP_LIMITS.minOptions
										? answerLabel( index + 1 )
										: t(
												'flow.config.secondStep.optionOptional',
												{ n: index + 1 }
											)
								}
								onChange={ ( e ) =>
									setOption( index, e.target.value )
								}
							/>
						) ) }
					</div>
				</>
			) : null }
		</>
	);
}
