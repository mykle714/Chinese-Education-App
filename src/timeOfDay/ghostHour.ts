import { useState, useSyncExternalStore } from "react";

/**
 * ghostHour.ts — the GHOST HOUR: from 03:00 up to (not including) 05:00 on the device's
 * local clock, the pawns are ghosts (IsoPawn `ghost`; docs/ISO_ART_FRAMEWORK.md § "IsoPawn"
 * → "Ghost"). Both pawn hosts read it: the Deck Tower's pawns (DeckTowerPlatform.tsx) and
 * the flp's hint pawn (HintPawn.tsx).
 *
 * Layer: shared hook (`src/timeOfDay/`), beside the day clock it is the sibling of. It does
 * NOT read useDayClock: the hour is the plain wall-clock hour, not the learner's sunset, and
 * the Sky tester pin (day / night) does not turn it on.
 *
 *   - READ ONCE PER MOUNT (owner's call, 2026-12-14): a pawn never turns into a ghost, or
 *     back, in front of the learner. A page open across 03:00 or 05:00 keeps what it
 *     mounted with; the next visit shows the other.
 *   - TESTER PIN (feature testers only — `useTestingFeatures`): the Deck Tower's GhostToggle
 *     pins it on or off. Stored per device in localStorage like the app's other tester
 *     switches, honoured only when `allowOverride`, and read LIVE (a module store), so a
 *     tester sees the swap the moment the chip is tapped.
 *
 * Depended on by: DeckTowerPlatform.tsx, HintPawn.tsx, GhostToggle.tsx,
 * src/__tests__/ghostHour.test.ts.
 */

/** The ghost hour's first hour (inclusive) and its end (exclusive), local 24-hour clock. */
export const GHOST_HOUR_START = 3;
export const GHOST_HOUR_END = 5;

/** True while `date`'s local hour is in [GHOST_HOUR_START, GHOST_HOUR_END). */
export function isGhostHour(date: Date): boolean {
    const h = date.getHours();
    return h >= GHOST_HOUR_START && h < GHOST_HOUR_END;
}

/** `auto` follows the clock; `on` / `off` pin it. */
export type GhostHourPin = "auto" | "on" | "off";

const PIN_KEY = "deckTower.ghostHourPin";

function readPin(): GhostHourPin {
    try {
        const v = localStorage.getItem(PIN_KEY);
        return v === "on" || v === "off" ? v : "auto";
    } catch {
        return "auto";
    }
}

// ── The pin store ─────────────────────────────────────────────────────────────
// One value for the whole app, read through useSyncExternalStore (as useDayClock's override).
let storedPin: GhostHourPin = readPin();
const listeners = new Set<() => void>();

function subscribePin(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

const getPin = () => storedPin;

function writePin(v: GhostHourPin): void {
    try {
        if (v === "auto") localStorage.removeItem(PIN_KEY);
        else localStorage.setItem(PIN_KEY, v);
    } catch {
        // Storage unavailable — the pin just won't persist past this session.
    }
    storedPin = v;
    listeners.forEach((listener) => listener());
}

/** The tester pin and its setter (GhostToggle). The pin is honoured only by `useGhostHour(true)`. */
export function useGhostHourPin(): [GhostHourPin, (v: GhostHourPin) => void] {
    return [useSyncExternalStore(subscribePin, getPin), writePin];
}

/**
 * Is the pawn a ghost on this mount? The clock is read once, when the caller mounts (see
 * READ ONCE PER MOUNT); a tester's pin, when `allowOverride`, wins and is read live.
 */
export function useGhostHour(allowOverride: boolean): boolean {
    const [byClock] = useState(() => isGhostHour(new Date()));
    const pin = useSyncExternalStore(subscribePin, getPin);
    if (allowOverride && pin !== "auto") return pin === "on";
    return byClock;
}
