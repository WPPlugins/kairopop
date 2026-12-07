import { getFormatLocale } from '@core/i18n';

export function formatNumber( value: number ): string {
	return new Intl.NumberFormat( getFormatLocale() ).format( value );
}

function formatDate( value: string ): string {
	return new Intl.DateTimeFormat( getFormatLocale(), {
		dateStyle: 'medium',
	} ).format( new Date( value ) );
}

/** "5 minutes ago", "yesterday" in the user's language; dates past a week. */
export function formatRelative( value: string | null ): string | null {
	if ( ! value ) {
		return null;
	}
	const then = new Date( value );
	if ( Number.isNaN( then.getTime() ) ) {
		return null;
	}
	const minutes = Math.round( ( then.getTime() - Date.now() ) / 60_000 );
	const format = new Intl.RelativeTimeFormat( getFormatLocale(), {
		numeric: 'auto',
	} );
	if ( Math.abs( minutes ) < 60 ) {
		return format.format( minutes, 'minute' );
	}
	const hours = Math.round( minutes / 60 );
	if ( Math.abs( hours ) < 24 ) {
		return format.format( hours, 'hour' );
	}
	const days = Math.round( hours / 24 );
	if ( Math.abs( days ) < 7 ) {
		return format.format( days, 'day' );
	}
	return formatDate( value );
}
