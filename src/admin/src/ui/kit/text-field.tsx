import { useId } from '@wordpress/element';
import type { ReactNode } from 'react';

export function TextField( {
	label,
	labelHidden = false,
	value,
	onChange,
	placeholder,
	disabled,
	helpText,
	error,
	type = 'text',
	autoComplete = 'off',
	id,
	maxLength,
	focusOnMount,
	readOnly,
	prefix,
	connectedRight,
}: {
	label: string;
	labelHidden?: boolean;
	value: string;
	onChange: ( value: string ) => void;
	placeholder?: string;
	disabled?: boolean;
	helpText?: ReactNode;
	error?: string | null;
	type?: 'text' | 'search' | 'email' | 'url' | 'number' | 'password';
	autoComplete?: string;
	id?: string;
	maxLength?: number;
	/** For a field the merchant just asked for (e.g. Rename). */
	focusOnMount?: boolean;
	/** Selected on focus, for values meant to be copied. */
	readOnly?: boolean;
	/** An icon inside the field, before the value. */
	prefix?: ReactNode;
	/** A button joined to the field's end (Copy). */
	connectedRight?: ReactNode;
} ) {
	const fallbackId = useId();
	const inputId = id ?? fallbackId;
	const describedBy =
		[
			helpText ? `${ inputId }-help` : '',
			error ? `${ inputId }-error` : '',
		]
			.filter( Boolean )
			.join( ' ' ) || undefined;

	return (
		<div className="kairopop-field">
			<label
				htmlFor={ inputId }
				className={
					labelHidden ? 'screen-reader-text' : 'kairopop-field__label'
				}
			>
				{ label }
			</label>
			<div className="kairopop-field__row">
				{ prefix ? (
					<span className="kairopop-field__prefix" aria-hidden="true">
						{ prefix }
					</span>
				) : null }
				<input
					id={ inputId }
					className="kairopop-field__input"
					type={ type }
					value={ value }
					placeholder={ placeholder }
					disabled={ disabled }
					autoComplete={ autoComplete }
					maxLength={ maxLength }
					// eslint-disable-next-line jsx-a11y/no-autofocus -- only set right after a click that opens the field.
					autoFocus={ focusOnMount }
					aria-invalid={ error ? true : undefined }
					aria-describedby={ describedBy }
					readOnly={ readOnly }
					onFocus={
						readOnly
							? ( event ) => event.currentTarget.select()
							: undefined
					}
					onChange={ ( event ) => onChange( event.target.value ) }
				/>
				{ connectedRight }
			</div>
			{ error && (
				<p
					id={ `${ inputId }-error` }
					className="kairopop-field__error"
				>
					{ error }
				</p>
			) }
			{ helpText && (
				<p id={ `${ inputId }-help` } className="kairopop-field__help">
					{ helpText }
				</p>
			) }
		</div>
	);
}
