/**
 * reactions — the study group's reaction set, in menu order (owner, 2026-12-17;
 * docs/STUDY_GROUPS.md § 5b). The id is what the room socket will carry; the emoji is the
 * phone's own glyph.
 *
 * Layer: feature data (pure). Depended on by: memberGesture.ts, StudyGroupReactionButton.tsx,
 * StudyGroupStack.tsx, useFakeMemberChatter.ts.
 */
export const STUDY_GROUP_REACTIONS = [
    { id: "wave", emoji: "👋", label: "Wave" },
    { id: "thumbs-up", emoji: "👍", label: "Thumbs up" },
    { id: "heart", emoji: "❤️", label: "Heart" },
    { id: "laugh", emoji: "😂", label: "Laugh" },
    { id: "party", emoji: "🎉", label: "Party" },
    { id: "bicep", emoji: "💪", label: "Strong" },
    { id: "cry", emoji: "😭", label: "Cry" },
    { id: "sleepy", emoji: "😴", label: "Sleepy" },
    { id: "fire", emoji: "🔥", label: "Fire" },
    { id: "confused", emoji: "😕", label: "Confused" },
] as const;

export type StudyGroupReactionId = (typeof STUDY_GROUP_REACTIONS)[number]["id"];

const EMOJI_BY_ID = new Map<string, string>(STUDY_GROUP_REACTIONS.map((r) => [r.id, r.emoji]));

/** The reaction's glyph, or null for an id this client does not know (a newer sender). */
export function reactionEmoji(id: string): string | null {
    return EMOJI_BY_ID.get(id) ?? null;
}

/**
 * Which reaction a finger at (`x`, `y`) is on, or -1. The row is split into equal cells. The
 * finger may ride a little ABOVE the row (it covers what it points at) but only just below it:
 * the button it came from is there, and letting go on that must pick nothing.
 */
const REACH_ABOVE_PX = 48;
const REACH_BELOW_PX = 4;
export function reactionIndexAt(
    x: number,
    y: number,
    row: { left: number; right: number; top: number; bottom: number },
    count: number = STUDY_GROUP_REACTIONS.length,
): number {
    if (x < row.left || x >= row.right || y < row.top - REACH_ABOVE_PX || y > row.bottom + REACH_BELOW_PX) return -1;
    return Math.min(count - 1, Math.floor(((x - row.left) / (row.right - row.left)) * count));
}
