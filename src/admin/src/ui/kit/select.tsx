import { useId } from '@wordpress/element';
import type { ReactNode } from 'react';

export function Select( {
	label,
	labelHidden = false,
	options,
	value,
	onChange,
	disabled,
	helpText,
}: {
	label: string;
	labelHidden?: boolean;
	options: Array< { label: string; value: string } >;
	value: string;
	onChange: ( value: string ) => void;
	disabled?: boolean;
	helpText?: ReactNode;
} ) {
	const id = useId();
	return (
		<div className="kairopop-field">
			<label
				htmlFor={ id }
				className={
					labelHidden ? 'screen-reader-text' : 'kairopop-field__label'
				}
			>
				{ label }
			</label>
			<select
				id={ id }
				className="kairopop-field__input kairopop-field__select"
				value={ value }
				disabled={ disabled }
				aria-describedby={ helpText ? `${ id }-help` : undefined }
				onChange={ ( event ) => onChange( event.target.value ) }
			>
				{ options.map( ( option ) => (
					<option key={ option.value } value={ option.value }>
						{ option.label }
					</option>
				) ) }
			</select>
			{ helpText && (
				<p id={ `${ id }-help` } className="kairopop-field__help">
					{ helpText }
				</p>
			) }
		</div>
	);
}

export function Checkbox( {
	label,
	helpText,
	checked,
	onChange,
	disabled,
}: {
	label: string;
	helpText?: ReactNode;
	checked: boolean;
	onChange: ( checked: boolean ) => void;
	disabled?: boolean;
} ) {
	const id = useId();
	return (
		<div className="kairopop-checkbox">
			<input
				id={ id }
				type="checkbox"
				checked={ checked }
				disabled={ disabled }
				aria-describedby={ helpText ? `${ id }-help` : undefined }
				onChange={ ( event ) => onChange( event.target.checked ) }
			/>
			<div>
				<label htmlFor={ id }>{ label }</label>
				{ helpText && (
					<p id={ `${ id }-help` } className="kairopop-field__help">
						{ helpText }
					</p>
				) }
			</div>
		</div>
	);
}
