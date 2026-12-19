import { FONTS } from "../theme/fonts";
import { WEIGHT } from "../theme/scale";
import { resolveFontFamily } from "./canvasText";

/**
 * Download the web-font slices that draw `text`, before it is on screen.
 *
 * WHY: the app's Chinese face is ~600 unicode-range slices (src/theme/cjkFontOptions.ts).
 * The browser fetches a slice only when one of its characters is first laid out, and the
 * stylesheet sets no `font-display`, so until it lands the character is INVISIBLE (the
 * block period, ~3s), not drawn in a fallback. A surface that reveals text under a clock
 * has to warm it first.
 *
 * Asks for the first family alone, one character at a time: `document.fonts.load` on the
 * whole stack would download the slice from EVERY web font in it. Only a character that
 * face has no slice for falls through to the rest of the stack, which is what will draw it.
 *
 * Fire-and-forget: never throws. A failed slice just loads when drawn, as it would have.
 * Regular weight, cpcd's default (CPCDRow without `bold`).
 *
 * Layer: shared util. Used by Speed Reading (docs/SPEED_READING_GAME.md § "`FEEDBACK_MS`
 * is not the whole gap the player feels"). Memory Map has its own AWAITED load
 * (memory-map/glyphShapes.ts), because it measures the glyphs.
 */
export function preloadCjkGlyphs(text: string): void {
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    if (!fonts) return; // tests, SSR
    const stack = resolveFontFamily(FONTS.cjk);
    const primary = stack.split(",")[0].trim();
    // The size is required by the shorthand but does not affect which slice is fetched.
    const font = (family: string) => `${WEIGHT.regular} 16px ${family}`;
    for (const char of new Set(text)) {
        fonts.load(font(primary), char)
            .then((faces) => (faces.length > 0 ? faces : fonts.load(font(stack), char)))
            .catch(() => { /* loads when drawn */ });
    }
}
