import { t } from '@ui/i18n';

export function signalTypeLabel( type: string, fallback: string ): string {
	switch ( type ) {
		case 'cart_abandonment':
			return t( 'companion.signal.type.cart_abandonment' );
		case 'conversion':
			return t( 'companion.signal.type.conversion' );
		case 'aov':
			return t( 'companion.signal.type.aov' );
		case 'list_growth':
			return t( 'companion.signal.type.list_growth' );
		case 'low_stock':
			return t( 'companion.signal.type.low_stock' );
		case 'retention':
			return t( 'companion.signal.type.retention' );
		case 'margin':
			return t( 'companion.signal.type.margin' );
		case 'campaign_status':
			return t( 'companion.signal.type.campaign_status' );
		case 'seasonal':
			return t( 'companion.signal.type.seasonal' );
		default:
			return fallback || type;
	}
}

export function impactLabel( impact: string ): string {
	switch ( impact ) {
		case 'high':
			return t( 'companion.signal.impact.high' );
		case 'medium':
			return t( 'companion.signal.impact.medium' );
		case 'low':
			return t( 'companion.signal.impact.low' );
		default:
			return impact;
	}
}

export function urgencyLabel( urgency: string ): string {
	switch ( urgency ) {
		case 'high':
			return t( 'companion.signal.urgency.high' );
		case 'medium':
			return t( 'companion.signal.urgency.medium' );
		case 'low':
			return t( 'companion.signal.urgency.low' );
		default:
			return urgency;
	}
}

export function confidenceLabel( confidence: number ): string {
	return t( 'companion.signal.confidence', {
		percent: Math.round( confidence * 100 ),
	} );
}

export function campaignStatusLabel( status: string ): string {
	switch ( status ) {
		case 'active':
			return t( 'integrations.shopifyCustomers.active' );
		case 'paused':
			return t( 'flow.signal.status.paused' );
		case 'draft':
			return t( 'flow.signal.status.draft' );
		case 'archived':
			return t( 'flow.signal.status.archived' );
		default:
			return status;
	}
}
