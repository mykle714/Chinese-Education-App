import { useMemo } from "react";
import { useEventCallback } from "../../../hooks/useEventCallback";

/**
 * The flp's card gesture SURFACE: the whole study area (ContentArea, between the study
 * header and the footer) takes the front card's tap and drag, not only the card itself.
 * A press in the margin beside the card, or in the empty space above or below it, flips
 * the card on a tap and drags it on a swipe, exactly as a press on the card does: the
 * card follows the finger's travel from wherever the press began. Every world, the
 * writing flp included (there a swipe attempt or tap off the card submits / sends off,
 * the same as on the card body).
 *
 * The gesture itself is unchanged: this only decides WHICH presses reach it, then hands
 * them to the active hook's handlers (useCardDrag's, or the writing hook's swipeHandlers +
 * handleCardClick). FlashCardSection no longer attaches handlers to the front slot, so
 * every press arrives here exactly once.
 *
 * A press is the card's when:
 *  1. Its target is a DOM descendant of the surface. React bubbles synthetic events
 *     through PORTALS, so the eip sheet, MUI Dialogs (the writing focus
 *     editor), tooltips and the game break area would otherwise all reach this handler.
 *  2. The icon editor is closed (the card must not move under an edit gesture).
 *  3. Then, by where it landed:
 *     - on the front card → always (the pre-surface behaviour: the card's own controls
 *       either stop propagation themselves — SensePicker, WritingSourceWords, EipAddKey —
 *       or are part of the card's press, as before);
 *     - anywhere else in the card frame → never. That is a different card on top (the
 *       game break's card, the out-of-ready-cards card) or the frame showing through a
 *       hidden front (the last card's return, a vacated front);
 *     - on a control outside the card (`SURFACE_EXCLUDE`) → never;
 *     - on bare surface → only while `outsideLive` (no break card, ready-out card, sheet
 *       or covered stack is up, and there is a front card to move).
 *
 * Layer: flp page hook (client). Docs: docs/FLP_CARD_GESTURES.md § "The gesture surface".
 */

/** Controls outside the card that keep their own taps (never start a card gesture). */
const SURFACE_EXCLUDE = [
    "button",
    "a",
    "input",
    "textarea",
    "select",
    "[role='button']",
    ".mobile-demo-more-info-pill",
    // The hint pawn and its bubble (it has its own poke/drag).
    ".hint-pawn",
    // Escape hatch for any later control placed on the study area.
    "[data-card-gesture='off']",
].join(", ");

/** The card frame — everything the card stack draws (FlashCardSection). */
const CARD_FRAME_SELECTOR = ".mobile-demo-card-frame";

interface SurfaceHandlers {
    onTouchStart: (e: React.TouchEvent) => void;
    onTouchEnd: (e: React.TouchEvent) => void;
    onMouseDown: (e: React.MouseEvent) => void;
}

export function useCardGestureSurface({ surfaceRef, frontCardRef, editMode, outsideLive, handlers, onTap, cardsAway = false, pull }: {
    /** The surface element (ContentArea). */
    surfaceRef: React.RefObject<HTMLElement | null>;
    /** The front card's slot element (useCardDrag's `cardRef`). */
    frontCardRef: React.RefObject<HTMLElement | null>;
    editMode: boolean;
    /** Whether a press on bare surface (off the card) may move the front card. */
    outsideLive: boolean;
    /** The active gesture handlers: useCardDrag's, or the writing hook's swipeHandlers. */
    handlers: SurfaceHandlers;
    /** The writing card's tap (submit / send off); undefined on the other worlds. */
    onTap?: () => void;
    /** The cards are pulled off the screen (study group chat): the surface has no card to move. */
    cardsAway?: boolean;
    /**
     * The pull that swaps the cards for the chat box and back (useCardsPullDown). It shares each
     * press the card gets; while the cards are away it alone has the surface, the box included.
     */
    pull?: Pick<SurfaceHandlers, "onTouchStart" | "onMouseDown">;
}) {
    const accepts = useEventCallback((target: EventTarget | null): boolean => {
        if (!(target instanceof Element)) return false;
        const surface = surfaceRef.current;
        if (!surface || !surface.contains(target)) return false;
        if (editMode || cardsAway) return false;
        if (frontCardRef.current?.contains(target)) return true;
        if (target.closest(CARD_FRAME_SELECTOR)) return false;
        if (target.closest(SURFACE_EXCLUDE)) return false;
        return outsideLive;
    });

    /** A press that can only pull the chat box down: the cards are away, and it is on no control. */
    const pullsChat = (target: EventTarget | null) =>
        cardsAway && target instanceof Element && !!surfaceRef.current?.contains(target) && !target.closest(SURFACE_EXCLUDE);

    const onTouchStart = useEventCallback((e: React.TouchEvent) => {
        const forCard = accepts(e.target);
        if (forCard) handlers.onTouchStart(e);
        if (forCard || pullsChat(e.target)) pull?.onTouchStart(e);
    });
    // Same test as the start (a touch's end targets its start element), so a refused
    // press never has its touchend preventDefault'ed — that would kill a button's click.
    const onTouchEnd = useEventCallback((e: React.TouchEvent) => {
        if (accepts(e.target)) handlers.onTouchEnd(e);
    });
    const onMouseDown = useEventCallback((e: React.MouseEvent) => {
        const forCard = accepts(e.target);
        if (forCard) handlers.onMouseDown(e);
        if (forCard || pullsChat(e.target)) pull?.onMouseDown(e);
    });
    const onClick = useEventCallback((e: React.MouseEvent) => {
        if (onTap && accepts(e.target)) onTap();
    });

    return useMemo(
        () => ({ onTouchStart, onTouchEnd, onMouseDown, onClick }),
        [onTouchStart, onTouchEnd, onMouseDown, onClick],
    );
}
