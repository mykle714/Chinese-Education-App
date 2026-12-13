import { useState } from "react";

/**
 * clockSync.ts — locks a looping CSS animation to the page's clock rather than to the
 * moment its element mounted (docs/ISO_ART_FRAMEWORK.md § "Clock-synced loops").
 *
 * Layer: framework helper (iso). A CSS animation's loop starts when its element first
 * gets the style, so two copies of one drawing that mount at different moments (the
 * Deck Tower's fog in the scene and its spill at the top of the cards page, in two
 * different scrollers) would roll out of step. Giving each copy the negative delay
 * `-(clock + offset) mod period`, read ONCE at mount, puts every copy at the same point
 * of its loop at the same instant, whenever it mounted: at time t its progress is
 * t − mount + (mount + offset) ≡ t + offset (mod period).
 *
 * The clock is `performance.now()`, which shares its origin with the document timeline
 * CSS animations run on. The epoch must be read once per mount (`useMountEpoch`), never
 * per render: re-reading it would change the delay under a running animation and jump it.
 *
 * Depended on by: IsoLevitate.tsx (the bob), IsoFog.tsx (the fog's roll).
 */

/** The clock reading at this component's first render, held for its whole life. */
export function useMountEpoch(): number {
    const [epoch] = useState(() => (typeof performance !== "undefined" ? performance.now() : 0));
    return epoch;
}

/**
 * The (negative) animation-delay, in ms, that puts a `periodMs` loop at
 * `(clock + offsetMs) mod periodMs` — the same phase in every copy that shares `offsetMs`.
 */
export function clockSyncedDelayMs(periodMs: number, epochMs: number, offsetMs = 0): number {
    if (!(periodMs > 0)) return 0;
    const into = (((epochMs + offsetMs) % periodMs) + periodMs) % periodMs;
    return -into;
}
