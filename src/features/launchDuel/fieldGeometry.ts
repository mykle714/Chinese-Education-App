import { LAUNCH_TUNING, launchFallY, launchFlightAt, launchWordBox, type LaunchWordView } from "../../../server/contracts/launchDuel";
import { PARTITION_Y } from "./launchStyles";

/**
 * Where a word is on the stage, and which word a finger is over — PURE (docs/LAUNCH_GAME.md § 8).
 *
 * A word's coordinates are in the frame of its own side, y growing towards that side's bench. My
 * side maps straight down from the partition; the enemy's is the same thing turned 180°. Its
 * characters stay upright, which is safe because a plain box is unchanged by a half turn.
 *
 * Used by: LaunchField.tsx, LaunchBoard.tsx. Tests: __tests__/fieldGeometry.test.ts.
 */
export function stagePosition(word: LaunchWordView, now: number): { x: number; y: number } {
    let { x, y } = word;
    if (word.motion?.kind === "fly") ({ x, y } = launchFlightAt(word.motion.points, now));
    else if (word.motion) y = launchFallY(word.motion, word.y, now);
    return word.side === "mine"
        ? { x, y: PARTITION_Y + y }
        : { x: LAUNCH_TUNING.fieldWidth - x, y: PARTITION_Y - y };
}

/** Whether the word can be dropped on: on my side and no longer moving. */
export function isPlayable(word: LaunchWordView, now: number): boolean {
    if (word.side !== "mine") return false;
    return word.motion === null || (word.motion.kind === "fall" && now >= word.motion.end);
}

/** How far outside a word's box a finger still counts as on it. */
const REACH = 10;

/** The playable word under a stage point; the nearest centre wins where two are in reach. */
export function wordAt(
    words: readonly LaunchWordView[],
    point: { x: number; y: number },
    now: number
): LaunchWordView | null {
    let best: LaunchWordView | null = null;
    let bestDistance = Infinity;
    for (const word of words) {
        if (!isPlayable(word, now)) continue;
        const at = stagePosition(word, now);
        const { w, h } = launchWordBox(word.text, word.font);
        const dx = point.x - at.x;
        const dy = point.y - at.y;
        // Into the word's own tilted frame.
        const a = (-word.tilt * Math.PI) / 180;
        const lx = dx * Math.cos(a) - dy * Math.sin(a);
        const ly = dx * Math.sin(a) + dy * Math.cos(a);
        if (Math.abs(lx) > w / 2 + REACH || Math.abs(ly) > h / 2 + REACH) continue;
        const distance = Math.hypot(dx, dy);
        if (distance < bestDistance) [best, bestDistance] = [word, distance];
    }
    return best;
}
