import { useEffect, useLayoutEffect, useRef } from "react";
import { useEventCallback } from "../../../hooks/useEventCallback";
import { swallowNextClick } from "../../../utils/swallowNextClick";
import { CARD_FLICK_WINDOW_MS, CARD_TAP_SLOP } from "../constants";

/**
 * useCardsPullDown — the flp's two panels, the card stack and the study group's chat box, of
 * which one is up and the other is below the screen. Dragging the one that is up down off the
 * bottom brings the other up (docs/STUDY_GROUPS.md § 5a, docs/FLP_CARD_GESTURES.md § "Pulling the
 * cards down").
 *
 * Layer: flp page hook. It owns the slides, not the state: the page holds `open`.
 *
 * ── Sharing a press with the card ──
 * The gesture surface hands each press to the card AND to this hook. This hook decides once, at
 * the first sample past the tap slop: steeply down, the press is a pull and
 * `cancelCardPress` takes it off the card; anything else, it drops out and the card carries on
 * untouched. Deciding once keeps a swipe that sags downward a swipe.
 *
 * ── Imperative ──
 * The slides are written to the panels' styles, like the rest of the flp's gestures: the page's
 * render is too heavy to follow a finger. A panel away is its own height down, in percent, so a
 * resize keeps it away. Both panels reach the bottom of the study area, so that clears it.
 *
 * ── The deck behind ──
 * The Deck Tower's own deck stands right behind the cards (docs/DECK_TOWER.md § "The platform
 * fades"), exactly covered by them. It is not a panel: it is hidden, unseen, as the cards start
 * down and shown again once they are home, so what they uncover is sky.
 */

/** How much steeper than sideways the first movement must be to count as a pull. */
const PULL_STEEPNESS = 2;
/** A pull this long, px, or a flick this fast, px/ms, over at least this far, completes. */
const PULL_COMMIT_PX = 80;
const PULL_FLICK_VELOCITY = 0.5;
const PULL_FLICK_MIN_PX = 24;
/** One panel's slide. Exported for the chat box, which hides itself once it is down. */
export const PANEL_SLIDE_MS = 320;
/** The panel coming up waits this long, so the one going down is seen to leave first. */
const ARRIVE_DELAY_MS = 120;
const SLIDE_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
/** A panel below the screen: past the edge by a little, so its shadow clears too. */
export const PANEL_AWAY = "translateY(calc(100% + 16px))";
/** The chat box up. The cards at home carry no transform at all, as without this feature. */
const CHAT_UP = "translateY(0px)";

export type PullVerdict = "pull" | "not-a-pull" | "undecided";

/** What a press that has moved (`dx`, `dy`) is, `dy` being down. Pure. */
export function judgePull(dx: number, dy: number): PullVerdict {
    if (Math.hypot(dx, dy) < CARD_TAP_SLOP) return "undecided";
    return dy >= Math.abs(dx) * PULL_STEEPNESS ? "pull" : "not-a-pull";
}

/** Whether a pull let go `travel` px down, moving down at `velocity` px/ms, completes. Pure. */
export function pullCompletes(travel: number, velocity: number): boolean {
    // Let go while heading back: they changed their mind.
    if (velocity <= -PULL_FLICK_VELOCITY) return false;
    return travel >= PULL_COMMIT_PX || (velocity >= PULL_FLICK_VELOCITY && travel >= PULL_FLICK_MIN_PX);
}

interface Press {
    x0: number;
    y0: number;
    pulling: boolean;
    /** Recent samples for the release speed: travel down, by event time. */
    recent: { t: number; travel: number }[];
}

export function useCardsPullDown({ slotRef, chatRef, enabled, open, onOpenChange, cancelCardPress, setDeckHidden }: {
    /** The card slot (FlashCardSection `slotRef`), the cards' panel. */
    slotRef: React.RefObject<HTMLElement | null>;
    /** The chat box's panel (StudyGroupChat `panelRef`). Null without a group; it mounts away. */
    chatRef: React.RefObject<HTMLElement | null>;
    /** A press may start a pull. */
    enabled: boolean;
    /** The chat is up and the cards are away. */
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Take the press in progress away from the card, with no verdict. */
    cancelCardPress: () => void;
    /** Hide or show the Deck Tower's deck behind the cards (FlpTowerHost). Stable. */
    setDeckHidden: (hidden: boolean) => void;
}) {
    const pressRef = useRef<Press | null>(null);
    const detachRef = useRef<(() => void) | null>(null);

    /** When the panels come to rest. A pull before then would snatch one from mid-slide. */
    const slidingUntilRef = useRef(0);
    const deckTimerRef = useRef<number | undefined>(undefined);
    const deckHiddenRef = useRef(false);
    const hideDeck = () => {
        window.clearTimeout(deckTimerRef.current);
        if (deckHiddenRef.current) return;
        deckHiddenRef.current = true;
        setDeckHidden(true);
    };
    const showDeck = () => {
        window.clearTimeout(deckTimerRef.current);
        if (!deckHiddenRef.current) return;
        deckHiddenRef.current = false;
        setDeckHidden(false);
    };

    /** Slide both panels to where they rest. `swapping`: the one coming up waits for the other. */
    const settle = (chatUp: boolean, swapping: boolean) => {
        const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
        const delay = swapping ? ARRIVE_DELAY_MS : 0;
        const slide = (panel: HTMLElement | null, up: boolean, home: string) => {
            if (!panel) return;
            panel.style.transition = still ? "none" : `transform ${PANEL_SLIDE_MS}ms ${SLIDE_EASING} ${up ? delay : 0}ms`;
            panel.style.transform = up ? home : PANEL_AWAY;
        };
        slide(slotRef.current, !chatUp, "");
        slide(chatRef.current, chatUp, CHAT_UP);
        slidingUntilRef.current = still ? 0 : performance.now() + PANEL_SLIDE_MS + delay;
        if (chatUp) {
            hideDeck();
        } else if (deckHiddenRef.current) {
            window.clearTimeout(deckTimerRef.current);
            deckTimerRef.current = window.setTimeout(showDeck, still ? 0 : PANEL_SLIDE_MS + delay);
        }
    };

    const drop = () => {
        detachRef.current?.();
        detachRef.current = null;
        pressRef.current = null;
    };

    // Also ends a press that the change interrupted (the visit ending mid-pull).
    useLayoutEffect(() => {
        drop();
        settle(open, true);
        // Only the state moves the panels here; `settle` and `drop` read refs.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);
    useEffect(() => () => {
        detachRef.current?.();
        showDeck();
        // Unmount only; `showDeck` reads refs and the stable `setDeckHidden`.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const begin = (x: number, y: number) => {
        if (!enabled || pressRef.current || performance.now() < slidingUntilRef.current) return false;
        pressRef.current = { x0: x, y0: y, pulling: false, recent: [] };
        return true;
    };

    /** Returns whether the press is (now) a pull. */
    const move = useEventCallback((x: number, y: number, t: number): boolean => {
        const press = pressRef.current;
        if (!press) return false;
        const travel = y - press.y0;
        if (!press.pulling) {
            const verdict = judgePull(x - press.x0, travel);
            if (verdict === "undecided") return false;
            if (verdict === "not-a-pull") {
                drop();
                return false;
            }
            press.pulling = true;
            cancelCardPress();
            if (!open) hideDeck();
        }
        press.recent.push({ t, travel });
        while (press.recent.length > 2 && press.recent[0].t < t - CARD_FLICK_WINDOW_MS) press.recent.shift();
        const panel = open ? chatRef.current : slotRef.current;
        if (panel) {
            panel.style.transition = "none";
            panel.style.transform = `translateY(${Math.max(0, travel)}px)`;
        }
        return true;
    });

    /** Returns whether the press was a pull, so its trailing click can be dropped. */
    const end = useEventCallback((): boolean => {
        const press = pressRef.current;
        drop();
        if (!press?.pulling) return false;
        const first = press.recent[0];
        const last = press.recent[press.recent.length - 1];
        const velocity = last.t > first.t ? (last.travel - first.travel) / (last.t - first.t) : 0;
        // Completing re-renders with the new `open`, whose effect settles the panels.
        if (pullCompletes(last.travel, velocity)) onOpenChange(!open);
        else settle(open, false);
        return true;
    });

    const cancel = useEventCallback(() => {
        const wasPulling = pressRef.current?.pulling ?? false;
        drop();
        if (wasPulling) settle(open, false);
    });

    // Document listeners for the life of the press, as in useCardDrag: they outlive any
    // re-render or remount under the finger, and touchmove is non-passive so it can be prevented.
    const onTouchStart = (e: React.TouchEvent) => {
        const touch = e.changedTouches[0];
        if (!touch || !begin(touch.clientX, touch.clientY)) return;
        const id = touch.identifier;
        const find = (list: TouchList) => Array.from(list).find((t) => t.identifier === id);
        const onMove = (ev: TouchEvent) => {
            const t = find(ev.touches);
            if (t && move(t.clientX, t.clientY, ev.timeStamp) && ev.cancelable) ev.preventDefault();
        };
        const onEnd = (ev: TouchEvent) => {
            if (find(ev.changedTouches) && end() && ev.cancelable) ev.preventDefault();
        };
        const onCancel = (ev: TouchEvent) => {
            if (find(ev.changedTouches)) cancel();
        };
        document.addEventListener("touchmove", onMove, { passive: false });
        document.addEventListener("touchend", onEnd, { passive: false });
        document.addEventListener("touchcancel", onCancel);
        detachRef.current = () => {
            document.removeEventListener("touchmove", onMove);
            document.removeEventListener("touchend", onEnd);
            document.removeEventListener("touchcancel", onCancel);
        };
    };

    const onMouseDown = (e: React.MouseEvent) => {
        if (e.button !== 0 || !begin(e.clientX, e.clientY)) return;
        const onMove = (ev: MouseEvent) => void move(ev.clientX, ev.clientY, ev.timeStamp);
        const onUp = () => {
            if (end()) swallowNextClick();
        };
        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseup", onUp);
        detachRef.current = () => {
            document.removeEventListener("mousemove", onMove);
            document.removeEventListener("mouseup", onUp);
        };
    };

    return { onTouchStart, onMouseDown };
}
