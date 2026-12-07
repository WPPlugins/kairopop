import { useState } from '@wordpress/element';
import type { FormEvent } from 'react';
import { i18n } from '@core/i18n';
import { errorMessage } from '@core/api/error-message';
import { useCreateDiscount } from '@core/hooks/use-campaigns';
import { percentFromIncentive } from '@core/rewards';
import type {
	DiscountCodeOption,
	NewDiscountInput,
} from '@core/types/campaign';
import { ContentModal } from '@ui/content/content-modal';
import { t } from '@ui/i18n';

type CouponKind = NewDiscountInput[ 'kind' ];

const CODE_PATTERN = /^[A-Za-z0-9_-]{3,40}$/;

function kindOptions(): { value: CouponKind; label: string }[] {
	return [
		{
			value: 'percentage',
			label: t( 'wordpress.createCouponModal.percentageDiscount' ),
		},
		{
			value: 'fixed_amount',
			label: t( 'wordpress.createCouponModal.fixedCartDiscount' ),
		},
		{
			value: 'free_shipping',
			label: t( 'flow.config.newDiscount.kinds.free_shipping' ),
		},
	];
}

function suggestCode( kind: CouponKind, value: number | null ): string {
	if ( kind === 'free_shipping' ) {
		return 'KAIROPOPSHIP';
	}
	return value ? `KAIROPOP${ Math.round( value ) }` : 'KAIROPOP';
}

function parseNumber( raw: string ): number | null {
	const value = Number( raw.replace( ',', '.' ) );
	return Number.isFinite( value ) && value > 0 ? value : null;
}

/** With the currency code when the store has one: "Minimum spend (EUR)". */
function withCurrency(
	label: string,
	currency: string | null | undefined
): string {
	return currency ? `${ label } (${ currency })` : label;
}

/**
 * Create a WooCommerce coupon without leaving the campaign flow. The API adds it
 * through the WooCommerce REST API (wc/v3/coupons); nothing else about the store changes.
 */
export function CreateCouponModal( {
	incentive,
	minimumSubtotal,
	currency,
	singleUse,
	onCreated,
	onClose,
}: {
	incentive?: string;
	/** Cart threshold of the campaign, if any: a sensible minimum spend. */
	minimumSubtotal?: number | null;
	currency?: string | null;
	/** Start with single use on, e.g. when the campaign hands out unique codes. */
	singleUse: boolean;
	onCreated: ( coupon: DiscountCodeOption ) => void;
	onClose: () => void;
} ) {
	const create = useCreateDiscount();
	const startPercent = percentFromIncentive( incentive );
	const [ kind, setKind ] = useState< CouponKind >( 'percentage' );
	const [ value, setValue ] = useState(
		startPercent ? String( startPercent ) : '10'
	);
	const [ code, setCode ] = useState(
		suggestCode( 'percentage', startPercent ?? 10 )
	);
	const [ codeEdited, setCodeEdited ] = useState( false );
	const [ minimum, setMinimum ] = useState(
		minimumSubtotal ? String( minimumSubtotal ) : ''
	);
	const [ endsAt, setEndsAt ] = useState( '' );
	const [ oncePerCustomer, setOncePerCustomer ] = useState( true );
	const [ single, setSingle ] = useState( singleUse );
	const [ error, setError ] = useState< string | null >( null );

	const needsValue = kind !== 'free_shipping';
	const parsedValue = parseNumber( value );

	function changeKind( next: CouponKind ) {
		setKind( next );
		if ( ! codeEdited ) {
			setCode( suggestCode( next, parseNumber( value ) ) );
		}
	}

	function changeValue( next: string ) {
		setValue( next );
		if ( ! codeEdited ) {
			setCode( suggestCode( kind, parseNumber( next ) ) );
		}
	}

	async function handleSubmit( event: FormEvent ) {
		event.preventDefault();
		setError( null );
		if ( ! CODE_PATTERN.test( code.trim() ) ) {
			setError( i18n.t( 'errors.discount.invalid_code' ) );
			return;
		}
		if (
			needsValue &&
			( parsedValue === null ||
				( kind === 'percentage' && parsedValue > 100 ) )
		) {
			setError( i18n.t( 'errors.discount.invalid_value' ) );
			return;
		}
		try {
			const created = await create.mutateAsync( {
				kind,
				code: code.trim().toUpperCase(),
				value: needsValue ? parsedValue : null,
				currency: kind === 'fixed_amount' ? currency || null : null,
				minimum_subtotal: parseNumber( minimum ),
				ends_at: endsAt
					? new Date( `${ endsAt }T23:59:59` ).toISOString()
					: null,
				once_per_customer: oncePerCustomer,
				single_use: single,
			} );
			onCreated( created );
		} catch ( err ) {
			setError( errorMessage( err ) );
		}
	}

	return (
		<ContentModal
			titleId="new-coupon-title"
			title={ t( 'wordpress.createCouponModal.newCoupon' ) }
			subtitle={ t(
				'wordpress.createCouponModal.createdInWoocommerceMarketingCoupons'
			) }
			className="popups-content__new-discount-modal"
			onClose={ onClose }
		>
			<form
				className="popups-content__config-form"
				onSubmit={ ( e ) => void handleSubmit( e ) }
			>
				<div className="popups-content__field">
					<span className="popups-content__field-label">
						{ t( 'flow.config.newDiscount.kind' ) }
					</span>
					<div
						className="popups-content__option-list"
						role="radiogroup"
						aria-label={ t( 'flow.config.newDiscount.kind' ) }
					>
						{ kindOptions().map( ( option ) => (
							<label
								key={ option.value }
								className={ `popups-content__option-item${
									option.value === kind ? ' is-selected' : ''
								}` }
							>
								<input
									type="radio"
									name="new-coupon-kind"
									value={ option.value }
									checked={ option.value === kind }
									onChange={ () =>
										changeKind( option.value )
									}
								/>
								<span>{ option.label }</span>
							</label>
						) ) }
					</div>
				</div>
				{ needsValue ? (
					<div className="popups-content__field">
						<label htmlFor="new-coupon-value">
							{ kind === 'percentage'
								? t( 'flow.config.newDiscount.percent' )
								: withCurrency(
										t(
											'wordpress.createCouponModal.amount'
										),
										currency
									) }
						</label>
						<input
							id="new-coupon-value"
							inputMode="decimal"
							value={ value }
							onChange={ ( e ) => changeValue( e.target.value ) }
							required
						/>
					</div>
				) : (
					<p className="popups-content__field-hint">
						{ t(
							'wordpress.createCouponModal.theCouponOnlyTakesEffect'
						) }
					</p>
				) }
				<div className="popups-content__field">
					<label htmlFor="new-coupon-code">
						{ t( 'wordpress.createCouponModal.couponCode' ) }
					</label>
					<input
						id="new-coupon-code"
						value={ code }
						onChange={ ( e ) => {
							setCode( e.target.value.toUpperCase() );
							setCodeEdited( true );
						} }
						aria-describedby="new-coupon-code-hint"
						required
					/>
					<p
						id="new-coupon-code-hint"
						className="popups-content__field-hint"
					>
						{ t(
							'wordpress.createCouponModal.lettersDigitsDashesOrUnderscores'
						) }
					</p>
				</div>
				<div className="popups-content__field">
					<label htmlFor="new-coupon-minimum">
						{ withCurrency(
							t(
								'wordpress.createCouponModal.minimumSpendOptional'
							),
							currency
						) }
					</label>
					<input
						id="new-coupon-minimum"
						inputMode="decimal"
						value={ minimum }
						onChange={ ( e ) => setMinimum( e.target.value ) }
					/>
				</div>
				<div className="popups-content__field">
					<label htmlFor="new-coupon-ends">
						{ t(
							'wordpress.createCouponModal.couponExpiryDateOptional'
						) }
					</label>
					<input
						id="new-coupon-ends"
						type="date"
						value={ endsAt }
						onChange={ ( e ) => setEndsAt( e.target.value ) }
					/>
				</div>
				<label className="popups-content__checkbox-field">
					<input
						type="checkbox"
						checked={ oncePerCustomer }
						onChange={ ( e ) =>
							setOncePerCustomer( e.target.checked )
						}
					/>
					<span>
						{ t( 'flow.config.newDiscount.oncePerCustomer' ) }
					</span>
				</label>
				<label className="popups-content__checkbox-field">
					<input
						type="checkbox"
						checked={ single }
						onChange={ ( e ) => setSingle( e.target.checked ) }
					/>
					<span>
						{ t(
							'wordpress.createCouponModal.singleUseTheCodeWorks'
						) }
					</span>
				</label>
				{ error ? (
					<p className="popups-content__form-error" role="alert">
						{ error }
					</p>
				) : null }
				<div className="popups-content__modal-actions">
					<button
						type="button"
						className="popups-content__btn popups-content__btn--ghost"
						onClick={ onClose }
					>
						{ t( 'flow.preview.customizeModal.cancel' ) }
					</button>
					<button
						type="submit"
						className="popups-content__btn popups-content__btn--primary"
						disabled={ create.isPending }
					>
						{ t( 'wordpress.createCouponModal.createCoupon' ) }
					</button>
				</div>
			</form>
		</ContentModal>
	);
}

/** Companion's line after a coupon is created from the flow. */
export function couponCreatedMessage( code: string ): string {
	return t( 'wordpress.createCouponModal.createdTheCouponAndSelected', {
		value: code,
	} );
}
