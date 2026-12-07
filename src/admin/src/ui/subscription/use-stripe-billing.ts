/**
 * Stripe billing for WooCommerce stores (API docs/billing.md, "WooCommerce: Stripe").
 * Each call returns a Stripe page (Checkout or the Customer Portal) and the browser
 * goes there; Stripe sends the merchant back to the Subscription page.
 */
import { useMutation } from '@tanstack/react-query';
import type { ApiClient } from '@core/api/client';
import type { BillingAccount } from '@core/api/billing';
import { useApiClient } from '@core/hooks/use-api-client';
import { viewUrl } from '@ui/router';

/** The account fields the API adds for Stripe stores. */
export type StripeBillingAccount = BillingAccount & {
	cancel_at_period_end?: boolean;
	has_billing_account?: boolean;
};

export function usesStripe( account: BillingAccount | undefined ): boolean {
	return ( account?.billing_mode as string | undefined ) === 'stripe';
}

type Target =
	| { kind: 'plan'; handle: string }
	| { kind: 'credit_pack'; handle: string }
	| { kind: 'portal' };

function pathFor( target: Target ): string {
	switch ( target.kind ) {
		case 'plan':
			return '/api/v1/billing/checkout';
		case 'credit_pack':
			return '/api/v1/billing/credit-packs/checkout';
		default:
			return '/api/v1/billing/portal';
	}
}

async function stripeUrl(
	client: ApiClient,
	target: Target
): Promise< string > {
	const returnUrl = viewUrl( 'subscription' );
	const body =
		target.kind === 'portal'
			? { return_url: returnUrl }
			: { handle: target.handle, return_url: returnUrl };
	const result = await client.request< { url: string } >( pathFor( target ), {
		method: 'POST',
		body: JSON.stringify( body ),
	} );
	return result.url;
}

/** Opens Stripe for `target`; stays pending while the browser leaves the page. */
export function useStripeRedirect() {
	const client = useApiClient();
	return useMutation( {
		mutationFn: async ( target: Target ) => {
			const url = await stripeUrl( client, target );
			window.location.assign( url );
			// Keeps the button busy until the next page replaces this one.
			await new Promise( () => undefined );
		},
	} );
}
