import { optionLabel } from '@ui/flow/option-label';

export type OptionItem = { value: string; labelKey: string };

/** A radio chip; the label comes from the core option list's `labelKey`. */
export function OptionChip( {
	name,
	option,
	selected,
	onChange,
}: {
	name: string;
	option: OptionItem;
	selected: boolean;
	onChange: ( next: string ) => void;
} ) {
	return (
		<label
			className={ `popups-content__option-item${
				selected ? ' is-selected' : ''
			}` }
		>
			<input
				type="radio"
				name={ name }
				value={ option.value }
				checked={ selected }
				onChange={ () => onChange( option.value ) }
			/>
			<span>{ optionLabel( option.labelKey ) }</span>
		</label>
	);
}

export function OptionRadios( {
	name,
	label,
	options,
	value,
	onChange,
}: {
	name: string;
	/** Accessible name of the group; defaults to `name`, as in the Shopify app. */
	label?: string;
	options: ReadonlyArray< OptionItem >;
	value: string;
	onChange: ( next: string ) => void;
} ) {
	return (
		<div
			className="popups-content__option-list"
			role="radiogroup"
			aria-label={ label ?? name }
		>
			{ options.map( ( opt ) => (
				<OptionChip
					key={ opt.value }
					name={ name }
					option={ opt }
					selected={ opt.value === value }
					onChange={ onChange }
				/>
			) ) }
		</div>
	);
}
