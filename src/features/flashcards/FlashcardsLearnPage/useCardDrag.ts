import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import {
    CARD_DISMISS_THRESHOLD_VW,
    CARD_DRAG_SENSITIVITY,
    CARD_FLICK_MIN_DISTANCE,
    CARD_FLICK_MIN_VELOCITY,
    CARD_FLICK_WINDOW_MS,
    CARD_TAP_SLOP,
    TOWER_CARD_FLIP_MS,
} from "../constants";
import { DRAG_WASH_CLASS, dismissThresholdPx, dragCardOpacity, dragCardTransform, dragWash, type DragOffset } from "./cardDragPose";

/**
 * The flp card's tap / drag / swipe controller.
 *
 * ── Why the gesture lives in refs (2026-11-17 rewrite) ──
 * The previous version kept the drag in React STATE and classified the release from the
 * last RENDERED dragPosition, with a touchmove listener whose closure was rebuilt on every
 * isDragging change. Recorded real-flp input (docs/FLP_CARD_GESTURES.md § "History") showed what that does on
 * a phone: the flp's render is heavy, so a fast flick's touchmoves arrived before the
 * re-render that "started" the drag and were dropped by a listener still holding
 * isDragging=false, and touchend ran a handler from an equally stale render. 13 of 31 real
 * flicks were lost — read as nothing, or as a tap (shake) — and the learner had to swipe
 * again. Now every sample is recorded synchronously into `gestureRef`, the release is
 * classified from the finger's real lift-off point.
 *
 * ── Why the moves skip React (2026-12-18) ──
 * A move paints the card's pose straight onto its DOM node (`paintDrag`). Held in state, each
 * move re-rendered the whole flp page and the card stack, and (the pose being in `sx`) added a
 * new stylesheet rule per pixel, so the drag dropped frames. `dragPosition` state now changes
 * only at lift-off: the release point for the fly-out, or home. The commit that carries it
 * removes the painted styles, so React's own styles take over from the same pose. Nothing is
 * rendered at finger-down either: that render stood between the press and its first move.
 *
 * ── Release classification (`classifyRelease`) ──
 *   furthest travel < CARD_TAP_SLOP                       → tap
 *   sideways release speed ≥ CARD_FLICK_MIN_VELOCITY and
 *   sideways travel ≥ CARD_FLICK_MIN_DISTANCE             → flick (dismiss toward motion)
 *   |amplified dx| > CARD_DISMISS_THRESHOLD_VW × width    → dismiss (distance, any speed)
 *   otherwise                                             → snap back
 *
 * ── Locks ──
 *  • Flip lock (flipMs after a flip): TAPS are swallowed, so a second tap can't remount
 *    the card mid-flip into a shake; DRAGS are allowed, and cut the flip short: the card
 *    goes straight to its answer face and follows the finger (`settleMotion`).
 *  • Fly-out (isAnimating): the new front card can be tapped to flip, and then dragged,
 *    while the previous card is still flying. A swipe classified during the fly-out is
 *    queued, the card held where it was let go, and fired the moment the fly-out ends (the
 *    working loop refuses a dismiss mid-fly-out). `dragPosition` must not change until then:
 *    the flying card's keyframes start from it.
 *
 * Docs: docs/FLP_CARD_GESTURES.md (rules, thresholds, history), docs/DECK_TOWER.md (the flp).
 */

interface UseCardDragReturn {
    cardRef: React.RefObject<HTMLDivElement | null>;
    /** Where the card was let go (amplified px), or home. NOT live during a drag: see `paintDrag`. */
    dragPosition: DragOffset;
    isFlipped: boolean;
    setIsFlipped: (value: boolean) => void;
    // Full per-card reset (Side 1, not-yet-flipped, hints/shake/flip-lock cleared) for
    // when the SAME card must start over without resetKey (its id) changing — the
    // last card's incorrect return (useWorkingLoop → FlyOut.returnsAlone), a re-deal
    // whose first card is the one already showing, a visit ending. Clearing only
    // isFlipped there would leave hasFlippedCurrentCard stuck true: the card then
    // can't be flipped (so More Info stays greyed) yet can be swiped unseen.
    resetCard: () => void;
    // Puts the (restored) card back on Side 2 — used by mark-undo, which brings a
    // card the user has already flipped back into view. Survives the per-card
    // reset effect that would otherwise force Side 1 (see restoreFlippedRef).
    restoreFlipped: (targetResetKey: number | null) => void;
    hasFlippedCurrentCard: boolean;
    resetDragPosition: () => void;
    /** Drop the press in progress with no verdict, card home: another gesture took it (useCardsPullDown). */
    cancelPress: () => void;
    // Whether the swipe-direction hint labels (← Incorrect / Correct →) should be
    // visible. Toggles on when the user taps an already-flipped card; off on dismiss.
    showSwipeHint: boolean;
    // Whether the "Tap to flip" hint should be visible. Toggles on when the user
    // attempts to drag a card that has not yet been flipped.
    showTapToFlipHint: boolean;
    // Incremented every time we want to (re-)play the card-shake animation. The
    // animated element keys on this value so React re-mounts the keyframe.
    shakeNonce: number;
    handlers: {
        onTouchStart: (e: React.TouchEvent) => void;
        onTouchEnd: (e: React.TouchEvent) => void;
        onMouseDown: (e: React.MouseEvent) => void;
    };
}

/** A position sample of the gesture's tracked finger, on the event-timeStamp clock. */
interface Sample { t: number; x: number; y: number }

/** One press, from finger-down to lift-off. Mutated in place; never rendered. */
interface Gesture {
    /** Touch identifier being followed (null for the mouse). */
    touchId: number | null;
    start: Sample;
    last: Sample;
    /** Furthest raw distance from start reached at any point — the tap test reads this. */
    maxDist: number;
    /** Recent samples for the release-speed estimate (trimmed to the flick window). */
    recent: Sample[];
    /** Whether the card may follow this press (it was flipped when the press began). */
    canDrag: boolean;
    /** The press began inside the flip lock: a tap now is swallowed. */
    inFlipLock: boolean;
}

/** What a drag is painting on: resolved once per press, so a move reads no layout. */
interface DragPaint {
    gesture: Gesture;
    card: HTMLElement;
    wash: HTMLElement | null;
    threshold: number;
}

/** The finger's travel as the card's offset. */
function dragOffsetOf(g: Gesture): DragOffset {
    return {
        x: (g.last.x - g.start.x) * CARD_DRAG_SENSITIVITY,
        y: (g.last.y - g.start.y) * CARD_DRAG_SENSITIVITY,
    };
}

/**
 * Jump every finite animation on the card and inside it to its end: the flip (with its faces'
 * mid-flip hide), a shake, a snap-back still running. A dragged card shows only the finger's
 * motion. `finish()` rather than an inline `transition: none`, because a finished CSS animation
 * stays finished: the shake would restart when the inline style came off. It also fires
 * `transitionend`, which FlashCardSection reads to end its flip window early.
 */
function settleMotion(card: HTMLElement) {
    for (const animation of card.getAnimations({ subtree: true })) {
        // An endless one (a loader, a speaking pulse) has no end to jump to, and may run on.
        if (animation.effect?.getComputedTiming().endTime !== Infinity) animation.finish();
    }
}

type Release =
    | { kind: "tap" }
    | { kind: "dismiss"; direction: "left" | "right" }
    | { kind: "snap" };

/**
 * Decide what a lift-off was. Pure — reads only the gesture and the card width — so the
 * thresholds can be re-checked offline against recorded input (docs/FLP_CARD_GESTURES.md).
 */
export function classifyRelease(g: Pick<Gesture, "start" | "last" | "maxDist" | "recent">, cardWidth: number): Release {
    if (g.maxDist < CARD_TAP_SLOP) return { kind: "tap" };
    const dx = g.last.x - g.start.x;

    // Release speed over the last CARD_FLICK_WINDOW_MS. A finger that paused before
    // lifting has no sample pair inside the window, so its speed reads 0 (not a flick).
    const windowStart = g.last.t - CARD_FLICK_WINDOW_MS;
    const inWindow = g.recent.filter((s) => s.t >= windowStart);
    let vx = 0;
    if (inWindow.length >= 2) {
        const first = inWindow[0];
        const dt = g.last.t - first.t;
        if (dt > 0) vx = (g.last.x - first.x) / dt;
    }
    if (Math.abs(vx) >= CARD_FLICK_MIN_VELOCITY && Math.abs(dx) >= CARD_FLICK_MIN_DISTANCE && Math.sign(vx) === Math.sign(dx)) {
        return { kind: "dismiss", direction: vx < 0 ? "left" : "right" };
    }

    if (Math.abs(dx * CARD_DRAG_SENSITIVITY) > CARD_DISMISS_THRESHOLD_VW * cardWidth) {
        return { kind: "dismiss", direction: dx < 0 ? "left" : "right" };
    }
    return { kind: "snap" };
}

export function useCardDrag(
    isAnimating: boolean,
    onDismiss: (direction: 'left' | 'right') => void,
    // The identity of the card on front — the flp passes its vocab id (null: no card).
    // Flip-tracking resets whenever it changes. An id, NOT the card's position in the
    // loop: a position can stay put while the card under it is swapped (a one-card
    // loop's replacement lands at index 0 again — it arrived flipped, 2026-11-22), and
    // move while the card stays (a removal behind the front re-anchors the index — it
    // un-flipped the card being studied and dropped its drag).
    resetKey: number | null = null,
    // The flip's duration — the lockout below lasts exactly this long. The flp's card is
    // the Deck Tower's, with its slower flip (TOWER_CARD_FLIP_MS).
    flipMs: number = TOWER_CARD_FLIP_MS,
): UseCardDragReturn {
    const cardRef = useRef<HTMLDivElement>(null);

    const [dragPosition, setDragPosition] = useState<DragOffset>({ x: 0, y: 0 });
    const [isFlippedRaw, setIsFlippedRaw] = useState(false);
    // The card (resetKey) the current flip belongs to. A dismiss advances resetKey
    // one render BEFORE the per-card reset effect below clears the flip, so a raw
    // isFlipped reads "flipped" for the incoming card for that one render. That
    // window is not cosmetic: the flp's narration effect derives which face is
    // showing from isFlipped, and a stale `true` made it auto-play the Chinese
    // audio over an English Side 1 (see FlashcardsLearnPage's "TTS narration"
    // effect). Scoping the flip to the card it was made on closes that window
    // without depending on effect ordering.
    const flippedForKeyRef = useRef<number | null | undefined>(undefined);
    const isFlipped = isFlippedRaw && flippedForKeyRef.current === resetKey;

    // Exposed setter — only ever called with `false` (a fresh deck fetch forcing
    // Side 1) or by revealAnswer with `true`, so it keys the flip like a tap does.
    const setIsFlipped = useCallback((value: boolean) => {
        flippedForKeyRef.current = value ? resetKey : undefined;
        hasFlippedRef.current = hasFlippedRef.current || value;
        if (value) setHasFlippedCurrentCard(true);
        setIsFlippedRaw(value);
        // resetKey is read at call time; a stale closure would mis-key the flip.
    }, [resetKey]);
    // Tracks whether the user has flipped the current card at least once.
    // Dragging/dismissing is blocked until this is true. Mirrored in a ref so a press
    // right after a flip sees it before the re-render lands.
    const [hasFlippedCurrentCard, setHasFlippedCurrentCard] = useState(false);
    const hasFlippedRef = useRef(false);
    // Swipe-direction tutorial state: shown after a "wasted" tap on a flipped card.
    const [showSwipeHint, setShowSwipeHint] = useState(false);
    // Flip tutorial state: shown after a "wasted" drag on a not-yet-flipped card.
    const [showTapToFlipHint, setShowTapToFlipHint] = useState(false);
    const [shakeNonce, setShakeNonce] = useState(0);

    // Flip lock: true for `flipMs` after a flip (see the header). A ref so the press
    // handlers read it synchronously.
    const flipLockRef = useRef(false);
    const flipLockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Holds the resetKey that restoreFlipped() is restoring for, so the per-card
    // reset effect can land on Side 2 instead of Side 1 for exactly that card.
    // Undo usually changes resetKey (the restored card's id) and restores the flip
    // in the same batch, so the reset effect runs afterwards and would otherwise
    // clobber the restored flip back to Side 1. When the restored card is the one
    // already showing (no key change, so no effect), restoreFlipped clears it itself.
    // `undefined` = no restore pending (null is a real key: no card).
    const restoreFlippedForKeyRef = useRef<number | null | undefined>(undefined);

    // The press in progress, or null. See `Gesture`.
    const gestureRef = useRef<Gesture | null>(null);
    // The inline styles the current (or just-ended) drag has put on the card, or null.
    const dragPaintRef = useRef<DragPaint | null>(null);
    // Detaches the document listeners of the press in progress.
    const detachRef = useRef<(() => void) | null>(null);
    // A swipe classified during the previous card's fly-out, fired when it ends. The card stays
    // painted at `offset`, its release point, until then.
    const pendingDismissRef = useRef<{ direction: 'left' | 'right'; offset: DragOffset } | null>(null);

    // Latest-render values for the document listeners, which are bound once per press.
    const liveRef = useRef({ isAnimating, onDismiss, resetKey, flipMs });
    liveRef.current = { isAnimating, onDismiss, resetKey, flipMs };

    // Take the drag's inline styles off the card, handing it back to React's own.
    const clearPaint = useCallback(() => {
        const paint = dragPaintRef.current;
        if (!paint) return;
        dragPaintRef.current = null;
        for (const prop of ["transform", "transition", "opacity", "will-change"]) paint.card.style.removeProperty(prop);
        for (const prop of ["background-color", "opacity"]) paint.wash?.style.removeProperty(prop);
    }, []);

    // Drop the press in progress, and any queued swipe, without a verdict.
    const abandonGesture = useCallback(() => {
        detachRef.current?.();
        detachRef.current = null;
        gestureRef.current = null;
        pendingDismissRef.current = null;
        clearPaint();
    }, [clearPaint]);

    // Perform the one-way Side 1 → Side 2 flip and arm the lockout.
    const beginFlip = useCallback(() => {
        const { resetKey: key, flipMs: ms } = liveRef.current;
        flippedForKeyRef.current = key;
        hasFlippedRef.current = true;
        setIsFlippedRaw(true);
        setHasFlippedCurrentCard(true);
        setShowTapToFlipHint(false);
        flipLockRef.current = true;
        if (flipLockTimer.current) clearTimeout(flipLockTimer.current);
        flipLockTimer.current = setTimeout(() => {
            flipLockRef.current = false;
        }, ms);
    }, []);

    // Put the card straight onto Side 2 without the tap-to-flip gate. Used when a
    // card the user already flipped is brought back into view (mark-undo): the
    // user has seen the answer, so re-hiding it behind Side 1 would be wrong —
    // and hasFlippedCurrentCard must be true or the card couldn't be swiped again.
    const restoreFlipped = useCallback((targetResetKey: number | null) => {
        // An undo queued during a fly-out can land on a press or a queued swipe made on the
        // card it replaces; neither may carry over to the restored one.
        abandonGesture();
        // The restored card is already the one showing (e.g. a one-card loop's
        // incorrect return, undone): resetKey will not change, so no reset effect is
        // coming to consume the marker — clear what it would have cleared, now.
        // Otherwise a stale marker would later spare that card's next arrival its reset.
        if (liveRef.current.resetKey === targetResetKey) {
            restoreFlippedForKeyRef.current = undefined;
            setShowSwipeHint(false);
            setShowTapToFlipHint(false);
            setShakeNonce(0);
            flipLockRef.current = false;
            if (flipLockTimer.current) clearTimeout(flipLockTimer.current);
        } else {
            restoreFlippedForKeyRef.current = targetResetKey;
        }
        flippedForKeyRef.current = targetResetKey;
        hasFlippedRef.current = true;
        setIsFlippedRaw(true);
        setHasFlippedCurrentCard(true);
    }, [abandonGesture]);

    // `dragPosition` is already home during a drag (or is the flying card's), so taking the
    // painted styles off is all it takes to send the card back.
    const cancelPress = abandonGesture;

    // Hand the card back to React once its drag is over. A layout effect, so the painted
    // styles go in the same commit that brings the release state: no frame shows the card
    // home early, and a snap-back's transition starts from the painted pose. The end of the
    // PREVIOUS card's fly-out resets dragPosition too; a card being dragged, or held for its
    // queued swipe, keeps its paint through that.
    useLayoutEffect(() => {
        if (gestureRef.current || pendingDismissRef.current) return;
        clearPaint();
    }, [dragPosition, clearPaint]);

    // Clear timers and listeners on unmount.
    useEffect(() => () => {
        if (flipLockTimer.current) clearTimeout(flipLockTimer.current);
        detachRef.current?.();
    }, []);

    // Reset flip-tracking whenever the card changes. New cards always start on
    // Side 1 (isFlipped=false). The one exception is an undo restore (restoreFlipped).
    //
    // `resetCard` is the same reset for the non-undo case, also exposed so the working
    // loop can run it when it swaps the card WITHOUT changing resetKey (see the
    // UseCardDragReturn docblock). Refs + state setters only, so its identity is stable.
    const resetCard = useCallback(() => {
        restoreFlippedForKeyRef.current = undefined;
        hasFlippedRef.current = false;
        setHasFlippedCurrentCard(false);
        flippedForKeyRef.current = undefined;
        setIsFlippedRaw(false);
        setShowSwipeHint(false);
        setShowTapToFlipHint(false);
        setShakeNonce(0);
        // A press begun on the replaced card must not flip or dismiss the new one.
        // (A press begun on the NEW card during its predecessor's fly-out starts after
        // this runs — the reset fires on the render that advanced resetKey.)
        abandonGesture();
        flipLockRef.current = false;
        if (flipLockTimer.current) clearTimeout(flipLockTimer.current);
    }, [abandonGesture]);

    useEffect(() => {
        if (restoreFlippedForKeyRef.current === resetKey) {
            // Undo restore: restoreFlipped already put this card on Side 2; only the
            // transient hints and any flip lock need clearing.
            restoreFlippedForKeyRef.current = undefined;
            setShowSwipeHint(false);
            setShowTapToFlipHint(false);
            setShakeNonce(0);
            flipLockRef.current = false;
            if (flipLockTimer.current) clearTimeout(flipLockTimer.current);
            return;
        }
        resetCard();
    }, [resetKey, resetCard]);

    // A swipe made during the fly-out fires the moment the fly-out ends.
    useEffect(() => {
        if (isAnimating || !pendingDismissRef.current) return;
        const { direction, offset } = pendingDismissRef.current;
        pendingDismissRef.current = null;
        setShowSwipeHint(false);
        // Same batch as the dismiss: the card flies from where it has been held.
        setDragPosition(offset);
        onDismiss(direction);
    }, [isAnimating, onDismiss]);

    // Read the card's rendered pixel width at evaluation time (the frame is capped on
    // desktop, so window.innerWidth would over-size the threshold).
    const getCardWidth = () => cardRef.current?.offsetWidth ?? window.innerWidth;

    // ── The press, input-agnostic ──────────────────────────────────────────────────────
    const begin = (x: number, y: number, t: number, touchId: number | null): boolean => {
        if (gestureRef.current) return false; // a second finger; keep following the first
        if (pendingDismissRef.current) return false; // already swiped, waiting to fly
        const canDrag = hasFlippedRef.current;
        const s = { t, x, y };
        gestureRef.current = {
            touchId,
            start: s,
            last: s,
            maxDist: 0,
            recent: [s],
            canDrag,
            inFlipLock: flipLockRef.current,
        };
        return true;
    };

    // Put the card at the finger, with no React render (see the header).
    const paintDrag = (g: Gesture) => {
        const card = cardRef.current;
        if (!card) return;
        let paint = dragPaintRef.current;
        if (paint?.gesture !== g || paint.card !== card) {
            paint = {
                gesture: g,
                card,
                wash: card.querySelector<HTMLElement>(`.${DRAG_WASH_CLASS}`),
                threshold: dismissThresholdPx(card),
            };
            dragPaintRef.current = paint;
            card.style.transition = "none";
            // Its own compositor layer for the drag, so a move shifts pixels already painted.
            card.style.willChange = "transform, opacity";
        }
        const offset = dragOffsetOf(g);
        card.style.transform = dragCardTransform(offset);
        card.style.opacity = String(dragCardOpacity(offset));
        if (paint.wash) Object.assign(paint.wash.style, dragWash(offset, paint.threshold));
    };

    const move = (x: number, y: number, t: number) => {
        const g = gestureRef.current;
        if (!g) return;
        const s = { t, x, y };
        g.last = s;
        g.recent.push(s);
        // Keep a little more than the flick window; the classifier filters exactly.
        while (g.recent.length > 2 && g.recent[0].t < t - CARD_FLICK_WINDOW_MS * 2) g.recent.shift();
        const dist = Math.hypot(x - g.start.x, y - g.start.y);
        // The sample that makes the press a drag, not a tap. A tap leaves a flip running.
        const becomesDrag = g.maxDist < CARD_TAP_SLOP && dist >= CARD_TAP_SLOP;
        if (dist > g.maxDist) g.maxDist = dist;
        if (!g.canDrag) return;
        if (becomesDrag && cardRef.current) {
            settleMotion(cardRef.current);
            flipLockRef.current = false;
        }
        paintDrag(g);
    };

    const end = (x: number, y: number, t: number) => {
        const g = gestureRef.current;
        if (!g) return;
        move(x, y, t);
        detachRef.current?.();
        detachRef.current = null;
        gestureRef.current = null;

        const release = classifyRelease(g, getCardWidth());

        // Card not yet flipped: a tap flips it, anything else is a swipe attempt
        // (shake + "Tap to flip" hint).
        if (!g.canDrag) {
            if (release.kind === "tap") {
                if (!hasFlippedRef.current) beginFlip();
            } else {
                setShakeNonce((n) => n + 1);
                setShowTapToFlipHint(true);
            }
            return;
        }

        // The previous card is still flying (see "Locks"): no new dragPosition, no remount.
        if (liveRef.current.isAnimating) {
            if (release.kind === "dismiss") {
                pendingDismissRef.current = { direction: release.direction, offset: dragOffsetOf(g) };
            } else {
                clearPaint();
            }
            return;
        }

        if (release.kind === "tap") {
            setDragPosition({ x: 0, y: 0 });
            // Inside the flip lock a tap is swallowed: a shake would remount the card
            // (key=`front-${shakeNonce}`) and cut the flip short.
            if (g.inFlipLock) return;
            // Tap on an already-flipped card: shake it and show the ← Incorrect /
            // Correct → hint labels.
            setShakeNonce((n) => n + 1);
            setShowSwipeHint(true);
        } else if (release.kind === "dismiss") {
            // Fly out from the real lift-off point. The parent resets it after the fly-out.
            setDragPosition(dragOffsetOf(g));
            setShowSwipeHint(false);
            liveRef.current.onDismiss(release.direction);
        } else {
            setDragPosition({ x: 0, y: 0 });
        }
    };

    // ── Touch ──────────────────────────────────────────────────────────────────────────
    // Only touchstart is a React handler. move/end/cancel are DOCUMENT listeners bound for
    // the life of the press: they can't go stale with a render, they survive the card's
    // element being remounted or re-slotted, and touchmove is non-passive so
    // preventDefault() actually stops a scroll.
    const handleTouchStart = (e: React.TouchEvent) => {
        const touch = e.changedTouches[0];
        if (!touch) return;
        if (!begin(touch.clientX, touch.clientY, e.timeStamp, touch.identifier)) return;
        const id = touch.identifier;
        const find = (list: TouchList) => {
            for (let i = 0; i < list.length; i++) if (list[i].identifier === id) return list[i];
            return null;
        };
        const onMove = (ev: TouchEvent) => {
            const tp = find(ev.touches);
            if (!tp) return;
            if (ev.cancelable) ev.preventDefault();
            move(tp.clientX, tp.clientY, ev.timeStamp);
        };
        const onEnd = (ev: TouchEvent) => {
            const tp = find(ev.changedTouches);
            if (!tp) return;
            // Stop the browser from firing synthetic mouse events (mousedown/click) after
            // this touch, which would double-flip. Non-cancelable when the touch became a
            // scroll — then there are no synthetic events to suppress.
            if (ev.cancelable) ev.preventDefault();
            end(tp.clientX, tp.clientY, ev.timeStamp);
        };
        const onCancel = (ev: TouchEvent) => {
            if (!find(ev.changedTouches)) return;
            // The OS took the touch (a system gesture, an alert): no verdict, card home.
            cancelPress();
        };
        const opts = { passive: false } as AddEventListenerOptions;
        document.addEventListener('touchmove', onMove, opts);
        document.addEventListener('touchend', onEnd, opts);
        document.addEventListener('touchcancel', onCancel);
        detachRef.current = () => {
            document.removeEventListener('touchmove', onMove, opts);
            document.removeEventListener('touchend', onEnd, opts);
            document.removeEventListener('touchcancel', onCancel);
        };
    };

    // The release is handled by the document listener above; this only keeps the
    // synthetic-mouse suppression for a touch whose start was refused (e.g. mid-fly-out).
    const handleTouchEnd = (e: React.TouchEvent) => {
        if (e.cancelable) e.preventDefault();
    };

    // ── Mouse (desktop) ────────────────────────────────────────────────────────────────
    // Same press model; move/up are document listeners so a fast drag can't outrun the
    // card and lose the gesture.
    const handleMouseDown = (e: React.MouseEvent) => {
        if (e.button !== 0) return;
        if (!begin(e.clientX, e.clientY, e.timeStamp, null)) return;
        const onMove = (ev: MouseEvent) => move(ev.clientX, ev.clientY, ev.timeStamp);
        const onUp = (ev: MouseEvent) => end(ev.clientX, ev.clientY, ev.timeStamp);
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
        detachRef.current = () => {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
        };
    };

    const resetDragPosition = useCallback(() => setDragPosition({ x: 0, y: 0 }), []);

    return {
        cardRef,
        dragPosition,
        isFlipped,
        setIsFlipped,
        resetCard,
        restoreFlipped,
        hasFlippedCurrentCard,
        showSwipeHint,
        showTapToFlipHint,
        shakeNonce,
        resetDragPosition,
        cancelPress,
        handlers: {
            onTouchStart: handleTouchStart,
            onTouchEnd: handleTouchEnd,
            onMouseDown: handleMouseDown,
        },
    };
}
