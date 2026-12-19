import { useRef, type TouchEvent as ReactTouchEvent } from "react";

/**
 * useScrollSafeTap — tap handlers for a button that must work WHILE its page is still
 * coasting from a fling (a "back to top" arrow).
 *
 * WHY: on iOS (and Chrome Android) a tap that lands while a scroller is in momentum is
 * spent on STOPPING the scroll, and the `click` never comes. A button wired to `onClick`
 * therefore looks dead mid-scroll: the first tap only brakes the page and a second tap is
 * needed.
 *
 * ⛔ WHERE THE BUTTON STANDS matters more than this hook: it must be OUTSIDE the scroller (a
 * sibling layer over it, or a toolbar beside it). On iOS a touch whose native view is a
 * coasting scroll view makes WebKit's touch recognizer FAIL at touch-down
 * (WKTouchEventsGestureRecognizer.mm → `touchesBegan` → WKContentViewInteraction.mm →
 * `_shouldIgnoreTouchEvent`): the page gets no pointer, touch or click event, so no handler
 * on a button inside the scroller can ever run. A button that must stay in a scroller (it
 * scrolls with the content) still needs a second tap mid-fling on iOS; there this hook only
 * helps elsewhere.
 *
 * HOW: a touch fires on `touchend` instead, provided the finger travelled less than
 * `TAP_SLOP_PX` (a drag that starts on the button is a scroll, not a tap). The `click` that
 * follows a normal (non-momentum) tap is then swallowed so the action runs once. Mouse,
 * keyboard and desktop pens still go through `click` untouched.
 *
 * ⛔ NOT `pointerup` (this hook used it until 2026-12-17, and iOS still needed two taps). A
 * touch that catches a coasting scroller is a native pan from its first moment, and WebKit
 * sends `pointercancel` as soon as a pan on a `touch-action: pan-y` scroller has moved by ANY
 * amount (WebKit's ScrollingTreeScrollingNodeDelegateIOS.mm →
 * `axesToPreventScrollingForPanGestureInScrollView`), so a finger's sub-pixel wobble means
 * `pointerup` may never come. Touch events are not cancelled by that pan on iOS. Chrome Android
 * does send `touchcancel`, but only once a drag has really started scrolling.
 *
 * ⚠️ OPT-IN, not a default for every button: firing on `touchend` means the browser's
 * own `click` comes AFTER the action, so an action that renders something under the finger
 * (a sheet, a popover) could have that trailing click land on the new element. Use it for
 * scroll actions, whose result is never a new tap target.
 *
 * Layer: shared hook. Depended on by: src/components/PageHeader.tsx → `HeaderIconButton`,
 * `HeaderActionChip` (their `scrollSafeTap` prop), used by
 * src/features/flashcards/writingNotebook/WritingNotebookPage.tsx (back to top); and
 * directly by src/components/FloatingCornerPlate.tsx (its `scrollSafeTap` prop: td's cards page up plate).
 * Docs: docs/DECK_TOWER.md § "The cards page"; docs/UX_AND_NAVIGATION.md (touch & scroll).
 */

/** How far a touch may travel between down and up and still count as a tap, px. */
const TAP_SLOP_PX = 10;
/** How long after a touchend-fired tap its trailing `click` is swallowed, ms. */
const CLICK_SWALLOW_MS = 600;

export interface ScrollSafeTapHandlers {
    onTouchStart: (e: ReactTouchEvent) => void;
    onTouchEnd: (e: ReactTouchEvent) => void;
    onTouchCancel: () => void;
    onClick: () => void;
}

export function useScrollSafeTap(onTap: (() => void) | undefined): ScrollSafeTapHandlers {
    // Latest-ref: the handlers read `onTap` at event time, so a re-render mid-press is safe.
    const onTapRef = useRef(onTap);
    onTapRef.current = onTap;
    /** Where the current touch went down, or null when none is in progress. */
    const pressStart = useRef<{ x: number; y: number } | null>(null);
    /** When a touchend last fired the tap — its trailing `click` must not fire it again. */
    const firedAt = useRef(-Infinity);

    return {
        onTouchStart: (e) => {
            // A second finger makes it a gesture, not a tap.
            const touch = e.touches.length === 1 ? e.touches[0] : undefined;
            pressStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
        },
        onTouchEnd: (e) => {
            const start = pressStart.current;
            pressStart.current = null;
            const touch = e.changedTouches[0];
            if (!start || !touch) return;
            if (Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > TAP_SLOP_PX) return;
            firedAt.current = performance.now();
            onTapRef.current?.();
        },
        // The browser took the touch for scrolling: not a tap.
        onTouchCancel: () => {
            pressStart.current = null;
        },
        onClick: () => {
            // The trailing click of a tap touchend already handled (when the browser sends one).
            if (performance.now() - firedAt.current < CLICK_SWALLOW_MS) {
                firedAt.current = -Infinity;
                return;
            }
            onTapRef.current?.();
        },
    };
}
