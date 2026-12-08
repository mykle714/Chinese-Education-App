import { describe, expect, it } from "vitest";
import { isNotchedWheel } from "../utils/wheelInput";

// The mouse-wheel vs trackpad heuristic behind the pull home's "keep scrolling past the top"
// rule (docs/HOME_SCREEN.md § "Back to home").
const wheel = (deltaY: number, deltaMode = 0, wheelDeltaY?: number) =>
    ({ deltaY, deltaMode, wheelDeltaY }) as unknown as WheelEvent;

describe("isNotchedWheel", () => {
    it("reads Firefox's line-mode wheel as notched", () => {
        expect(isNotchedWheel(wheel(-3, 1))).toBe(true);
    });
    it("reads a Chromium mouse notch (wheelDeltaY a multiple of 120) as notched", () => {
        expect(isNotchedWheel(wheel(-100, 0, 120))).toBe(true);
        expect(isNotchedWheel(wheel(-125, 0, 120))).toBe(true); // a zoomed / high-dpi page
    });
    it("reads a trackpad (wheelDeltaY = -3 × deltaY) as not notched, even on a multiple of 120", () => {
        expect(isNotchedWheel(wheel(-7, 0, 21))).toBe(false);
        expect(isNotchedWheel(wheel(-40, 0, 120))).toBe(false);
    });
    it("is not notched without the legacy field in pixel mode", () => {
        expect(isNotchedWheel(wheel(-100, 0))).toBe(false);
    });
});
