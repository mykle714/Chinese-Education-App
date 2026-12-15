import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DiscoverCard } from "../../types";
import type { SortBinsHitTester } from "./SortBins";

/**
 * useBinCardMove — acp's "pick a sorted card back up" gesture (docs/SORT_CARDS_REQUIREMENTS.md
 * § 5.3 "Moving a sorted card"; owner request 2026-12-14).
 *
 * Dragging on a NON-EMPTY bin picks its top card (the last word sorted there this visit)
 * back up. The card snaps off the deck (SortBins hides it via `heldFromBinId`) and follows
 * the finger in iso — the scene's carried card (SortBinsHitTester `carry`), the same one a
 * dock drag shows; there is no flat card (user request 2026-12-14). The ONLY release that does anything is over ANOTHER bin: the page
 * moves the card onto that bin's deck and issues a sort amend (`onMove`). Released
 * anywhere else — the bin it came from, the dock, the sky — the card simply drops back
 * onto its own deck, with no server call. The bin it came from still highlights while
 * the card is over it (its hover ghost included), so a drop there sets the card down
 * from the ghost. An EMPTY bin keeps its toy drag (ToyPlatformDrag).
 *
 * Over any bin the hand-off is the dock drag's (AddCardsPage → DraggableCard): the
 * bin grows, says its sentence, and draws the card as its iso hover ghost
 * (SortBinsHitTester `highlight`) while the carried card fades out; on a drop, clearing the
 * highlight and moving the card land in ONE batched render, which is how the bin knows to
 * set the card down from the ghost.
 *
 * Layer: feature UI hook (`src/features/discover`). Owns only the gesture; the session
 * decks and the amend call stay with the page (`onMove`), which keeps the stacks locally.
 * Pointer moves never re-render the page: the scene writes the carried card's position
 * straight to its element. The page renders only at pickup and release.
 *
 * Depends on: SortBins.tsx (`SortBinsHitTester`, `heldFromBinId`, `pressedBinId`,
 * `onTopCardGrab`). Depended on by: AddCardsPage.tsx.
 */

/** How far (px) the pointer must travel before a press on a bin picks its card up, so a tap does nothing. */
const PICKUP_SLOP_PX = 6;

interface HeldCard {
    card: DiscoverCard;
    fromBinId: string;
}

interface UseBinCardMoveArgs {
    /** The page's session decks, read fresh at pickup and drop (oldest first; the top card is last). */
    decksRef: React.MutableRefObject<Record<string, readonly DiscoverCard[]>>;
    hitTesterRef: React.MutableRefObject<SortBinsHitTester | null>;
    /** Dropped on another bin: move `card` from `fromBinId`'s deck to `toBinId`'s and amend the sort. */
    onMove: (card: DiscoverCard, fromBinId: string, toBinId: string) => void;
    /** The card just left its deck (audio unlock, like a dock pickup). */
    onPickup?: () => void;
}

export function useBinCardMove({ decksRef, hitTesterRef, onMove, onPickup }: UseBinCardMoveArgs) {
    const [held, setHeld] = useState<HeldCard | null>(null);
    // The bin under a press that has not become a drag yet: its top card rises off the
    // deck (SortBins `pressedBinId`) while the finger rests, and settles back if the press
    // ends there. Cleared in the SAME batch as `setHeld` at pickup, so the card leaves the
    // deck at once (it is drawn in the hand from that frame) rather than finishing a lift.
    const [pressedBinId, setPressedBinId] = useState<string | null>(null);
    // The gesture's live state, in a ref: pointer moves must not re-render.
    //   pointerId/start: the press; `held` once past the slop; `target` the bin it is over
    //   (never the bin it came from); `x`/`y` the last pointer position.
    const gesture = useRef<{
        pointerId: number;
        binId: string;
        startX: number;
        startY: number;
        x: number;
        y: number;
        held: HeldCard | null;
        target: string | null;
    } | null>(null);
    // Callbacks through refs so the window listeners (attached once per press) always call
    // the latest ones.
    const onMoveRef = useRef(onMove);
    onMoveRef.current = onMove;
    const onPickupRef = useRef(onPickup);
    onPickupRef.current = onPickup;

    const detach = useRef<(() => void) | null>(null);
    useEffect(() => () => detach.current?.(), []);

    const grabTopCard = useCallback((binId: string, e: React.PointerEvent<SVGGElement>) => {
        if (gesture.current || (e.pointerType === "mouse" && e.button !== 0)) return;
        if ((decksRef.current[binId]?.length ?? 0) === 0) return;
        e.stopPropagation();
        // Capture on the bin's persistent group: the press usually lands on the top card's
        // own shapes, which unmount when the card is lifted off.
        e.currentTarget.setPointerCapture?.(e.pointerId);
        gesture.current = { pointerId: e.pointerId, binId, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, held: null, target: null };
        setPressedBinId(binId);

        const handleMove = (ev: PointerEvent) => {
            const g = gesture.current;
            if (!g || ev.pointerId !== g.pointerId) return;
            g.x = ev.clientX;
            g.y = ev.clientY;
            if (!g.held) {
                if (Math.hypot(g.x - g.startX, g.y - g.startY) < PICKUP_SLOP_PX) return;
                const deck = decksRef.current[g.binId] ?? [];
                const top = deck[deck.length - 1];
                if (!top) return;
                g.held = { card: top, fromBinId: g.binId };
                // One geometry for the whole drag, as the dock's pickup does.
                hitTesterRef.current?.snapshot();
                setHeld(g.held);
                setPressedBinId(null);
                onPickupRef.current?.();
            }
            const over = hitTesterRef.current?.binAt(g.x, g.y) ?? null;
            // The bin it came from highlights too (user request 2026-12-14): the learner
            // sees the card would land back there. Only the release tells the two apart.
            g.target = over;
            hitTesterRef.current?.highlight(g.target, g.held.card);
            // The card in the hand, in iso at the pointer (the scene's carried card).
            hitTesterRef.current?.carry(g.x, g.y, g.held.card);
        };
        const finish = (ev: PointerEvent, cancelled: boolean) => {
            const g = gesture.current;
            if (!g || ev.pointerId !== g.pointerId) return;
            gesture.current = null;
            detach.current?.();
            setPressedBinId(null);
            if (!g.held) return; // a tap or a hold: nothing was picked up, the card settles back
            const target = cancelled ? null : g.target;
            // One batch (a native listener's updates are batched): the highlight clears,
            // the card leaves the hand, and — on a drop — lands on the target's deck,
            // which then sets it down from its hover ghost.
            hitTesterRef.current?.highlight(null);
            hitTesterRef.current?.carry(0, 0, null);
            setHeld(null);
            // Dropped on ANOTHER bin, and the card is still the top of the deck it came
            // from (an Undo or a rollback could have moved it meanwhile). A drop on its own
            // bin is no move and sends no amend: clearing `held` puts the card back on that
            // deck, which sets it down from its hover ghost like any drop.
            const deck = decksRef.current[g.held.fromBinId] ?? [];
            if (target && target !== g.held.fromBinId && deck[deck.length - 1]?.id === g.held.card.id) {
                onMoveRef.current(g.held.card, g.held.fromBinId, target);
            }
        };
        const handleUp = (ev: PointerEvent) => finish(ev, false);
        const handleCancel = (ev: PointerEvent) => finish(ev, true);
        window.addEventListener("pointermove", handleMove);
        window.addEventListener("pointerup", handleUp);
        window.addEventListener("pointercancel", handleCancel);
        detach.current = () => {
            window.removeEventListener("pointermove", handleMove);
            window.removeEventListener("pointerup", handleUp);
            window.removeEventListener("pointercancel", handleCancel);
            detach.current = null;
        };
    }, [decksRef, hitTesterRef]);

    return { heldFromBinId: held?.fromBinId ?? null, pressedBinId, grabTopCard };
}

