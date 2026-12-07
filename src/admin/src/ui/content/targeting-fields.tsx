import { useState } from '@wordpress/element';
import {
	COUNTRY_MODE_OPTIONS,
	DEVICE_OPTIONS,
	SOURCE_OPTIONS,
	parseCountries,
	type CampaignTargeting,
} from '@core/types/campaign';
import { FieldHead } from '@ui/content/field-info';
import { OptionRadios } from '@ui/content/option-radios';
import { optionLabel } from '@ui/flow/option-label';
import { t } from '@ui/i18n';

function numberOrNull( raw: string, max: number ): number | null {
	if ( raw.trim() === '' ) {
		return null;
	}
	const value = Math.round( Number( raw ) );
	if ( ! Number.isFinite( value ) || value < 0 ) {
		return null;
	}
	return Math.min( value, max );
}

/** Device, country, traffic source and timing filters of a campaign. */
export function TargetingFields( {
	value,
	onChange,
	onCountriesValid,
}: {
	value: CampaignTargeting;
	onChange: ( next: CampaignTargeting ) => void;
	onCountriesValid: ( valid: boolean ) => void;
} ) {
	const [ countriesText, setCountriesText ] = useState(
		value.countries.join( ', ' )
	);
	const [ countriesInvalid, setCountriesInvalid ] = useState( false );
	const set = ( patch: Partial< CampaignTargeting > ) =>
		onChange( { ...value, ...patch } );

	function changeCountries( raw: string ) {
		setCountriesText( raw );
		const parsed = parseCountries( raw );
		setCountriesInvalid( parsed === null );
		onCountriesValid( parsed !== null );
		if ( parsed !== null ) {
			set( { countries: parsed } );
		}
	}

	function toggleSource( source: string, on: boolean ) {
		const sources = on
			? [ ...value.sources, source ]
			: value.sources.filter( ( item ) => item !== source );
		set( { sources } );
	}

	return (
		<>
			<div className="popups-content__field">
				<FieldHead
					label={ t( 'flow.config.targeting.devicesLabel' ) }
				/>
				<OptionRadios
					name="targeting-devices"
					label={ t( 'flow.config.targeting.devicesLabel' ) }
					options={ DEVICE_OPTIONS }
					value={ value.devices }
					onChange={ ( next ) =>
						set( {
							devices: next as CampaignTargeting[ 'devices' ],
						} )
					}
				/>
			</div>

			<div className="popups-content__field">
				<FieldHead
					htmlFor="targeting-countries"
					label={ t( 'flow.config.targeting.countriesLabel' ) }
					info={ t( 'flow.config.targeting.countriesHint' ) }
				/>
				<input
					id="targeting-countries"
					value={ countriesText }
					placeholder="TR, DE, NL"
					onChange={ ( e ) => changeCountries( e.target.value ) }
					aria-invalid={ countriesInvalid }
					aria-describedby={
						countriesInvalid
							? 'targeting-countries-error'
							: undefined
					}
				/>
				{ countriesInvalid ? (
					<p
						id="targeting-countries-error"
						className="popups-content__form-error"
					>
						{ t( 'flow.config.targeting.countriesInvalid' ) }
					</p>
				) : null }
				{ value.countries.length > 0 ? (
					<OptionRadios
						name="targeting-countries-mode"
						label={ t( 'wordpress.targetingFields.countriesRule' ) }
						options={ COUNTRY_MODE_OPTIONS }
						value={ value.countries_mode }
						onChange={ ( next ) =>
							set( {
								countries_mode:
									next as CampaignTargeting[ 'countries_mode' ],
							} )
						}
					/>
				) : null }
			</div>

			<div className="popups-content__field">
				<FieldHead
					label={ t( 'flow.config.targeting.sourcesLabel' ) }
					info={ t( 'flow.config.targeting.sourcesHint' ) }
				/>
				<div className="popups-content__checkbox-list">
					{ SOURCE_OPTIONS.map( ( source ) => (
						<label
							key={ source }
							className="popups-content__checkbox-field"
						>
							<input
								type="checkbox"
								checked={ value.sources.includes( source ) }
								onChange={ ( e ) =>
									toggleSource( source, e.target.checked )
								}
							/>
							<span>
								{ optionLabel(
									`flow.config.targeting.sources.${ source }`
								) }
							</span>
						</label>
					) ) }
				</div>
			</div>

			<div className="popups-content__field popups-content__field-row">
				<div>
					<FieldHead
						htmlFor="targeting-utm-source"
						label={ t( 'flow.config.targeting.utmSource' ) }
					/>
					<input
						id="targeting-utm-source"
						value={ value.utm_source ?? '' }
						onChange={ ( e ) =>
							set( {
								utm_source: e.target.value.trim()
									? e.target.value
									: null,
							} )
						}
					/>
				</div>
				<div>
					<FieldHead
						htmlFor="targeting-utm-campaign"
						label={ t( 'flow.config.targeting.utmCampaign' ) }
					/>
					<input
						id="targeting-utm-campaign"
						value={ value.utm_campaign ?? '' }
						onChange={ ( e ) =>
							set( {
								utm_campaign: e.target.value.trim()
									? e.target.value
									: null,
							} )
						}
					/>
				</div>
			</div>

			<div className="popups-content__field popups-content__field-row">
				<div>
					<FieldHead
						htmlFor="targeting-delay"
						label={ t( 'flow.config.targeting.delay' ) }
						info={ t( 'flow.config.targeting.timingHint' ) }
					/>
					<input
						id="targeting-delay"
						type="number"
						min={ 0 }
						max={ 120 }
						value={ value.delay_seconds ?? '' }
						onChange={ ( e ) =>
							set( {
								delay_seconds: numberOrNull(
									e.target.value,
									120
								),
							} )
						}
					/>
				</div>
				<div>
					<FieldHead
						htmlFor="targeting-scroll"
						label={ t( 'flow.config.targeting.scroll' ) }
					/>
					<input
						id="targeting-scroll"
						type="number"
						min={ 0 }
						max={ 90 }
						value={ value.scroll_percent ?? '' }
						onChange={ ( e ) =>
							set( {
								scroll_percent: numberOrNull(
									e.target.value,
									90
								),
							} )
						}
					/>
				</div>
			</div>
		</>
	);
}

/** Start and end dates of the campaign_window schedule; shown under the schedule. */
export function DateWindowFields( {
	value,
	onChange,
}: {
	value: CampaignTargeting;
	onChange: ( next: CampaignTargeting ) => void;
} ) {
	const set = ( patch: Partial< CampaignTargeting > ) =>
		onChange( { ...value, ...patch } );
	return (
		<div className="popups-content__field popups-content__field-row">
			<div>
				<FieldHead
					htmlFor="targeting-starts"
					label={ t( 'flow.config.targeting.startsOn' ) }
				/>
				<input
					id="targeting-starts"
					type="date"
					value={ value.starts_on ?? '' }
					onChange={ ( e ) =>
						set( { starts_on: e.target.value || null } )
					}
				/>
			</div>
			<div>
				<FieldHead
					htmlFor="targeting-ends"
					label={ t( 'flow.config.targeting.endsOn' ) }
				/>
				<input
					id="targeting-ends"
					type="date"
					value={ value.ends_on ?? '' }
					min={ value.starts_on ?? undefined }
					onChange={ ( e ) =>
						set( { ends_on: e.target.value || null } )
					}
				/>
			</div>
		</div>
	);
}
