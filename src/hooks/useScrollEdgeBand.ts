import { useEffect, useRef, type RefObject } from "react";
import { createWheelGestureReader, isNotchedWheel, wheelPushPx } from "../utils/wheelInput";

/**
 * useScrollEdgeBand — what a vertical scroller's two ENDS do when the learner keeps pulling
 * past them. Each end has a MODE:
 *
 *   "band"   The end GIVES: the scroller stretches off its edge on a rubber band, following
 *            the input with resistance, and springs back on release. Drawn by the app, the
 *            same on every platform and input (owner, 2026-12-07: "all devices should have
 *            the bounce"), in place of the browser's own bounce.
 *   follow   The end is a PAGE BOUNDARY: the pull is handed 1:1 to the caller (`EdgeFollow`
 *            → `move`), which moves the next page in under the finger, and its release
 *            (`release`) decides whether the page change commits. td's pager uses it
 *            between the tower and the cards page (features/deckTower/towerPager.ts).
 *   "off"    Nothing: the scroll just ends there.
 *
 * ── The one rule: only the learner's own PULL drives an end, never momentum ───
 * A fling that coasts into an end simply STOPS there — the scroller's real end, which every
 * browser stops momentum at natively — with no bounce and no page change (owner, 2026-12-07:
 * the drawn bounce on a momentum impact "doesn't interact well with momentum"; removed). An
 * end is driven only by:
 *   1. TOUCH. A finger at an end that keeps pushing past it — whether the drag started there
 *      or reached it mid-drag — drives the end with its extra travel (`over`). Release ends it.
 *   2. WHEEL / TRACKPAD. A GESTURE that STARTED at the end drives it with its deltas; one that
 *      coasted in from further away (a trackpad's momentum tail) never does. Where one gesture
 *      ends and the next begins, and when a gesture has turned into momentum, is read by the
 *      shared `createWheelGestureReader` (src/utils/wheelInput.ts — a quiet gap, a change of
 *      direction, or a speed that rises again after slowing). Released by a quiet gap
 *      (`WHEEL_RELEASE_MS`), by scrolling back the other way, or by the gesture turning into
 *      momentum: the pull was the gesture, the momentum is not.
 *   3. NOTCHED MOUSE WHEEL (`isNotchedWheel`) — no momentum to guard against, so it may drive
 *      an end mid-stream. On a band it stretches per notch; on a page boundary
 *      `FOLLOW_NOTCHES` notches past the end commit the page (`EdgeFollow.commit`) rather than
 *      dragging it in 100px jumps.
 *
 * ── The caller's half of the contract ────────────────────────────────────────
 *   • The scroller sets `overscroll-behavior: none`: no native bounce (iOS, Safari on a Mac)
 *     to stack with the band, and no scroll chaining to an ancestor.
 *   • Nothing else writes the scroller's CSS `translate` (the band's; `transform` stays free).
 *   • An end's mode may change identity every render: it is read through a ref.
 *
 * ── The band's curve ─────────────────────────────────────────────────────────
 * Displacement-driven and saturating, like useScrollStretch's: `BAND_MAX_PX · x / (x +
 * BAND_HALF_PX)` for a push of `x` px — half the maximum at `BAND_HALF_PX`, approaching but
 * never reaching `BAND_MAX_PX` (owner, 2026-12-07: "iOS-like, max ~120px"). One rAF loop
 * eases the shown offset toward a target exponentially (never overshoots); no CSS
 * transition, so it never fights a caller's own `transition`, and `takeOver` can read the
 * exact offset on screen.
 *
 * LAYER: shared client logic (`src/hooks/`). Used by: features/deckTower/DeckTowerPage.tsx
 * (td's two page scrollers: the tower — top a band, where the pull home starts; bottom the
 * page boundary to the cards — and the cards page — top the boundary back, bottom a band) and
 * features/deckTower/home/HomeStage.tsx (the home screen's scroller: top a band, bottom off —
 * the bottom is Enter's pull). Docs: docs/DECK_TOWER.md § "Scrolling: two pages",
 * docs/HOME_SCREEN.md § "Scrolling".
 *
 * `prefers-reduced-motion`: bands are off (the scroll just ends); page boundaries still
 * work, since they are navigation, not decoration.
 */

/** The band never stretches this far, px (its asymptote). */
const BAND_MAX_PX = 120;
/** A push of this many px shows half of `BAND_MAX_PX`. */
const BAND_HALF_PX = 140;
/** Finger travel before the gesture's axis is decided, px. */
const AXIS_LOCK_PX = 6;
/** Within this many px of an end is "at" it. */
const EDGE_EPS_PX = 1;
/** The spring back's time constant, ms (≈95% home in 3τ). */
const RELEASE_TAU_MS = 75;
/** A wheel event's step eases in over this time constant, ms, so a notch does not jolt. */
const WHEEL_STEP_TAU_MS = 30;
/** A quiet wheel gap this long is the wheel's "release", ms. */
const WHEEL_RELEASE_MS = 140;
/** A touch pull's release speed is read over this last stretch of it, ms. */
const RELEASE_SPEED_WINDOW_MS = 100;
/** Notches of a notched mouse wheel past a page boundary that commit the page change. */
const FOLLOW_NOTCHES = 2;

const band = (push: number): number => (BAND_MAX_PX * push) / (push + BAND_HALF_PX);

/** A page boundary end: the pull is the caller's to show (see the file header, "follow"). */
export interface EdgeFollow {
    /** Whether a pull may start now (e.g. not while the pager is already moving). */
    ready: () => boolean;
    /** The learner has pulled `px` (≥ 0) past the end — follow it 1:1. */
    move: (px: number) => void;
    /**
     * The pull let go, `px` (≥ 0) past the end, still moving at `speed` px/ms (> 0 = on past
     * the end, < 0 = back toward it). The caller commits or springs back.
     */
    release: (px: number, speed: number) => void;
    /** Commit outright (a notched wheel's discrete pull). */
    commit: () => void;
}
export type EdgeMode = "band" | "off" | EdgeFollow;

export interface ScrollEdgeBand {
    /**
     * Ends a band at once and returns the offset it showed, px (> 0: stretched down past
     * the top; < 0: up past the bottom). For a caller that carries the stretch on into its
     * own motion (td's pull home → the shift's out phase).
     */
    takeOver: () => number;
}

interface UseScrollEdgeBandOptions {
    enabled: boolean;
    /** The top end's mode. Default "band". */
    top?: EdgeMode;
    /** The bottom end's mode. Default "band". */
    bottom?: EdgeMode;
}

export function useScrollEdgeBand(
    scrollerRef: RefObject<HTMLElement | null>,
    { enabled, top = "band", bottom = "band" }: UseScrollEdgeBandOptions,
): RefObject<ScrollEdgeBand> {
    const handle = useRef<ScrollEdgeBand>({ takeOver: () => 0 });
    // Read through a ref: a follow end is usually a fresh object every render.
    const modes = useRef({ top, bottom });
    modes.current = { top, bottom };

    useEffect(() => {
        const el = scrollerRef.current;
        if (!enabled || !el) return;
        const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

        /** The mode of the end a pull of this sign drives (> 0 the top, < 0 the bottom). */
        const modeFor = (sign: number): EdgeMode => {
            const mode = sign > 0 ? modes.current.top : modes.current.bottom;
            return mode === "band" && reducedMotion ? "off" : mode;
        };
        /** Whether that end may start a pull now. */
        const canStart = (sign: number): boolean => {
            const mode = modeFor(sign);
            return mode === "band" || (mode !== "off" && mode.ready());
        };
        const maxScroll = () => Math.max(0, el.scrollHeight - el.clientHeight);
        const atTop = () => el.scrollTop <= EDGE_EPS_PX;
        const atBottom = () => el.scrollTop >= maxScroll() - EDGE_EPS_PX;

        // ── The band's shown offset and its easing loop ──
        let shown = 0;
        let target = 0;
        let tau = 0;
        let raf = 0;
        let lastFrame = 0;
        const write = () => {
            el.style.translate = Math.abs(shown) < 0.05 ? "" : `0 ${shown.toFixed(2)}px`;
        };
        const frame = (t: number) => {
            const dt = Math.min(64, t - lastFrame);
            lastFrame = t;
            shown = target + (shown - target) * Math.exp(-dt / tau);
            if (Math.abs(shown - target) < 0.3) shown = target;
            write();
            raf = shown === target ? 0 : requestAnimationFrame(frame);
        };
        const ease = (to: number, tauMs: number) => {
            target = to;
            tau = tauMs;
            if (tauMs <= 0) {
                cancelAnimationFrame(raf);
                raf = 0;
                shown = to;
                write();
                return;
            }
            if (!raf) {
                lastFrame = performance.now();
                raf = requestAnimationFrame(frame);
            }
        };
        const springBack = () => ease(0, RELEASE_TAU_MS);

        /** Show a pull of `pull` px (signed: > 0 past the top) on its end. */
        const drive = (pull: number, tauMs: number) => {
            const mode = modeFor(Math.sign(pull));
            if (mode === "band") ease(Math.sign(pull) * band(Math.abs(pull)), tauMs);
            else if (mode !== "off") mode.move(Math.abs(pull));
        };
        /**
         * Let go of a pull on the end `sign` names (> 0 the top), `px` (≥ 0) past it, moving at
         * `speed` px/ms (signed like the pull: > 0 = on past the end).
         */
        const letGo = (sign: number, px: number, speed: number) => {
            const mode = modeFor(sign);
            if (mode === "band") springBack();
            else if (mode !== "off") mode.release(px, speed * sign);
        };

        // ── Touch ──
        let touching = false;
        let startX = 0;
        let startY = 0;
        let lastY = 0;
        let axis: "x" | "y" | null = null;
        // Signed px the finger has pushed past an end: > 0 past the top, < 0 past the bottom.
        let over = 0;
        // Recent (time, over) samples, for the release speed.
        let samples: { t: number; over: number }[] = [];
        const releaseSpeed = (): number => {
            const now = performance.now();
            const recent = samples.filter((s) => now - s.t <= RELEASE_SPEED_WINDOW_MS);
            if (recent.length < 2) return 0;
            const a = recent[0];
            const b = recent[recent.length - 1];
            return b.t > a.t ? (b.over - a.over) / (b.t - a.t) : 0;
        };
        const endTouchPull = () => {
            if (over === 0) return;
            const pull = over;
            const speed = releaseSpeed();
            over = 0;
            samples = [];
            letGo(Math.sign(pull), Math.abs(pull), speed);
        };
        const onTouchStart = (e: TouchEvent) => {
            const t = e.touches[0];
            if (!t || e.touches.length > 1) {
                touching = false;
                endTouchPull();
                return;
            }
            touching = true;
            startX = t.clientX;
            startY = lastY = t.clientY;
            axis = null;
            over = 0;
            samples = [];
            // Grabbing a springing band holds it where it is; the finger takes it from there.
            if (shown !== 0) {
                over = Math.sign(shown) * ((BAND_HALF_PX * Math.abs(shown)) / Math.max(1, BAND_MAX_PX - Math.abs(shown)));
                ease(shown, 0);
            }
        };
        const onTouchMove = (e: TouchEvent) => {
            if (!touching) return;
            const t = e.touches[0];
            if (!t) return;
            const d = t.clientY - lastY;
            lastY = t.clientY;
            if (axis === null) {
                const ax = Math.abs(t.clientX - startX);
                const ay = Math.abs(t.clientY - startY);
                if (Math.max(ax, ay) < AXIS_LOCK_PX) return;
                axis = ax > ay ? "x" : "y";
            }
            if (axis !== "y") return;
            // Already pulling an end, or arriving at one and pushing on past it.
            // A pull in progress keeps its end (on short content both ends are "at" at once).
            const wasSign = Math.sign(over);
            if (over > 0) over = Math.max(0, over + d);
            else if (over < 0) over = Math.min(0, over + d);
            else if (atTop() && d > 0 && canStart(1)) over = d;
            else if (atBottom() && d < 0 && canStart(-1)) over = d;
            else return;
            samples.push({ t: performance.now(), over });
            if (samples.length > 8) samples.shift();
            // Back to 0: the end lets go, and the browser scrolls the content again.
            if (over === 0) {
                letGo(wasSign, 0, 0);
                samples = [];
                return;
            }
            drive(over, 0);
        };
        const onTouchEnd = () => {
            touching = false;
            endTouchPull();
        };

        // ── Wheel / trackpad ──
        let wheelOver = 0;
        let wheelSpeed = 0;
        let streamFromEdge = false;
        let notches = 0;
        // What each event means — a new gesture, momentum — is read in src/utils/wheelInput.ts.
        const gestures = createWheelGestureReader();
        // Set once a gesture's MOMENTUM has let the pull go: the rest of that gesture is ignored
        // until a new one starts (header § 2).
        let spent = false;
        let releaseTimer: ReturnType<typeof setTimeout> | undefined;
        /**
         * Let the wheel's pull go. `speed` is UNSIGNED-by-end: > 0 = still moving on past the
         * end, < 0 = back toward it. `letGo` takes it signed like the pull (> 0 past the top),
         * so it is turned into that frame here — passing it as it was made a bottom-end release
         * read as flicking BACK, and a trackpad flick off the platform always sprang back.
         */
        const endWheelPull = (speed: number) => {
            clearTimeout(releaseTimer);
            if (wheelOver === 0) return;
            const pull = wheelOver;
            wheelOver = 0;
            letGo(Math.sign(pull), Math.abs(pull), speed * Math.sign(pull));
        };
        const onWheel = (e: WheelEvent) => {
            if (e.ctrlKey) return; // a trackpad pinch-zoom, not a scroll
            const reading = gestures.read(wheelPushPx(e, el.clientHeight), e.timeStamp);
            if (!reading) return;
            const { push, sign, newGesture, momentum } = reading;
            const atEdgeForPush = sign > 0 ? atTop() : atBottom();
            const notched = isNotchedWheel(e);
            if (newGesture) {
                // A new gesture: re-read whether it starts at the end, and forget the last one's momentum.
                streamFromEdge = atEdgeForPush;
                spent = false;
                notches = 0;
            }
            if (spent) return;
            wheelSpeed = reading.speed;
            if (wheelOver !== 0 && momentum && !notched) {
                // The finger has lifted and momentum is carrying on: let go, carrying its speed.
                spent = true;
                endWheelPull(wheelSpeed);
                return;
            }
            if (wheelOver !== 0 && sign !== Math.sign(wheelOver)) {
                // Scrolling back the other way: let go at once (the browser scrolls on).
                endWheelPull(-wheelSpeed);
                return;
            }
            // A pull starts only from a finger-driven delta: a gesture that began at the end while
            // the end could not start (the pager mid-glide) must not have its MOMENTUM start one.
            const fingerDriven = notched || !momentum;
            if (wheelOver === 0 && !(atEdgeForPush && (streamFromEdge || notched) && fingerDriven && canStart(sign))) return;
            const mode = modeFor(sign);
            if (notched && mode !== "band" && mode !== "off") {
                // A page boundary under a notched wheel: count notches, then commit.
                notches += 1;
                if (notches >= FOLLOW_NOTCHES) {
                    notches = 0;
                    spent = true;
                    mode.commit();
                }
                return;
            }
            wheelOver += push;
            drive(wheelOver, WHEEL_STEP_TAU_MS);
            clearTimeout(releaseTimer);
            releaseTimer = setTimeout(() => endWheelPull(0), WHEEL_RELEASE_MS);
        };

        handle.current = {
            takeOver: () => {
                const was = shown;
                cancelAnimationFrame(raf);
                raf = 0;
                clearTimeout(releaseTimer);
                over = 0;
                wheelOver = 0;
                shown = target = 0;
                write();
                return was;
            },
        };

        // All passive: the ends only read input; the browser's scroll is never blocked.
        el.addEventListener("touchstart", onTouchStart, { passive: true });
        el.addEventListener("touchmove", onTouchMove, { passive: true });
        el.addEventListener("touchend", onTouchEnd, { passive: true });
        el.addEventListener("touchcancel", onTouchEnd, { passive: true });
        el.addEventListener("wheel", onWheel, { passive: true });
        return () => {
            el.removeEventListener("touchstart", onTouchStart);
            el.removeEventListener("touchmove", onTouchMove);
            el.removeEventListener("touchend", onTouchEnd);
            el.removeEventListener("touchcancel", onTouchEnd);
            el.removeEventListener("wheel", onWheel);
            cancelAnimationFrame(raf);
            clearTimeout(releaseTimer);
            el.style.translate = "";
            handle.current = { takeOver: () => 0 };
        };
    }, [scrollerRef, enabled]);

    return handle;
}

export default useScrollEdgeBand;
