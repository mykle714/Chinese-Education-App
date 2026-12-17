import { describe, expect, it } from "vitest";
import { headAt } from "../messageTail";
import { LOWERED_HAND_PX, MESSAGE_AREA_BOX, SEAT_CARD_HEIGHT_PX, SEAT_CARD_WIDTH_PX, seatAngles, seatPose, STUDY_GROUP_AREA_HEIGHT_PX, STUDY_GROUP_MAX_OTHERS } from "../seatLayout";
import { STUDY_GROUP_PAWN_HEIGHT_PX, STUDY_GROUP_PAWN_WIDTH_PX } from "../pawnSize";

const rosters = Array.from({ length: STUDY_GROUP_MAX_OTHERS }, (_, i) => i + 1);

describe("seatAngles", () => {
    it("spreads the members over the far arc, nobody beside the viewer", () => {
        expect(seatAngles(0)).toEqual([]);
        expect(seatAngles(1)).toEqual([180]);
        expect(seatAngles(2)).toEqual([120, 240]);
        expect(seatAngles(3)).toEqual([120, 180, 240]);
        expect(STUDY_GROUP_MAX_OTHERS).toBe(3);
    });
});

describe("seatPose", () => {
    it.each(rosters)("keeps %i members inside the area, not overlapping", (others) => {
        for (const width of [320, 393, 430]) {
            const boxes = seatAngles(others).map((angle) => {
                const p = seatPose(angle, width);
                const halfW = (SEAT_CARD_WIDTH_PX * p.scale) / 2;
                const halfH = (SEAT_CARD_HEIGHT_PX * p.scale) / 2;
                return { l: p.x - halfW, r: p.x + halfW, t: p.y - halfH, b: p.y + halfH };
            });
            for (const b of boxes) {
                expect(b.t).toBeGreaterThanOrEqual(0);
                expect(b.b).toBeLessThanOrEqual(STUDY_GROUP_AREA_HEIGHT_PX);
                expect(Math.max(-b.l, b.r)).toBeLessThanOrEqual(width / 2);
            }
            boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
                expect(a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b).toBe(false);
            }));
        }
    });

    it("turns every seat's cards toward the centre, left mirroring right", () => {
        const yaw = (angle: number) => seatPose(angle, 393).yawDeg;
        // A positive yaw turns the drawn side right.
        expect(yaw(120)).toBeCloseTo(-30, 0);
        expect(yaw(180)).toBeCloseTo(0);
        expect(yaw(240)).toBeCloseTo(-yaw(120));
    });

    it.each(rosters)("leaves none of %i members edge-on", (others) => {
        for (const angle of seatAngles(others)) expect(Math.abs(seatPose(angle, 393).yawDeg)).toBeLessThan(80);
    });

    it("draws nearer seats larger, lower and farther out", () => {
        const near = seatPose(120, 393);
        const far = seatPose(180, 393);
        expect(near.scale).toBeGreaterThan(far.scale);
        expect(near.y).toBeGreaterThan(far.y);
        expect(near.x).toBeGreaterThan(far.x);
    });

    it("sits each pawn outside its cards, facing the centre over them", () => {
        const right = seatPose(120, 393);
        expect(right.pawn.x).toBeGreaterThan(right.x);
        expect(seatPose(240, 393).pawn.x).toBeCloseTo(-right.pawn.x);
        // Beyond its cards, which is why they paint over it.
        for (const angle of seatAngles(STUDY_GROUP_MAX_OTHERS)) {
            const { pawn, scale } = seatPose(angle, 393);
            expect(pawn.scale).toBeLessThan(scale);
        }
    });

    it.each(rosters)("keeps the pawns of %i members inside the area", (others) => {
        for (const width of [320, 393, 430]) for (const angle of seatAngles(others)) {
            const { pawn } = seatPose(angle, width);
            expect(pawn.y).toBeLessThanOrEqual(STUDY_GROUP_AREA_HEIGHT_PX);
            expect(pawn.y - STUDY_GROUP_PAWN_HEIGHT_PX * pawn.scale).toBeGreaterThanOrEqual(0);
            expect(Math.abs(pawn.x) + (STUDY_GROUP_PAWN_WIDTH_PX * pawn.scale) / 2).toBeLessThanOrEqual(width / 2);
        }
    });

    it("shows the head of the member straight across above their cards", () => {
        const { pawn, y, scale } = seatPose(180, 393);
        const cardTop = y - (SEAT_CARD_HEIGHT_PX * scale) / 2;
        const headTop = pawn.y - STUDY_GROUP_PAWN_HEIGHT_PX * pawn.scale;
        // At least two thirds of the head, which is as tall as the pawn is wide.
        expect(cardTop - headTop).toBeGreaterThan((STUDY_GROUP_PAWN_WIDTH_PX * pawn.scale * 2) / 3);
    });

    it.each(rosters)("shows the whole head of each of %i members over a lowered hand", (others) => {
        for (const angle of seatAngles(others)) {
            const { pawn, y, scale } = seatPose(angle, 393);
            const cardTop = y + (LOWERED_HAND_PX - SEAT_CARD_HEIGHT_PX / 2) * scale;
            expect(cardTop).toBeGreaterThanOrEqual(headAt(angle, 393).y + (STUDY_GROUP_PAWN_WIDTH_PX * pawn.scale) / 2);
        }
    });
});

describe("MESSAGE_AREA_BOX", () => {
    it.each(rosters)("is inside the area and below the cards of %i members, even lowered", (others) => {
        expect(MESSAGE_AREA_BOX.top + MESSAGE_AREA_BOX.height).toBeLessThanOrEqual(STUDY_GROUP_AREA_HEIGHT_PX);
        for (const width of [320, 393, 430]) for (const angle of seatAngles(others)) {
            const { y, scale } = seatPose(angle, width);
            expect(y + (LOWERED_HAND_PX + SEAT_CARD_HEIGHT_PX / 2) * scale).toBeLessThanOrEqual(MESSAGE_AREA_BOX.top);
        }
    });
});
