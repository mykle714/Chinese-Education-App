import { useCallback, useRef } from "react";

/** A word the run says is worth another look: missed, hinted, or never reached. */
export interface ReviewWord {
    entryKey: string;
    pronunciation: string | null;
}

/**
 * useReviewWords — collects a run's words to review, for the results card
 * (`FlpBreakResults.reviewWords`, docs/FLP_GAME_BREAKS.md § 5b). Each word is kept once, in
 * the order it first went wrong. A ref, not state: nothing shows it until the run is over.
 *
 * Layer: engine (src/games/shared). Used by the game Stages; Memory Map derives its list
 * from the saved outcomes instead.
 */
export function useReviewWords() {
    const wordsRef = useRef(new Map<string, ReviewWord>());
    const note = useCallback((entryKey: string, pronunciation: string | null | undefined) => {
        if (!wordsRef.current.has(entryKey)) wordsRef.current.set(entryKey, { entryKey, pronunciation: pronunciation ?? null });
    }, []);
    const list = useCallback((): ReviewWord[] => [...wordsRef.current.values()], []);
    const reset = useCallback(() => wordsRef.current.clear(), []);
    return { note, list, reset };
}
