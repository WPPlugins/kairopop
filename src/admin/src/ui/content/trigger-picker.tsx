import { useState } from '@wordpress/element';
import { OptionChip, type OptionItem } from '@ui/content/option-radios';
import { t } from '@ui/i18n';

/** Shown in the first row after the picked trigger and the offer's own one. */
const COMMON_TRIGGERS = [
	'exit_intent',
	'exit_intent_cart',
	'homepage_delay_5s',
];
const ROW_SIZE = 4;

/**
 * One row of likely triggers (the picked one, the offer's default, then the
 * common ones); the rest open under "Other triggers". The row is fixed when the
 * view opens so chips do not jump around while the merchant clicks.
 */
export function TriggerPicker( {
	options,
	value,
	offerDefault,
	onChange,
}: {
	options: ReadonlyArray< OptionItem >;
	value: string;
	offerDefault?: string | null;
	onChange: ( next: string ) => void;
} ) {
	const known = new Set( options.map( ( option ) => option.value ) );
	const [ row ] = useState( () =>
		[ ...new Set( [ value, offerDefault, ...COMMON_TRIGGERS ] ) ]
			.filter(
				( item ): item is string =>
					Boolean( item ) && known.has( item as string )
			)
			.slice( 0, ROW_SIZE )
	);
	const [ expanded, setExpanded ] = useState( false );
	// A trigger picked from the others joins the row once the list folds back,
	// not while it is open, so the chip does not jump away from the pointer.
	const shownRow =
		expanded || row.includes( value )
			? row
			: [ ...row.slice( 0, ROW_SIZE - 1 ), value ];
	const byValue = new Map(
		options.map( ( option ) => [ option.value, option ] )
	);
	const first = shownRow
		.map( ( item ) => byValue.get( item ) )
		.filter( Boolean ) as OptionItem[];
	const rest = options.filter(
		( option ) => ! shownRow.includes( option.value )
	);

	const chip = ( option: OptionItem ) => (
		<OptionChip
			key={ option.value }
			name="trigger"
			option={ option }
			selected={ option.value === value }
			onChange={ onChange }
		/>
	);

	return (
		<div className="popups-content__trigger-picker">
			<div
				className="popups-content__option-list"
				role="radiogroup"
				aria-label={ t( 'flow.config.fields.trigger' ) }
			>
				{ first.map( chip ) }
				{ rest.length ? (
					<button
						type="button"
						className="popups-content__more-chip"
						aria-expanded={ expanded }
						onClick={ () => setExpanded( ( open ) => ! open ) }
					>
						{ expanded
							? t( 'flow.config.plan.fewerTriggers' )
							: t( 'flow.config.plan.moreTriggers' ) }
						<svg viewBox="0 0 20 20" aria-hidden focusable="false">
							<path
								d={
									expanded
										? 'M5 12.5l5-5 5 5'
										: 'M5 7.5l5 5 5-5'
								}
								fill="none"
								stroke="currentColor"
								strokeWidth="1.8"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
						</svg>
					</button>
				) : null }
			</div>
			{ expanded && rest.length ? (
				<div
					className="popups-content__option-list popups-content__trigger-picker-rest"
					role="radiogroup"
					aria-label={ t( 'flow.config.plan.moreTriggers' ) }
				>
					{ rest.map( chip ) }
				</div>
			) : null }
		</div>
	);
}
