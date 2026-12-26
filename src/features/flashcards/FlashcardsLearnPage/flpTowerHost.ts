import type { FlpWorld } from "../../../../server/contracts/studyMode";
import type { PlateTones } from "../../../theme/towerPlate";

export type { PlateTones };

/**
 * flpTowerHost — the contract between the flp and the Deck Tower when the flp runs
 * INSIDE the tower page, laid over the tower scene (docs/DECK_TOWER.md § "Studying the
 * tower") — the only place the flp runs (its own `/flashcards/learn` route was deleted
 * 2026-11-04).
 *
 * Layer: feature types (src/features/flashcards). FlashcardsLearnPage takes it as its
 * REQUIRED `tower` prop:
 *   - the session is the HOST's: its bar is `world`, always in Study Mix over the whole
 *     library (the tower is the whole Learning deck);
 *   - leaving calls `onExit` (the host climbs its camera back out) instead of navigating;
 *   - the page is transparent and its header is the over-the-sky study header
 *     (TowerStudyHeader), and its card stack behaves as the tower's top card
 *     (FlashCardSection);
 *   - its page buttons (Compare, More Info) are drawn as the tower's floor-plate
 *     push button, in white (`plateTones`; towerPlate.ts);
 *   - every swipe and undo is reported, so the host can take cards off its tower and put
 *     them back. The tower's count is the host's OWN figure: the flp never sizes it (no
 *     report carries the loop's length), and a lent card never moves it
 *     (docs/DECK_TOWER.md § "Running out of ready cards").
 *
 * Depended on by: FlashcardsLearnPage.tsx (reads it), FlashCardSection.tsx (via the page);
 * src/features/deckTower/useTowerStudy.ts (builds it).
 */
export interface FlpTowerHost {
    /** The bar this session studies (the tower's world). Always Mix. */
    world: FlpWorld;
    /**
     * Not being studied: the session is mounted, dealt and hidden under the tower, waiting
     * for the next tap on its tower (docs/DECK_TOWER.md § "Studying the tower" → "Parked sessions"). While parked
     * it draws no header, sets no tab title, raises no notice and narrates nothing; on
     * PARKING (a visit ending) it clears its undo, re-arms the sort offer and starts the
     * game-break counter over. Its working loop is kept.
     */
    parked: boolean;
    /**
     * The world's focus switch is on (docs/FOCUS_MODE.md): its deals never lend, so running
     * out of ready cards ends on "Done for the day!", not the lend card. Read by the card
     * shown behind the loop's last card (FlashcardsLearnPage → `readyOutBacking`). Absent on a
     * parked host, which shows no cards.
     */
    focused?: boolean;
    /**
     * The focused world can deal another set once this one is spent (docs/FOCUS_MODE.md
     * § 3a): how many cards, and the deal itself, which stands them on the tower and resolves
     * to how many are ready (0: none, or it failed and said so). The flp then re-deals its
     * own loop. Absent when there is nothing to offer, and on a parked host.
     */
    anotherSet?: { size: number; deal: () => Promise<number> };
    /**
     * The world's OFF-COOLDOWN cards per utcm band (useFlpReadyCounts' `counts`, the figure
     * the Learning tower stands at). Read at the start of a dive by the hint pawn's deck-review
     * line (hintPawn/useDeckReviewHint.ts, docs/HINT_PAWN.md § "Deck review"). Absent on a
     * parked host, and before the counts have loaded.
     */
    readyBandCounts?: Readonly<Record<string, number>>;
    /**
     * Epoch ms the world's next cooling card comes off cooldown (useFlpReadyCounts
     * `nextReleaseAt`), or null when none does within 24 h. Printed under the "End of the
     * deck!" card's "Call it a day!" plate (ReadyOutCardLayer). Absent on a parked host.
     */
    nextReadyAt?: number | null;
    /**
     * Leave the session for Add Cards (acp) — the "End of the deck!" card's "2. Add more
     * cards" plate. Absent on a parked host.
     */
    onAddCards?: () => void;
    /** The learner left the session (the corner exit plate). */
    onExit: () => void;
    /**
     * A card was swiped: true = correct (right). Fired at the swipe, before the server
     * answers. `lent`: the card is a lent (provisional) one, which the tower never counted.
     */
    onMarked: (isCorrect: boolean, lent: boolean) => void;
    /** A mark was undone; `wasCorrect` says which way it had been swiped, `lent` as above. */
    onUndone: (wasCorrect: boolean, lent: boolean) => void;
    /**
     * A game break took a card off the tower: a correct mark the server recorded on a card
     * the learner owns. The host holds these until the game ends (`onGameBreakChange`).
     */
    onGameCardCleared: () => void;
    /**
     * A break's game came up (true), or ended and started falling away (false).
     */
    onGameBreakChange: (up: boolean) => void;
    /**
     * The session's deal changed: whether it is still loading, and whether there is a card
     * on top. The host waits on `loading` before its dive, and re-deals a parked session
     * whose deal came back empty (`hasCard: false`) when its tower counts cards. Running dry
     * while studied is the flp's own business (its out-of-ready-cards card), not the host's.
     */
    onLoopChange: (loop: { loading: boolean; hasCard: boolean }) => void;
    /**
     * The tower's count card lies over the cards (the dive onto it, and the climb after it
     * is put back): hidden at ONCE, with no fade — they are simply under it. The count card
     * itself is the host's (DeckTowerPage → TowerCoverCard), drawn over this page.
     */
    cardsCovered: boolean;
    /**
     * The card's box — the host measures it to land its camera on the tower's top card.
     * A callback ref (never a RefObject): FlashcardsLearnPage → setCardFrame chains it with
     * its own frame ref for the hint pawn, so it must be invocable.
     */
    cardFrameRef: (el: HTMLDivElement | null) => void;
    /**
     * Hide or show the tower's own deck, which stands right behind the cards: hidden while the
     * cards are pulled down for the study group's chat, so they uncover sky
     * (useCardsPullDown.ts, docs/STUDY_GROUPS.md § 5a). Stable.
     */
    setDeckHidden: (hidden: boolean) => void;
    /** The floor plate's tones, for the page's plate-style buttons (towerPlate.ts). */
    plateTones: PlateTones;
}
