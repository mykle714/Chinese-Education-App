import React, { useCallback, useEffect, useRef, useState } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import { CardFaceSide } from "../card/CardFace";
import DelayedCircularProgress from "../../../components/DelayedCircularProgress";
import ConfettiBurst from "../../../components/ConfettiBurst";
import { CARD_DISMISS_THRESHOLD_VW, CARD_FLY_OUT_MS, FLY_OUT_X } from "../constants";
import { CARD_SURFACE } from "../../../theme/surfaces";
import { COLORS, RAMP } from "../../../theme/colors";
import { LEADING, SIZE, WEIGHT } from "../../../theme/scale";
import { LEARNING_HUE } from "../../../utils/categoryColors";
import { useSwipeCommit, type SwipeDirection } from "../../../hooks/useSwipeCommit";
import { cardThrowSteps, swipePose } from "./cardThrow";
import { hueTones, plateButtonSx } from "./gameBreak/interimCardPlate";
import { formatMinutesAsDuration } from "../../../utils/formatDuration";

/**
 * Which interim card is on the stack once the learner's own off-cooldown cards are spent
 * (docs/DECK_TOWER.md § "Running out of ready cards"):
 *
 *   pending — the session's lend switch has just come on and the re-deal is in flight, so
 *          it is not yet known whether lent words are coming (`lend`) or nothing is
 *          (`done`). A blank card, with a spinner only if the deal is slow.
 *   lend — "End of the deck!" ("Empty deck!" when the visit had no card at all): the
 *          session's lend switch has just come on and the loop under this card is lent
 *          words. Three numbered plates, blue / green / red (the Follow tab's tile hues):
 *          "1. Continue studying" (or a swipe) sends it off and study carries on on the
 *          lent words; "2. Add more cards" leaves for acp; "3. Call it a day!" leaves for
 *          the Deck Tower, captioned with when the next own card comes off cooldown.
 *   done — the loop has nothing more to deal (a focused world, which never lends,
 *          or a dictionary with nothing left to lend), celebrated with a confetti burst as it
 *          lands (ConfettiBurst). "Done for the day!", title only: it stays put, and the
 *          learner leaves with the page's corner exit plate (FloatingCornerPlate). With
 *          another focus set to offer (`another`, docs/FOCUS_MODE.md § 3a) it says "Set
 *          complete!" over a "Do another 30" button instead, and flies off onto the new cards.
 */
export type ReadyOutKind = "pending" | "lend" | "done";

/** Copy per worded kind. Kept here, with the face, so the doc can cite one place.
 *  `done` is title-only by design: the confetti carries the moment, no subtext. */
const COPY: Record<Exclude<ReadyOutKind, "pending">, { title: string; body?: string }> = {
    // Title only: the three plates under it say what the learner can do next.
    lend: {
        title: "End of the deck!",
    },
    done: {
        title: "Done for the day!",
    },
};

/** The `lend` card's title when the visit started with no card at all (`LendCardActions.emptyDeck`). */
const EMPTY_DECK_TITLE = "Empty deck!";

/**
 * The `lend` card's plates: label (copy in one place, like COPY) and hue. Numbered, in
 * sentence case, each its own colour — blue / green / red, the hues of the Follow tab's
 * Search / Follows / Leaderboard tiles (FollowActionTiles) — so the three read as a list of
 * choices rather than one leading button. The hues encode no valence.
 */
const LEND_PLATES = {
    continue: { label: "1. Continue studying", tones: hueTones(RAMP.blu.mid) },
    addCards: { label: "2. Add more cards", tones: hueTones(RAMP.grn.mid) },
    callItADay: { label: "3. Call it a day!", tones: hueTones(RAMP.red.mid) },
} as const;

/**
 * The `lend` card's two ways out, from the page (FlashcardsLearnPage → `readyOutLend`).
 * "Continue" needs nothing from the page: it is this card flying off.
 */
export interface LendCardActions {
    /** The visit ran dry before showing a single card: the title reads "Empty deck!". */
    emptyDeck: boolean;
    /** Epoch ms the next own card comes off cooldown; null = none within 24 h (no caption). */
    nextReadyAt: number | null;
    /** Leave for Add Cards (acp). Absent → the plate is drawn dead. */
    onAddCards?: () => void;
    /** Leave for the Deck Tower (the page's back exit). */
    onCallItADay: () => void;
}

/** How often the cooldown caption re-reads the clock while the card is up. */
const CAPTION_TICK_MS = 30_000;

/** "2h 15m" / "4m": whole minutes, rounded UP so the caption never reads 0m early. */
function formatUntil(readyAt: number, now: number): string | null {
    const ms = readyAt - now;
    if (ms <= 0) return null;
    return formatMinutesAsDuration(Math.ceil(ms / 60_000));
}

/** The `done` card's title when a focus set is spent but another can be dealt. */
const SET_COMPLETE_TITLE = "Set complete!";

/** The `done` card's offer of another focus set (docs/FOCUS_MODE.md § 3a). */
export interface AnotherSetOffer {
    /** Cards it would deal; printed on the button. */
    size: number;
    onDeal: () => void;
    /** Tapped: `dealing` while the cards are on their way (the button is off), `dealt` once they lie under this card, which then flies off. */
    stage: "offered" | "dealing" | "dealt";
}

/** Clear space between the panel's edge and the card's content (GameBreakCard's PANEL_PAD). */
const PANEL_PAD = "calc(var(--card-stock-inset, 0px) + 16px)";
/**
 * The `lend` card's plates: sentence case (the plate print's uppercase + tracking is undone)
 * at SIZE.subtitle, a step up from `plateButtonSx`'s SIZE.body — the labels are short. The
 * fixed 46px becomes a floor, so a label that wraps on a narrow card still fits.
 */
const WRAPPING_PLATE_SX = {
    height: "auto",
    minHeight: 46,
    px: 2,
    py: 1,
    lineHeight: 1.25,
    textAlign: "center",
    textTransform: "none",
    letterSpacing: "normal",
    fontSize: SIZE.subtitle,
} as const;
/** The snap-back of a swipe that didn't commit (BreakCardLayer's). */
const SNAP_BACK_TRANSITION = `transform ${CARD_FLY_OUT_MS / 2}ms ease`;

function prefersReducedMotion(): boolean {
    return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * ReadyOutCardLayer — the flp's out-of-ready-cards card, a layer OVER the two word-card
 * slots (like the game break's card, BreakCardLayer): the slots hold `VocabEntry`s and
 * this card is never a word. It is drawn in the same card stock, so it reads as one of
 * the deck's cards, and it marks nothing: no mark, no undo, no tower count.
 *
 * `lend`: takes every touch over the stack (the lent card under it cannot be dragged
 * while it is up). A swipe either way flies it off from where the finger let go — the
 * card's own gesture, so it means "Continue" — and the Continue plate throws it off
 * (cardThrow.ts). A tap elsewhere on the card does nothing: with three plates on it, a
 * stray tap must not pick one. `onGone` fires when the flight ends.
 * `done` and `pending`: static — the card cannot be swiped or tapped away. A `done` card with
 * `another` has its one button, and is thrown off once those cards are dealt.
 *
 * `backing`: the same card drawn UNDER the stack instead of over it, behind the loop's
 * last card, so the learner sees what comes after it (FlashcardsLearnPage →
 * `readyOutBacking`). Static, takes no touches, no confetti: it is only a preview, and the
 * real card (this layer on top) takes over once the loop runs dry.
 * `look`: what a `pending` card shows — the kind the backing card promised, so the hand-over
 * from backing to top card does not blank to a spinner. Still static until the deal lands.
 *
 * Layer: feature component (features/flashcards). Rendered by FlashCardSection; the kind
 * is decided by FlashcardsLearnPage (§ "Running out of ready cards").
 * Docs: docs/DECK_TOWER.md § "Running out of ready cards".
 */
const ReadyOutCardLayer: React.FC<{
    kind: ReadyOutKind;
    /** The `lend` card has finished flying off. */
    onGone: () => void;
    /** Drawn under the stack, as the card behind the last card (see above). */
    backing?: boolean;
    /** A `pending` card's face; absent = blank, with the slow-deal spinner. */
    look?: Exclude<ReadyOutKind, "pending">;
    /** Another focus set to offer on a `done` face (drawn, but dead, on a backing or pending card). */
    another?: AnotherSetOffer | null;
    /** The `lend` face's ways out (drawn, but dead, on a backing or pending card). */
    lend?: LendCardActions | null;
}> = ({ kind, onGone, backing = false, look, another = null, lend = null }) => {
    // Only a real (top) `lend` card can be sent off.
    const sendable = kind === "lend" && !backing;
    const layerRef = useRef<HTMLDivElement | null>(null);
    // Set once the card is on its way: a second tap or swipe mid-flight does nothing.
    const [leaving, setLeaving] = useState<null | { dx: number; direction: SwipeDirection } | "thrown">(null);

    // Imperative paint during the drag, as BreakCardLayer does: a drag needn't re-render.
    const paint = useCallback((card: HTMLElement, dx: number | null, commit?: SwipeDirection) => {
        if (dx !== null) {
            card.style.transition = "none";
            card.style.transform = swipePose(dx);
        } else if (!commit) {
            card.style.transition = SNAP_BACK_TRANSITION;
            card.style.transform = "";
        }
    }, []);
    const { handlers: swipeHandlers, wasDrag } = useSwipeCommit({
        axisLock: false,
        threshold: () => CARD_DISMISS_THRESHOLD_VW * (layerRef.current?.offsetWidth ?? window.innerWidth),
        disabled: !sendable || leaving !== null,
        paint,
        onCommit: (_id, direction, release) => setLeaving({ dx: release.dx, direction }),
    });

    // The fly-off: from the release point for a swipe, the grab-and-throw for a tap.
    useEffect(() => {
        if (leaving === null) return;
        const el = layerRef.current;
        if (!el || prefersReducedMotion() || typeof el.animate !== "function") {
            onGone();
            return;
        }
        const thrown = leaving === "thrown";
        const animation = el.animate(
            thrown
                ? cardThrowSteps(1).map((step) => ({ ...step }))
                : [
                    { transform: swipePose(leaving.dx) },
                    { transform: swipePose(leaving.direction === "left" ? -FLY_OUT_X : FLY_OUT_X) },
                ],
            { duration: CARD_FLY_OUT_MS, easing: thrown ? "linear" : "ease", fill: "forwards" },
        );
        // A cancelled flight (unmount mid-way) still ends the card.
        animation.finished.then(onGone, onGone);
        // Once per departure; `onGone` is stable on the page side.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [leaving]);

    // The new set is dealt and lies under this card: off it goes.
    const dealt = kind === "done" && !backing && another?.stage === "dealt";
    useEffect(() => {
        if (dealt) setLeaving((l) => l ?? "thrown");
    }, [dealt]);

    const throwOff = () => {
        // A drag that sprang back ends in a click too.
        if (!sendable || leaving !== null || wasDrag()) return;
        setLeaving("thrown");
    };

    const face = kind === "pending" ? look ?? null : kind;
    // The cooldown caption counts down while the card is up (one tick a half-minute).
    const [now, setNow] = useState(() => Date.now());
    const nextReadyAt = face === "lend" ? lend?.nextReadyAt ?? null : null;
    useEffect(() => {
        if (nextReadyAt === null) return;
        setNow(Date.now());
        const timer = window.setInterval(() => setNow(Date.now()), CAPTION_TICK_MS);
        return () => window.clearInterval(timer);
    }, [nextReadyAt]);
    const nextCooldown = nextReadyAt === null ? null : formatUntil(nextReadyAt, now);
    // The plates act only on the real top `lend` card, never mid-flight.
    const lendLive = sendable && leaving === null;
    const offer = face === "done" ? another : null;
    const copy = face === null ? null
        : offer ? { title: SET_COMPLETE_TITLE, body: undefined }
        : face === "lend" && lend?.emptyDeck ? { ...COPY.lend, title: EMPTY_DECK_TITLE }
        : COPY[face];
    return (
        <Box
            ref={layerRef}
            className={`flp-ready-out-card flp-ready-out-card--${kind}${backing ? " flp-ready-out-card--backing" : ""}`}
            data-swipe-id={backing ? undefined : "ready-out-card"}
            {...(sendable ? swipeHandlers : {})}
            sx={{
                position: "absolute",
                inset: 0,
                // Over the word slots and a flying one (z 3): it is the top card — except the
                // last card still flying off as this one comes up, which is lifted to 5. As the
                // backing card, under every slot (they start at 0 and come later in the DOM).
                zIndex: backing ? 0 : 4,
                borderRadius: CARD_SURFACE.borderRadius,
                // Tower card stock: no drop shadow, it lies flush on the deck.
                boxShadow: "none",
                pointerEvents: backing ? "none" : "auto",
                touchAction: "none",
            }}
        >
            <CardFaceSide
                rotated={false}
                contentGap={1}
                showIcon={false}
                inert={false}
                contentHidden={false}
                fill={copy === null ? (
                    <Box className="flp-ready-out-card__pending" sx={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <DelayedCircularProgress className="flp-ready-out-card__spinner" size={28} />
                    </Box>
                ) : (
                    <Box
                        className="flp-ready-out-card__panel"
                        sx={{ width: "100%", height: "100%", boxSizing: "border-box", padding: PANEL_PAD, display: "flex", flexDirection: "column", textAlign: "center" }}
                    >
                        <Box
                            className="flp-ready-out-card__info"
                            sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1.5 }}
                        >
                            <Typography className="flp-ready-out-card__title" sx={{ fontSize: SIZE.heading, fontWeight: WEIGHT.bold, lineHeight: LEADING.tight, color: COLORS.onSurface }}>
                                {copy.title}
                            </Typography>
                            {copy.body && (
                                <Typography className="flp-ready-out-card__body" sx={{ fontSize: SIZE.body, lineHeight: LEADING.normal, color: COLORS.onSurface }}>
                                    {copy.body}
                                </Typography>
                            )}
                        </Box>
                        {face === "lend" && (
                            <Box className="flp-ready-out-card__lend-actions" sx={{ display: "flex", flexDirection: "column", gap: 1, width: "100%" }}>
                                <ButtonBase
                                    className="flp-ready-out-card__continue-plate"
                                    disabled={!lendLive}
                                    onClick={throwOff}
                                    sx={{ ...plateButtonSx(LEND_PLATES.continue.tones), ...WRAPPING_PLATE_SX, width: "100%" }}
                                >
                                    {LEND_PLATES.continue.label}
                                </ButtonBase>
                                <ButtonBase
                                    className="flp-ready-out-card__add-cards-plate"
                                    disabled={!lendLive || !lend?.onAddCards}
                                    onClick={lend?.onAddCards}
                                    sx={{ ...plateButtonSx(LEND_PLATES.addCards.tones), ...WRAPPING_PLATE_SX, width: "100%" }}
                                >
                                    {LEND_PLATES.addCards.label}
                                </ButtonBase>
                                <ButtonBase
                                    className="flp-ready-out-card__done-plate"
                                    disabled={!lendLive}
                                    onClick={lend?.onCallItADay}
                                    sx={{ ...plateButtonSx(LEND_PLATES.callItADay.tones), ...WRAPPING_PLATE_SX, width: "100%" }}
                                >
                                    {LEND_PLATES.callItADay.label}
                                </ButtonBase>
                                {nextCooldown && (
                                    // Under the plate it explains, clear of its 5px wall.
                                    <Typography
                                        className="flp-ready-out-card__next-cooldown"
                                        sx={{ mt: 0.25, fontSize: SIZE.caption, lineHeight: LEADING.normal, color: COLORS.textSecondary }}
                                    >
                                        Your next card comes off cooldown in {nextCooldown}
                                    </Typography>
                                )}
                            </Box>
                        )}
                        {offer && (
                            <ButtonBase
                                className="flp-ready-out-card__another"
                                disabled={kind !== "done" || backing || offer.stage !== "offered"}
                                onClick={offer.onDeal}
                                sx={{ ...plateButtonSx(hueTones(RAMP[LEARNING_HUE].mid)), width: "100%" }}
                            >
                                Do another {offer.size}
                            </ButtonBase>
                        )}
                    </Box>
                )}
            />
            {/* Mounts when the card turns `done` (pending → done), so the burst plays
                once as the card lands. Over the card face; taps pass through. */}
            {kind === "done" && !backing && <ConfettiBurst className="flp-ready-out-card__confetti" zIndex={1} />}
        </Box>
    );
};

export default ReadyOutCardLayer;
