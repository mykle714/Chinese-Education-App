import React, { useCallback, useLayoutEffect, useRef } from "react";
import { Box } from "@mui/material";
import StudyGroupStack, { type StudyGroupStackHandle } from "./StudyGroupStack";
import { useFakeMembers } from "./fakeMembers";
import type { MemberGesture } from "./memberGesture";
import {
    CAMERA_PITCH_DEG,
    SEAT_CARD_HEIGHT_PX,
    SEAT_CARD_WIDTH_PX,
    seatAngles,
    seatPose,
    STUDY_GROUP_AREA_HEIGHT_PX,
    STUDY_GROUP_CARD_GAP_PX,
} from "./seatLayout";
import StudyGroupMessages from "./StudyGroupMessages";
import { useCardFrameBox } from "./useCardFrameBox";
import { useFakeMemberChatter } from "./useFakeMemberChatter";
import { useFakeMemberGestures } from "./useFakeMemberGestures";

/**
 * StudyGroupArea — the study group drawn above the flp card: the other members of the room
 * round an ellipse, each a pawn facing the centre over a stack of 2 blank cards, with the room's
 * newest message in the middle (docs/STUDY_GROUPS.md § 2, § 3, § 5a).
 *
 * Layer: feature view. Its members are the tester's FAKE ones until the room server exists.
 *
 * ── Where it is mounted ──
 * A sibling of the flp's ContentArea, not a child: ContentArea clips at the header's bottom
 * edge, and this area may run up behind the header. `zIndex: -1` puts it under the header and
 * the card, inside the stacking context of the Deck Tower's study layer. It takes no presses:
 * the space above the card belongs to the card's gesture surface (useCardGestureSurface).
 *
 * ── Who writes what ──
 * React renders the stacks; their place on the ellipse is written straight to style, because
 * a rearrangement travels ALONG the ellipse (an angle tween), which CSS cannot do.
 *
 * Depended on by: FlashcardsLearnPage.tsx.
 */

/** How long the members take to slide to their new seats when someone joins or leaves. */
const REARRANGE_MS = 400;
const FADE_MS = 250;

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

interface StudyGroupAreaProps {
    /** The flp's card frame; the area stands just above its top edge. */
    cardFrameRef: React.RefObject<HTMLElement | null>;
    /** The cards are up and nothing (icon editor, game break) has taken the space. */
    visible: boolean;
    /** The chat box has the cards' place: the message stays up instead of fading. */
    chatOpen: boolean;
}

const StudyGroupArea: React.FC<StudyGroupAreaProps> = ({ cardFrameRef, visible, chatOpen }) => {
    const members = useFakeMembers();
    const areaRef = useRef<HTMLDivElement>(null);
    // Null until measured: nothing is drawn at a guessed spot.
    const box = useCardFrameBox(areaRef, cardFrameRef);

    // ── Seats ──
    const seatEls = useRef(new Map<string, HTMLDivElement>());
    /** Each member's angle as drawn now, which mid-slide is between two seats. */
    const shownAngles = useRef(new Map<string, number>());
    const width = box?.hostWidth ?? 0;

    useLayoutEffect(() => {
        if (width === 0) return;
        const targets = seatAngles(members.length);
        const place = (id: string, angle: number) => {
            shownAngles.current.set(id, angle);
            const el = seatEls.current.get(id);
            if (!el) return;
            const pose = seatPose(angle, width);
            el.style.transform = `translate(${pose.x - SEAT_CARD_WIDTH_PX / 2}px, ${pose.y - SEAT_CARD_HEIGHT_PX / 2}px) scale(${pose.scale})`;
            el.style.zIndex = String(pose.zIndex);
            const cards = el.querySelector<HTMLElement>(".study-group-stack__cards");
            // Yaw first (about the card's own upright axis), then the camera's look down.
            if (cards) cards.style.transform = `perspective(300px) rotateX(${-CAMERA_PITCH_DEG}deg) rotateY(${pose.yawDeg}deg)`;
            // The pawn lives inside the seat, so undo the seat's own move and scale.
            const pawnSpot = el.querySelector<HTMLElement>(".study-group-stack__pawn-spot");
            if (pawnSpot) {
                const dx = (pose.pawn.x - pose.x) / pose.scale + SEAT_CARD_WIDTH_PX / 2;
                const dy = (pose.pawn.y - pose.y) / pose.scale + SEAT_CARD_HEIGHT_PX / 2;
                pawnSpot.style.transform = `translate(${dx}px, ${dy}px) scale(${pose.pawn.scale / pose.scale})`;
            }
        };

        // Forget members who left, so one who comes back fades in at their seat.
        const present = new Set(members.map((m) => m.id));
        for (const id of [...shownAngles.current.keys()]) if (!present.has(id)) shownAngles.current.delete(id);

        // A newcomer has no angle yet and starts at their final seat.
        const from = members.map((m, i) => shownAngles.current.get(m.id) ?? targets[i]);
        const settled = from.every((angle, i) => angle === targets[i]);
        if (settled || prefersReducedMotion()) {
            members.forEach((m, i) => place(m.id, targets[i]));
            return;
        }
        members.forEach((m, i) => place(m.id, from[i]));
        const start = performance.now();
        let raf = requestAnimationFrame(function step(now) {
            const t = Math.min(1, Math.max(0, (now - start) / REARRANGE_MS));
            members.forEach((m, i) => place(m.id, from[i] + (targets[i] - from[i]) * easeInOut(t)));
            if (t < 1) raf = requestAnimationFrame(step);
        });
        return () => cancelAnimationFrame(raf);
    }, [members, width]);

    // ── Gestures ──
    const stacks = useRef(new Map<string, StudyGroupStackHandle>());
    const applyGesture = useCallback((memberId: string, gesture: MemberGesture) => {
        stacks.current.get(memberId)?.apply(gesture);
    }, []);
    /** What each fake member is about to say: their study loop says it between two cards. */
    const unsaid = useRef(new Map<string, string>());
    useFakeMemberGestures(members, visible && box !== null, applyGesture, unsaid);
    useFakeMemberChatter(members, visible && box !== null, applyGesture, unsaid);

    return (
        <Box
            ref={areaRef}
            className="study-group-area"
            aria-hidden
            sx={{
                position: "absolute",
                left: 0,
                right: 0,
                height: STUDY_GROUP_AREA_HEIGHT_PX,
                zIndex: -1,
                pointerEvents: "none",
                opacity: visible && box ? 1 : 0,
                transition: `opacity ${FADE_MS}ms ease`,
            }}
            style={{ top: (box?.top ?? 0) - STUDY_GROUP_AREA_HEIGHT_PX - STUDY_GROUP_CARD_GAP_PX }}
        >
            {members.map((member) => (
                <Box
                    key={member.id}
                    ref={(el: HTMLDivElement | null) => {
                        if (el) seatEls.current.set(member.id, el);
                        else seatEls.current.delete(member.id);
                    }}
                    className="study-group-area__seat"
                    sx={{
                        position: "absolute",
                        top: 0,
                        left: "50%",
                        animation: `studyGroupSeatIn ${FADE_MS}ms ease`,
                        "@keyframes studyGroupSeatIn": { from: { opacity: 0 } },
                    }}
                >
                    <StudyGroupStack
                        ref={(handle: StudyGroupStackHandle | null) => {
                            if (handle) stacks.current.set(member.id, handle);
                            else stacks.current.delete(member.id);
                        }}
                    />
                </Box>
            ))}
            {members.length > 0 && width > 0 && <StudyGroupMessages members={members} areaWidth={width} chatOpen={chatOpen} />}
        </Box>
    );
};

// Memoised: the flp re-renders for plenty this never reads.
export default React.memo(StudyGroupArea);
