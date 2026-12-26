import React from "react";
import { Box, Card, CardContent, Typography, useTheme } from "@mui/material";
import { senseLabelForIndex, resolveSelectedSenseIndex } from "../../../utils/definitionUtils";
import { DraggableCardContainer, SwipeHintLabel, FlipHintLabel, LastCardLabel, cardSlotPadding, type CardSlotPadding } from "./styled";
import {
    CARD_FLY_OUT_TRANSITION,
    CARD_FLY_OUT_MS,
    LAST_CARD_RETURN_MS,
    FLY_OUT_X,
    FLY_OUT_ROTATION,
    TOWER_CARD_FLIP_MS,
    cardFlipTransition,
    FC_FONT,
    FLP_CARD_ASPECT,
} from "../constants";
import { cardStockVars } from "../card/cardStock";
import { DRAG_WASH_CLASS, dismissThresholdPx, dragCardOpacity, dragCardTransform, dragWash } from "./cardDragPose";
import { SIZE, WEIGHT } from "../../../theme/scale";
import { CARD_SURFACE } from "../../../theme/surfaces";

/**
 * The flp card's width, in the slot's container units (DraggableCardContainer is the
 * `size` container): the frame fills the slot's width when width-bound, and height ×
 * aspect when height-bound — `min` picks whichever. The card's corner, the stock's rim and
 * panel all scale off it (cardStockVars), because the tower's camera lays its top card over
 * this one at whatever size the slot gives it. A custom property's `cq` units resolve where
 * it is USED, which is still that container (nothing in between declares one).
 */
const flpCardWidthCss = `min(100cqw, 100cqh * ${FLP_CARD_ASPECT.width} / ${FLP_CARD_ASPECT.height})`;
const FLP_CARD_STOCK_VARS = cardStockVars(flpCardWidthCss);
import type { VocabEntry, SideOneLanguage } from "../types";
import { isAdvancedLayout } from "../../../cardIcons/cardIconLayout";
import { SpeakerButton } from "../../../components/SpeakerButton";

// The SpeakerButton passthrough predates this file; kept so callers can keep importing
// it from here.
export { SpeakerButton };

// The card FACE primitives moved to ../card/CardFace.tsx — every non-drill surface in
// the app renders them, so they no longer live inside this page folder. Re-exported
// here so existing `from "./FlashCardSection"` imports keep working.
// See docs/ARCHITECTURE_REVIEW.md finding 9.
export { ChineseBlock, EnglishBlock, CardFaceSide } from "../card/CardFace";
import { CardFaceSide, ChineseBlock, EnglishBlock } from "../card/CardFace";
import { LentCardBadge } from "../../../components/LentCardBadge";
import { isProvisional } from "../../../utils/provisionalCards";
import BreakCardLayer from "./gameBreak/BreakCardLayer";
import ReadyOutCardLayer, { type AnotherSetOffer, type LendCardActions, type ReadyOutKind } from "./ReadyOutCardLayer";
import CardsSeenMilestoneBurst from "./CardsSeenMilestoneBurst";
import type { StackMilestone } from "./useCardsSeenMilestone";
import { cardThrowSteps } from "./cardThrow";
import type { CardSlot, FlyOut } from "./useWorkingLoop";
import { resolveCardLook } from "../../../cardIcons/cardLook";

interface FlashCardSectionProps {
    currentEntry: VocabEntry | null;
    nextEntry: VocabEntry | null;
    /** The card two behind the front, in the deep slot (useWorkingLoop → CardSlot). */
    deepEntry: VocabEntry | null;
    activeFrontSlot: CardSlot;
    flyOut: FlyOut | null;
    /** Don't draw the front: the loop's only card was just passed and may not come back
     *  (useWorkingLoop → `frontVacated`). The card behind it shows through. */
    frontVacated?: boolean;
    cardRef: React.RefObject<HTMLDivElement | null>;
    /** The release point or home; a live drag is painted on the DOM by useCardDrag → `paintDrag`. */
    dragPosition: { x: number; y: number };
    isFlipped: boolean;
    isAnimating: boolean;
    // Overrides the default empty-state text when present (e.g. a reading session whose
    // cards are all resting).
    emptyMessage?: string;
    showPinyinColor: boolean;
    // The READING flp (`?world=reading`, any mode, docs/READING_WRITING_CENTERS.md § Phase 4): the
    // question face shows the characters ALONE — no pinyin, no speaker — and the answer
    // face shows pinyin. This flag is the ONLY thing that decides pinyin on the flp: there
    // is no learner toggle (the header chip was removed 2026-10-18), so the normal flp
    // shows pinyin on every face.
    readingMode?: boolean;
    // When true, the card's progress category renders as a colored chip on Side 2.
    // Side 1 language for the front-slot card. Side 2 always shows both.
    sideOneLanguage: SideOneLanguage;
    // Side 1 language for the back-slot (peeking) card — different random value
    // so promoting it on dismiss doesn't flash the wrong language.
    nextSideOneLanguage: SideOneLanguage;
    deepSideOneLanguage: SideOneLanguage;
    // Swipe-tutorial state from useCardDrag: shake the front card on each new
    // nonce, and fade the ← Incorrect / Correct → labels in/out with showSwipeHint.
    showSwipeHint: boolean;
    // "Tap to flip" hint shown when user attempts to drag a card that hasn't
    // been flipped yet. Mirrors the swipe-direction tutorial.
    showTapToFlipHint: boolean;
    shakeNonce: number;
    // Optional speaker callback. When provided, a speaker icon button is
    // rendered on card sides that contain Chinese text. Undefined when narration
    // is disabled in settings — icon is hidden entirely.
    onSpeak?: (entry: VocabEntry, senseIndexOverride?: number) => void;
    // The text currently being narrated by useTTS, or null when idle. Forwarded
    // to the speaker button so only the active card's icon shows the loading
    // spinner during playback.
    speakingKey?: string | null;
    // The live icon-layout edit canvas, built by the page when edit mode is on. It is
    // applied only to the ACTIVE FRONT card's back face. See docs/CARD_ICON_LAYOUT.md.
    editCanvas?: React.ReactNode;
    // Persist a card's definition-cluster sense pick per account (migration 99). Threaded to
    // each CardFace; the page supplies the PATCH-backed handler. See docs/DEFINITION_CLUSTERS.md.
    onPersistSense?: (entry: VocabEntry, sense: string | null) => void;
    // Extra top padding (px) the slot reserves for the advanced-edit toolbar — 0 unless the
    // toolbar would actually intrude past the slot's normal top pad. Measured by the page
    // (useToolbarInset); the container just gets shorter and centering re-places the card.
    toolbarInset?: number;
    // The slot's vertical padding — where the card sits, and (when height-bound) how big it
    // is. Computed by the page from the measured slot + More Info pill (useCardSlotPadding)
    // rather than fixed here, because the bottom pad has to reserve the pill's band. Optional
    // so the surfaces that render a card slot without a pill keep the default reservation.
    pad?: CardSlotPadding;
    // Lets the page measure the slot (useCardSlotPadding / useToolbarInset both need its
    // height).
    slotRef?: React.Ref<HTMLDivElement>;
    // ── Writing flp (`?world=writing`, docs/WRITING_PRACTICE_REWORK.md § 3) ──────────
    // Same card, same stack, same flip and fly-out — only the CONTENT differs. When set,
    // both faces of every card are drawn by this callback (no word blocks or
    // icons). `role` tells the host which card it is drawing: the active
    // FRONT card, the PEEKing card behind it, or the card FLYING out.
    //
    // A writing card is never dragged: the host flips it itself on a submit tap (or swipe
    // attempt) and dismisses it by calling the loop. Its taps arrive through the page's
    // gesture surface (useCardGestureSurface), like every card's — on the front face a
    // tap submits (or wiggles the card via the host's `shakeNonce` while a cell is
    // empty); on the back it is the "tap anywhere to continue".
    writingFace?: WritingFaceRenderer;
    /**
     * A line drawn just under the card, on the sky (the writing flp's tap prompt). Inside the
     * card frame, so it follows the card's size and goes with it when the tower covers the
     * stack or a pull takes the frame away. The page reserves its height (`BELOW_CARD_BAND_PX`).
     */
    belowCard?: React.ReactNode;
    /**
     * The flp game break's hold on the stack (docs/FLP_GAME_BREAKS.md § 1–2):
     *   due      — the front card is the last before a break. The page passes
     *              `nextEntry: null`: the back position belongs to `breakCard`, and the
     *              card that flies out keeps its OWN content (see `outgoingEntry`).
     *   title    — `breakCard` is on top. The next real card is already the front slot,
     *              under it, so Skip reveals it with no swap.
     *   skipping — `breakCard` is flying off that card.
     *   shrinking / results — `breakCard` is back, as the run's results, over the next card.
     *   active   — the game is on screen. Every slot but a still-flying one is hidden.
     */
    gameBreak?: "due" | "title" | "skipping" | "growing" | "shrinking" | "results" | "active" | null;
    /** The break's card face (`GameBreakCard`). Memoize it: this component is memoized. */
    breakCard?: React.ReactNode;
    /** `breakCard`'s fly-out finished. */
    onBreakCardGone?: () => void;
    /** The results card was swiped or tapped off: start its fly-out. */
    onBreakCardSwiped?: () => void;
    /** Hide every card at once, no fade: the Deck Tower's count card lies over them (FlpTowerHost `cardsCovered`). */
    cardsCovered?: boolean;
    /** The card's own box (the aspect-ratio wrapper) — the Deck Tower aims its camera at it. */
    cardFrameRef?: React.Ref<HTMLDivElement>;
    /**
     * The out-of-ready-cards card on top of the stack, or null (ReadyOutCardLayer;
     * docs/DECK_TOWER.md § "Running out of ready cards"). Drawn over the word slots when
     * the loop has cards, and in place of the empty-state card when it has none.
     */
    readyOutCard?: ReadyOutKind | null;
    /** What a `pending` top card shows (ReadyOutCardLayer `look`). */
    readyOutLook?: Exclude<ReadyOutKind, "pending">;
    /**
     * The out-of-ready-cards card drawn BEHIND the loop's last card, or null
     * (ReadyOutCardLayer `backing`; decided by FlashcardsLearnPage → `readyOutBacking`).
     * Under every slot, so it shows wherever no card covers it: behind the dragged front,
     * through the last card's return, and in the empty frame until the top card lands.
     */
    readyOutBacking?: Exclude<ReadyOutKind, "pending"> | null;
    /** Another focus set to offer on the `done` card, top or backing (ReadyOutCardLayer `another`). Memoised by the page. */
    readyOutAnother?: AnotherSetOffer | null;
    /** The `lend` card's ways out, top or backing (ReadyOutCardLayer `lend`). Memoised by the page. */
    readyOutLend?: LendCardActions | null;
    /** The top card finished flying off. Must be stable (the memo). */
    onReadyOutCardGone?: () => void;
    /**
     * The every-25 cards-seen celebration to play over the stack, or null
     * (CardsSeenMilestoneBurst; useCardsSeenMilestone, docs/DECK_TOWER.md § "Cards seen
     * today"). A new `key` re-plays it. State, so its identity is stable for the memo.
     */
    milestoneBurst?: StackMilestone | null;
}

export type WritingFaceRenderer = (entry: VocabEntry, side: "front" | "back", role: "front" | "peek" | "flying") => React.ReactNode;


/** Gap between the card's bottom edge (past its wall) and the `belowCard` line, px. */
const BELOW_CARD_GAP_PX = 12;
/** What the page reserves under the card for a `belowCard` line: the gap and one line, px. */
export const BELOW_CARD_BAND_PX = BELOW_CARD_GAP_PX + 18;

// Fallback slot padding for callers that don't measure (no More Info pill on the surface).
// Uses the unmeasured-slot branch: resting top pad + the default affordance reservation.
const DEFAULT_CARD_SLOT_PADDING = cardSlotPadding(0);


/**
 * The card stack IS the Deck Tower's top card (docs/DECK_TOWER.md § "Studying the
 * tower"): the flp is laid over the tower, the card covering the tower's top face.
 *   - The next card waits flush under the current one (no peek scale / dim): it is the
 *     tower's next card down, already in place.
 *   - An INCORRECT swipe does not throw the card away — it goes back into the deck
 *     (`towerTuck`, below). A correct swipe slides off right (`towerFlyRight`).
 *   - No card casts a drop shadow: they lie flush on the deck.
 *   - Both faces are the tower's card stock — cream rim around a beige panel, no hairline
 *     (CardFaceSide), the same stock as the tower's IsoCards.
 * (Until 2026-11-04 the stack also had a plain, shadowed style for the standalone
 * /flashcards/learn route, deleted that day.)
 *
 * The Deck Tower's "back into the deck" for an incorrect swipe: from
 * where the finger let go (`--tuck-from`), the card flies FULLY off the left of the
 * screen (accelerating, like a throw), drops UNDER the new top card while it is out of
 * sight (z-index is animatable, and steps — so the swap is never seen), then slides back
 * in from off-screen, flat but a touch smaller (TOWER_TUCK_DEPTH_SCALE — it travels a
 * plane BELOW the top card, so it reads as further from the eye), decelerating into place
 * under the top card, which hides it. The scale steps while the card is off-screen, so
 * the change is never seen. When the fly-out ends the slot becomes the back card and
 * snaps to full size — still hidden under the top card. One CARD_FLY_OUT_MS long, like
 * every fly-out, so the loop's timing holds.
 *
 * -160% of the card's own width clears the screen edge from the centred tower card,
 * including the corner the -9deg tilt swings outward. Per-keyframe timing functions
 * (each applies to the segment that STARTS at its keyframe): ease-in out, ease-out back.
 */
const TOWER_TUCK_OFFSCREEN = "translate(-160%, 2%) rotate(-9deg)";
// How small the returning card is — one deck-depth back from the top card's plane.
const TOWER_TUCK_DEPTH_SCALE = 0.9;
/**
 * The Deck Tower's correct swipe (direction right): from where the finger let go
 * (`--fly-from`) to off-screen right, on CARD_FLY_OUT_TRANSITION's ease. A keyframe, not a transition, for the reason WRITING_THROW_KEYFRAMES
 * gives: the dismiss re-keys the flying slot (`slot-X-front-N` → `slot-X`), so the wrapper remounts
 * already at its target and a transition has no "from" — the card vanished at release
 * instead of sliding off.
 */
const TOWER_FLY_RIGHT_KEYFRAMES = {
    "0%": { transform: "var(--fly-from)" },
    "100%": { transform: `translate(${FLY_OUT_X}px, 0px) rotate(${FLY_OUT_ROTATION}deg)` },
};

const TOWER_TUCK_KEYFRAMES = {
    "0%": { transform: "var(--tuck-from)", zIndex: 3, animationTimingFunction: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
    "38%": { transform: `${TOWER_TUCK_OFFSCREEN} scale(1)`, zIndex: 3 },
    "40%": { transform: `${TOWER_TUCK_OFFSCREEN} scale(${TOWER_TUCK_DEPTH_SCALE})`, zIndex: 0, animationTimingFunction: "cubic-bezier(0.15, 0.7, 0.3, 1)" },
    "100%": { transform: `translate(0%, 0%) rotate(0deg) scale(${TOWER_TUCK_DEPTH_SCALE})`, zIndex: 0 },
};

/**
 * Writing flp's CORRECT throw (off to the right; an incorrect writing card tucks back into
 * the deck with every tower card — TOWER_TUCK_KEYFRAMES). The card is sent off by the
 * SYSTEM (a tap or a swipe attempt on its graded back), never dragged, so there is no release point to fly from. Instead it
 * plays a keyframe "grab and throw" (cardThrow.ts → `cardThrowSteps`, the motion itself).
 *
 * A keyframe animation (not a transition) on purpose: on dismiss the flying slot's key
 * changes (`slot-X-front-N` → `slot-X`), so the wrapper remounts — a transition would have no
 * "from" state and the card would jump straight off-screen. An animation plays on mount.
 * Total length is CARD_FLY_OUT_MS so the loop's fly-out timeout still lines up.
 * Docs: docs/WRITING_PRACTICE_REWORK.md § 3.
 */
const WRITING_THROW_KEYFRAMES =
    Object.fromEntries(cardThrowSteps(1).map(({ offset, transform, easing }) => [
        `${offset * 100}%`,
        { transform, ...(easing && { animationTimingFunction: easing }) },
    ]));

/** Renders the card face (Side 1 + Side 2 + drag overlay) for a given entry.
 *  Side 1 shows only one language (determined by sideOneLanguage).
 *  Side 2 always shows both Chinese and English stacked. */
const CardFace: React.FC<{
    entry: VocabEntry;
    isFlipped: boolean;
    isAnimating: boolean;
    showPinyinColor: boolean;
    /** See FlashCardSectionProps.readingMode. */
    readingMode?: boolean;
    sideOneLanguage: SideOneLanguage;
    dragPosition: { x: number; y: number };
    dismissThreshold: number;
    isFront: boolean;
    // True for both the active front card and the card currently flying off screen —
    // both should show the full shadow and the green/red drag overlay.
    isProminent: boolean;
    onSpeak?: (entry: VocabEntry, senseIndexOverride?: number) => void;
    speakingKey?: string | null;
    // The live icon-layout edit canvas for THIS card's back face. Only the active
    // front card supplies one (and only while edit mode is on); it replaces the back
    // face's static icon layer. See docs/CARD_ICON_LAYOUT.md.
    editCanvas?: React.ReactNode;
    // Persist the learner's sense pick for THIS card (migration 99). Given the chosen
    // cluster's `sense` label (or null for the default/starred sense). Absent when there's no
    // user context to save into (the face then keeps the pick local-only).
    onPersistSense?: (entry: VocabEntry, sense: string | null) => void;
    // Blank this card's content (both faces) while keeping its surface. Set on the peeking
    // BACK card while the front card is mid-flip — see `flipInProgress` in FlashCardSection.
    contentHidden?: boolean;
    // The writing flp's face content for this card (FlashCardSectionProps.writingFace),
    // already bound to the card's role. Absent on every other bar.
    writingFace?: (side: "front" | "back") => React.ReactNode;
}> = ({ entry: rawEntry, isFlipped, isAnimating, showPinyinColor, readingMode = false, sideOneLanguage, dragPosition, dismissThreshold, isProminent, onSpeak, speakingKey, editCanvas, onPersistSense, contentHidden, writingFace }) => {
    // A card in USE mode paints its linked design's live look (migration 210); every read of
    // iconLayout / textLayout / textColors / cardColor below sees the resolved values.
    // docs/CARD_ICON_LAYOUT.md § "Use mode".
    const entry = React.useMemo(() => resolveCardLook(rawEntry), [rawEntry]);
    // A lent (provisional) card carries the hourglass in its panel's top-right corner, on
    // BOTH faces (docs/PROVISIONAL_CARDS.md § 5). Unlike Match Speed there is no answer on
    // the table for the mark to point at — the flp shows one card, and the mark says only
    // "this word is borrowed" — so neither face is held back. The offset clears the cream
    // rim (`--card-stock-inset`) so the disc sits on the printed panel. A fresh element per
    // face: one React node cannot mount twice.
    const lent = isProvisional(rawEntry);
    const lentBadge = () =>
        lent ? (
            <LentCardBadge
                className="flp-card__lent-badge"
                size={16}
                top="calc(var(--card-stock-inset, 0px) + 8px)"
                right="calc(var(--card-stock-inset, 0px) + 8px)"
            />
        ) : null;
    // Every card is one of the Deck Tower's cards: no drop shadow (it lies flush on the
    // deck, as the tower's own top card does), and the tower's slow flip.
    const cardShadow = "none";
    // LINEAR flip (not the fly-out's ease) so 90° lands exactly at the time-midpoint,
    // matching the away-face visibility hide in CardFaceSide, which is timed off the same
    // number.
    const flipMs = TOWER_CARD_FLIP_MS;
    const cardTransition = isAnimating ? 'none' : cardFlipTransition(flipMs);

    // Which definitionClusters sense EnglishBlock currently displays (index into its
    // frequency-sorted list). Lives here — not inside EnglishBlock — so Side 1 (English
    // mode) and Side 2 stay in sync on the same pick. On a card change it re-seeds from the
    // entry's PERSISTED choice (`selectedSense` label → sorted index, migration 99), falling
    // back to the top/starred sense when there's no saved pick.
    //
    // It ALSO re-seeds when `selectedSense` changes on the SAME card, which is what keeps the
    // card in step with a pick made in the eip's own header picker: that pick persists through
    // `persistSelectedSense`, whose optimistic session override lands on this entry within the
    // same flp session (no refetch). Without the `selectedSense` dep this local index would
    // out-rank the fresher label and the face would keep showing the previous sense until the
    // card was cycled. A pick made HERE re-runs it too and resolves to the same index, so the
    // round trip is a no-op rather than a flicker. See docs/DEFINITION_CLUSTERS.md.
    const [selectedSenseIndex, setSelectedSenseIndex] = React.useState(() => resolveSelectedSenseIndex(entry));
    React.useEffect(() => { setSelectedSenseIndex(resolveSelectedSenseIndex(entry)); }, [entry.id, entry.selectedSense]); // eslint-disable-line react-hooks/exhaustive-deps

    // A pick updates the in-sync display index immediately (both faces) AND persists the
    // chosen cluster's `sense` LABEL. Index 0 is the default/starred sense, stored as null so
    // an unchosen/default card keeps a clean NULL row (matching the migration's semantics).
    /**
     * Narrate with the LIVE sense pick, not the persisted one.
     *
     * The card face renders `resolveDisplayPronunciation(entry, selectedSenseIndex)`,
     * and a polyphone's reading changes with the sense (和 is hé on "and" and huó on
     * "to blend"). `selectedSenseIndex` moves the instant the picker is tapped, while
     * `entry.selectedSense` only catches up after the persist round-trips — so without
     * this, tapping a new sense leaves the audio one reading behind the pinyin printed
     * directly above it.
     */
    const speakWithSense = React.useCallback(
        (target: VocabEntry) => onSpeak?.(target, selectedSenseIndex),
        [onSpeak, selectedSenseIndex]
    );

    const handleSelectSense = React.useCallback((index: number) => {
        setSelectedSenseIndex(index);
        if (!onPersistSense) return;
        onPersistSense(entry, senseLabelForIndex(entry, index));
    }, [entry, onPersistSense]);

    // Whether this entry is saved (in this account) with an ADVANCED layout — a multi-icon /
    // moved-icon arrangement OR a custom text placement. Gates the advanced-only per-card
    // background fill. The BACK/answer side always renders the advanced layout, so it gets this
    // verdict directly. The FRONT/question side only renders it when Side 1 is English; the
    // Chinese question side is deliberately kept a plain basic card, so it is additionally
    // gated by `sideOneLanguage === 'en'` (this is the flp's "stop the Chinese front" gate,
    // matching the icon layer, which is likewise gated to English-bearing faces via showIcon).
    const isUsingAdvancedLayout = isAdvancedLayout(entry.iconLayout, entry.textLayout);

    // Writing flp: the same card object (wrapper, flip, faces, drag wash), with the
    // writing layout as each face's full-card content. No icons — the writing face has
    // no room for them and its front is a prompt, not a word.
    if (writingFace) {
        return (
            <>
            <Card
                className="mobile-demo-flashcard mobile-demo-flashcard--writing"
                sx={{
                    backgroundColor: 'transparent',
                    background: 'none',
                    borderRadius: CARD_SURFACE.borderRadius,
                    boxShadow: cardShadow,
                    cursor: "pointer",
                    position: "absolute",
                    inset: 0,
                    transformStyle: "preserve-3d",
                    transform: `rotateY(${isFlipped ? 180 : 0}deg)`,
                    transition: cardTransition,
                    overflow: 'visible',
                }}
            >
                <CardFaceSide rotated={false} contentGap={1} showIcon={false} inert={isFlipped} contentHidden={contentHidden} flipMs={flipMs} fill={writingFace("front")} cornerBadge={lentBadge()} />
                <CardFaceSide rotated contentGap={1} showIcon={false} inert={!isFlipped} contentHidden={contentHidden} flipMs={flipMs} fill={writingFace("back")} cornerBadge={lentBadge()} />
            </Card>
            </>
        );
    }

    return (
        <>
        <Card
            className="mobile-demo-flashcard"
            sx={{
                backgroundColor: 'transparent',
                background: 'none',
                // The card object — hairline, radius and RESTING elevation from
                // `CARD_SURFACE` (theme/surfaces.ts), shared with the cdp hero card. The
                // resting shadow is `cardShadow` — "none", since the tower's cards lie flush
                // on the deck. The hairline itself is drawn by each
                // FACE (CardFaceSide), not here: this wrapper is transparent and carries the
                // 3D flip, so a border on it would stay put while the faces rotate.
                borderRadius: CARD_SURFACE.borderRadius,
                boxShadow: cardShadow,
                cursor: "pointer",
                position: "absolute",
                inset: 0,
                transformStyle: "preserve-3d",
                transform: `rotateY(${isFlipped ? 180 : 0}deg)`,
                transition: cardTransition,
                overflow: 'visible',
            }}
        >
            {/* Side 1 — shows only one language, chosen randomly per card. The icon
                renders here only when Side 1 is English; on the back it always renders. */}
            <CardFaceSide
                rotated={false}
                contentGap={1}
                contentClassName="mobile-demo-flashcard-text mobile-demo-flashcard-side-one"
                iconId={entry.iconId}
                showIcon={sideOneLanguage === 'en'}
                iconLayout={entry.iconLayout}
                // Front/question side renders the advanced layout (and its background fill) ONLY
                // when it is the English side; the Chinese question side stays a plain basic card.
                isUsingAdvancedLayout={isUsingAdvancedLayout && sideOneLanguage === 'en'}
                cardColor={entry.cardColor}
                // CSS 3D backface culling does NOT reliably exclude the rotated-away
                // face from hit-testing, so the away face must be made inert or it
                // intercepts taps meant for the visible face (e.g. the writing/audio
                // buttons on the back). Side 1 faces away whenever the card is flipped.
                inert={isFlipped}
                contentHidden={contentHidden}
                flipMs={flipMs}
                cornerBadge={lentBadge()}
            >
                {sideOneLanguage === 'zh'
                    // Reading mode: the pinyin and the speaker would both hand over the
                    // reading the card is asking for, so the question face drops them.
                    ? <ChineseBlock entry={entry} showPinyin={!readingMode} showPinyinColor={showPinyinColor} onSpeak={readingMode ? undefined : speakWithSense} speakingKey={speakingKey} inlineActions selectedSenseIndex={selectedSenseIndex} />
                    : <EnglishBlock
                        entry={entry}
                        selectedSenseIndex={selectedSenseIndex}
                        onSelectSense={handleSelectSense}
                        // Question side: censor the sense picker's pinyin headings (see the prop).
                        censorReadings
                    />}
            </CardFaceSide>

            {/* Side 2 — always shows both Chinese and English, and the icon arrangement. */}
            <CardFaceSide
                rotated
                contentGap={2}
                contentClassName="mobile-demo-flashcard-side-two"
                iconId={entry.iconId}
                showIcon
                iconLayout={entry.iconLayout}
                textLayout={entry.textLayout}
                // Back/answer side always renders the advanced layout, so it gets the entry verdict.
                isUsingAdvancedLayout={isUsingAdvancedLayout}
                cardColor={entry.cardColor}
                // Two blocks supplied separately so each is positioned absolutely by its center
                // (migration 91) — default grid spot or saved custom placement. While editing,
                // the canvas renders these instead. The foreign block's speaker button renders
                // IN-FLOW (inlineActions) so it's part of the block's box, matching the fie
                // canvas (whose selection/clamp include them) 1:1.
                textBlocks={{
                    foreign: (
                        <ChineseBlock
                            entry={entry}
                            // The answer face always shows pinyin — in reading mode the
                            // reading IS the answer, and the normal flp always shows it.
                            showPinyin
                            showPinyinColor={showPinyinColor}
                            onSpeak={onSpeak}
                            speakingKey={speakingKey}
                            inlineActions
                            selectedSenseIndex={selectedSenseIndex}
                        />
                    ),
                    english: <EnglishBlock entry={entry} selectedSenseIndex={selectedSenseIndex} onSelectSense={handleSelectSense} />,
                }}
                editCanvas={editCanvas}
                // Side 2 faces away when the card is showing its front.
                inert={!isFlipped}
                contentHidden={contentHidden}
                flipMs={flipMs}
                // Not while the fie canvas is up: the learner is arranging icons on this
                // face, and a fixed mark over the corner would hide what they place there.
                cornerBadge={editCanvas ? null : lentBadge()}
            />

            {/* Drag overlay — shown on the front card and the card currently flying off */}
            {isProminent && (
                <Box className={DRAG_WASH_CLASS} sx={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0, bottom: 0,
                    ...dragWash(dragPosition, dismissThreshold),
                    borderRadius: CARD_SURFACE.borderRadius,
                    pointerEvents: 'none',
                    zIndex: 3,
                }} />
            )}
        </Card>
        </>
    );
};

/**
 * The LAST card's incorrect swipe (useWorkingLoop → `FlyOut.returnsAlone`; docs/
 * FLP_CARD_GESTURES.md § "The last card"). A one-card loop has nothing to promote, so the
 * plain tuck would slide the card back UNDER a front that is the very same card, already
 * sitting there — the swipe looked like it did nothing. Instead, from where the finger let
 * go (`--tuck-from`), the card flies fully off the left exactly as the tuck does
 * (TOWER_TUCK_OFFSCREEN, same ease-in), waits off-screen a beat, and slides back in ON TOP
 * at full size (no depth scale: it is the front again, not a card under it), decelerating
 * into the resting pose. The front slot is hidden for the whole move, so this flying copy
 * is the only card on screen; when the fly-out ends the front takes over at the identical
 * pose. While it is off-screen (LAST_CARD_TURN_AT) it swaps from the face it was sent off
 * on to the fresh card's Side 1, and gains the "Last card!" label (LastCardLabel).
 * LAST_CARD_RETURN_MS long — the loop's fly-out timer waits that long for this case.
 *
 * The swap is two layers in the flying slot (LAST_CARD_LEAVING_KEYFRAMES /
 * LAST_CARD_ARRIVING_KEYFRAMES), not a state change, so it runs on the SAME animation clock
 * as the motion. It used to be a JS timer set when the fly-out armed; right after a swipe the
 * main thread is busy (the mark request, narration, the counters), the timer fired late, and
 * the card started sliding back in still on its answer face before snapping to Side 1.
 */
const LAST_CARD_RETURN_KEYFRAMES = {
    "0%": { transform: "var(--tuck-from)", animationTimingFunction: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
    "34%": { transform: `${TOWER_TUCK_OFFSCREEN} scale(1)` },
    "46%": { transform: `${TOWER_TUCK_OFFSCREEN} scale(1)`, animationTimingFunction: "cubic-bezier(0.15, 0.7, 0.3, 1)" },
    "100%": { transform: "translate(0%, 0%) rotate(0deg) scale(1)" },
};
/** When, as a share of LAST_CARD_RETURN_MS, the returning card swaps faces: mid-way through its off-screen hold (34%–46%). */
const LAST_CARD_TURN_AT = 0.4;
const LAST_CARD_TURN_PCT = `${LAST_CARD_TURN_AT * 100}%`;
// The two layers of the returning card: the face it was sent off on until the turn, then the
// fresh Side 1. `step-end` holds each segment's start value until the next keyframe, so the
// swap is a single-frame cut at LAST_CARD_TURN_AT, while the card is off-screen.
const LAST_CARD_LEAVING_KEYFRAMES = {
    "0%": { opacity: 1, animationTimingFunction: "step-end" },
    [LAST_CARD_TURN_PCT]: { opacity: 0 },
    "100%": { opacity: 0 },
};
const LAST_CARD_ARRIVING_KEYFRAMES = {
    "0%": { opacity: 0, animationTimingFunction: "step-end" },
    [LAST_CARD_TURN_PCT]: { opacity: 1 },
    "100%": { opacity: 1 },
};

const noop = () => {};

const FlashCardSection: React.FC<FlashCardSectionProps> = ({
    currentEntry,
    nextEntry,
    deepEntry,
    activeFrontSlot,
    flyOut,
    frontVacated = false,
    cardRef,
    dragPosition,
    isFlipped,
    isAnimating,
    emptyMessage,
    showPinyinColor,
    readingMode = false,
    sideOneLanguage,
    nextSideOneLanguage,
    deepSideOneLanguage,
    showSwipeHint,
    showTapToFlipHint,
    shakeNonce,
    onSpeak,
    speakingKey,
    editCanvas,
    onPersistSense,
    toolbarInset,
    pad,
    slotRef,
    writingFace,
    belowCard = null,
    gameBreak = null,
    breakCard = null,
    onBreakCardGone,
    onBreakCardSwiped,
    cardsCovered = false,
    cardFrameRef,
    readyOutCard = null,
    readyOutLook,
    readyOutBacking = null,
    readyOutAnother = null,
    readyOutLend = null,
    onReadyOutCardGone,
    milestoneBurst = null,
}) => {
    const theme = useTheme();
    const fc = theme.palette.flashcard;

    // Threshold in px, computed against card's actual rendered width for desktop consistency.
    const dismissThreshold = dismissThresholdPx(cardRef.current);

    // True for the duration of a flip animation. The flip is a 3D rotateY on the front card,
    // so at the halfway point that card is edge-on (zero projected width) and the peeking
    // BACK card — which sits behind it holding the stack's shape — is briefly shown in full,
    // leaking the NEXT card's word. While this is true the back card renders its surface only
    // (see CardFaceSide's `contentHidden`).
    //
    // Only a false -> true transition opens the window: the flip is one-way per card, and the
    // reset to false happens on a card CHANGE, where the slots are swapping and no flip
    // animation runs (hiding there would pop the freshly promoted back card's content in).
    const [flipInProgress, setFlipInProgress] = React.useState(false);
    React.useEffect(() => {
        if (!isFlipped) {
            setFlipInProgress(false);
            return;
        }
        setFlipInProgress(true);
        const timer = window.setTimeout(() => setFlipInProgress(false), TOWER_CARD_FLIP_MS);
        return () => window.clearTimeout(timer);
    }, [isFlipped]);
    // A drag can cut the flip short (useCardDrag → settleMotion), uncovering the back card
    // before the timer: the rotation's own end closes the window too.
    const handleFlipTransitionEnd = (e: React.TransitionEvent) => {
        if (e.propertyName === "transform" && (e.target as HTMLElement).classList.contains("mobile-demo-flashcard")) {
            setFlipInProgress(false);
        }
    };

    // Each slot's ROLE, from its offset to the front: 0 front (currentEntry), 1 back
    // (nextEntry), 2 deep (deepEntry). The flying slot has the deep role — it lands there.
    const roleOf = (slot: CardSlot) => ((slot - activeFrontSlot + 3) % 3) as 0 | 1 | 2;
    const roleEntries = [currentEntry, nextEntry, deepEntry] as const;
    const slotEntries = ([0, 1, 2] as const).map((slot) => roleEntries[roleOf(slot)]);

    // The card flying out keeps showing the card that was DISMISSED, on the face it was sent
    // off from, whichever way it goes. The loop advances `currentIndex` in the same batch that
    // starts the fly-out, so by then `slotEntries` hands the flying slot the card that will LAND
    // there (or none). So the outgoing entry is captured while no fly-out is running and held
    // until it ends. (State, not a ref: it is read during render.)
    // Compared by identity, not id: the same card's look changes while it is up (a new icon
    // design, a sense pick), and the copy that leaves must wear it. This cannot loop: the
    // update re-renders this component alone, with the same `currentEntry` prop.
    const [outgoingEntry, setOutgoingEntry] = React.useState<VocabEntry | null>(currentEntry);
    if (!flyOut && outgoingEntry !== currentEntry) setOutgoingEntry(currentEntry);

    // The last card's return (LAST_CARD_RETURN_KEYFRAMES).
    // Not when a game break is due: its card takes the back position and comes up on top
    // (BreakCardLayer), so the card plays the plain tuck under it instead.
    const returnsAlone = flyOut?.returnsAlone === true && gameBreak === null;
    // `lastCardLabelFor`: the card that came back, which keeps the "Last card!" label while it
    // is the front with nothing behind it; the label goes with the next dismiss, or as soon as
    // a refill puts a card behind it. Recorded when the return ENDS, so during the return
    // it still says whether the card wore the label when it was swiped (the leaving layer).
    // Both updates are render-time (like `outgoingEntry` above), not an effect: the front
    // must carry the label on the very frame it takes over from the returning copy.
    const [lastCardLabelFor, setLastCardLabelFor] = React.useState<number | null>(null);
    const [returnInFlightFor, setReturnInFlightFor] = React.useState<number | null>(null);
    if (returnsAlone && currentEntry && returnInFlightFor !== currentEntry.id) setReturnInFlightFor(currentEntry.id);
    if (!flyOut && returnInFlightFor !== null) {
        setLastCardLabelFor(returnInFlightFor);
        setReturnInFlightFor(null);
    }
    // Shown on the front card at rest: the card that came back, still alone, and not while
    // "Tap to flip" holds the same spot in the top band.
    const frontShowsLastCard = !flyOut && currentEntry !== null && lastCardLabelFor === currentEntry.id
        && nextEntry === null && !(showTapToFlipHint && !isFlipped);

    // The hint labels are printed on the card: rendered inside its SLOT, so they shake, drag
    // and fly with it (docs/DECK_TOWER.md § "Hint labels on the card").
    // `hintEntry` remembers the shake that first raised the label on show: only that one fades
    // it in. Each shake remounts the slot, so fading on every mount would blink it.
    const hintShown = showSwipeHint ? "swipe" : showTapToFlipHint && !isFlipped ? "flip" : null;
    const [hintEntry, setHintEntry] = React.useState<{ kind: "swipe" | "flip"; nonce: number } | null>(null);
    if ((hintEntry?.kind ?? null) !== hintShown) setHintEntry(hintShown && { kind: hintShown, nonce: shakeNonce });
    const hintFadesIn = hintEntry?.nonce === shakeNonce;
    // Whether the swipe labels were up when the card was swiped: the dismiss clears
    // `showSwipeHint` in the same batch that starts the fly-out, and the leaving card keeps them.
    const [outgoingHadSwipeHint, setOutgoingHadSwipeHint] = React.useState(false);
    if (!flyOut && outgoingHadSwipeHint !== showSwipeHint) setOutgoingHadSwipeHint(showSwipeHint);
    const renderSwipeHints = (visible: boolean, fadeIn: boolean) => (
        <>
            <SwipeHintLabel className="mobile-demo-swipe-hint-incorrect" visible={visible} fadeIn={fadeIn} side="left">
                ← Incorrect
            </SwipeHintLabel>
            <SwipeHintLabel className="mobile-demo-swipe-hint-correct" visible={visible} fadeIn={fadeIn} side="right">
                Correct →
            </SwipeHintLabel>
        </>
    );

    // Side 1 language pairs with its slot's entry — not its slot index — so the
    // peeking card behind shows the correct language before promotion.
    const roleLanguages = [sideOneLanguage, nextSideOneLanguage, deepSideOneLanguage] as const;
    const slotSideOneLanguages = ([0, 1, 2] as const).map((slot) => roleLanguages[roleOf(slot)]);

    return (
        // Card slot: flex:1 absorbs remaining vertical space, position:relative establishes
        // the containing block for DraggableCardContainer (position:absolute inset:0).
        <Box
            ref={slotRef}
            className="mobile-demo-card-slot"
            sx={{
                flex: 1,
                minHeight: 0,
                // Not clipped: a dragged card passes over the study header (styled.ts → ContentArea).
                position: "relative",
                width: "100%",
            }}
        >
            {/* Fills the slot. DraggableCardContainer has definite px dimensions because
                it is absolutely positioned — this is what makes height:100% on
                CardAspectWrapper resolve correctly (flex-grown heights are not definite). */}
            <DraggableCardContainer className="mobile-demo-draggable-container" toolbarInset={toolbarInset} pad={pad ?? DEFAULT_CARD_SLOT_PADDING}>
                {/* CardAspectWrapper: fills the larger of the two axes while preserving
                    aspect-ratio. Default = height-bound (container is wider than card ratio).
                    The @container rule flips to width-bound when the container is narrower
                    than FLP_CARD_ASPECT, so the card never overflows either axis. */}
                <Box
                    ref={cardFrameRef}
                    className="mobile-demo-card-frame"
                    sx={{
                        aspectRatio: `${FLP_CARD_ASPECT.width} / ${FLP_CARD_ASPECT.height}`,
                        height: "100%",
                        width: "auto",
                        position: "relative",
                        flexShrink: 0,
                        // The Deck Tower card's corner, its stock's rim + panel geometry,
                        // and the top band the hint labels sit in (card/cardStock.ts).
                        ...FLP_CARD_STOCK_VARS,
                        // Covered: still laid out (the tower measures this box), just not drawn —
                        // clipped away to nothing, at once. Not `visibility: hidden`: CardFace sets
                        // `visibility: visible` on its facing side (the flip's mid-point hide), which
                        // overrides an inherited hidden, so the face showed through during the dive.
                        clipPath: cardsCovered ? "inset(50%)" : undefined,
                        // Hidden cards take no swipes or taps either.
                        pointerEvents: cardsCovered ? "none" : undefined,
                        [`@container (max-aspect-ratio: ${FLP_CARD_ASPECT.width}/${FLP_CARD_ASPECT.height})`]: {
                            width: "100%",
                            height: "auto",
                        },
                    }}
                >
                    {belowCard && (
                        // First in the DOM, so a card flying off passes over it. Taps fall
                        // through to the study area, which reads them as the card's tap.
                        <Box
                            className="mobile-demo-below-card"
                            sx={{ position: "absolute", top: `calc(100% + ${BELOW_CARD_GAP_PX}px)`, left: 0, right: 0, display: "flex", justifyContent: "center", pointerEvents: "none" }}
                        >
                            {belowCard}
                        </Box>
                    )}
                    {readyOutBacking && (
                        // Before the slots in the DOM, at z-index 0: every card draws over it.
                        <ReadyOutCardLayer key="backing" kind={readyOutBacking} another={readyOutAnother} lend={readyOutLend} backing onGone={noop} />
                    )}
                    {/* Also while a card is still flying: the last card's reply can empty the
                        loop mid-flight, and unmounting the stack then cut the card off. */}
                    {currentEntry || flyOut ? (
                        // Three-slot card stack (useWorkingLoop → CardSlot): front, back and deep
                        // rotate on each dismiss; docs/FLP_CARD_GESTURES.md § "The stack".
                        // The back card is pre-populated with the next card's content so no
                        // content flash occurs when the front card flies off.
                        <>
                            {([0, 1, 2] as const).map((slot) => {
                                const isFront = slot === activeFrontSlot;
                                const isThisSlotFlyingOut = flyOut?.slot === slot;
                                // The fly-out's animations start only once armed (the paint after
                                // the dismiss commit — useWorkingLoop → FlyOut). Until then the
                                // flying slot holds at the release point.
                                const flyArmed = flyOut?.armed === true;
                                // Deck Tower, correct: slides off right (TOWER_FLY_RIGHT_KEYFRAMES).
                                // Not the writing card: it is sent off by a tap, not a drag, so it
                                // has no release point to slide from — a correct writing card plays its
                                // own grab-and-throw (WRITING_THROW_KEYFRAMES) instead. The tower branches
                                // are checked first below, so without this guard they swallow the throw.
                                // (An incorrect writing card still tucks back into the deck: towerTuck.)
                                const towerFlyRight = !writingFace && isThisSlotFlyingOut && flyOut!.direction === 'right';
                                // The last card's incorrect swipe: off-screen and back on top
                                // (LAST_CARD_RETURN_KEYFRAMES), drawn as two layers — see the
                                // render below.
                                const lastCardReturn = isThisSlotFlyingOut && returnsAlone;
                                // While the last card is away, the front (the same card) is not drawn:
                                // the returning copy is the only card, landing where the front waits.
                                const hiddenForReturn = isFront && returnsAlone;
                                // The loop's only card, passed: the front would be the same card
                                // again; not drawn until the server says what comes next.
                                const hiddenForVacated = isFront && frontVacated;
                                const entry = isThisSlotFlyingOut ? outgoingEntry : slotEntries[slot];
                                // During a break only the card still flying out may show.
                                const hiddenForBreak = gameBreak === "active" && !isThisSlotFlyingOut;
                                const writingRole = isThisSlotFlyingOut ? "flying" : isFront ? "front" : "peek";
                                // One card face in this slot. A function because the last card's return
                                // draws two (leaving + arriving); every other slot draws one.
                                const renderFace = (
                                    faceEntry: VocabEntry,
                                    flipped: boolean,
                                    sideOne: SideOneLanguage,
                                    drag: { x: number; y: number },
                                    role: "front" | "peek" | "flying",
                                ) => (
                                    <CardFace
                                        entry={faceEntry}
                                        isFlipped={flipped}
                                        // The front card keeps its flip transition through the previous
                                        // card's fly-out: it can be tapped to flip then (useCardDrag →
                                        // "Locks"). Only the flying/back slots freeze it, so the flying
                                        // card's face swap on the slot change never animates.
                                        isAnimating={isAnimating && !isFront}
                                        showPinyinColor={showPinyinColor}
                                        readingMode={readingMode}
                                        sideOneLanguage={sideOne}
                                        dragPosition={drag}
                                        dismissThreshold={dismissThreshold}
                                        isFront={isFront}
                                        isProminent={isFront || isThisSlotFlyingOut}
                                        // Only show the speaker on the active front card —
                                        // tapping it on the back/flying-out card would race the animation.
                                        onSpeak={isFront ? onSpeak : undefined}
                                        speakingKey={isFront ? speakingKey : null}
                                        // Edit canvas applies only to the active front card's back face.
                                        editCanvas={isFront ? editCanvas : undefined}
                                        // Only the active front card is interactive, so only it persists picks.
                                        onPersistSense={isFront ? onPersistSense : undefined}
                                        // The back card is exposed while the front
                                        // card passes edge-on through the flip — blank
                                        // its content for that window.
                                        contentHidden={!isFront && flipInProgress}
                                        writingFace={writingFace ? (side) => writingFace(faceEntry, side, role) : undefined}
                                    />
                                );

                                // Compute transform and transition for this slot:
                                // - Flying out: animate to off-screen position
                                // - Active front (not flying): home, or the release point (the live drag is
                                //   painted over this by useCardDrag → paintDrag)
                                // - Back slot: stay centered, no transition (instant reset stays hidden)
                                let transform: string;
                                let transition: string;
                                let opacity: number;

                                // Deck Tower, incorrect: back into the deck (TOWER_TUCK_KEYFRAMES) —
                                // the keyframes own transform and z-index for the whole fly-out.
                                // Every card, the writing card included: a wrong answer goes back into
                                // the deck. From a tap, `--tuck-from` is just the resting pose.
                                const towerTuck = isThisSlotFlyingOut && flyOut!.direction === 'left' && !lastCardReturn;

                                if (towerTuck || towerFlyRight || lastCardReturn) {
                                    // The keyframes own the motion; this is only their start (`--tuck-from`
                                    // / `--fly-from`): the transform the finger let go at.
                                    transform = dragCardTransform(dragPosition);
                                    transition = 'none';
                                    opacity = 1;
                                } else if (isThisSlotFlyingOut && !flyArmed) {
                                    transform = dragCardTransform(dragPosition);
                                    transition = 'none';
                                    opacity = 1;
                                } else if (isThisSlotFlyingOut) {
                                    const targetX = flyOut!.direction === 'right' ? FLY_OUT_X : -FLY_OUT_X;
                                    const targetRotation = flyOut!.direction === 'right' ? FLY_OUT_ROTATION : -FLY_OUT_ROTATION;
                                    transform = `translate(${targetX}px, 0px) rotate(${targetRotation}deg)`;
                                    // The writing card plays its keyframe throw instead (see
                                    // WRITING_THROW_KEYFRAMES); the transition would only fight it.
                                    transition = writingFace ? 'none' : CARD_FLY_OUT_TRANSITION;
                                    opacity = dragCardOpacity(dragPosition);
                                } else if (isFront && isAnimating) {
                                    // Newly promoted back card during the fly-out window: hold at center.
                                    // dragPosition still holds the previous swipe's release position — ignore it
                                    // entirely so this card doesn't inherit the translation, rotation, or overlay.
                                    transform = 'translate(0px, 0px) rotate(0deg)';
                                    // For a drag let go mid-fly-out: it eases home. Promotion itself
                                    // remounts the slot, so nothing transitions then.
                                    transition = CARD_FLY_OUT_TRANSITION;
                                    opacity = 1;
                                } else if (isFront) {
                                    transform = dragCardTransform(dragPosition);
                                    transition = CARD_FLY_OUT_TRANSITION;
                                    opacity = dragCardOpacity(dragPosition);
                                } else {
                                    // Back card: the tower's next card, flush under the front
                                    // one (no peek depth).
                                    transform = 'none';
                                    transition = 'none';
                                    opacity = 1;
                                }

                                // Shake the front card whenever the swipe-tutorial nonce changes.
                                // Re-mount the wrapper by including shakeNonce in the key so the CSS
                                // animation restarts cleanly per trigger. The shake only runs when the
                                // card is not flying out. A drag that starts mid-shake finishes the
                                // animation itself (useCardDrag → settleMotion).
                                const shakeActive = isFront && shakeNonce > 0 && !isAnimating;

                                return (
                                    <Box
                                        // Scoped to the SLOT. A bare `front-N` key would move with the
                                        // front role: on a dismiss React matched it to the promoted card
                                        // and reused the OLD front's component — still rotated 180° from
                                        // its flip — so the new card played a flip back to Side 1 the
                                        // moment the old one left. With the slot in the key, both the
                                        // flying slot (`slot-X-front-N` → `slot-X`) and the promoted one
                                        // (`slot-Y` → `slot-Y-front-N`) mount fresh, already on their face.
                                        key={isFront ? `slot-${slot}-front-${shakeNonce}` : `slot-${slot}`}
                                        ref={isFront ? cardRef : undefined}
                                        onTransitionEnd={isFront ? handleFlipTransitionEnd : undefined}
                                        // No handlers here: the front card's tap and drag are taken by
                                        // the page's whole study area (useCardGestureSurface), which
                                        // finds this slot through `cardRef`.
                                        sx={{
                                            position: "absolute",
                                            inset: 0,
                                            // The flying card stays on top of the promoted one: it is no
                                            // longer `isFront` once the slots swap, and a tapped writing
                                            // card starts its throw dead centre, over the new front.
                                            // Under them: the back card, then the deep card.
                                            // Over the out-of-ready-cards card too (z 4) when it comes up
                                            // mid-flight: the last card flies off over it, not under it.
                                            zIndex: isThisSlotFlyingOut ? (readyOutCard ? 5 : 3) : isFront ? 2 : roleOf(slot) === 1 ? 1 : 0,
                                            transform,
                                            transition,
                                            opacity,
                                            // Back card should never capture pointer events
                                            ...(!isFront && { pointerEvents: 'none', userSelect: 'none' }),
                                            // Opacity, not `visibility: hidden`: CardFace's facing side sets its
                                            // own `visible`, which beats it, and the game falling away at
                                            // its end would otherwise uncover the card early.
                                            ...(hiddenForBreak && { opacity: 0, pointerEvents: 'none' }),
                                            // No taps either: a flip landed on the hidden front would
                                            // jump the card the moment the returning copy hands over.
                                            ...((hiddenForReturn || hiddenForVacated) && { opacity: 0, pointerEvents: 'none' }),
                                            // Writing flp: the promoted back card grows from its peek pose
                                            // into place under the throw. A keyframe for the same reason as
                                            // the throw — its key changes (`slot-X` → `slot-X-front-N`) on promotion,
                                            // so it remounts and a transition would snap.
                                            // NOT on a front hidden for the last card's return / vacate:
                                            // the keyframes animate `opacity` (fill `both`), and a running
                                            // animation beats the `opacity: 0` above — the hidden front
                                            // then grew in behind the returning copy (a doubled last card).
                                            ...(writingFace && isFront && isAnimating && flyArmed && !hiddenForReturn && !hiddenForVacated ? {
                                                animation: `writingPromote ${CARD_FLY_OUT_MS}ms cubic-bezier(0.2, 0.8, 0.3, 1) both`,
                                                "@keyframes writingPromote": {
                                                    "0%": { transform: "scale(0.97)", opacity: 0.9 },
                                                    "100%": { transform: "translate(0px, 0px) rotate(0deg) scale(1)", opacity: 1 },
                                                },
                                            } : {}),
                                            ...(!flyArmed ? {} : lastCardReturn ? {
                                                "--tuck-from": transform,
                                                animation: `lastCardReturn ${LAST_CARD_RETURN_MS}ms linear forwards`,
                                                "@keyframes lastCardReturn": LAST_CARD_RETURN_KEYFRAMES,
                                            } : towerTuck ? {
                                                "--tuck-from": transform,
                                                animation: `towerTuck ${CARD_FLY_OUT_MS}ms linear forwards`,
                                                "@keyframes towerTuck": TOWER_TUCK_KEYFRAMES,
                                            } : towerFlyRight ? {
                                                "--fly-from": transform,
                                                animation: `towerFlyRight ${CARD_FLY_OUT_MS}ms ease forwards`,
                                                "@keyframes towerFlyRight": TOWER_FLY_RIGHT_KEYFRAMES,
                                            } : writingFace && isThisSlotFlyingOut ? {
                                                // Only a correct writing card reaches here; an incorrect one tucks.
                                                animation: `writingThrow ${CARD_FLY_OUT_MS}ms forwards`,
                                                "@keyframes writingThrow": WRITING_THROW_KEYFRAMES,
                                            } : {}),
                                            ...(shakeActive ? {
                                                animation: "cardShake 0.42s ease-in-out",
                                                "@keyframes cardShake": {
                                                    "0%, 100%": { transform: "translate(0px, 0px) rotate(0deg)" },
                                                    "20%": { transform: "translate(-10px, 0) rotate(-1.2deg)" },
                                                    "40%": { transform: "translate(10px, 0) rotate(1.2deg)" },
                                                    "60%": { transform: "translate(-7px, 0) rotate(-0.8deg)" },
                                                    "80%": { transform: "translate(7px, 0) rotate(0.8deg)" },
                                                },
                                            } : {}),
                                        }}
                                    >
                                        {lastCardReturn ? (
                                            // The returning last card, as two layers cut over on the
                                            // animation's own clock (LAST_CARD_TURN_AT, off-screen):
                                            // leaving — the face it was sent off on, wearing the label
                                            // only if it already did; arriving — the fresh card on Side 1
                                            // ("peek": the front's own reset state, not interactive),
                                            // labelled. Not armed yet = still at the release point,
                                            // so only the leaving layer shows.
                                            <>
                                                <Box
                                                    className="mobile-demo-last-card-leaving"
                                                    sx={{
                                                        position: "absolute",
                                                        inset: 0,
                                                        ...(flyArmed && {
                                                            animation: `lastCardLeaving ${LAST_CARD_RETURN_MS}ms linear forwards`,
                                                            "@keyframes lastCardLeaving": LAST_CARD_LEAVING_KEYFRAMES,
                                                        }),
                                                    }}
                                                >
                                                    {outgoingEntry && renderFace(outgoingEntry, true, slotSideOneLanguages[slot], dragPosition, "flying")}
                                                    {outgoingHadSwipeHint && renderSwipeHints(true, false)}
                                                    <LastCardLabel
                                                        className="mobile-demo-last-card-label"
                                                        visible={outgoingEntry !== null && lastCardLabelFor === outgoingEntry.id}
                                                    >
                                                        Last card!
                                                    </LastCardLabel>
                                                </Box>
                                                <Box
                                                    className="mobile-demo-last-card-arriving"
                                                    sx={{
                                                        position: "absolute",
                                                        inset: 0,
                                                        opacity: 0,
                                                        ...(flyArmed && {
                                                            animation: `lastCardArriving ${LAST_CARD_RETURN_MS}ms linear forwards`,
                                                            "@keyframes lastCardArriving": LAST_CARD_ARRIVING_KEYFRAMES,
                                                        }),
                                                    }}
                                                >
                                                    {/* No drag wash: it is a fresh card, not the one being swiped. */}
                                                    {currentEntry && renderFace(currentEntry, false, sideOneLanguage, { x: 0, y: 0 }, "peek")}
                                                    <LastCardLabel className="mobile-demo-last-card-label" visible>
                                                        Last card!
                                                    </LastCardLabel>
                                                </Box>
                                            </>
                                        ) : (
                                            <>
                                                {entry && renderFace(
                                                    entry,
                                                    // The flying card stays on its answer face (a card is only
                                                    // sent off once flipped; a writing card, once graded).
                                                    isFront ? isFlipped : isThisSlotFlyingOut,
                                                    slotSideOneLanguages[slot],
                                                    // Suppress the drag overlay on the newly promoted card while
                                                    // the previous card is still flying out (isAnimating window).
                                                    (isFront && isAnimating) ? { x: 0, y: 0 } : dragPosition,
                                                    writingRole,
                                                )}
                                                {isFront && renderSwipeHints(showSwipeHint, hintFadesIn)}
                                                {isThisSlotFlyingOut && outgoingHadSwipeHint && renderSwipeHints(true, false)}
                                                {/* Shown when the user tries to swipe before flipping. `hintShown`
                                                    drops it the moment the card flips. */}
                                                {isFront && (
                                                    <FlipHintLabel className="mobile-demo-flip-hint" visible={hintShown === "flip"} fadeIn={hintFadesIn}>
                                                        Tap to flip
                                                    </FlipHintLabel>
                                                )}
                                                {/* The front card that came back alone keeps its label (frontShowsLastCard). */}
                                                <LastCardLabel className="mobile-demo-last-card-label" visible={isFront && frontShowsLastCard}>
                                                    Last card!
                                                </LastCardLabel>
                                            </>
                                        )}
                                    </Box>
                                );
                            })}
                            {breakCard && gameBreak !== null && gameBreak !== "active" && (
                                <BreakCardLayer
                                    hold={gameBreak}
                                    contentHidden={gameBreak === "due" && flipInProgress}
                                    onGone={onBreakCardGone}
                                    onSwiped={onBreakCardSwiped}
                                >
                                    {breakCard}
                                </BreakCardLayer>
                            )}
                        </>
                    ) : readyOutCard || readyOutBacking ? null : (
                        <Card
                            className="mobile-demo-flashcard-empty"
                            sx={{
                                backgroundColor: fc.flashCard,
                                borderRadius: CARD_SURFACE.borderRadius,
                                border: CARD_SURFACE.border,
                                boxShadow: CARD_SURFACE.boxShadow,
                                position: "absolute",
                                inset: 0,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <CardContent className="mobile-demo-flashcard-empty-content" sx={{ padding: "32px", textAlign: 'center' }}>
                                <Typography
                                    className="mobile-demo-flashcard-empty-text"
                                    sx={{
                                        fontSize: SIZE.title,
                                        fontWeight: WEIGHT.regular,
                                        color: fc.onSurface,
                                        fontFamily: FC_FONT,
                                        lineHeight: 1.5,
                                    }}
                                >
                                    {emptyMessage ?? 'No cards in Learning yet. Add some from Add Cards!'}
                                </Typography>
                            </CardContent>
                        </Card>
                    )}
                    {readyOutCard && (
                        <ReadyOutCardLayer key={readyOutCard} kind={readyOutCard} look={readyOutLook} another={readyOutAnother} lend={readyOutLend} onGone={onReadyOutCardGone ?? noop} />
                    )}
                    {/* The every-25 celebration — over everything in the frame, the break's
                        card included (a milestone can land as a break opens). Taps pass through. */}
                    {milestoneBurst && (
                        <CardsSeenMilestoneBurst key={milestoneBurst.key} count={milestoneBurst.count} />
                    )}
                </Box>
            </DraggableCardContainer>
        </Box>
    );
};

// Memoised: the flp re-renders for plenty of state the card stack never reads (the eip
// opening, its tab trail, the More Info hint), and re-rendering the stack on the frame the
// eip mounts made the More Info tap lag. The flp keeps every prop identity-stable for this
// (FlashcardsLearnPage → "Stable props for the memoised FlashCardSection"); a new prop
// must be stable too, or the memo silently stops holding.
export default React.memo(FlashCardSection);
