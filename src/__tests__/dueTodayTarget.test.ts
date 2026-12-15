// Tests for acp's due-today prompt math (src/features/discover/dueTodayTarget.ts,
// docs/SORT_CARDS_REQUIREMENTS.md § 5.4).
import { describe, it, expect } from "vitest";
import {
    DUE_TODAY_TARGET,
    DUE_TODAY_WARN_AT,
    countedSessionSorts,
    dueTodayGoalCopy,
    dueTodayPromptCopy,
    dueTodayWarningCopy,
    dueTodayState,
    countDueToday,
    nextStudyDayStart,
} from "../features/discover/dueTodayTarget";

/** Local wall-clock time → epoch ms (the module works in the runner's local zone). */
const at = (y: number, mo: number, d: number, h: number, mi = 0) => new Date(y, mo - 1, d, h, mi).getTime();

describe("nextStudyDayStart", () => {
    it("is today's 04:00 before 04:00", () => {
        expect(nextStudyDayStart(at(2026, 11, 14, 2, 30))).toBe(at(2026, 11, 14, 4));
    });
    it("is tomorrow's 04:00 after 04:00", () => {
        expect(nextStudyDayStart(at(2026, 11, 14, 21))).toBe(at(2026, 11, 15, 4));
    });
    it("rolls to the next day at exactly 04:00", () => {
        expect(nextStudyDayStart(at(2026, 11, 14, 4))).toBe(at(2026, 11, 15, 4));
    });
});

describe("countDueToday", () => {
    const now = at(2026, 11, 14, 20);
    it("adds every band's ready count to the releases before the next 04:00", () => {
        const counts = { Unfamiliar: 3, Target: 4, Comfortable: 2, Mastered: 1 };
        const upcoming = [
            { readyAt: at(2026, 11, 14, 22), band: "Target" },
            { readyAt: at(2026, 11, 15, 3, 59), band: "Unfamiliar" },
            { readyAt: at(2026, 11, 15, 4), band: "Target" },   // the boundary itself: tomorrow's
            { readyAt: at(2026, 11, 15, 11), band: "Target" },  // inside 24 h, after 04:00
        ];
        expect(countDueToday(counts, upcoming, now)).toBe(10 + 2);
    });
    it("reads an empty response as an empty deck", () => {
        expect(countDueToday({}, [], now)).toBe(0);
    });
});

describe("countedSessionSorts", () => {
    it("counts Unfamiliar, Target and Comfortable sorts but not Mastered", () => {
        expect(countedSessionSorts({ library: [1, 2], target: [3], comfortable: [4], "already-learned": [5, 6, 7] })).toBe(4);
    });
});

describe("dueTodayState", () => {
    it("names the cards still to sort toward the target", () => {
        expect(dueTodayState(10, 3)).toEqual({ total: 13, toGo: DUE_TODAY_TARGET - 13, overWarnLine: false });
    });
    it("floors toGo at 0 and flags overWarnLine at the warning line", () => {
        expect(dueTodayState(DUE_TODAY_WARN_AT - 1, 1)).toEqual({ total: DUE_TODAY_WARN_AT, toGo: 0, overWarnLine: true });
    });
});

describe("dueTodayGoalCopy", () => {
    it("keeps one sentence and only updates the count", () => {
        expect(dueTodayGoalCopy(12)).toBe("Sort at least 12 new cards to get to at least 25 cards!");
        expect(dueTodayGoalCopy(1)).toBe("Sort at least 1 new card to get to at least 25 cards!");
    });
});

describe("dueTodayWarningCopy", () => {
    it("says 'already have' on arrival, 'have' after sorting, and ends on the burn-out line", () => {
        expect(dueTodayWarningCopy(47, 0)).toBe("You already have 47 cards due today. Don't burn yourself out!");
        expect(dueTodayWarningCopy(41, 3)).toBe("You have 41 cards due today. Don't burn yourself out!");
    });
});

describe("dueTodayPromptCopy", () => {
    it("gives the goal under the target, nothing in the target band, the warning at the line", () => {
        expect(dueTodayPromptCopy(dueTodayState(DUE_TODAY_TARGET - 5, 0), 0)).toMatch(/at least 5 new cards/);
        expect(dueTodayPromptCopy(dueTodayState(DUE_TODAY_TARGET, 0), 0)).toBeNull();
        expect(dueTodayPromptCopy(dueTodayState(DUE_TODAY_WARN_AT - 1, 0), 0)).toBeNull();
        expect(dueTodayPromptCopy(dueTodayState(DUE_TODAY_WARN_AT, 0), 0)).toMatch(/already have/);
    });
});
