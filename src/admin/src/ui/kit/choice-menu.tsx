import { Dropdown } from '@wordpress/components';
import { useId } from '@wordpress/element';
import type { ReactNode } from 'react';

export interface Choice {
	value: string;
	label: string;
}

/** A button that opens a single-choice list (filters, sort), like Polaris's popover ChoiceList. */
export function ChoiceMenu( {
	title,
	choices,
	selected,
	onChange,
	renderToggle,
}: {
	title: string;
	choices: Choice[];
	selected: string | undefined;
	onChange: ( value: string ) => void;
	renderToggle: ( props: {
		isOpen: boolean;
		onToggle: () => void;
	} ) => ReactNode;
} ) {
	const name = useId();
	return (
		<Dropdown
			className="kairopop-choice-menu"
			contentClassName="kairopop-popover"
			popoverProps={ { placement: 'bottom-end' } }
			renderToggle={ renderToggle }
			renderContent={ ( { onClose } ) => (
				<fieldset className="kairopop-choices">
					<legend className="kairopop-choices__title">
						{ title }
					</legend>
					{ choices.map( ( choice ) => (
						<label
							key={ choice.value }
							className="kairopop-choice"
							htmlFor={ `${ name }-${ choice.value }` }
						>
							<input
								id={ `${ name }-${ choice.value }` }
								type="radio"
								name={ name }
								value={ choice.value }
								checked={ selected === choice.value }
								onChange={ () => {
									onChange( choice.value );
									onClose();
								} }
							/>
							{ choice.label }
						</label>
					) ) }
				</fieldset>
			) }
		/>
	);
}
