/**
 * Companion's chat: a scripted walk through the campaign flow (pick an
 * opportunity or a goal, approve, pick an offer), not an LLM. Each step drives
 * the content panel through the campaign flow, as in the Shopify app.
 */
import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from '@wordpress/element';
import { update } from '@wordpress/icons';
import { errorMessage } from '@core/api/error-message';
import { useCampaignFlow } from '@core/flow/campaign-flow';
import { useCreateCampaign } from '@core/hooks/use-campaigns';
import { useResolveGoal } from '@core/hooks/use-companion';
import type {
	CompanionOffer,
	CompanionSignal,
	ManualGoal,
} from '@core/types/companion';
import { confidenceLabel, impactLabel } from '@ui/companion/labels';
import { impactTone } from '@ui/companion/signal-card';
import { Badge, Button, Spinner, TextField } from '@ui/kit';
import { t } from '@ui/i18n';

type Role = 'assistant' | 'user';
type ScenarioPhase =
	| 'await_signal'
	| 'await_action'
	| 'await_offer'
	| 'await_goal'
	| 'ready'
	| 'done';

interface ChatBubble {
	id: string;
	role: Role;
	text: string;
	signal?: CompanionSignal;
}

function ChoiceChip( {
	label,
	onClick,
}: {
	label: string;
	onClick: () => void;
} ) {
	return (
		<button type="button" className="chat-choice-chip" onClick={ onClick }>
			{ label }
		</button>
	);
}

function chipLabel( text: string ) {
	return text.length > 42 ? `${ text.slice( 0, 42 ) }…` : text;
}

function SignalSummary( { signal }: { signal: CompanionSignal } ) {
	return (
		<div className="chat-product-card">
			<div className="chat-product-card-body">
				<p className="chat-text chat-text--strong">{ signal.title }</p>
				<p className="chat-text chat-text--subdued">
					{ signal.reason }
				</p>
				<div className="chat-inline">
					<Badge tone={ impactTone( signal.impact ) }>
						{ impactLabel( signal.impact ) }
					</Badge>
					<span className="chat-text chat-text--subdued">
						{ confidenceLabel( signal.confidence ) }
					</span>
				</div>
			</div>
		</div>
	);
}

function Bubble( { message }: { message: ChatBubble } ) {
	const isUser = message.role === 'user';
	return (
		<div
			className={
				isUser
					? 'chat-bubble chat-bubble-user'
					: 'chat-bubble chat-bubble-assistant'
			}
		>
			<p
				className={ `chat-text${
					isUser ? '' : ' chat-text--subdued'
				}` }
			>
				{ isUser
					? t( 'companion.chat.you' )
					: t( 'companion.chat.assistant' ) }
			</p>
			<p className="chat-text">
				<span className="chat-bubble-text">{ message.text }</span>
			</p>
			{ message.signal && <SignalSummary signal={ message.signal } /> }
		</div>
	);
}

/** Keyword hints in English, as in the Shopify app; anything else falls back to titles. */
function typeHintOf( query: string ): string | null {
	const hints: Array< [ RegExp, string ] > = [
		[ /abandon|cart/, 'cart_abandonment' ],
		[ /conversion|checkout/, 'conversion' ],
		[ /aov|order value/, 'aov' ],
		[ /list|email|subscri/, 'list_growth' ],
		[ /stock|inventory|scarcity/, 'low_stock' ],
		[ /repeat|retention|loyal/, 'retention' ],
		[ /margin|discount fatigue|discount/, 'margin' ],
		[ /campaign|status/, 'campaign_status' ],
	];
	return (
		hints.find( ( [ pattern ] ) => pattern.test( query ) )?.[ 1 ] ?? null
	);
}

function matchSignal( text: string, signals: CompanionSignal[] ) {
	const q = text.toLowerCase();
	const typeHint = typeHintOf( q );
	if ( typeHint ) {
		const typed = signals.find( ( signal ) => signal.type === typeHint );
		if ( typed ) {
			return typed;
		}
	}
	return signals.find(
		( signal ) =>
			signal.title.toLowerCase().includes( q ) ||
			signal.need.toLowerCase().includes( q ) ||
			signal.type.replaceAll( '_', ' ' ).includes( q )
	);
}

function matchGoal( text: string, goals: ManualGoal[] ) {
	const q = text.toLowerCase();
	return goals.find(
		( goal ) =>
			goal.label.toLowerCase().includes( q ) ||
			goal.hint.toLowerCase().includes( q )
	);
}

function offersForSignal(
	signal: CompanionSignal,
	catalog: CompanionOffer[],
	extra: CompanionOffer[] | null
) {
	if ( extra && extra.length > 0 ) {
		return extra;
	}
	const byId = new Map( catalog.map( ( offer ) => [ offer.id, offer ] ) );
	return ( signal.offer_ids || [] )
		.map( ( id ) => byId.get( id ) )
		.filter( Boolean ) as CompanionOffer[];
}

export function CompanionChatPanel( {
	signals,
	offers,
	goals,
	initialPrompt = null,
	onOpenCampaign,
}: {
	signals: CompanionSignal[];
	offers: CompanionOffer[];
	goals: ManualGoal[];
	initialPrompt?: string | null;
	onOpenCampaign?: ( signal: CompanionSignal ) => void;
} ) {
	const {
		selectSignal,
		quickApproveSignal,
		selectGoalSignal,
		selectOffer,
		openDraft,
		goHome,
		goalOffers,
	} = useCampaignFlow();
	const createCampaign = useCreateCampaign();
	const resolveGoal = useResolveGoal();

	const ranked = useMemo(
		() => [ ...signals ].sort( ( a, b ) => b.priority - a.priority ),
		[ signals ]
	);

	const [ phase, setPhase ] = useState< ScenarioPhase >( 'await_signal' );
	const [ messages, setMessages ] = useState< ChatBubble[] >( [] );
	const [ draft, setDraft ] = useState( '' );
	const [ typing, setTyping ] = useState( false );
	const [ bootKey, setBootKey ] = useState( 0 );
	const [ activeSignal, setActiveSignal ] =
		useState< CompanionSignal | null >( null );
	const [ activeOffers, setActiveOffers ] = useState< CompanionOffer[] >(
		[]
	);
	const scrollRef = useRef< HTMLDivElement >( null );
	const timersRef = useRef< number[] >( [] );

	const clearTimers = useCallback( () => {
		timersRef.current.forEach( ( id ) => window.clearTimeout( id ) );
		timersRef.current = [];
	}, [] );

	const push = useCallback(
		( bubble: Omit< ChatBubble, 'id' > & { id?: string } ) => {
			setMessages( ( prev ) => [
				...prev,
				{
					...bubble,
					id: bubble.id ?? `m-${ Date.now() }-${ Math.random() }`,
				},
			] );
		},
		[]
	);

	const assistantSay = useCallback(
		( text: string, delay = 700, signal?: CompanionSignal ) => {
			setTyping( true );
			const timerId = window.setTimeout( () => {
				push( { role: 'assistant', text, signal } );
				setTyping( false );
			}, delay );
			timersRef.current.push( timerId );
		},
		[ push ]
	);

	const resetScenario = useCallback( () => {
		clearTimers();
		goHome();
		setMessages( [] );
		setDraft( '' );
		setTyping( false );
		setActiveSignal( null );
		setActiveOffers( [] );
		setPhase( 'await_signal' );
		setBootKey( ( key ) => key + 1 );
	}, [ clearTimers, goHome ] );

	useEffect( () => {
		clearTimers();
		setTyping( false );
		assistantSay( t( 'companion.chat.greeting' ), 400 );
		setPhase( 'await_signal' );
		setActiveSignal( null );
		setActiveOffers( [] );
		return () => clearTimers();
	}, [ assistantSay, bootKey, clearTimers ] );

	useEffect( () => {
		// Scroll only the chat; scrollIntoView would also move the page.
		const el = scrollRef.current;
		if ( el ) {
			el.scrollTo( { top: el.scrollHeight, behavior: 'smooth' } );
		}
	}, [ messages, typing, phase ] );

	const pickSignal = useCallback(
		( signal: CompanionSignal ) => {
			if ( typing ) {
				return;
			}
			push( {
				role: 'user',
				text: t( 'companion.chat.signalSelectionMessage', {
					title: signal.title,
				} ),
			} );
			setActiveSignal( signal );
			setActiveOffers( offersForSignal( signal, offers, null ) );
			if (
				signal.type === 'campaign_status' &&
				onOpenCampaign &&
				signal.campaign_id
			) {
				onOpenCampaign( signal );
				setPhase( 'await_action' );
				assistantSay(
					t( 'companion.chat.signalStatusAssistant', {
						title: signal.title,
					} ),
					700,
					signal
				);
				return;
			}
			selectSignal( signal );
			setPhase( 'await_action' );
			assistantSay(
				t( 'companion.chat.signalAssistant', { title: signal.title } ),
				700,
				signal
			);
		},
		[ assistantSay, onOpenCampaign, offers, push, selectSignal, typing ]
	);

	const approveActive = useCallback( () => {
		if ( ! activeSignal || typing ) {
			return;
		}
		push( {
			role: 'user',
			text: t( 'companion.chat.approveUser' ),
		} );
		quickApproveSignal( activeSignal );
		const nextOffers = offersForSignal( activeSignal, offers, goalOffers );
		setActiveOffers( nextOffers );
		setPhase( nextOffers.length > 0 ? 'await_offer' : 'ready' );
		assistantSay(
			t( 'companion.chat.approveAssistant', {
				need: activeSignal.need,
				count: nextOffers.length,
			} ),
			700,
			activeSignal
		);
	}, [
		activeSignal,
		assistantSay,
		goalOffers,
		offers,
		push,
		quickApproveSignal,
		typing,
	] );

	const pickOffer = useCallback(
		async ( offer: CompanionOffer ) => {
			if ( ! activeSignal || typing || createCampaign.isPending ) {
				return;
			}
			push( {
				role: 'user',
				text: t( 'companion.chat.offerSelectionMessage', {
					title: offer.title,
				} ),
			} );
			selectOffer( offer );
			try {
				const campaign = await createCampaign.mutateAsync( {
					offer_id: offer.id,
					signal_id: activeSignal.id,
					need: activeSignal.need,
				} );
				openDraft( campaign, offer.id );
				setPhase( 'ready' );
				assistantSay(
					t( 'companion.chat.offerAssistant', {
						title: offer.title,
					} ),
					700
				);
			} catch ( err ) {
				assistantSay(
					errorMessage( err, 'errors.campaign.create_failed' ),
					600
				);
			}
		},
		[
			activeSignal,
			assistantSay,
			createCampaign,
			openDraft,
			push,
			selectOffer,
			typing,
		]
	);

	const startFromGoal = useCallback( () => {
		if ( typing ) {
			return;
		}
		push( { role: 'user', text: t( 'companion.chat.goalUser' ) } );
		setPhase( 'await_goal' );
		assistantSay( t( 'companion.chat.goalAssistant' ), 600 );
	}, [ assistantSay, push, typing ] );

	const pickGoal = useCallback(
		async ( goal: ManualGoal ) => {
			if ( typing || resolveGoal.isPending ) {
				return;
			}
			push( { role: 'user', text: goal.label } );
			try {
				const result = await resolveGoal.mutateAsync( goal.id );
				selectGoalSignal( result.signal, result.offers );
				setActiveSignal( result.signal );
				setActiveOffers( result.offers );
				setPhase( result.offers.length > 0 ? 'await_offer' : 'ready' );
				assistantSay(
					t( 'companion.chat.goalMappedAssistant', {
						need: result.signal.need,
						count: result.offers.length,
					} ),
					700,
					result.signal
				);
			} catch ( err ) {
				assistantSay( errorMessage( err ), 600 );
			}
		},
		[ assistantSay, push, resolveGoal, selectGoalSignal, typing ]
	);

	const finishReady = useCallback( () => {
		if ( phase !== 'ready' || typing ) {
			return;
		}
		push( { role: 'user', text: t( 'companion.chat.continueUser' ) } );
		setPhase( 'done' );
		assistantSay( t( 'companion.chat.continueAssistant' ), 600 );
	}, [ assistantSay, phase, push, typing ] );

	const processUserMessage = useCallback(
		async ( text: string ) => {
			const trimmed = text.trim();
			if ( ! trimmed || typing ) {
				return;
			}

			if ( phase === 'await_signal' ) {
				const signal = matchSignal( trimmed, ranked );
				if ( signal ) {
					pickSignal( signal );
					return;
				}
				const goal = matchGoal( trimmed, goals );
				if ( goal ) {
					await pickGoal( goal );
					return;
				}
				if ( /goal|campaign/.test( trimmed.toLowerCase() ) ) {
					startFromGoal();
					return;
				}
			}

			if ( phase === 'await_offer' ) {
				const offer = activeOffers.find( ( item ) =>
					item.title.toLowerCase().includes( trimmed.toLowerCase() )
				);
				if ( offer ) {
					await pickOffer( offer );
					return;
				}
			}

			if ( phase === 'await_goal' ) {
				const goal = matchGoal( trimmed, goals );
				if ( goal ) {
					await pickGoal( goal );
					return;
				}
			}

			push( { role: 'user', text: trimmed } );
			assistantSay( t( 'companion.chat.quickOptions' ), 600 );
		},
		[
			activeOffers,
			assistantSay,
			goals,
			phase,
			pickGoal,
			pickOffer,
			pickSignal,
			push,
			ranked,
			startFromGoal,
			typing,
		]
	);

	const processUserMessageRef = useRef( processUserMessage );
	processUserMessageRef.current = processUserMessage;

	useEffect( () => {
		const prompt = initialPrompt?.trim();
		if ( ! prompt ) {
			return;
		}
		const timerId = window.setTimeout( () => {
			void processUserMessageRef.current( prompt );
		}, 950 );
		return () => window.clearTimeout( timerId );
	}, [ bootKey, initialPrompt ] );

	const handleFreeText = useCallback( async () => {
		const text = draft.trim();
		if ( ! text || typing ) {
			return;
		}
		setDraft( '' );
		await processUserMessage( text );
	}, [ draft, processUserMessage, typing ] );

	const subdued = ( text: string ) => (
		<p className="chat-text chat-text--subdued">{ text }</p>
	);

	const phaseChoices = ( () => {
		if ( typing ) {
			return null;
		}

		if ( phase === 'await_signal' ) {
			if ( ranked.length === 0 && goals.length === 0 ) {
				return subdued( t( 'companion.chat.catalogEmpty' ) );
			}
			return (
				<>
					{ ranked.slice( 0, 5 ).map( ( signal ) => (
						<ChoiceChip
							key={ signal.id }
							label={ chipLabel( signal.title ) }
							onClick={ () => pickSignal( signal ) }
						/>
					) ) }
					{ goals.length > 0 && (
						<ChoiceChip
							label={ t( 'companion.chat.goalUser' ) }
							onClick={ startFromGoal }
						/>
					) }
				</>
			);
		}

		if ( phase === 'await_action' && activeSignal ) {
			return (
				<>
					<ChoiceChip
						label={ t( 'companion.signal.review' ) }
						onClick={ () => {
							if (
								activeSignal.type === 'campaign_status' &&
								onOpenCampaign
							) {
								onOpenCampaign( activeSignal );
								return;
							}
							selectSignal( activeSignal );
						} }
					/>
					{ ( activeSignal.offer_ids?.length ?? 0 ) > 0 && (
						<ChoiceChip
							label={
								activeSignal.type === 'campaign_status'
									? t( 'companion.signal.redesignOffers' )
									: t( 'companion.signal.approveOffers' )
							}
							onClick={ approveActive }
						/>
					) }
					<ChoiceChip
						label={ t( 'companion.chat.choiceAnother' ) }
						onClick={ resetScenario }
					/>
				</>
			);
		}

		if ( phase === 'await_offer' ) {
			if ( activeOffers.length === 0 ) {
				return subdued( t( 'companion.chat.offersEmpty' ) );
			}
			return activeOffers.map( ( offer ) => (
				<ChoiceChip
					key={ offer.id }
					label={ chipLabel( offer.title ) }
					onClick={ () => void pickOffer( offer ) }
				/>
			) );
		}

		if ( phase === 'await_goal' ) {
			if ( goals.length === 0 ) {
				return subdued( t( 'companion.chat.goalsEmpty' ) );
			}
			return goals.map( ( goal ) => (
				<ChoiceChip
					key={ goal.id }
					label={ chipLabel( goal.label ) }
					onClick={ () => void pickGoal( goal ) }
				/>
			) );
		}

		if ( phase === 'ready' ) {
			return (
				<ChoiceChip
					label={ t( 'companion.chat.choiceContinue' ) }
					onClick={ finishReady }
				/>
			);
		}

		if ( phase === 'done' ) {
			return (
				<ChoiceChip
					label={ t( 'companion.chat.choiceRestart' ) }
					onClick={ resetScenario }
				/>
			);
		}

		return null;
	} )();

	return (
		<div className="companion-chat-panel">
			<div className="companion-chat-head">
				<p className="chat-text chat-text--subdued">
					{ t( 'companion.chat.scenarioLabel' ) }
				</p>
				<Button
					icon={ update }
					variant="plain"
					onClick={ resetScenario }
				>
					{ t( 'companion.chat.restart' ) }
				</Button>
			</div>

			<div className="companion-chat-scroll" ref={ scrollRef }>
				<div className="companion-chat-thread" aria-live="polite">
					{ messages.map( ( message ) => (
						<Bubble key={ message.id } message={ message } />
					) ) }
					{ typing && (
						<div className="chat-inline">
							<Spinner />
							<span className="chat-text chat-text--subdued">
								{ t( 'companion.chat.typing' ) }
							</span>
						</div>
					) }
					{ phaseChoices && (
						<div className="chat-choice-row">{ phaseChoices }</div>
					) }
				</div>
			</div>

			<div className="companion-chat-foot">
				<form
					className="companion-chat-form"
					onSubmit={ ( event ) => {
						event.preventDefault();
						void handleFreeText();
					} }
				>
					<div className="companion-chat-field">
						<TextField
							label={ t( 'companion.chat.fieldLabel' ) }
							labelHidden
							value={ draft }
							placeholder={ t( 'companion.chat.placeholder' ) }
							disabled={ typing || phase === 'done' }
							onChange={ setDraft }
						/>
					</div>
					<Button
						variant="primary"
						submit
						disabled={
							typing || phase === 'done' || ! draft.trim()
						}
					>
						{ t( 'companion.chat.send' ) }
					</Button>
				</form>
			</div>
		</div>
	);
}
