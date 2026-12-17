import { describe, expect, it } from "vitest";
import { headAt, memberTail, TAIL_LENGTH_PX, viewerTail, type BubbleBox } from "../messageTail";
import { MESSAGE_AREA_BOX, SEAT_CARD_HEIGHT_PX, SEAT_CARD_WIDTH_PX, seatAngles, seatPose, STUDY_GROUP_AREA_HEIGHT_PX, STUDY_GROUP_CARD_GAP_PX, STUDY_GROUP_MAX_OTHERS } from "../seatLayout";

// docs/STUDY_GROUPS.md § 5a.
/** Bubbles from a two-letter line to a full message, centred in the message area. Text wraps only at full width. */
function bubbles(): BubbleBox[] {
    const area = MESSAGE_AREA_BOX;
    const middle = area.top + area.height / 2;
    const sizes = [[50, 27], [100, 27], [150, 27], [area.width, 27], [area.width, 46]];
    return sizes.map(([width, height]) => ({ halfWidth: Math.min(width, area.width) / 2, top: middle - height / 2, bottom: middle + height / 2 }));
}

describe("memberTail", () => {
    it("points straight at the speaker's head, for every seat and bubble", () => {
        for (const width of [320, 393, 430]) for (let others = 1; others <= STUDY_GROUP_MAX_OTHERS; others++) {
            for (const angle of seatAngles(others)) for (const bubble of bubbles()) {
                const { base, tip, edge } = memberTail(bubble, angle, width);
                const head = headAt(angle, width);
                const label = `${others} others, ${width}px, speaker ${angle}, bubble ${JSON.stringify(bubble)}`;
                const aim = Math.atan2(tip.y - base.y, tip.x - base.x);
                expect(aim, label).toBeCloseTo(Math.atan2(head.y - base.y, head.x - base.x));
                expect(Math.hypot(tip.x - base.x, tip.y - base.y), label).toBeCloseTo(TAIL_LENGTH_PX);
                // Stands clear of the bubble instead of lying along its edge.
                const out = edge === "x" ? base.y - tip.y : Math.abs(tip.x) - Math.abs(base.x);
                expect(out, label).toBeGreaterThan(TAIL_LENGTH_PX / 2);
            }
        }
    });

    it("stops short of everyone's resting cards", () => {
        for (const width of [320, 393, 430]) for (let others = 1; others <= STUDY_GROUP_MAX_OTHERS; others++) {
            const cards = seatAngles(others).map((angle) => {
                const p = seatPose(angle, width);
                const halfW = (SEAT_CARD_WIDTH_PX * p.scale * Math.cos((p.yawDeg * Math.PI) / 180)) / 2;
                const halfH = (SEAT_CARD_HEIGHT_PX * p.scale) / 2;
                return { l: p.x - halfW, r: p.x + halfW, t: p.y - halfH, b: p.y + halfH };
            });
            for (const angle of seatAngles(others)) for (const bubble of bubbles()) {
                const { x, y } = memberTail(bubble, angle, width).tip;
                const crossed = cards.filter((c) => x > c.l && x < c.r && y > c.t && y < c.b);
                expect(crossed, `${others} others, ${width}px, speaker ${angle}, bubble ${JSON.stringify(bubble)}`).toEqual([]);
            }
        }
    });

    it("mirrors left and right", () => {
        const [bubble] = bubbles();
        for (const angle of [120, 180]) {
            expect(memberTail(bubble, 360 - angle, 393).tip.x).toBeCloseTo(-memberTail(bubble, angle, 393).tip.x);
        }
    });
});

describe("viewerTail", () => {
    it("points down, inside the area", () => {
        for (const bubble of bubbles()) {
            const { base, tip } = viewerTail(bubble);
            expect(tip.y).toBeGreaterThan(base.y);
            expect(tip.y).toBeLessThanOrEqual(STUDY_GROUP_AREA_HEIGHT_PX + STUDY_GROUP_CARD_GAP_PX);
        }
    });
});
