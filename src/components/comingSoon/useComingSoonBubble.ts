import { useCallback, useEffect, useRef, useState } from "react";
import { HINT_MOTION } from "../hintBubble/hintMotion";

/**
 * useComingSoonBubble — when the "Coming soon!" bubble (ComingSoonBubble.tsx) is up, and over
 * which button. A tap on a not-yet-built destination calls `show(key)`; the bubble grows in,
 * holds `COMING_SOON_HOLD_MS`, fades over `HINT_MOTION.popMs`, then unmounts. A second tap
 * (on the same button or another) restarts it from the grow, on the button tapped last.
 *
 * LAYER: shared client hook (state + timers only; renders nothing). Its own module so the
 * bubble file exports only a component (React fast refresh).
 * Used by: src/components/MobileFooter.tsx (Lessons tab), src/features/deckTower/TowerMenuRow.tsx
 * (Word Map key). Docs: docs/UX_AND_NAVIGATION.md, docs/DECK_TOWER.md § "The menu row".
 */

/** How long the bubble stays up before it fades, ms. */
export const COMING_SOON_HOLD_MS = 1400;

export interface ComingSoonBubbleState {
    /** The button the bubble is on (the caller's own key). */
    key: string;
    /** New on every tap: the bubble's React key, so a re-tap remounts it and replays the grow. */
    id: number;
    phase: "in" | "out";
}

export function useComingSoonBubble() {
    const [bubble, setBubble] = useState<ComingSoonBubbleState | null>(null);
    // The pending fade + unmount timers; a re-tap clears them before scheduling its own.
    const timers = useRef<number[]>([]);
    const nextId = useRef(0);

    const clearTimers = () => {
        timers.current.forEach((t) => window.clearTimeout(t));
        timers.current = [];
    };

    const show = useCallback((key: string) => {
        clearTimers();
        const id = ++nextId.current;
        setBubble({ key, id, phase: "in" });
        timers.current.push(
            // Only fade/unmount the bubble THIS tap raised (a newer tap owns its own timers).
            window.setTimeout(() => setBubble((b) => (b && b.id === id ? { ...b, phase: "out" } : b)), COMING_SOON_HOLD_MS),
            window.setTimeout(() => setBubble((b) => (b && b.id === id ? null : b)), COMING_SOON_HOLD_MS + HINT_MOTION.popMs),
        );
    }, []);

    // No timer may fire into an unmounted component.
    useEffect(() => clearTimers, []);

    return { bubble, show };
}
