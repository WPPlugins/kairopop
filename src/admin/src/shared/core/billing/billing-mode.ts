export type BillingMode = 'direct' | 'shopify_pricing';

const DIRECT_HOSTS = new Set(['localhost', '127.0.0.1']);

/** Test/dev hosts always use in-app plan selection, regardless of API billing_mode. */
export function resolveBillingMode(apiMode: BillingMode | undefined): BillingMode {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (DIRECT_HOSTS.has(host) || host.endsWith('.trycloudflare.com')) {
      return 'direct';
    }
  }
  return apiMode === 'shopify_pricing' ? 'shopify_pricing' : 'direct';
}
