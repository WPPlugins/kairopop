/**
 * Help, as in the Shopify app: searchable quick answers and links to the Help
 * Center. The answers are rewritten for WooCommerce (coupons, wp_footer,
 * paid plans not yet on sale); the Help Center guides are shared.
 */
import { createInterpolateElement, useState } from '@wordpress/element';
import { chevronDown, chevronUp, Icon, search } from '@wordpress/icons';
import type { ReactNode } from 'react';
import {
	BlockStack,
	Button,
	Card,
	Divider,
	InlineStack,
	Text,
	TextField,
} from '@ui/kit';
import { t } from '@ui/i18n';

const HELP_CENTER_URL = 'https://wheelluck.ai/kairopop-help-center/';
const CONTACT_URL = 'https://wheelluck.ai/contact-us/';

type HelpTopic = 'popups' | 'offers' | 'emails' | 'billing';
type HelpFilter = 'all' | HelpTopic;

interface HelpFaq {
	id: string;
	topic: HelpTopic;
	anchor: string;
	question: string;
	/** Paragraph, or intro plus a checklist. `<b>` marks UI labels. */
	answer: string | { intro: string; checks: string[] };
}

const HELP_FILTERS: HelpFilter[] = [
	'all',
	'popups',
	'offers',
	'emails',
	'billing',
];

function filterLabel( filter: HelpFilter ): string {
	switch ( filter ) {
		case 'popups':
			return t( 'help.filters.popups' );
		case 'offers':
			return t( 'wordpress.helpPage.offersCoupons' );
		case 'emails':
			return t( 'help.filters.emails' );
		case 'billing':
			return t( 'help.filters.billing' );
		default:
			return t( 'help.filters.all' );
	}
}

/** Built per render so the answers quote the UI labels in the user's language. */
function helpFaqs(): HelpFaq[] {
	const subscription = t( 'billing.pageTitle' );
	const integrations = t( 'integrations.pageTitle' );
	return [
		{
			id: 'popupNotShowing',
			topic: 'popups',
			anchor: 'troubleshooting-and-faq',
			question: t( 'help.faq.popupNotShowing.question' ),
			answer: {
				intro: t( 'help.faq.popupNotShowing.intro' ),
				checks: [
					t( 'wordpress.helpPage.yourThemePrintsTheWp' ),
					t( 'help.faq.popupNotShowing.checks.active' ),
					t( 'help.faq.popupNotShowing.checks.plan', {
						subscription,
					} ),
					t( 'help.faq.popupNotShowing.checks.page' ),
					t( 'help.faq.popupNotShowing.checks.seen' ),
				],
			},
		},
		{
			id: 'fewOpportunities',
			topic: 'popups',
			anchor: 'how-the-companion-scans-your-store',
			question: t( 'help.faq.fewOpportunities.question' ),
			answer: t( 'help.faq.fewOpportunities.answer' ),
		},
		{
			id: 'numbersDiffer',
			topic: 'popups',
			anchor: 'reading-your-results',
			question: t( 'wordpress.helpPage.whyDoMyNumbersDiffer' ),
			answer: t( 'wordpress.helpPage.kairopopCountsPopupViewsAnd' ),
		},
		{
			id: 'duplicateWarning',
			topic: 'popups',
			anchor: 'troubleshooting-and-faq',
			question: t( 'help.faq.duplicateWarning.question' ),
			answer: t( 'help.faq.duplicateWarning.answer', {
				publishAnyway: t( 'flow.duplicate.publishAnyway' ),
			} ),
		},
		{
			id: 'couponNotApplied',
			topic: 'offers',
			anchor: 'connecting-offers-to-your-shopify-discounts',
			question: t( 'wordpress.helpPage.thePopupPromisesADiscount' ),
			answer: t( 'wordpress.helpPage.selectACouponInThe' ),
		},
		{
			id: 'codeTaken',
			topic: 'offers',
			anchor: 'troubleshooting-and-faq',
			question: t( 'wordpress.helpPage.whyIsMyCouponCode' ),
			answer: t( 'wordpress.helpPage.couponCodesAreUniqueAcross' ),
		},
		{
			id: 'emailsNotSyncing',
			topic: 'emails',
			anchor: 'email-platform-integrations',
			question: t( 'help.faq.emailsNotSyncing.question' ),
			answer: t( 'wordpress.helpPage.integrationsRequireAPaidPlan', {
				value: integrations,
			} ),
		},
		{
			id: 'credits',
			topic: 'billing',
			anchor: 'plans-and-billing',
			question: t( 'help.faq.credits.question' ),
			answer: t( 'help.faq.credits.answer' ),
		},
		{
			id: 'outOfCredits',
			topic: 'billing',
			anchor: 'plans-and-billing',
			question: t( 'help.faq.outOfCredits.question' ),
			answer: t( 'help.faq.outOfCredits.answer', { subscription } ),
		},
	];
}

function rich( text: string ): ReactNode {
	return createInterpolateElement( text, { b: <strong /> } );
}

function plain( faq: HelpFaq ): string {
	const answer =
		typeof faq.answer === 'string'
			? faq.answer
			: [ faq.answer.intro, ...faq.answer.checks ].join( ' ' );
	return `${ faq.question } ${ answer }`.replace( /<\/?b>/g, '' );
}

function HelpAnswer( { faq }: { faq: HelpFaq } ) {
	if ( typeof faq.answer === 'string' ) {
		return <Text>{ rich( faq.answer ) }</Text>;
	}
	return (
		<BlockStack gap="200">
			<Text>{ faq.answer.intro }</Text>
			<ul className="help-steps">
				{ faq.answer.checks.map( ( check ) => (
					<li key={ check }>{ rich( check ) }</li>
				) ) }
			</ul>
		</BlockStack>
	);
}

function HelpFaqItem( {
	faq,
	open,
	onToggle,
}: {
	faq: HelpFaq;
	open: boolean;
	onToggle: () => void;
} ) {
	const contentId = `help-faq-${ faq.id }`;
	return (
		<div>
			<button
				type="button"
				className="help-faq-question"
				onClick={ onToggle }
				aria-expanded={ open }
				aria-controls={ contentId }
			>
				<InlineStack
					align="space-between"
					blockAlign="center"
					gap="300"
					wrap={ false }
				>
					<Text as="span" fontWeight="semibold">
						{ faq.question }
					</Text>
					<span className="help-faq-chevron">
						<Icon icon={ open ? chevronUp : chevronDown } />
					</span>
				</InlineStack>
			</button>
			<div
				id={ contentId }
				className="kairopop-help-answer"
				hidden={ ! open }
			>
				<BlockStack gap="200">
					<HelpAnswer faq={ faq } />
					<a
						className="kairopop-link"
						href={ `${ HELP_CENTER_URL }#${ faq.anchor }` }
						target="_blank"
						rel="noopener noreferrer"
					>
						{ t( 'help.readGuide' ) }
					</a>
				</BlockStack>
			</div>
		</div>
	);
}

function HelpSideCard( {
	title,
	description,
	children,
}: {
	title: string;
	description: string;
	children: ReactNode;
} ) {
	return (
		<Card>
			<BlockStack gap="300">
				<BlockStack gap="100">
					<Text as="h2" variant="headingMd">
						{ title }
					</Text>
					<Text tone="subdued">{ description }</Text>
				</BlockStack>
				{ children }
			</BlockStack>
		</Card>
	);
}

export function HelpPage() {
	const [ query, setQuery ] = useState( '' );
	const [ filter, setFilter ] = useState< HelpFilter >( 'all' );
	const [ openIds, setOpenIds ] = useState< Set< string > >(
		() => new Set()
	);
	const locale = window.kairopopAdmin.locale;
	const faqs = helpFaqs();

	const term = query.trim().toLocaleLowerCase( locale );
	const visible = faqs.filter(
		( faq ) =>
			( filter === 'all' || faq.topic === filter ) &&
			( ! term ||
				plain( faq ).toLocaleLowerCase( locale ).includes( term ) )
	);

	const toggle = ( id: string ) => {
		setOpenIds( ( current ) => {
			const next = new Set( current );
			if ( next.has( id ) ) {
				next.delete( id );
			} else {
				next.add( id );
			}
			return next;
		} );
	};

	return (
		<div className="help-page">
			<div className="help-page__inner">
				<BlockStack gap="500">
					<BlockStack gap="100">
						<Text as="h1" variant="headingLg">
							{ t( 'help.pageTitle' ) }
						</Text>
						<Text tone="subdued">
							{ t( 'help.pageDescription' ) }
						</Text>
					</BlockStack>

					<div className="kairopop-help-grid">
						<BlockStack gap="400">
							<Card>
								<BlockStack gap="300">
									<TextField
										label={ t( 'help.search' ) }
										labelHidden
										type="search"
										placeholder={ t( 'help.search' ) }
										prefix={
											<Icon icon={ search } size={ 20 } />
										}
										value={ query }
										onChange={ setQuery }
									/>
									<div
										role="group"
										aria-label={ t( 'help.filterLabel' ) }
									>
										<InlineStack gap="200">
											{ HELP_FILTERS.map( ( value ) => (
												<Button
													key={ value }
													size="slim"
													pressed={ filter === value }
													onClick={ () =>
														setFilter( value )
													}
												>
													{ filterLabel( value ) }
												</Button>
											) ) }
										</InlineStack>
									</div>
								</BlockStack>
							</Card>

							<Card padding="0">
								{ visible.length === 0 ? (
									<div className="kairopop-help-empty">
										<Text tone="subdued">
											{ t( 'help.empty' ) }
										</Text>
									</div>
								) : (
									visible.map( ( faq, index ) => (
										<div key={ faq.id }>
											{ index > 0 ? <Divider /> : null }
											<HelpFaqItem
												faq={ faq }
												open={ openIds.has( faq.id ) }
												onToggle={ () =>
													toggle( faq.id )
												}
											/>
										</div>
									) )
								) }
							</Card>
						</BlockStack>

						<BlockStack gap="400">
							<HelpSideCard
								title={ t( 'help.helpCenter.title' ) }
								description={ t(
									'help.helpCenter.description'
								) }
							>
								<BlockStack gap="200">
									<Button
										variant="primary"
										url={ HELP_CENTER_URL }
										external
										fullWidth
									>
										{ t( 'help.helpCenter.visit' ) }
									</Button>
									<Button
										url={ `${ HELP_CENTER_URL }#1-getting-started` }
										external
										fullWidth
									>
										{ t(
											'help.helpCenter.gettingStarted'
										) }
									</Button>
								</BlockStack>
							</HelpSideCard>
							<HelpSideCard
								title={ t( 'help.support.title' ) }
								description={ t( 'help.support.description' ) }
							>
								<Button url={ CONTACT_URL } external fullWidth>
									{ t( 'help.support.contact' ) }
								</Button>
							</HelpSideCard>
						</BlockStack>
					</div>
				</BlockStack>
			</div>
		</div>
	);
}
