import type { CampaignTargeting } from '@core/types/campaign';
import { optionLabel } from '@ui/flow/option-label';
import { t } from '@ui/i18n';

/** True when any filter narrows the audience; the date window belongs to the schedule. */
export function hasTargetingFilters( value: CampaignTargeting ): boolean {
	return (
		value.devices !== 'all' ||
		value.countries.length > 0 ||
		value.sources.length > 0 ||
		Boolean( value.utm_source ) ||
		Boolean( value.utm_campaign ) ||
		value.delay_seconds !== null ||
		value.scroll_percent !== null
	);
}

/** One line for the folded targeting header, e.g. "Phones only · TR, DE · Sources: 2". */
export function targetingSummary( value: CampaignTargeting ): string {
	const parts: string[] = [];
	if ( value.devices !== 'all' ) {
		parts.push(
			optionLabel( `flow.config.targeting.devices.${ value.devices }` )
		);
	}
	if ( value.countries.length ) {
		const list = value.countries.join( ', ' );
		parts.push(
			value.countries_mode === 'exclude'
				? t( 'flow.config.plan.countriesExcluded', { list } )
				: list
		);
	}
	if ( value.sources.length ) {
		parts.push(
			t( 'flow.config.plan.sourcesCount', { n: value.sources.length } )
		);
	}
	if ( value.utm_source || value.utm_campaign ) {
		parts.push( 'UTM' );
	}
	if ( value.delay_seconds !== null ) {
		parts.push(
			t( 'flow.config.plan.delay', { seconds: value.delay_seconds } )
		);
	}
	if ( value.scroll_percent !== null ) {
		parts.push(
			t( 'flow.config.plan.scroll', { percent: value.scroll_percent } )
		);
	}
	return parts.length
		? parts.join( ' · ' )
		: t( 'flow.config.plan.everyone' );
}
