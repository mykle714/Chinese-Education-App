/**
 * memberGesture — what one study-group member's flp can tell the others: what their top card
 * does, and the reactions they send. Chat lines are roomFeed.ts's.
 * The fake members (useFakeMembers) produce these today; the room socket will carry the same
 * shapes (docs/STUDY_GROUPS.md § 4, § 7), so the drawing side does not change when it lands.
 *
 * Layer: feature types. Depended on by: StudyGroupStack, StudyGroupArea, useFakeMembers.
 */
import type { StudyGroupReactionId } from "./reactions";

export type SwipeDirection = "left" | "right";

export type MemberGesture =
    | { type: "flip" }
    /**
     * The card's offset from rest, both ways, as fractions of the sender's card WIDTH. Any
     * direction and any distance: a held card goes wherever the finger does.
     */
    | { type: "drag"; x: number; y: number }
    /** Finger up: the card flies off (a direction) or springs back (`snap`). */
    | { type: "release"; result: SwipeDirection | "snap" }
    /** The last swiped card comes back on top, on its answer side. */
    | { type: "undo" }
    /** They opened the chat (their hand comes down, showing their face) or went back to the cards. */
    | { type: "chat"; open: boolean }
    /** An emoji rises from their pawn's head. */
    | { type: "reaction"; reaction: StudyGroupReactionId };

export interface StudyGroupMember {
    /** Opaque seat id. Never a user id. */
    id: string;
    name: string;
}

/** How often a drag is sampled, ms (20 per second). The receiver glides between samples. */
export const DRAG_SAMPLE_MS = 50;
