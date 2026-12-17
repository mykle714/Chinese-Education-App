import { useSyncExternalStore } from "react";
import { SPEAKER_INKS } from "../../theme/colors";

/**
 * roomFeed — the lines said in the study group this visit: chat messages and "has seen N cards
 * today!" milestones, the viewer's own included (docs/STUDY_GROUPS.md § 5a).
 *
 * Layer: feature store. A module store rather than flp page state, because the flp's render is
 * heavy and a new line concerns only the two views that draw it: StudyGroupMessages (the middle
 * of the circle) and StudyGroupChat (the chat box). Cleared when the visit ends.
 *
 * Written by: FlashcardsLearnPage (own lines), useFakeMemberChatter (tester). The room socket
 * will write here too. Nothing is stored or sent anywhere yet.
 */

/** A message's longest text, in characters. */
export const STUDY_GROUP_CHAT_MAX_CHARS = 120;
/** Lines kept. The chat box has no history to scroll: this only needs to fill a tall one. */
export const ROOM_FEED_LIMIT = 30;

/** The viewer's speaker id; everyone else's is their member id. */
export const VIEWER_SPEAKER_ID = "viewer";

export interface RoomSpeaker {
    id: string;
    /** Shown name. Not unique (two Guests), hence the id. */
    name: string;
}

type RoomLineContent = { kind: "chat"; text: string } | { kind: "milestone"; count: number };

export type RoomLine = RoomLineContent & {
    id: number;
    speaker: RoomSpeaker;
    /** The colour of the speaker's name, theirs for the visit (`inkFor`). */
    ink: string;
};

let lines: readonly RoomLine[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

/** Each speaker's name colour, the one who spoke longest ago first. */
const inks = new Map<string, string>();

/**
 * A speaker's name colour: random, but never one another speaker holds. There are more colours
 * than seats, so they run out only after members have come and gone; then the one who spoke
 * longest ago gives theirs up.
 */
function inkFor(speakerId: string): string {
    let ink = inks.get(speakerId);
    if (!ink) {
        const held = new Set(inks.values());
        const free = SPEAKER_INKS.filter((candidate) => !held.has(candidate));
        if (free.length > 0) {
            ink = free[Math.floor(Math.random() * free.length)];
        } else {
            const [quietestId, quietestInk] = [...inks][0];
            inks.delete(quietestId);
            ink = quietestInk;
        }
    }
    // Re-inserted, which moves them to the recent end.
    inks.delete(speakerId);
    inks.set(speakerId, ink);
    return ink;
}

function publish(next: readonly RoomLine[]): void {
    lines = next;
    listeners.forEach((listener) => listener());
}

function post(speaker: RoomSpeaker, content: RoomLineContent): void {
    publish([...lines, { ...content, speaker, ink: inkFor(speaker.id), id: nextId++ }].slice(-ROOM_FEED_LIMIT));
}

/** A chat message. Blank text is dropped, long text is cut. */
export function postChat(speaker: RoomSpeaker, text: string): void {
    const trimmed = text.trim().slice(0, STUDY_GROUP_CHAT_MAX_CHARS);
    if (trimmed) post(speaker, { kind: "chat", text: trimmed });
}

/** "<name> has seen <count> cards today!" */
export function postMilestone(speaker: RoomSpeaker, count: number): void {
    post(speaker, { kind: "milestone", count });
}

export function clearRoomFeed(): void {
    inks.clear();
    if (lines.length > 0) publish([]);
}

export function getRoomFeed(): readonly RoomLine[] {
    return lines;
}

export function subscribeRoomFeed(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function useRoomFeed(): readonly RoomLine[] {
    return useSyncExternalStore(subscribeRoomFeed, getRoomFeed);
}
