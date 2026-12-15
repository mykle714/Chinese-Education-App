import { useEffect, useSyncExternalStore } from "react";
import { fetchMonthStickers, type PlacedSticker, type StickerKind } from "../api/stickers";

/**
 * stickerStore — the client's copy of placed stickers, and the "a sticker may be owed" signal
 * (docs/CALENDAR_STICKERS.md § 3c, § 5).
 *
 * LAYER: shared client state (src/stickers). A module store (not React context) for the
 * same reason as minutePoints' stores: its writers (the minute clock, the scene) and its
 * readers (every MonthlyCalendar) sit in unrelated subtrees.
 *
 *   • MONTHS — placements per (language, YYYY-MM), shared by every calendar render, so a
 *     sticker placed in the scene shows on the AccountSheet's calendar without a refetch.
 *   • OWED SIGNAL — a counter bumped when a sticker MAY be owed (the minute clock crossed a
 *     bracket floor, after the server has the minute). The scene host asks the server what
 *     is actually owed; the client never decides it.
 *
 * Depended on by: src/components/MonthlyCalendar.tsx (useMonthStickers),
 * src/stickers/StickerSceneHost.tsx, src/minutePoints/useMinutePoints.ts (noteStickersMaybeOwed).
 */

const months = new Map<string, PlacedSticker[]>();
/** Months with a fetch in flight, so ten calendars mounting at once fetch once. */
const loading = new Set<string>();
let owedSignal = 0;
/** Bumped by td's feature-tester "🔥 Sticker" chip (a rehearsal; see below). */
let rehearsalSignal = 0;
/** What the latest rehearsal asked for (see requestStickerRehearsal). */
let rehearsalKind: StickerKind = "flame";
const listeners = new Set<() => void>();

function emit(): void {
    for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

const monthKey = (language: string, yearMonth: string) => `${language}:${yearMonth}`;

/** Fetch a month into the store (deduplicated while in flight). */
export function loadMonthStickers(language: string, yearMonth: string): void {
    const key = monthKey(language, yearMonth);
    if (loading.has(key)) return;
    loading.add(key);
    fetchMonthStickers(language, yearMonth)
        .then((stickers) => {
            months.set(key, stickers);
            emit();
        })
        .catch((err) => {
            // A calendar with no stickers is still a working calendar; log and move on.
            console.warn("[stickers] failed to load month", yearMonth, err);
        })
        .finally(() => loading.delete(key));
}

/**
 * A month's placements, oldest first (so the newest draws on top), or null until loaded.
 * Fetches on mount and on a language/month change.
 */
export function useMonthStickers(language: string, yearMonth: string): PlacedSticker[] | null {
    const key = monthKey(language, yearMonth);
    useEffect(() => {
        loadMonthStickers(language, yearMonth);
    }, [language, yearMonth]);
    return useSyncExternalStore(subscribe, () => months.get(key) ?? null, () => null);
}

/**
 * Record a placement the server accepted. A flame upgrade comes back with the SAME id (the
 * row is rewritten in place), so it replaces by id and moves to the top of the stack.
 */
export function applyPlacedSticker(language: string, sticker: PlacedSticker): void {
    const key = monthKey(language, sticker.streakDate.slice(0, 7));
    const current = months.get(key) ?? [];
    months.set(key, [...current.filter((s) => s.id !== sticker.id), sticker]);
    emit();
}

/** Say a sticker may be owed (see header). Cheap: the host debounces to one server check. */
export function noteStickersMaybeOwed(): void {
    owedSignal += 1;
    emit();
}

/** The owed signal's counter; a change means "check again". */
export function useStickersOwedSignal(): number {
    return useSyncExternalStore(subscribe, () => owedSignal, () => 0);
}

/** A month's placements if already loaded, read outside React (the rehearsal's erase check). */
export function peekMonthStickers(language: string, yearMonth: string): PlacedSticker[] | null {
    return months.get(monthKey(language, yearMonth)) ?? null;
}

/**
 * Ask the scene host for a REHEARSAL: the scene plays for `kind` on today's cell (a flame
 * at a random tier, or the arena trophy), and the placement is never sent to the server
 * (it vanishes when the board is closed). Test-only — raised by
 * src/features/deckTower/StickerTestChip.tsx.
 */
export function requestStickerRehearsal(kind: StickerKind = "flame"): void {
    rehearsalKind = kind;
    rehearsalSignal += 1;
    emit();
}

/** The kind the latest rehearsal asked for (read by StickerSceneHost on the signal). */
export function peekStickerRehearsalKind(): StickerKind {
    return rehearsalKind;
}

/** The rehearsal request counter; 0 until the first request. */
export function useStickerRehearsalSignal(): number {
    return useSyncExternalStore(subscribe, () => rehearsalSignal, () => 0);
}
