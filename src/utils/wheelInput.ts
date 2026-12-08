/**
 * Wheel-input helpers shared by the scroll gestures: what a stream of wheel events MEANS.
 *
 * The platform says neither which device sent a wheel event nor whether a finger is still on
 * the trackpad — a trackpad's momentum arrives as more wheel events, with no gap and no flag.
 * Everything here is read from the shape of the stream instead, in one place, so every gesture
 * that reads the wheel agrees on what a "swipe" is.
 *
 * LAYER: shared utility (`src/utils/`), pure — no DOM beyond reading a `WheelEvent`'s fields.
 * Used by: hooks/useScrollEdgeBand.ts (td's page boundaries and the drawn band) and
 * features/deckTower/home/useHomePull.ts (`usePullGesture`: the pull home and Enter). Docs:
 * docs/DECK_TOWER.md § "Scrolling: two pages", docs/HOME_SCREEN.md § "Back to home". Tested:
 * src/__tests__/homePullWheel.test.ts (`isNotchedWheel`), src/__tests__/wheelGesture.test.ts
 * (`createWheelGestureReader`).
 */

/** The legacy `wheelDelta` unit of one mouse-wheel notch (Chrome, Safari, Edge). */
const LEGACY_NOTCH = 120;
/** px per wheel line (`deltaMode` 1, Firefox's mouse wheels). */
const WHEEL_LINE_PX = 16;

/**
 * Whether a wheel event comes from a NOTCHED MOUSE WHEEL rather than a trackpad (whose stream
 * carries momentum). A heuristic — the platform exposes no device type:
 * - `deltaMode` 1 (lines): Firefox's mouse wheels; trackpads report pixels.
 * - The legacy `wheelDeltaY`, still set by Chromium and WebKit: a mouse notch is a non-zero
 *   multiple of 120, while a trackpad reports exactly `-3 × deltaY`, which is excluded even
 *   when it happens to land on a multiple of 120.
 * A misread trackpad only loses the momentum guard; a misread mouse falls back to the
 * pause-then-scroll rule. Neither breaks scrolling.
 */
export function isNotchedWheel(e: WheelEvent): boolean {
    if (e.deltaMode === 1) return true;
    const legacy = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
    if (typeof legacy !== "number" || legacy === 0) return false;
    return legacy % LEGACY_NOTCH === 0 && legacy !== -3 * e.deltaY;
}

/**
 * A wheel event's vertical travel in px, signed the way a PULL past the top counts: > 0 =
 * scrolling up (toward the top, `deltaY` < 0). `pagePx` is one page (`deltaMode` 2).
 */
export function wheelPushPx(e: WheelEvent, pagePx: number): number {
    const unit = e.deltaMode === 1 ? WHEEL_LINE_PX : e.deltaMode === 2 ? pagePx : 1;
    return -e.deltaY * unit;
}

// ── Reading gestures out of a wheel stream ──────────────────────────────────

/** A quiet gap this long starts a new gesture, ms. */
export const WHEEL_STREAM_GAP_MS = 240;
/** This many events in a row, each slower than the last, read as a trackpad's momentum. */
const MOMENTUM_DECAY_RUN = 3;
/** A delta this small (px) counts toward the run too: a momentum tail ends in 1 px steps. */
const MOMENTUM_TAIL_PX = 1.5;
/**
 * A NEW SWIPE inside a running stream: once the stream has slowed, it RISES `RISE_RUN` events
 * in a row — each one's delta AND speed (px/ms) above the last's — to at least `RISE_FACTOR` ×
 * the slowest speed it got, on a delta of at least `RISE_MIN_PX`. Momentum only ever slows, so
 * that is a finger back on the trackpad, ramping up. Why a run of double rises, not one
 * bigger delta: momentum jitters — a long frame carries a bigger delta (coalesced events sum),
 * a late-delivered event shows a faster speed — and a single "rise" read either way restarted
 * the gesture AT the end a fling had just coasted into, so a flick up the cards page sailed on
 * to the tower (owner, 2026-12-07). Each kind of jitter moves only one of the two, and
 * alternates; a finger's ramp moves both, steadily.
 */
const RISE_MIN_PX = 3;
const RISE_FACTOR = 2;
const RISE_RUN = 3;
/** An event's speed is read over its gap from the last one, clamped to this range, ms. */
const WHEEL_DT_MIN_MS = 8;
const WHEEL_DT_MAX_MS = 50;

/** What one wheel event means, as `WheelGestureReader.read` reads it. */
export interface WheelReading {
    /** The event's travel, px, signed like `wheelPushPx` (> 0 = scrolling up). Never 0. */
    push: number;
    /** `Math.sign(push)`. */
    sign: number;
    /** The stream's speed at this event, px/ms (unsigned). */
    speed: number;
    /**
     * This event STARTS a new gesture: after a quiet gap (`WHEEL_STREAM_GAP_MS`), on a change
     * of direction, or on a rising speed (`RISE_*`) — a finger back on the trackpad while the
     * last swipe's momentum is still streaming. Without the last two, rapid swipes back and
     * forth (owner, 2026-12-07: "spamming a trackpad scroll … doesn't work well") never left a
     * gap and were all read as one long stream.
     */
    newGesture: boolean;
    /**
     * The gesture has turned into MOMENTUM: `MOMENTUM_DECAY_RUN` events in a row each slower
     * than the last, or a tail of `MOMENTUM_TAIL_PX` steps. A finger's deltas are uneven;
     * momentum's slow every event. Judged on speed, not delta: frame jitter would break a delta
     * run (`RISE_*`). Stays true for the rest of the gesture until the decay run breaks — callers
     * that act on it once mark the gesture spent themselves.
     */
    momentum: boolean;
}

export interface WheelGestureReader {
    /**
     * Read one wheel event: its `push` (`wheelPushPx`) and its INPUT time, ms (`e.timeStamp` —
     * not arrival: a busy main thread delivers wheel events in bunches, which would read as
     * speed jitter). Returns null for a zero push (it still counts as activity for the gap).
     */
    read: (push: number, time: number) => WheelReading | null;
}

/**
 * One wheel stream's gesture reader: feed it every wheel event on one element, in order. It
 * knows nothing of edges or pages; the caller decides what a gesture does.
 */
export function createWheelGestureReader(): WheelGestureReader {
    let lastAt = -Infinity;
    let lastSign = 0;
    // The last event's speed and |delta|, for the decay run and the rise.
    let lastRate = 0;
    let lastAbs = 0;
    // The slowest speed since the gesture began (Infinity = it has not slowed yet), and the
    // run of double rises above it (`RISE_*`).
    let troughRate = Infinity;
    let riseRun = 0;
    let decayRun = 0;

    return {
        read: (push, time) => {
            const gap = time - lastAt;
            const newStream = gap > WHEEL_STREAM_GAP_MS;
            lastAt = time;
            if (push === 0) return null;
            const sign = Math.sign(push);
            const abs = Math.abs(push);
            const turned = lastSign !== 0 && sign !== lastSign;
            lastSign = sign;
            const rate = abs / Math.max(WHEEL_DT_MIN_MS, Math.min(gap, WHEEL_DT_MAX_MS));
            const prevRate = lastRate;
            if (!newStream && !turned) {
                // A rise must show in BOTH the delta and the speed: frame-length jitter swings the
                // delta alone, delivery jitter the speed alone; a finger's ramp raises both.
                if (abs > lastAbs && rate > lastRate) {
                    if (troughRate !== Infinity) riseRun += 1;
                } else {
                    if (rate < lastRate) troughRate = Math.min(troughRate, rate);
                    riseRun = 0;
                }
            }
            lastRate = rate;
            lastAbs = abs;
            const rose = riseRun >= RISE_RUN && abs >= RISE_MIN_PX && rate >= troughRate * RISE_FACTOR;
            const newGesture = newStream || turned || rose;
            if (newGesture) {
                troughRate = Infinity;
                riseRun = 0;
                decayRun = 0;
            }
            // A gesture's first event has nothing of its own to slow from.
            decayRun = (!newGesture && rate < prevRate) || abs <= MOMENTUM_TAIL_PX ? decayRun + 1 : 0;
            return { push, sign, speed: rate, newGesture, momentum: decayRun >= MOMENTUM_DECAY_RUN };
        },
    };
}
