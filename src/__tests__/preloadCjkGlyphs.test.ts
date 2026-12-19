import { afterEach, describe, expect, it, vi } from "vitest";
import { preloadCjkGlyphs } from "../utils/preloadCjkGlyphs";

/** Stub the page: `--cjk-font` on :root, and a FontFaceSet whose primary face covers `covered`. */
function stubPage(covered: string) {
    const load = vi.fn(async (_font: string, char: string) => (covered.includes(char) ? [{}] : []));
    vi.stubGlobal("document", { fonts: { load }, documentElement: {} });
    vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => '"Maru", "Noto"' }));
    return load;
}

afterEach(() => vi.unstubAllGlobals());

describe("preloadCjkGlyphs", () => {
    it("loads each distinct character from the primary face only", async () => {
        const load = stubPage("你好");
        preloadCjkGlyphs("你好你");
        await new Promise((r) => setTimeout(r));
        expect(load.mock.calls).toEqual([["400 16px \"Maru\"", "你"], ["400 16px \"Maru\"", "好"]]);
    });

    it("falls through to the whole stack for a character the primary face lacks", async () => {
        const load = stubPage("你");
        preloadCjkGlyphs("妤");
        await new Promise((r) => setTimeout(r));
        expect(load).toHaveBeenLastCalledWith('400 16px "Maru", "Noto"', "妤");
    });

    it("does nothing without a FontFaceSet", () => {
        vi.stubGlobal("document", undefined);
        expect(() => preloadCjkGlyphs("你")).not.toThrow();
    });
});
