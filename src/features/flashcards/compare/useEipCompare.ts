import { useCallback, useState } from "react";
import { clearAllSegmentSelections } from "../../../utils/segmentSelectionOwner";
import type { LongDefinitionPart, VocabEntry } from "../../../types";
import { EMPTY_COMPARE_STATE, activeSearchSlot, type CompareSlot, type CompareState } from "./compareState";
import { useCompareSwap, type ComparePhase } from "./useCompareSwap";

/**
 * useEipCompare — Compare as a MODE of the eip (docs/WORD_COMPARE_FEATURE.md): whether the
 * panel is showing its compare face, the two words and their comparison, and the swap motion.
 *
 * STATE RESETS ON EVERY OPEN (decided 2026-09-04): `open` seeds slot A with the word the panel
 * is showing and clears the rest. Re-comparing a pair costs nothing, because
 * `word_comparison_cache` serves it. The state lives as long as the open eip, so closing the
 * sheet ends it too.
 *
 * Layer: feature hook (src/features/flashcards/compare). Depended on by: InfoCardSection.
 */
export function useEipCompare() {
    const [phase, setPhase] = useState<ComparePhase>("closed");
    const [state, setState] = useState<CompareState>(EMPTY_COMPARE_STATE);
    // The slot the learner tapped to fill or replace — search mode is always their choice;
    // nothing opens it on its own (activeSearchSlot).
    const [requestedSlot, setRequestedSlot] = useState<CompareSlot | null>(null);

    const settle = useCallback(() => {
        setPhase(prev => (prev === "opening" ? "open" : prev === "closing" ? "closed" : prev));
    }, []);
    const swap = useCompareSwap(phase, settle);

    const open = useCallback((entry: VocabEntry) => {
        // Segment popups are Poppers anchored in viewport space: they would float over the swap.
        clearAllSegmentSelections();
        setState({ ...EMPTY_COMPARE_STATE, slotA: entry });
        setRequestedSlot(null);
        setPhase("opening");
    }, []);

    const { comparePaneRef } = swap;
    const close = useCallback(() => {
        clearAllSegmentSelections();
        // Put the keyboard away now, not when the search unmounts at the end of the swap.
        const focused = document.activeElement;
        if (focused instanceof HTMLElement && comparePaneRef.current?.contains(focused)) focused.blur();
        setPhase(prev => (prev === "closed" ? prev : "closing"));
    }, [comparePaneRef]);

    // A slot keycap is a 2-state latch: tapping an UP key presses it down and opens the
    // search for that slot (releasing the other key, if it was down); tapping the DOWN key
    // pops it back up and puts the search away.
    const pressSlot = useCallback((slot: CompareSlot) => {
        setRequestedSlot(prev => (prev === slot ? null : slot));
    }, []);

    // A word picked from the search. Filling or replacing either slot invalidates the
    // paragraph — it described the OLD pair — and releases the key, so the shelf shows the
    // new comparison (or the hint, while the other slot is still empty).
    const pick = useCallback((slot: CompareSlot, entry: VocabEntry) => {
        setState(prev => ({
            ...prev,
            [slot === "A" ? "slotA" : "slotB"]: entry,
            comparison: null,
            comparisonParts: null,
        }));
        setRequestedSlot(null);
    }, []);

    const setResult = useCallback((comparison: string | null, comparisonParts: LongDefinitionPart[] | null) => {
        setState(prev => ({ ...prev, comparison, comparisonParts }));
    }, []);

    return {
        phase,
        /** The compare face is showing, or on its way in. */
        active: phase === "opening" || phase === "open",
        swapping: phase === "opening" || phase === "closing",
        state,
        searchSlot: activeSearchSlot(state, requestedSlot),
        open,
        close,
        pressSlot,
        pick,
        setResult,
        swap,
    };
}
