import { useEffect } from "react";
import { DRAG_SAMPLE_MS, type MemberGesture, type StudyGroupMember } from "./memberGesture";
import { postChat } from "./roomFeed";

/**
 * useFakeMemberGestures — plays each fake member's studying: think, flip, read the answer,
 * drag the card about, then swipe, let go, or (rarely) undo; and, when they have something to
 * say (`unsaid`), open the chat between two cards, say it and come back. Emits the same gestures a real member's flp will
 * send over the room socket, drag samples at the same rate (docs/STUDY_GROUPS.md § 4, § 10).
 *
 * Layer: feature hook (tester only). `emit` must be identity-stable.
 * Depended on by: StudyGroupArea.tsx.
 */
const CORRECT_CHANCE = 0.75;
const LET_GO_CHANCE = 0.15;
const UNDO_CHANCE = 0.06;
/** How far a card is carried about before it is let go, card widths each way from rest. */
const WANDER_X = 0.9;
const WANDER_Y = 1.1;
/** A dragging finger's usual pace, card widths per sample. */
const DRAG_PACE = 0.11;
const MIN_LEG_SAMPLES = 4;
/** While idle, how often a member checks whether they have something to say. */
const IDLE_CHECK_MS = 200;

const between = (min: number, max: number) => min + Math.random() * (max - min);

export function useFakeMemberGestures(
    members: readonly StudyGroupMember[],
    running: boolean,
    emit: (memberId: string, gesture: MemberGesture) => void,
    unsaid: React.RefObject<Map<string, string>>,
): void {
    useEffect(() => {
        if (!running) return;
        let stopped = false;
        const timers = new Set<number>();
        const wait = (ms: number) =>
            new Promise<void>((resolve) => {
                const id = window.setTimeout(() => {
                    timers.delete(id);
                    resolve();
                }, ms);
                timers.add(id);
            });

        /** One drag, from rest by way of a few spots anywhere around it to `endX`. */
        const drag = async (id: string, endX: number) => {
            const spots = Array.from({ length: Math.floor(between(0, 4)) }, () => ({
                x: between(-WANDER_X, WANDER_X),
                y: between(-WANDER_Y, WANDER_Y),
            }));
            let from = { x: 0, y: 0 };
            for (const to of [...spots, { x: endX, y: between(-WANDER_Y, WANDER_Y) / 2 }]) {
                const dx = to.x - from.x;
                const dy = to.y - from.y;
                const samples = Math.max(MIN_LEG_SAMPLES, Math.round(Math.hypot(dx, dy) / DRAG_PACE));
                // Each leg bows to one side, so the path curves as a hand's does.
                const bow = between(-0.25, 0.25);
                for (let i = 1; i <= samples; i++) {
                    const t = i / samples;
                    const eased = t * t * (3 - 2 * t);
                    const out = bow * Math.sin(Math.PI * t);
                    emit(id, { type: "drag", x: from.x + dx * eased - dy * out, y: from.y + dy * eased + dx * out });
                    await wait(DRAG_SAMPLE_MS);
                }
                from = to;
            }
        };

        /** Wait, cut short by having something to say. */
        const idle = async (id: string, ms: number) => {
            for (let left = ms; left > 0 && !unsaid.current.has(id); left -= IDLE_CHECK_MS) await wait(Math.min(left, IDLE_CHECK_MS));
        };

        /** Open the chat, type, say it, linger, and go back to the cards. */
        const chat = async (member: StudyGroupMember) => {
            emit(member.id, { type: "chat", open: true });
            await wait(between(1200, 3000));
            const text = unsaid.current.get(member.id);
            unsaid.current.delete(member.id);
            if (text) postChat(member, text);
            await wait(between(2000, 4500));
            emit(member.id, { type: "chat", open: false });
            await wait(between(500, 1000));
        };

        const study = async (member: StudyGroupMember) => {
            const { id } = member;
            // Staggered, so a room never moves in step.
            await idle(id, between(200, 2500));
            while (!stopped) {
                if (unsaid.current.has(id)) await chat(member);
                emit(id, { type: "flip" });
                await wait(between(900, 2600));
                const sign = Math.random() < CORRECT_CHANCE ? 1 : -1;
                if (Math.random() < LET_GO_CHANCE) {
                    await drag(id, sign * between(0.1, 0.2));
                    emit(id, { type: "release", result: "snap" });
                    await wait(between(500, 1200));
                }
                await drag(id, sign * between(0.4, 0.8));
                emit(id, { type: "release", result: sign > 0 ? "right" : "left" });
                if (Math.random() < UNDO_CHANCE) {
                    await wait(between(600, 1200));
                    emit(id, { type: "undo" });
                    await wait(between(900, 1600));
                    emit(id, { type: "release", result: "right" });
                }
                await idle(id, between(1200, 4500));
            }
        };
        // Stopping clears the timers, which leaves each loop parked on a promise that never
        // settles; it is then garbage, so nothing is emitted after cleanup.
        members.forEach((member) => {
            // A run that was stopped mid-chat left their hand down.
            emit(member.id, { type: "chat", open: false });
            void study(member);
        });

        return () => {
            stopped = true;
            timers.forEach((id) => window.clearTimeout(id));
        };
    }, [members, running, emit, unsaid]);
}
