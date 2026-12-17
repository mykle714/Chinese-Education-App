import { STUDY_GROUP_PAWN_FIGURE } from "./pawnSize";
import { seatPose } from "./seatLayout";

/**
 * messageTail — the stem of the study group's speech bubble: a small stub on the bubble's
 * edge, about as wide as it is long, aimed straight at the head of the pawn who spoke (docs/STUDY_GROUPS.md § 5a).
 *
 * It only points: it stops well short of the pawn, and of any cards in between (owner,
 * 2026-12-17: inconspicuous). The viewer has no pawn on their own screen: theirs points down.
 *
 * Layer: pure geometry (no React, no DOM). Coordinates are the area's: x from its middle, y from
 * its top, px. Depended on by: StudyGroupMessages.tsx. Pinned by: __tests__/messageTail.test.ts.
 */

export const BUBBLE_RADIUS_PX = 10;
/** Half the stem's width where it leaves the bubble, px. */
const BASE_HALF_PX = 4;
/** From the bubble's edge to the tip, px: the same as its width (owner, 2026-12-17). */
export const TAIL_LENGTH_PX = 2 * BASE_HALF_PX;

export interface Point {
    x: number;
    y: number;
}

/** The bubble, centred across the area. */
export interface BubbleBox {
    halfWidth: number;
    top: number;
    bottom: number;
}

export interface Tail {
    base: Point;
    tip: Point;
    /** The bubble edge it leaves: along x (top, bottom) or along y (a side). */
    edge: "x" | "y";
}

/** The middle of a seated pawn's head, as drawn. */
export function headAt(angleDeg: number, areaWidth: number): Point {
    const { pawn } = seatPose(angleDeg, areaWidth);
    const { head } = STUDY_GROUP_PAWN_FIGURE;
    return { x: pawn.x + head.cx * pawn.scale, y: pawn.y + head.cy * pawn.scale };
}

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(low, high), Math.max(low, value));

/** The stem to the member seated at `angleDeg`. */
export function memberTail(bubble: BubbleBox, angleDeg: number, areaWidth: number): Tail {
    const head = headAt(angleDeg, areaWidth);
    const side = head.x < 0 ? -1 : 1;
    // It leaves the edge the head is farther beyond, so it never lies flat along that edge, at
    // the spot nearest the head that is clear of the rounded corners.
    const leavesSide = Math.abs(head.x) - bubble.halfWidth > bubble.top - head.y;
    const corner = BUBBLE_RADIUS_PX + BASE_HALF_PX;
    const reach = Math.max(0, bubble.halfWidth - corner);
    const middle = (bubble.top + bubble.bottom) / 2;
    const spread = Math.max(0, (bubble.bottom - bubble.top) / 2 - corner);
    const base: Point = leavesSide
        ? { x: side * bubble.halfWidth, y: clamp(head.y, middle - spread, middle + spread) }
        : { x: clamp(head.x, -reach, reach), y: bubble.top };
    const distance = Math.hypot(head.x - base.x, head.y - base.y) || 1;
    const tip = {
        x: base.x + ((head.x - base.x) / distance) * TAIL_LENGTH_PX,
        y: base.y + ((head.y - base.y) / distance) * TAIL_LENGTH_PX,
    };
    return { base, tip, edge: leavesSide ? "y" : "x" };
}

/** The viewer's own stem: straight down, toward where they sit. */
export function viewerTail(bubble: BubbleBox): Tail {
    return { base: { x: 0, y: bubble.bottom }, tip: { x: 0, y: bubble.bottom + TAIL_LENGTH_PX }, edge: "x" };
}

/** The stem's outline as an svg path, open along the bubble's edge so the two read as one shape. */
export function tailPath({ base, tip, edge }: Tail): string {
    const corner = (offset: number) =>
        `${(base.x + (edge === "x" ? offset : 0)).toFixed(1)} ${(base.y + (edge === "y" ? offset : 0)).toFixed(1)}`;
    return `M ${corner(-BASE_HALF_PX)} L ${tip.x.toFixed(1)} ${tip.y.toFixed(1)} L ${corner(BASE_HALF_PX)}`;
}

/** The stretch of the bubble's edge the stem opens through, just inside its two corners. */
export function tailMouth({ base, edge }: Tail): string {
    const half = BASE_HALF_PX - 0.5;
    return edge === "x"
        ? `M ${(base.x - half).toFixed(1)} ${base.y.toFixed(1)} h ${2 * half}`
        : `M ${base.x.toFixed(1)} ${(base.y - half).toFixed(1)} v ${2 * half}`;
}
