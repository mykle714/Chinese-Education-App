import { describe, expect, it } from "vitest";
import { beatEarlierBest, personalBestText, type PersonalBestVerdict } from "../personalBestVerdict";

// The results card's personal-best line (docs/FLP_GAME_BREAKS.md § 5b).
const verdict = (over: Partial<PersonalBestVerdict>): PersonalBestVerdict => ({
    game: "word-search", best: 42_000, previous: 54_000, isNewBest: true, ...over,
});

describe("personalBestText", () => {
    it("says what a new best beat, in the whole seconds both times are shown in", () => {
        expect(personalBestText(verdict({}))).toBe("12s faster than 0:54");
        expect(personalBestText(verdict({ best: 42_900, previous: 43_100 }))).toBe("1s faster than 0:43");
        expect(personalBestText(verdict({ previous: 42_400 }))).toBe("by a hair");
        expect(personalBestText(verdict({ previous: 117_000 }))).toBe("1:15 faster than 1:57");
    });
    it("shows the standing best when the run did not beat it", () => {
        expect(personalBestText(verdict({ best: 40_000, previous: 40_000, isNewBest: false }))).toBe("Personal best 0:40");
    });
});

describe("beatEarlierBest", () => {
    it("is false for a first finish, a slower run and no verdict", () => {
        expect(beatEarlierBest(verdict({}))).toBe(true);
        expect(beatEarlierBest(verdict({ previous: null }))).toBe(false);
        expect(beatEarlierBest(verdict({ isNewBest: false }))).toBe(false);
        expect(beatEarlierBest(null)).toBe(false);
    });
});
