import { useCallback, useEffect, useRef, useState } from "react";
import { fetchCardsSeenToday } from "../../../api/flashcards";
import { CARDS_SEEN_MILESTONE, type CardsSeenToday } from "../../../../server/contracts/wire";
import type { GameBreakPhase } from "./gameBreak/useGameBreak";

/**
 * useCardsSeenMilestone — the flp's every-25 celebration: each time the learner's unique
 * cards seen today (`CardsSeenToday`, any surface) reaches a new multiple of
 * `CARDS_SEEN_MILESTONE`, the flp bursts confetti with a "25 cards seen today!" label.
 *
 * Layer: feature hook (features/flashcards). Holds no server logic: the count is the
 * server's (`FlashcardMarkService.cardsSeenToday`), delivered on each flp mark's response
 * (useWorkingLoop → `onCardsSeenToday`) and, after a game break, by a fresh read.
 *
 * WHERE THE CELEBRATION PLAYS depends on the game break's phase when the milestone is
 * learned:
 *   - no break, or the break's offer card (`title`), or the break going away
 *     (`skipping` / `leaving`): over the card stack, at once (`stackMilestone`). A card
 *     that crosses the line AND opens a break therefore celebrates, then breaks.
 *   - the game is open (`growing` / `playing` / `shrinking`): held, and shown on the
 *     break's results card instead (`breakMilestone`). The game's own marks don't report
 *     the count, so the results card also re-reads it when it lands.
 *   - `results`: straight onto the results card.
 *
 * ONCE PER MILESTONE PER SESSION: the highest milestone reached is remembered, so an
 * undo that dips back under 25 and a re-mark that crosses it again does not celebrate
 * twice. The baseline is read on mount; until it arrives, a count only SETS the
 * baseline (a mark that fast is not realistic, and a missed burst beats a false one).
 * A count from a later streak day (the 04:00 roll-over mid-session) resets the baseline
 * to zero for that day; a stale reply from an earlier day is ignored.
 *
 * Consumers: FlashcardsLearnPage (stack overlay → FlashCardSection's
 * `CardsSeenMilestoneBurst`; results card → GameBreakResultCard's `milestone`).
 * Docs: docs/DECK_TOWER.md § "Cards seen today"; docs/FLP_GAME_BREAKS.md § 5b.
 */

/** Phases in which the game covers the stack: a milestone waits for the results card. */
const GAME_OPEN_PHASES: ReadonlySet<GameBreakPhase> = new Set(["growing", "playing", "shrinking"]);

/** The highest milestone index (count / 25, floored) already reached on `day`. */
export interface MilestoneBaseline {
    day: string;
    reached: number;
}

/**
 * The pure core of `noteSeen`: given what has been celebrated and a fresh count, the new
 * baseline and the milestone to celebrate now (25, 50, …), or null. See the hook's doc
 * for the rules (first count only sets the baseline; later day resets; earlier day ignored).
 */
export function advanceMilestone(
    baseline: MilestoneBaseline | null,
    seen: CardsSeenToday,
): { baseline: MilestoneBaseline; celebrate: number | null } {
    const reached = Math.floor(seen.count / CARDS_SEEN_MILESTONE);
    if (baseline === null) return { baseline: { day: seen.day, reached }, celebrate: null };
    // YYYY-MM-DD compares in date order as a string.
    if (seen.day < baseline.day) return { baseline, celebrate: null };
    const sameDay = seen.day === baseline.day ? baseline : { day: seen.day, reached: 0 };
    if (reached <= sameDay.reached) return { baseline: sameDay, celebrate: null };
    return { baseline: { day: seen.day, reached }, celebrate: reached * CARDS_SEEN_MILESTONE };
}

/** One stack celebration; `key` re-mounts the one-shot burst for each new milestone. */
export interface StackMilestone {
    key: number;
    count: number;
}

export function useCardsSeenMilestone({ language, breakPhase, onReached }: {
    language: string;
    breakPhase: GameBreakPhase;
    /** A new milestone was reached, whenever its celebration plays (the study group's line). */
    onReached?: (count: number) => void;
}): {
    /** Feed every count learned (useWorkingLoop's `onCardsSeenToday`). Stable. */
    noteSeen: (seen: CardsSeenToday) => void;
    stackMilestone: StackMilestone | null;
    /** The milestone to show on the break's results card, or null. */
    breakMilestone: number | null;
} {
    const [stackMilestone, setStackMilestone] = useState<StackMilestone | null>(null);
    const [breakMilestone, setBreakMilestone] = useState<number | null>(null);
    const baselineRef = useRef<MilestoneBaseline | null>(null);
    // A milestone learned while the game was open, waiting for the results card.
    const heldRef = useRef<number | null>(null);
    const phaseRef = useRef(breakPhase);
    phaseRef.current = breakPhase;
    const onReachedRef = useRef(onReached);
    onReachedRef.current = onReached;
    const nonceRef = useRef(0);

    const noteSeen = useCallback((seen: CardsSeenToday) => {
        const { baseline, celebrate: count } = advanceMilestone(baselineRef.current, seen);
        baselineRef.current = baseline;
        if (count === null) return;
        onReachedRef.current?.(count);

        const phase = phaseRef.current;
        if (phase === "results") {
            setBreakMilestone((prev) => Math.max(prev ?? 0, count));
        } else if (GAME_OPEN_PHASES.has(phase)) {
            heldRef.current = Math.max(heldRef.current ?? 0, count);
        } else {
            nonceRef.current += 1;
            setStackMilestone({ key: nonceRef.current, count });
        }
    }, []);

    // The baseline: today's count as the session opens. Re-read when the language
    // changes (a different language is a different count).
    useEffect(() => {
        baselineRef.current = null;
        let live = true;
        fetchCardsSeenToday(language)
            .then((seen) => { if (live && seen) noteSeen(seen); })
            .catch((err) => console.warn("Cards-seen-today baseline read failed:", err));
        return () => { live = false; };
    }, [language, noteSeen]);

    // The results card landed: show what the game held back, then re-read the count to
    // catch the game's own marks (which don't report it).
    useEffect(() => {
        if (breakPhase === "results") {
            const held = heldRef.current;
            heldRef.current = null;
            if (held !== null) setBreakMilestone((prev) => Math.max(prev ?? 0, held));
            let live = true;
            fetchCardsSeenToday(language)
                .then((seen) => { if (live && seen) noteSeen(seen); })
                .catch((err) => console.warn("Cards-seen-today read after a game break failed:", err));
            return () => { live = false; };
        }
        // Cleared only once the stack is back, so the label doesn't vanish off the
        // results card while it is still flying away.
        if (breakPhase === "cards") setBreakMilestone(null);
        return undefined;
    }, [breakPhase, language, noteSeen]);

    return { noteSeen, stackMilestone, breakMilestone };
}
