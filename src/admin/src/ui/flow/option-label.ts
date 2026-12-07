import i18n from '@core/i18n';

/** Label of a core option list entry (`labelKey`, served from core-strings.ts). */
export function optionLabel( labelKey: string ): string {
	return i18n.t( labelKey );
}
