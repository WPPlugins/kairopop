import { TRIAL_PLAN_HANDLE, type BillingAccount } from '@core/api/billing';
import { quotaState, usedPercent } from '@core/billing/quota';
import { getFormatLocale } from '@core/i18n';
import { useBillingAccount } from '@core/hooks/use-billing';
import { Banner } from '@ui/kit';
import { useRouter } from '@ui/router';
import { t } from '@ui/i18n';

function formatDay( value: string | null ): string {
	if ( ! value ) {
		return '';
	}
	return new Intl.DateTimeFormat( getFormatLocale(), {
		day: 'numeric',
		month: 'long',
	} ).format( new Date( value ) );
}

/** The message for a quota that is running low, used up, or not renewing. Null when all is well. */
export function QuotaNotice( { account }: { account: BillingAccount } ) {
	const state = quotaState( account );
	if ( state === 'ok' ) {
		return null;
	}
	const trial = account.plan_handle === TRIAL_PLAN_HANDLE;
	const date = formatDay(
		trial ? account.trial_ends_at : account.credits_renew_at
	);
	if ( state === 'inactive' ) {
		return (
			<p>
				{ account.status === 'expired'
					? t( 'billing.trialEnded' )
					: t( 'billing.planInactive' ) }
			</p>
		);
	}
	if ( state === 'exhausted' ) {
		if ( trial ) {
			return <p>{ t( 'billing.quotaExhaustedTrial' ) }</p>;
		}
		return (
			<p>
				{ date
					? t( 'billing.quotaExhausted', { date } )
					: t( 'billing.creditsExhausted' ) }
			</p>
		);
	}
	const percent = usedPercent(
		account.credits_total,
		account.credits_remaining
	);
	return (
		<p>
			{ trial
				? t( 'billing.quotaLowTrial', { percent, date } )
				: t( 'billing.quotaLow', { percent, date } ) }
		</p>
	);
}

/** App-wide warning before popups stop for lack of impressions. The subscription page has its own. */
export function QuotaBanner() {
	const { view, navigate } = useRouter();
	const account = useBillingAccount();
	if ( ! account.data || view === 'subscription' ) {
		return null;
	}
	const state = quotaState( account.data );
	if ( state === 'ok' ) {
		return null;
	}
	return (
		<div className="quota-banner">
			<Banner
				tone={ state === 'low' ? 'warning' : 'critical' }
				action={ {
					content: t( 'integrations.upgrade' ),
					onAction: () => navigate( 'subscription' ),
				} }
			>
				<QuotaNotice account={ account.data } />
			</Banner>
		</div>
	);
}
