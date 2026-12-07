/**
 * Plan, credits and the plan cards, as in the Shopify app. WooCommerce stores pay
 * through Stripe: a plan or a credit pack opens Stripe Checkout, plan changes and
 * the card go through the Customer Portal, and Stripe sends the merchant back here.
 * Until the API has Stripe configured the buttons stay disabled ("Coming soon").
 */
import { useEffect, useState } from '@wordpress/element';
import {
	billingStatusLabel,
	billingStatusTone,
	TRIAL_PLAN_HANDLE,
	type BillingAccount,
	type BillingPlan,
	type CreditPack,
} from '@core/api/billing';
import { errorMessage } from '@core/api/error-message';
import { quotaState, usedPercent } from '@core/billing/quota';
import { getFormatLocale } from '@core/i18n';
import { useBillingAccount, useBillingPlans } from '@core/hooks/use-billing';
import {
	Badge,
	Banner,
	BlockStack,
	Button,
	Card,
	InlineStack,
	ProgressBar,
	Spinner,
	Text,
} from '@ui/kit';
import { formatNumber } from '@ui/format';
import { QuotaNotice } from '@ui/subscription/quota-banner';
import {
	type StripeBillingAccount,
	useStripeRedirect,
	usesStripe,
} from '@ui/subscription/use-stripe-billing';
import { useQueryClient } from '@tanstack/react-query';
import { removeQueryArgs, getQueryArg } from '@wordpress/url';
import { t } from '@ui/i18n';

type Interval = 'monthly' | 'annual';

const PAID_PLANS = [ 'starter', 'growth', 'scale' ] as const;
const RECOMMENDED_PLAN = 'growth';
const TRIAL_DAYS = 14;

function planHandle( base: string, interval: Interval ): string {
	return interval === 'annual' ? `${ base }-annual` : base;
}

function formatUsd( value: number ): string {
	const digits = Number.isInteger( value ) ? 0 : 2;
	return new Intl.NumberFormat( getFormatLocale(), {
		style: 'currency',
		currency: 'USD',
		minimumFractionDigits: digits,
		maximumFractionDigits: digits,
	} ).format( value );
}

function formatDay( value: string ): string {
	return new Intl.DateTimeFormat( getFormatLocale(), {
		day: 'numeric',
		month: 'long',
	} ).format( new Date( value ) );
}

type CheckoutReturn = 'plan' | 'credit_pack' | 'cancelled' | null;

const RETURN_ARGS = [
	'kairopop_checkout',
	'kairopop_kind',
	'session_id',
	'kairopop_billing',
];

/** What Stripe sent the merchant back from; the args are then dropped from the URL. */
function readCheckoutReturn(): CheckoutReturn {
	const href = window.location.href;
	const checkout = getQueryArg( href, 'kairopop_checkout' );
	const updated = getQueryArg( href, 'kairopop_billing' ) === 'updated';
	if ( ! checkout && ! updated ) {
		return null;
	}
	window.history.replaceState(
		window.history.state,
		'',
		removeQueryArgs( href, ...RETURN_ARGS )
	);
	if ( checkout === 'cancelled' ) {
		return 'cancelled';
	}
	return getQueryArg( href, 'kairopop_kind' ) === 'credit_pack'
		? 'credit_pack'
		: 'plan';
}

// Stripe's webhook usually lands within seconds of the redirect; refresh until then.
const RETURN_REFRESH_MS = 2_000;
const RETURN_REFRESH_COUNT = 10;

function useRefreshAfterReturn( active: boolean ) {
	const queryClient = useQueryClient();
	useEffect( () => {
		if ( ! active ) {
			return undefined;
		}
		let count = 0;
		const timer = window.setInterval( () => {
			count += 1;
			void queryClient.invalidateQueries( {
				queryKey: [ 'billing', 'account' ],
			} );
			if ( count >= RETURN_REFRESH_COUNT ) {
				window.clearInterval( timer );
			}
		}, RETURN_REFRESH_MS );
		return () => window.clearInterval( timer );
	}, [ active, queryClient ] );
}

function returnMessage( kind: Exclude< CheckoutReturn, null > ): string {
	switch ( kind ) {
		case 'credit_pack':
			return t(
				'wordpress.subscriptionPage.paymentReceivedYourExtraCredits'
			);
		case 'cancelled':
			return t(
				'wordpress.subscriptionPage.checkoutWasCancelledYouWere'
			);
		default:
			return t( 'wordpress.subscriptionPage.paymentReceivedYourPlanIs' );
	}
}

function featureLabel( feature: string ): string {
	switch ( feature ) {
		case 'one_active_popup':
			return t( 'billing.features.one_active_popup' );
		case 'all_layout_types':
			return t( 'billing.features.all_layout_types' );
		case 'advanced_targeting':
			return t( 'billing.features.advanced_targeting' );
		case 'unlimited_popups':
			return t( 'billing.features.unlimited_popups' );
		case 'all_builder_features':
			return t( 'billing.features.all_builder_features' );
		case 'all_integrations':
			return t( 'billing.features.all_integrations' );
		case 'priority_support':
			return t( 'billing.features.priority_support' );
		case 'branding':
			return t( 'billing.features.branding' );
		case 'unique_codes':
			return t( 'billing.features.unique_codes' );
		case 'ab_tests':
			return t( 'billing.features.ab_tests' );
		case 'lift_measurement':
			return t( 'billing.features.lift_measurement' );
		case 'credit_packs':
			return t( 'billing.features.credit_packs' );
		default:
			return feature;
	}
}

export function SubscriptionPage() {
	const account = useBillingAccount();
	const plans = useBillingPlans();
	const [ pickedInterval, setPickedInterval ] = useState< Interval | null >(
		null
	);

	const loading = account.isLoading || plans.isLoading;
	const failed = account.isError || plans.isError;
	const interval: Interval =
		pickedInterval ??
		( account.data?.interval === 'annual' ? 'annual' : 'monthly' );
	const onTrial = account.data?.plan_handle === TRIAL_PLAN_HANDLE;
	const trialPlan = plans.data?.items.find(
		( plan ) => plan.handle === TRIAL_PLAN_HANDLE
	);
	const quota = account.data ? quotaState( account.data ) : 'ok';
	const stripe = usesStripe( account.data );
	const stripeAccount = account.data as StripeBillingAccount | undefined;
	const redirect = useStripeRedirect();
	const [ checkoutReturn, setCheckoutReturn ] =
		useState< CheckoutReturn >( readCheckoutReturn );
	useRefreshAfterReturn(
		checkoutReturn === 'plan' || checkoutReturn === 'credit_pack'
	);
	const pendingTarget = redirect.isPending ? redirect.variables : undefined;

	return (
		<div className="subscription-page">
			<div className="subscription-page__inner">
				<BlockStack gap="500">
					<BlockStack gap="100">
						<Text as="h1" variant="headingLg">
							{ t( 'nav.subscription' ) }
						</Text>
						<Text tone="subdued">
							{ t( 'billing.pageDescription' ) }
						</Text>
					</BlockStack>

					{ checkoutReturn ? (
						<Banner
							tone={
								checkoutReturn === 'cancelled'
									? 'info'
									: 'success'
							}
							onDismiss={ () => setCheckoutReturn( null ) }
						>
							{ returnMessage( checkoutReturn ) }
						</Banner>
					) : null }
					{ loading ? <Spinner /> : null }
					{ failed ? (
						<Banner tone="critical">
							{ t( 'errors.generic' ) }
						</Banner>
					) : null }

					{ account.data ? (
						<Card>
							<BlockStack gap="300">
								<InlineStack
									align="space-between"
									blockAlign="center"
								>
									<Text as="h2" variant="headingMd">
										{ t( 'billing.currentPlan' ) }
									</Text>
									<Badge
										tone={ billingStatusTone(
											account.data.status
										) }
									>
										{ billingStatusLabel(
											account.data.status
										) }
									</Badge>
								</InlineStack>
								<Text variant="headingLg">
									{ onTrial
										? t( 'billing.trialName' )
										: ( account.data.plan_name ??
											t( 'billing.status.none' ) ) }
								</Text>
								<Text>
									{ t( 'billing.creditsRemaining', {
										remaining: formatNumber(
											account.data.credits_remaining
										),
										total: formatNumber(
											account.data.credits_total
										),
									} ) }
								</Text>
								<ProgressBar
									label={ t(
										'wordpress.subscriptionPage.creditsUsed'
									) }
									progress={ usedPercent(
										account.data.credits_total,
										account.data.credits_remaining
									) }
									tone={
										account.data.upgrade_required
											? 'critical'
											: 'primary'
									}
								/>
								{ account.data.extra_credits_remaining > 0 ? (
									<Text variant="bodySm" tone="subdued">
										{ t( 'billing.credits.remaining', {
											count: formatNumber(
												account.data
													.extra_credits_remaining
											),
										} ) }
									</Text>
								) : null }
								{ account.data.credits_renew_at &&
								! stripeAccount?.cancel_at_period_end ? (
									<Text variant="bodySm" tone="subdued">
										{ t( 'billing.renewsOn', {
											date: formatDay(
												account.data.credits_renew_at
											),
										} ) }
									</Text>
								) : null }
								{ onTrial &&
								account.data.trial_ends_at &&
								account.data.status !== 'expired' ? (
									<Text variant="bodySm" tone="subdued">
										{ t( 'billing.trialEndsOn', {
											date: formatDay(
												account.data.trial_ends_at
											),
										} ) }
									</Text>
								) : null }
								{ stripeAccount?.cancel_at_period_end &&
								stripeAccount.current_period_end ? (
									<Text variant="bodySm" tone="subdued">
										{ t(
											'wordpress.subscriptionPage.yourPlanIsCancelledAnd',
											{
												value: formatDay(
													stripeAccount.current_period_end
												),
											}
										) }
									</Text>
								) : null }
								{ stripe &&
								stripeAccount?.has_billing_account ? (
									<div>
										<Button
											loading={
												pendingTarget?.kind === 'portal'
											}
											disabled={ redirect.isPending }
											onClick={ () =>
												redirect.mutate( {
													kind: 'portal',
												} )
											}
										>
											{ t(
												'wordpress.subscriptionPage.manageBilling'
											) }
										</Button>
									</div>
								) : null }
								{ quota !== 'ok' ? (
									<Banner
										tone={
											quota === 'low'
												? 'warning'
												: 'critical'
										}
									>
										<QuotaNotice account={ account.data } />
									</Banner>
								) : null }
							</BlockStack>
						</Card>
					) : null }

					{ plans.data ? (
						<BlockStack gap="400">
							{ stripe ? null : (
								<Banner tone="info">
									{ t(
										'wordpress.subscriptionPage.paidPlansAndExtraCredits'
									) }
								</Banner>
							) }
							<InlineStack
								align="center"
								blockAlign="center"
								gap="300"
							>
								<div
									className="kairopop-button-group"
									role="group"
									aria-label={ t( 'billing.billingPeriod' ) }
								>
									{ ( [ 'monthly', 'annual' ] as const ).map(
										( option ) => (
											<Button
												key={ option }
												size="slim"
												pressed={ interval === option }
												onClick={ () =>
													setPickedInterval( option )
												}
											>
												{ option === 'monthly'
													? t(
															'billing.interval.monthly'
														)
													: t(
															'billing.interval.annual'
														) }
											</Button>
										)
									) }
								</div>
							</InlineStack>

							<div className="subscription-page__plans">
								{ trialPlan ? (
									<TrialCard
										plan={ trialPlan }
										current={
											onTrial &&
											account.data?.status !== 'expired'
										}
									/>
								) : null }
								{ PAID_PLANS.map( ( base ) => {
									const plan = plans.data.items.find(
										( item ) =>
											item.handle ===
											planHandle( base, interval )
									);
									if ( ! plan ) {
										return null;
									}
									return (
										<PlanCard
											key={ base }
											plan={ plan }
											recommended={
												base === RECOMMENDED_PLAN
											}
											current={
												plan.handle ===
													account.data?.plan_handle &&
												account.data?.status !==
													'cancelled'
											}
											onChoose={
												stripe
													? () =>
															redirect.mutate( {
																kind: 'plan',
																handle: plan.handle,
															} )
													: undefined
											}
											pending={
												pendingTarget?.kind ===
													'plan' &&
												pendingTarget.handle ===
													plan.handle
											}
											busy={ redirect.isPending }
										/>
									);
								} ) }
							</div>
						</BlockStack>
					) : null }

					{ stripe && account.data && plans.data ? (
						<ExtraCredits
							account={ account.data }
							packs={ plans.data.credit_packs ?? [] }
							pendingHandle={
								pendingTarget?.kind === 'credit_pack'
									? pendingTarget.handle
									: null
							}
							busy={ redirect.isPending }
							onBuy={ ( handle ) =>
								redirect.mutate( {
									kind: 'credit_pack',
									handle,
								} )
							}
						/>
					) : null }
					{ redirect.isError ? (
						<Banner tone="critical">
							{ errorMessage( redirect.error ) }
						</Banner>
					) : null }
				</BlockStack>
			</div>
		</div>
	);
}

/** Extra credit packs; Stripe Checkout shows the price and taxes before paying. */
function ExtraCredits( {
	account,
	packs,
	pendingHandle,
	busy,
	onBuy,
}: {
	account: BillingAccount;
	packs: CreditPack[];
	pendingHandle: string | null;
	busy: boolean;
	onBuy: ( handle: string ) => void;
} ) {
	const available = account.credit_packs_available;
	return (
		<Card>
			<BlockStack gap="300">
				<InlineStack
					align="space-between"
					blockAlign="center"
					gap="200"
				>
					<Text as="h2" variant="headingMd">
						{ t( 'billing.credits.title' ) }
					</Text>
					{ account.extra_credits_remaining > 0 ? (
						<Text as="span" fontWeight="semibold">
							{ t( 'billing.credits.remaining', {
								count: formatNumber(
									account.extra_credits_remaining
								),
							} ) }
						</Text>
					) : null }
				</InlineStack>
				<Text tone="subdued">
					{ t( 'billing.credits.description' ) }
				</Text>
				{ available ? null : (
					<Banner tone="info">
						{ t(
							'wordpress.subscriptionPage.extraCreditsAreAvailableOn'
						) }
					</Banner>
				) }
				<div className="subscription-page__packs">
					{ packs.map( ( pack ) => (
						<div
							className="subscription-page__pack"
							key={ pack.handle }
						>
							<BlockStack gap="200">
								<Text variant="headingLg">
									{ formatUsd( pack.price_usd ) }
								</Text>
								<Text fontWeight="semibold">
									{ t( 'billing.credits.packCredits', {
										count: formatNumber( pack.credits ),
									} ) }
								</Text>
								<Button
									disabled={ ! available || busy }
									loading={ pendingHandle === pack.handle }
									onClick={ () => onBuy( pack.handle ) }
								>
									{ t( 'billing.credits.buy' ) }
								</Button>
							</BlockStack>
						</div>
					) ) }
				</div>
			</BlockStack>
		</Card>
	);
}

function choiceLabel( current: boolean, canChoose: boolean ): string {
	if ( current ) {
		return t( 'billing.current' );
	}
	return canChoose
		? t( 'billing.choose' )
		: t( 'wordpress.subscriptionPage.comingSoon' );
}

function FeatureList( { features }: { features: string[] } ) {
	return (
		<BlockStack gap="100">
			{ features.map( ( feature ) => (
				<Text key={ feature } variant="bodySm">
					{ featureLabel( feature ) }
				</Text>
			) ) }
		</BlockStack>
	);
}

function TrialCard( {
	plan,
	current,
}: {
	plan: BillingPlan;
	current: boolean;
} ) {
	return (
		<Card>
			<BlockStack gap="300">
				<InlineStack
					align="space-between"
					blockAlign="center"
					gap="200"
				>
					<Text as="h2" variant="headingMd">
						{ t( 'billing.trialName' ) }
					</Text>
					{ current ? (
						<Badge tone="info">{ t( 'billing.current' ) }</Badge>
					) : null }
				</InlineStack>
				<Text variant="headingXl">
					{ t( 'billing.trialLength', { count: TRIAL_DAYS } ) }
				</Text>
				<Text fontWeight="semibold">
					{ t( 'billing.trialImpressions', {
						count: formatNumber( plan.monthly_credit_quota ),
					} ) }
				</Text>
				<FeatureList features={ plan.features } />
				<Text variant="bodySm" tone="subdued">
					{ t( 'billing.trialOnce' ) }
				</Text>
			</BlockStack>
		</Card>
	);
}

function PlanCard( {
	plan,
	recommended,
	current,
	onChoose,
	pending,
	busy,
}: {
	plan: BillingPlan;
	recommended: boolean;
	current: boolean;
	/** Missing until Stripe is set up on the API; the button then says "Coming soon". */
	onChoose?: () => void;
	pending: boolean;
	busy: boolean;
} ) {
	const annual = plan.interval === 'annual';
	return (
		<div
			className={
				recommended ? 'subscription-page__plan--recommended' : undefined
			}
		>
			<Card>
				<BlockStack gap="300">
					<InlineStack
						align="space-between"
						blockAlign="center"
						gap="200"
					>
						<Text as="h2" variant="headingMd">
							{ plan.name }
						</Text>
						{ recommended ? (
							<Badge tone="magic">
								{ t( 'billing.recommended' ) }
							</Badge>
						) : null }
					</InlineStack>
					<BlockStack gap="050">
						<InlineStack gap="100" blockAlign="baseline">
							<Text variant="headingXl">
								{ formatUsd( plan.price_usd ) }
							</Text>
							<Text as="span" tone="subdued">
								{ annual
									? t( 'billing.perYear' )
									: t( 'billing.perMonth' ) }
							</Text>
						</InlineStack>
						{ annual ? (
							<Text variant="bodySm" tone="subdued">
								{ t( 'billing.annualNote' ) }
							</Text>
						) : null }
					</BlockStack>
					{ annual ? (
						<InlineStack>
							<Badge tone="success">
								{ t( 'billing.annualSavings' ) }
							</Badge>
						</InlineStack>
					) : null }
					<Text fontWeight="semibold">
						{ t( 'billing.monthlyImpressions', {
							count: formatNumber( plan.monthly_credit_quota ),
						} ) }
					</Text>
					<FeatureList features={ plan.features } />
					<Button
						variant={ current ? 'secondary' : 'primary' }
						disabled={ current || ! onChoose || busy }
						loading={ pending }
						onClick={ onChoose }
					>
						{ choiceLabel( current, Boolean( onChoose ) ) }
					</Button>
				</BlockStack>
			</Card>
		</div>
	);
}
