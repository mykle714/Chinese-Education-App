import { useCallback, useEffect, useRef } from "react";
import { useAuth } from "../../AuthContext";
import { fetchPersonalBests, submitPersonalBest, type PersonalBestGame } from "../../api/personalBests";
import type { PersonalBestVerdict } from "./personalBestVerdict";

/**
 * usePersonalBest — one game mode's personal best (docs/WRITING_PRACTICE_REWORK.md § 2a).
 *
 * `record(value)` submits a finished run and resolves to the server's verdict: the best now,
 * the best before, and whether this run set it (direction per game,
 * server/contracts/personalBests.ts). A run is submitted once; a repeat call gets the same
 * promise. It never rejects: if the submit fails it falls back to the best loaded when the
 * game opened, or null when there is none to show.
 *
 * Keyed on `isAuthenticated`, never the token (CLAUDE.md "Never reload on token refresh").
 *
 * Consumers: Word Search, Match Speed, Speed Reading, Writing Grid, Superposition. Each
 * hands the promise to the flp's results card (`FlpBreakResults.personalBest`).
 */
export function usePersonalBest(game: PersonalBestGame, mode: string | number | null | undefined) {
    const { user, isAuthenticated } = useAuth();
    const language = user?.selectedLanguage ?? "zh";
    const modeKey = mode === null || mode === undefined ? null : String(mode);

    /** The stored best as the game opened; only the failed-submit fallback reads it. */
    const loadedBestRef = useRef<number | null>(null);
    /** This run's submit, so an effect that re-runs cannot record it twice. */
    const recordedRef = useRef<Promise<PersonalBestVerdict | null> | null>(null);

    useEffect(() => {
        loadedBestRef.current = null;
        recordedRef.current = null;
        if (!isAuthenticated || !modeKey) return;
        let cancelled = false;
        fetchPersonalBests(language, game)
            .then((rows) => {
                if (!cancelled) loadedBestRef.current = rows.find((r) => r.mode === modeKey)?.bestValue ?? null;
            })
            .catch(() => { /* non-fatal: it is only the fallback */ });
        return () => {
            cancelled = true;
        };
    }, [isAuthenticated, language, game, modeKey]);

    const record = useCallback(
        (value: number): Promise<PersonalBestVerdict | null> => {
            if (!isAuthenticated || !modeKey) return Promise.resolve(null);
            recordedRef.current ??= submitPersonalBest(language, game, modeKey, value)
                .then((res): PersonalBestVerdict => ({
                    game,
                    best: res.best.bestValue,
                    previous: res.previousValue,
                    isNewBest: res.isNewBest,
                }))
                .catch((err) => {
                    console.warn(`[PersonalBest] submit failed (${game}/${modeKey})`, err);
                    const best = loadedBestRef.current;
                    return best === null ? null : { game, best, previous: best, isNewBest: false };
                });
            return recordedRef.current;
        },
        [isAuthenticated, language, game, modeKey],
    );

    return { record };
}
