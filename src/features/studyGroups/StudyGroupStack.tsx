import React, { useEffect, useImperativeHandle, useRef } from "react";
import { Box } from "@mui/material";
import { COLORS } from "../../theme/colors";
import { FLP_CARD_PANEL_RADIUS_RATIO, FLP_CARD_STOCK_INSET_RATIO } from "../../theme/cardStockRatios";
import { FLP_CARD_CORNER_RATIO, TOWER_CARD_FLIP_MS } from "../flashcards/constants";
import { playFlight } from "./cardFlight";
import { DRAG_SAMPLE_MS, type MemberGesture, type SwipeDirection } from "./memberGesture";
import { LOWERED_HAND_PX, SEAT_CARD_HEIGHT_PX, SEAT_CARD_WIDTH_PX } from "./seatLayout";
import StudyGroupPawn from "./StudyGroupPawn";
import { STUDY_GROUP_PAWN_HEIGHT_PX } from "./pawnSize";
import { playReactionFloat } from "./reactionFloat";
import { reactionEmoji } from "./reactions";

/**
 * StudyGroupStack — one member: a stack of 2 thick blank cards and the pawn sitting behind
 * them, facing the circle's centre. The top card replays their flips, drags and swipes, and the pawn leans into each
 * drag, so it reads as the one swiping (docs/STUDY_GROUPS.md § 3, § 4).
 *
 * Layer: feature view. Position, size and yaw are StudyGroupArea's, which writes them onto the
 * wrapper around this, onto `.study-group-stack__cards` and onto `.study-group-stack__pawn-spot`.
 *
 * ── Imperative on purpose ──
 * Gestures arrive up to 20 times a second per member, over the flp's heavy tree. They go
 * through `apply` straight onto element styles; a gesture never sets React state. Drag samples
 * glide into each other with a CSS transition a little longer than the sample gap.
 *
 * ── Three card elements for a stack of two ──
 * `under` and `top` are the stack. `flying` is hidden (scale 0) until a swipe, when it takes
 * over the top card's pose and leaves: off to the right, or round behind the deck (cardFlight.ts). `top` returns to rest in the same instant, which
 * reads as the second card becoming the top, so the next flip never waits for the fly-out.
 *
 * ── Thick cards ──
 * Each card is a real 3D slab: printed front and back, with wall-coloured layers between them.
 * The app's usual wall (a box-shadow stepped down-right) would sit on the wrong side of a card
 * turned the other way. Nothing in the 3D chain may have an opacity, filter or overflow: those
 * flatten a slab to a sheet, which is why a flown card fades layer by layer.
 * Like all of the Deck Tower's card stock it carries no outline (components/miniCardStock.ts).
 */

export interface StudyGroupStackHandle {
    apply: (gesture: MemberGesture) => void;
}

const CARD_THICKNESS_PX = 5;
/** Gap between a card's layers: small enough that its turned edge reads as solid. */
const LAYER_STEP_PX = 1.25;
/** The second card's distance behind the top one: touching, with a hairline between them. */
const STACK_PITCH_PX = CARD_THICKNESS_PX + 1;

const SNAP_BACK_MS = 250;
/** Tilt of a dragged card, degrees per card width of sideways travel. */
const DRAG_TILT_DEG = 12;
/** A flipping card comes this far forward, clear of the card behind and of its own half width. */
const FLIP_LIFT_PX = 20;
/** The pawn's share of a drag: its lean (degrees) and its step (px), per card width. */
const PAWN_LEAN_DEG = 14;
const PAWN_STEP_PX = 8;
/** Its rise or dip as the card goes up or down, px per card width. Less: its feet stay put. */
const PAWN_BOB_PX = 4;
/** The pawn follows a card this far, in card widths; past it, only the card goes on. */
const PAWN_REACH = 1;
/** The hand coming down for the chat, and back up. */
const LOWER_HAND_MS = 320;
/** The pawn's hop as it turns a card over, px. */
const PAWN_HOP_PX = 6;

const FACE_REST = "translateZ(0px) rotateY(0deg)";
const FACE_MID_FLIP = `translateZ(${FLIP_LIFT_PX}px) rotateY(90deg)`;
const FACE_FLIPPED = "translateZ(0px) rotateY(180deg)";
const POSE_REST = "translate(0px, 0px) rotate(0deg)";
const PAWN_REST = "translate(0px, 0px) rotate(0deg)";

const dragPose = (x: number, y: number) =>
    `translate(${(x * SEAT_CARD_WIDTH_PX).toFixed(1)}px, ${(y * SEAT_CARD_WIDTH_PX).toFixed(1)}px) rotate(${(x * DRAG_TILT_DEG).toFixed(1)}deg)`;
const withinReach = (v: number) => Math.max(-PAWN_REACH, Math.min(PAWN_REACH, v));
const pawnDragPose = (x: number, y: number) =>
    `translate(${(withinReach(x) * PAWN_STEP_PX).toFixed(1)}px, ${(withinReach(y) * PAWN_BOB_PX).toFixed(1)}px) rotate(${(withinReach(x) * PAWN_LEAN_DEG).toFixed(1)}deg)`;

const LAYER_SX = {
    position: "absolute",
    inset: 0,
    borderRadius: `${SEAT_CARD_WIDTH_PX * FLP_CARD_CORNER_RATIO}px`,
    backgroundColor: COLORS.cardWall,
} as const;
const PRINTED_SX = {
    ...LAYER_SX,
    backgroundColor: COLORS.cardFace,
    "&::before": {
        content: '""',
        position: "absolute",
        inset: `${SEAT_CARD_WIDTH_PX * FLP_CARD_STOCK_INSET_RATIO}px`,
        borderRadius: `${SEAT_CARD_WIDTH_PX * FLP_CARD_PANEL_RADIUS_RATIO}px`,
        backgroundColor: COLORS.cardBeige,
    },
} as const;
const SOLID_SX = { position: "absolute", inset: 0, transformStyle: "preserve-3d" } as const;

/** Each layer's depth through the card, front to back, centred so a flip turns it in place. */
const LAYER_DEPTHS = Array.from(
    { length: CARD_THICKNESS_PX / LAYER_STEP_PX + 1 },
    (_, i) => CARD_THICKNESS_PX / 2 - i * LAYER_STEP_PX,
);

/** One thick card. Both ends are printed, so a flipped card looks the same: they are blank. */
const CardSlab: React.FC<{ ref?: React.Ref<HTMLDivElement> }> = ({ ref }) => (
    <Box ref={ref} className="study-group-stack__slab" sx={SOLID_SX}>
        {LAYER_DEPTHS.map((z, i) => {
            const printed = i === 0 || i === LAYER_DEPTHS.length - 1;
            return (
                <Box
                    key={z}
                    className={`study-group-stack__layer study-group-stack__layer--${printed ? "printed" : "wall"}`}
                    sx={{ ...(printed ? PRINTED_SX : LAYER_SX), transform: `translateZ(${z}px)` }}
                />
            );
        })}
    </Box>
);

/** Set a transform at once, dropping any transition still running on it. */
function jump(el: HTMLElement, transform: string): void {
    el.style.transition = "none";
    el.style.transform = transform;
    // Commit it now: a gesture arriving in the same frame must animate from HERE, not from
    // the pose before the jump.
    void el.offsetWidth;
}

function glide(el: HTMLElement, transform: string, ms: number, easing: string): void {
    el.style.transition = `transform ${ms}ms ${easing}`;
    el.style.transform = transform;
}

interface StudyGroupStackProps {
    ref?: React.Ref<StudyGroupStackHandle>;
}

const StudyGroupStack: React.FC<StudyGroupStackProps> = ({ ref }) => {
    const handRef = useRef<HTMLDivElement>(null);
    const topRef = useRef<HTMLDivElement>(null);
    const topSlabRef = useRef<HTMLDivElement>(null);
    const flyingRef = useRef<HTMLDivElement>(null);
    const flyingSlabRef = useRef<HTMLDivElement>(null);
    const pawnRef = useRef<HTMLDivElement>(null);
    const reactionRef = useRef<HTMLSpanElement>(null);
    /** A swiped card leaving, or an undone one coming back. */
    const flightRef = useRef<Animation[]>([]);
    /** The running flight is an undo's, on the top card itself. */
    const returningRef = useRef(false);
    const flipRef = useRef<Animation | null>(null);
    /** Which way the last card went, so an undo brings it back from there. */
    const lastSwipeRef = useRef<SwipeDirection | null>(null);

    useEffect(() => () => {
        flightRef.current.forEach((animation) => animation.cancel());
        flipRef.current?.cancel();
    }, []);

    useImperativeHandle(ref, () => ({
        apply: (gesture) => {
            const hand = handRef.current;
            const top = topRef.current;
            const slab = topSlabRef.current;
            const flying = flyingRef.current;
            const flyingSlab = flyingSlabRef.current;
            const pawn = pawnRef.current;
            if (!hand || !top || !slab || !flying || !flyingSlab || !pawn) return;

            /** Turn the top card at once, ending a flip still running over its style. */
            const setSide = (side: string) => {
                flipRef.current?.cancel();
                slab.style.transform = side;
            };

            const endFlight = () => {
                flightRef.current.forEach((animation) => animation.cancel());
                flightRef.current = [];
            };
            /** An undone card still coming back would hide any new pose of the top card. */
            const endReturn = () => {
                if (returningRef.current) endFlight();
                returningRef.current = false;
            };

            switch (gesture.type) {
                case "flip":
                    setSide(FACE_FLIPPED);
                    flipRef.current = slab.animate(
                        [{ transform: FACE_REST }, { transform: FACE_MID_FLIP }, { transform: FACE_FLIPPED }],
                        { duration: TOWER_CARD_FLIP_MS, easing: "linear" },
                    );
                    pawn.animate(
                        [{ translate: "0px 0px" }, { translate: `0px ${-PAWN_HOP_PX}px` }, { translate: "0px 0px" }],
                        { duration: TOWER_CARD_FLIP_MS, easing: "ease-out" },
                    );
                    return;
                case "drag":
                    endReturn();
                    glide(top, dragPose(gesture.x, gesture.y), DRAG_SAMPLE_MS * 1.5, "linear");
                    glide(pawn, pawnDragPose(gesture.x, gesture.y), DRAG_SAMPLE_MS * 1.5, "linear");
                    return;
                case "release": {
                    glide(pawn, PAWN_REST, SNAP_BACK_MS, "ease");
                    if (gesture.result === "snap") {
                        endReturn();
                        glide(top, POSE_REST, SNAP_BACK_MS, "ease");
                        return;
                    }
                    // Leave from where the card is drawn now, which may be mid-glide.
                    const from = getComputedStyle(top).transform;
                    endFlight();
                    returningRef.current = false;
                    flightRef.current = playFlight(flying, flyingSlab, {
                        direction: gesture.result,
                        from: from === "none" ? POSE_REST : from,
                        pitch: STACK_PITCH_PX,
                    });
                    lastSwipeRef.current = gesture.result;
                    jump(top, POSE_REST);
                    setSide(FACE_REST);
                    return;
                }
                case "undo":
                    if (!lastSwipeRef.current) return;
                    endFlight();
                    jump(top, POSE_REST);
                    setSide(FACE_FLIPPED);
                    returningRef.current = true;
                    flightRef.current = playFlight(top, slab, {
                        direction: lastSwipeRef.current,
                        from: POSE_REST,
                        pitch: STACK_PITCH_PX,
                        undo: true,
                    });
                    lastSwipeRef.current = null;
                    return;
                case "chat":
                    // Their cards are off their own screen: a drag in hand goes back to rest.
                    glide(top, POSE_REST, SNAP_BACK_MS, "ease");
                    glide(pawn, PAWN_REST, SNAP_BACK_MS, "ease");
                    // `translate`, not `transform`: StudyGroupArea owns the hand's transform.
                    hand.style.translate = gesture.open ? `0px ${LOWERED_HAND_PX}px` : "0px 0px";
                    return;
                case "reaction": {
                    const emoji = reactionEmoji(gesture.reaction);
                    if (reactionRef.current && emoji) playReactionFloat(reactionRef.current, emoji);
                    return;
                }
            }
        },
    }), []);

    return (
        <Box className="study-group-stack" sx={{ position: "relative", width: SEAT_CARD_WIDTH_PX, height: SEAT_CARD_HEIGHT_PX }}>
            <Box
                ref={handRef}
                className="study-group-stack__cards"
                sx={{ ...SOLID_SX, translate: "0px 0px", transition: `translate ${LOWER_HAND_MS}ms ease` }}
            >
                <Box
                    className="study-group-stack__card study-group-stack__card--under"
                    sx={{ ...SOLID_SX, transform: `translateZ(${-STACK_PITCH_PX}px)` }}
                >
                    <CardSlab />
                </Box>
                <Box ref={topRef} className="study-group-stack__card study-group-stack__card--top" sx={SOLID_SX}>
                    <CardSlab ref={topSlabRef} />
                </Box>
                {/* Scale 0 at rest; only its flight shows it. */}
                <Box ref={flyingRef} className="study-group-stack__card study-group-stack__card--flying" sx={{ ...SOLID_SX, transform: "scale(0)" }}>
                    <CardSlab ref={flyingSlabRef} />
                </Box>
            </Box>
            {/* A zero-size point at the pawn's feet. Under the cards: every member sits beyond theirs. */}
            <Box className="study-group-stack__pawn-spot" sx={{ position: "absolute", top: 0, left: 0, width: 0, height: 0, zIndex: -1 }}>
                <StudyGroupPawn ref={pawnRef} />
                {/* Their reaction, rising from the head. Outside the 3D cards, so it may fade. */}
                <Box
                    component="span"
                    ref={reactionRef}
                    className="study-group-stack__reaction"
                    sx={{ position: "absolute", left: 0, bottom: STUDY_GROUP_PAWN_HEIGHT_PX - 6, fontSize: 24, lineHeight: 1, opacity: 0 }}
                />
            </Box>
        </Box>
    );
};

export default StudyGroupStack;
