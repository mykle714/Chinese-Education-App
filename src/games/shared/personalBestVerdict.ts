/**
 * personalBestVerdict — the server's judgement on one finished run, and the words the
 * results card puts to it.
 *
 * Layer: engine (src/games/shared). Pure: no React, no I/O.
 * Produced by `usePersonalBest` → `record`; shown by `PersonalBestLine`.
 * Referenced by: docs/FLP_GAME_BREAKS.md § 5b, docs/WRITING_PRACTICE_REWORK.md § 2a.
 */
import { PERSONAL_BEST_GAMES, type PersonalBestGame } from "../../../server/contracts/personalBests";
import { formatTimeMs } from "../../utils/timeUtils";

export interface PersonalBestVerdict {
    game: PersonalBestGame;
    /** The best after this run: this run's own value when it set one. */
    best: number;
    /** The best this run was up against; null on a first finish. */
    previous: number | null;
    isNewBest: boolean;
}

/** The run beat an earlier one. A first finish sets a best too, but there was nothing to beat. */
export function beatEarlierBest(verdict: PersonalBestVerdict | null): boolean {
    return verdict !== null && verdict.isNewBest && verdict.previous !== null;
}

/** The line under the run's time. It never repeats the time itself. */
export function personalBestText({ game, best, previous, isNewBest }: PersonalBestVerdict): string {
    const isTime = PERSONAL_BEST_GAMES[game].unit === "ms";
    const show = (value: number) => (isTime ? formatTimeMs(value) : String(value));
    if (!isNewBest) return `Personal best ${show(best)}`;
    if (previous === null) return "First finish: the one to beat";
    if (!isTime) return `Beat ${show(previous)}`;
    // Compared in whole seconds, as both times are shown, so the sum always adds up.
    const gainedSeconds = Math.floor(previous / 1000) - Math.floor(best / 1000);
    if (gainedSeconds <= 0) return "by a hair";
    const gained = gainedSeconds < 60 ? `${gainedSeconds}s` : formatTimeMs(gainedSeconds * 1000);
    return `${gained} faster than ${show(previous)}`;
}
