import { describe, expect, it } from "vitest";
import { pageCommits, settleMsFor } from "../towerPager";

// The pager's release rule (towerPager.ts → pageCommits; docs/DECK_TOWER.md § "Scrolling: two
// pages"): a pull past the tower / cards boundary commits the page change on release when it
// went a quarter of the screen (and is not flicking back), or when it is a flick.
const H = 800;

describe("pageCommits", () => {
    it("a slow pull commits past a quarter of the screen, springs back short of it", () => {
        expect(pageCommits(199, 0, H)).toBe(false);
        expect(pageCommits(200, 0, H)).toBe(true);
    });
    it("a flick commits a short pull", () => {
        expect(pageCommits(30, 0.6, H)).toBe(true);
        // …but not a twitch shorter than the flick minimum.
        expect(pageCommits(10, 2, H)).toBe(false);
    });
    it("a pull flicked BACK springs back even past a quarter", () => {
        expect(pageCommits(300, -0.8, H)).toBe(false);
        // A slight drift back is still a commit.
        expect(pageCommits(300, -0.1, H)).toBe(true);
    });
});

describe("settleMsFor", () => {
    it("carries the release speed on: faster releases settle sooner", () => {
        expect(settleMsFor(600, 6)).toBeLessThan(settleMsFor(600, 4));
    });
    it("clamps to its bounds", () => {
        expect(settleMsFor(600, 0)).toBe(420);
        expect(settleMsFor(10, 10)).toBe(180);
    });
});
