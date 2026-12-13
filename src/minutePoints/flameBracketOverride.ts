import { useSyncExternalStore } from "react";
import { PROGRESS_BRACKETS, type ProgressBracketId } from "../../server/contracts/wire";
import { useTestingFeatures } from "../hooks/useTestingFeatures";

/**
 * flameBracketOverride — the feature-tester switch that pins the header badge's flame to one
 * progress bracket (docs/MINUTE_POINTS_SYSTEM.md § "Bracketed progress" → "Tester override"),
 * so a tester can see the orange, two-tone blue and burning purple flames without studying
 * for 10 or 20 minutes first — or the EMPTY flame (the unlit look: idle grey, and on a study
 * page a drained gauge) without waiting out the activity timeout.
 *
 * Purely a LOOK: it changes which BracketFlame the badge draws (and the flame's ink), never
 * the count, streaks or minute points. A bracket pin keeps the real fill level, and keeps the
 * flame in its bracket colours even when the badge would otherwise go idle grey, because a
 * grey flame would hide the very layers being tested. The empty pin shows the fill drained. The daily banking run ignores it: the run already
 * steps through every bracket on its own.
 *
 * Stored per device in localStorage, like bankingAlwaysPlay and the Deck Tower's sky
 * overrides, behind a tiny external store so the badge (mounted in every page header)
 * re-renders the moment the chip is tapped. Honored only while `useTestingFeatures()` is
 * true, so a stale key on a shared device cannot change a learner's flame.
 *
 * LAYER: client state (per-device store + React binding). Written by
 * src/features/deckTower/FlameBracketToggle.tsx; read by MinutePointsFireBadge.tsx.
 */

/**
 * "live" = no pin (today's real minutes pick the flame); "empty" = the unlit flame; otherwise
 * the pinned bracket.
 */
export type FlameBracketPin = "live" | "empty" | Exclude<ProgressBracketId, "penalty">;

/** What a pin asks the badge to draw: a bracket's flame (at its floor), or the empty one. */
export type PinnedFlame = { kind: "bracket"; minutes: number } | { kind: "empty" };

const STORAGE_KEY = "minutePoints.flameBracketPin";
const PINS: readonly FlameBracketPin[] = ["live", "empty", "lit", "bright", "blazing", "radiant"];

const listeners = new Set<() => void>();

/** The stored pin; anything unreadable or unknown reads as "live". */
export function readFlameBracketPin(): FlameBracketPin {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return PINS.includes(stored as FlameBracketPin) ? (stored as FlameBracketPin) : "live";
    } catch {
        return "live";
    }
}

/** Store the pin and re-render every subscriber in this tab. */
export function writeFlameBracketPin(pin: FlameBracketPin): void {
    try {
        if (pin === "live") localStorage.removeItem(STORAGE_KEY);
        else localStorage.setItem(STORAGE_KEY, pin);
    } catch {
        // Storage blocked: the pin won't persist past this render.
    }
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

/** React binding for the raw pin (the tester chip row). */
export function useFlameBracketPin(): [FlameBracketPin, (pin: FlameBracketPin) => void] {
    const pin = useSyncExternalStore(subscribe, readFlameBracketPin, () => "live" as const);
    return [pin, writeFlameBracketPin];
}

/**
 * What the badge's flame should be drawn as, or null to use the real figure. A bracket pin
 * maps to that bracket's floor (server/contracts/wire.ts → `PROGRESS_BRACKETS`), so the
 * floors stay defined in one place. Null whenever testing features are off.
 */
export function usePinnedFlame(): PinnedFlame | null {
    const testing = useTestingFeatures();
    const [pin] = useFlameBracketPin();
    if (!testing || pin === "live") return null;
    if (pin === "empty") return { kind: "empty" };
    const floor = PROGRESS_BRACKETS.find((bracket) => bracket.id === pin)?.minMinutes;
    return floor === undefined ? null : { kind: "bracket", minutes: floor };
}
