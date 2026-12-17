import { useEffect } from "react";
import type { MemberGesture, StudyGroupMember } from "./memberGesture";
import { STUDY_GROUP_REACTIONS } from "./reactions";
import { getRoomFeed, postMilestone, subscribeRoomFeed, VIEWER_SPEAKER_ID } from "./roomFeed";

/**
 * useFakeMemberChatter — the fake members' social side: now and then one says something, reacts,
 * or reaches 25 cards, and one answers whatever the viewer says (docs/STUDY_GROUPS.md § 10). What
 * they say goes into `unsaid`; useFakeMemberGestures says it, once they have put their card down.
 *
 * Layer: feature hook (tester only). `emit` must be identity-stable.
 * Depended on by: StudyGroupArea.tsx.
 */
const CHATTER = [
    "hi everyone 👋",
    "this one always gets me",
    "加油!",
    "how many are you all doing today?",
    "ok five more and then dinner",
    "finally got that one right",
    // Long on purpose: wraps and clamps in the message area.
    "does anyone have a good trick for telling these two characters apart? I mix them up every single time",
];
const REPLIES = ["haha same", "you got this!", "对对对", "nice!", "good luck 💪"];

const CARDS_PER_MILESTONE = 25;

const between = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

export function useFakeMemberChatter(
    members: readonly StudyGroupMember[],
    running: boolean,
    emit: (memberId: string, gesture: MemberGesture) => void,
    unsaid: React.RefObject<Map<string, string>>,
): void {
    useEffect(() => {
        if (!running || members.length === 0) return;
        const timers = new Set<number>();
        const after = (ms: number, run: () => void) => {
            const id = window.setTimeout(() => {
                timers.delete(id);
                run();
            }, ms);
            timers.add(id);
        };
        /** Run forever, waiting a fresh random gap before each. */
        const every = (minMs: number, maxMs: number, run: () => void) =>
            after(between(minMs, maxMs), () => {
                run();
                every(minMs, maxMs, run);
            });
        const say = (text: string) => unsaid.current.set(pick(members).id, text);
        const react = () => emit(pick(members).id, { type: "reaction", reaction: pick(STUDY_GROUP_REACTIONS).id });

        every(12_000, 30_000, () => say(pick(CHATTER)));
        every(6_000, 16_000, react);

        const seen = new Map<string, number>();
        every(25_000, 60_000, () => {
            const member = pick(members);
            const count = (seen.get(member.id) ?? 0) + CARDS_PER_MILESTONE;
            seen.set(member.id, count);
            postMilestone(member, count);
        });

        // Answer the viewer: a line for a message, a reaction for a milestone.
        let lastId = getRoomFeed().at(-1)?.id ?? 0;
        const unsubscribe = subscribeRoomFeed(() => {
            const line = getRoomFeed().at(-1);
            if (!line || line.id <= lastId) return;
            lastId = line.id;
            if (line.speaker.id !== VIEWER_SPEAKER_ID) return;
            if (line.kind === "chat") after(between(300, 1200), () => say(pick(REPLIES)));
            else after(between(600, 1500), react);
        });

        return () => {
            unsubscribe();
            timers.forEach((id) => window.clearTimeout(id));
        };
    }, [members, running, emit, unsaid]);
}
