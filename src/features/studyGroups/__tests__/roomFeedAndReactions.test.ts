import { beforeEach, describe, expect, it } from "vitest";
import { reactionIndexAt, STUDY_GROUP_REACTIONS } from "../reactions";
import { SPEAKER_INKS } from "../../../theme/colors";
import { clearRoomFeed, getRoomFeed, postChat, ROOM_FEED_LIMIT, STUDY_GROUP_CHAT_MAX_CHARS } from "../roomFeed";
import { STUDY_GROUP_MAX_OTHERS } from "../seatLayout";

// docs/STUDY_GROUPS.md § 5a, § 5b.
describe("reactionIndexAt", () => {
    const row = { left: 10, right: 310, top: 100, bottom: 148 };
    it("maps the finger's x to a cell", () => {
        expect(reactionIndexAt(11, 120, row)).toBe(0);
        expect(reactionIndexAt(309, 120, row)).toBe(STUDY_GROUP_REACTIONS.length - 1);
    });
    it("allows a finger above the row but not on the button below it", () => {
        expect(reactionIndexAt(11, 60, row)).toBe(0);
        expect(reactionIndexAt(11, 160, row)).toBe(-1);
        expect(reactionIndexAt(5, 120, row)).toBe(-1);
    });
});

describe("roomFeed", () => {
    const wen = { id: "wen", name: "Wen" };
    beforeEach(clearRoomFeed);
    it("drops blank messages and cuts long ones", () => {
        postChat(wen, "   ");
        expect(getRoomFeed()).toHaveLength(0);
        postChat(wen, "x".repeat(500));
        expect(getRoomFeed()[0]).toMatchObject({ kind: "chat", text: "x".repeat(STUDY_GROUP_CHAT_MAX_CHARS) });
    });
    it("keeps the newest lines, each with its own id", () => {
        for (let i = 0; i < ROOM_FEED_LIMIT + 10; i++) postChat(wen, String(i));
        const lines = getRoomFeed();
        expect(lines).toHaveLength(ROOM_FEED_LIMIT);
        expect(lines.at(-1)).toMatchObject({ text: String(ROOM_FEED_LIMIT + 9) });
        expect(new Set(lines.map((l) => l.id)).size).toBe(ROOM_FEED_LIMIT);
    });
    it("gives everyone in a full room a name colour of their own, and keeps it", () => {
        // Two share a name: colours go by person.
        const room = Array.from({ length: STUDY_GROUP_MAX_OTHERS + 1 }, (_, i) => ({ id: `m${i}`, name: "Guest" }));
        for (const speaker of [...room, ...room]) postChat(speaker, "hi");
        const inks = getRoomFeed().map((l) => l.ink);
        expect(new Set(inks).size).toBe(room.length);
        expect(inks.slice(room.length)).toEqual(inks.slice(0, room.length));
    });
    it("takes the longest-silent speaker's colour once every one is held", () => {
        for (let i = 0; i < SPEAKER_INKS.length; i++) postChat({ id: `m${i}`, name: "Guest" }, "hi");
        postChat({ id: "m0", name: "Guest" }, "still here");
        postChat({ id: "late", name: "Guest" }, "hi");
        const inks = getRoomFeed().map((l) => l.ink);
        expect(inks.at(-1)).toBe(inks[1]);
    });
});
