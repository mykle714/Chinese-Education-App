/**
 * seatLayout — where each study-group member sits on the ellipse above the flp card.
 *
 * Layer: pure geometry (no React, no DOM). The viewer is at the BOTTOM of the circle (their
 * own flashcard is the big one); the other members share the arc opposite, so nobody sits beside
 * the viewer (owner, 2026-12-17).
 *
 * Depended on by: StudyGroupArea.tsx.
 * StudyGroupStack.tsx (the card's size), StudyGroupMessages.tsx (the open middle).
 * Docs: docs/STUDY_GROUPS.md § 2 (the area), § 3 (the circle).
 */

/** Members in a full room besides the viewer (room size 4). */
export const STUDY_GROUP_MAX_OTHERS = 3;

/**
 * The area's fixed height, px, measured UP from the card's top edge. Hard-coded on purpose
 * (owner, 2026-12-17): on a short screen it simply runs up behind the study header.
 */
export const STUDY_GROUP_AREA_HEIGHT_PX = 144;
/** Clear space between the area's bottom edge and the card's top edge, px. */
export const STUDY_GROUP_CARD_GAP_PX = 8;

/** A member's card at scale 1, px: the flp card's 295 : 426 shape. */
export const SEAT_CARD_WIDTH_PX = 31;
export const SEAT_CARD_HEIGHT_PX = 45;

/**
 * How far a member's hand comes down while they have the chat open, px at scale 1: enough to
 * bring the whole head of every seat's pawn into view.
 */
export const LOWERED_HAND_PX = 17;

/**
 * The camera: how far it stands from the circle's centre, in circle radii. It looks over the
 * viewer's shoulder (their seat is at 1). Smaller exaggerates near against far.
 */
const CAMERA_DISTANCE = 4;
/**
 * The first and last seats on the members' arc, degrees round from the viewer: the two far
 * corners of a six-seat table, whose places beside the viewer stay empty.
 */
const FIRST_SEAT_DEG = 120;
const LAST_SEAT_DEG = 240;
/** The spot drawn at scale 1, degrees: beside the viewer, where nobody sits. It only sets the projection's size. */
const SCALE_ONE_DEG = 60;
/** Floor heights at that spot and under the seat straight across, px from the area's top. */
const SCALE_ONE_FLOOR_PX = 137;
const FARTHEST_FLOOR_PX = 52;
/** How far the circle reaches to either side at its widest, px. */
const MAX_REACH_X_PX = 150;
/** Kept between the widest seat's centre and the screen's edge: half a turned stack and a margin. */
const SIDE_CLEARANCE_PX = 30;
/**
 * Where a member's pawn sits, in circle radii: just OUTSIDE their cards, so it faces inward
 * over them. The pawn is the same from every side, so its place is what shows its facing.
 */
const PAWN_RADIUS = 1.12;
/**
 * How much of the sideways part of a card's facing is drawn. At 1 (true to the floor plan) the
 * side seats are so nearly edge-on that their hands vanish; half still reads as facing the pawn.
 */
const SIDEWAYS_FACING_SHARE = 0.5;
/** How far the camera looks down on the table, degrees: shows a little of the cards' top edge. */
export const CAMERA_PITCH_DEG = 18;

const cosDeg = (deg: number) => Math.cos((deg * Math.PI) / 180);
const sinDeg = (deg: number) => Math.sin((deg * Math.PI) / 180);

/**
 * rotateY, degrees, for the cards of the member at `angleDeg`. Their cards stand square to the
 * line from their pawn to the circle's centre: one side faces the pawn, the other the centre.
 * The camera sees whichever side is turned its way: on the members' arc, the centre's side. The result is within 90 either way, so the side drawn always
 * looks toward the viewer and a right swipe goes right on screen.
 */
function cardYaw(angleDeg: number): number {
    // Which way the pawn is from the cards: 0 toward the viewer, 90 to the right.
    const towardPawn = (Math.atan2(SIDEWAYS_FACING_SHARE * sinDeg(angleDeg), cosDeg(angleDeg)) * 180) / Math.PI;
    // The seat is off to one side of the camera, which turns the card that much further from it.
    const offAxis = (Math.atan2(sinDeg(angleDeg), CAMERA_DISTANCE - cosDeg(angleDeg)) * 180) / Math.PI;
    const yaw = towardPawn + offAxis;
    // Both sides are printed alike, so half a turn only picks the side the camera sees.
    return yaw - 180 * Math.round(yaw / 180);
}

interface FloorPoint {
    /** From the area's middle, px. */
    x: number;
    /** From the area's top, px. */
    y: number;
    /** Perspective size there: 1 at SCALE_ONE_DEG. */
    scale: number;
}

/** A point on the table, `radius` circle radii out from its centre, as the camera sees it. */
function floorPoint(angleDeg: number, radius: number, areaWidth: number): FloorPoint {
    const reachX = Math.max(0, Math.min(MAX_REACH_X_PX, areaWidth / 2 - SIDE_CLEARANCE_PX));
    const scaleAt = (depth: number) => (CAMERA_DISTANCE - cosDeg(SCALE_ONE_DEG)) / depth;
    const depth = CAMERA_DISTANCE - radius * cosDeg(angleDeg);
    const scale = scaleAt(depth);
    // On a flat table, height on screen is linear in perspective scale.
    const farthestScale = scaleAt(CAMERA_DISTANCE + 1);
    const towardViewer = (scale - farthestScale) / (1 - farthestScale);
    return {
        // sin / depth peaks at 1 / sqrt(D^2 - 1) on the circle; dividing by that peak makes
        // the widest point of the projected circle land exactly on reachX.
        x: reachX * ((radius * sinDeg(angleDeg)) / depth) * Math.sqrt(CAMERA_DISTANCE ** 2 - 1),
        y: FARTHEST_FLOOR_PX + (SCALE_ONE_FLOOR_PX - FARTHEST_FLOOR_PX) * towardViewer,
        scale,
    };
}

export interface SeatPose {
    /** The card's centre: x from the area's middle, y from its top, px. */
    x: number;
    y: number;
    scale: number;
    /** rotateY for the card, degrees. 0 faces the viewer. */
    yawDeg: number;
    /** Paint order: nearer seats over farther ones. */
    zIndex: number;
    /** The pawn's feet, from the area's middle and top, px, and its size. */
    pawn: FloorPoint;
}

/**
 * The angle of each of `others` members, degrees, measured round from the viewer: spread
 * evenly from one end of the members' arc to the other, or straight across when alone.
 */
export function seatAngles(others: number): number[] {
    if (others === 1) return [(FIRST_SEAT_DEG + LAST_SEAT_DEG) / 2];
    return Array.from({ length: others }, (_, i) => FIRST_SEAT_DEG + ((LAST_SEAT_DEG - FIRST_SEAT_DEG) * i) / (others - 1));
}

/**
 * Where a seat at `angleDeg` is drawn in an area `areaWidth` px wide. One rule for every seat:
 * a round table in perspective, so the nearer seats are larger, lower and farther apart.
 */
export function seatPose(angleDeg: number, areaWidth: number): SeatPose {
    const seat = floorPoint(angleDeg, 1, areaWidth);
    return {
        x: seat.x,
        y: seat.y - (SEAT_CARD_HEIGHT_PX / 2) * seat.scale,
        scale: seat.scale,
        yawDeg: cardYaw(angleDeg),
        zIndex: Math.round(seat.scale * 100),
        pawn: floorPoint(angleDeg, PAWN_RADIUS, areaWidth),
    };
}

/** Two rows of the message's type fit between these, px from the area's top and from its bottom. */
const MESSAGE_AREA_TOP_PX = 88;
const MESSAGE_AREA_BOTTOM_PX = 4;

/**
 * Where the message goes, centred across the group's area, px: the open near side of the circle,
 * below every member's cards (even lowered, LOWERED_HAND_PX). Its width is the widest a message
 * gets, whatever room there is (owner, 2026-12-17). `top` is from the area's top.
 */
export const MESSAGE_AREA_BOX = {
    top: MESSAGE_AREA_TOP_PX,
    width: 180,
    height: STUDY_GROUP_AREA_HEIGHT_PX - MESSAGE_AREA_TOP_PX - MESSAGE_AREA_BOTTOM_PX,
} as const;
