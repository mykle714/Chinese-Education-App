import { shadeHex } from "./shadeHex";

/**
 * softStock — the slab the SOFT-SHAPE EXPERIMENT cuts its HTML pieces from (docs/SOFT_SHAPES.md):
 * the mini cards (features/softShapes/softCardStock.ts) and the Learning / Mastered keys
 * (components/softKeycap.ts), so both share one corner, thickness and side.
 *
 * The side is ONE continuous gradient, face → wall → back edge, with no seam:
 *   - the piece's own box is painted the WALL colour, and the face is a blurred glow around an
 *     inset panel (`softFaceGlow`) that fades out before the right and bottom edges. So the
 *     box's antialiased edge pixels are already the wall's tone. (A face-coloured box with an
 *     inset shade let them bleed through as a pale hairline round the corner.)
 *   - the wall starts at that same tone and darkens evenly to the back edge (`softSide`).
 *
 * Layer: theme style helper (src/theme). Pure. Only the `/soft-shapes` test page draws it.
 */

/** A card's corner radius over its width (today's stock ≈ 0.09). */
export const SOFT_CARD_CORNER_RATIO = 0.18;
/**
 * The slab's thickness, px, by card size: how far its side shows past the face. A little thinner
 * than the base stock's 4 / 6 (user request 2026-12-25), and about the same share of the width at
 * both sizes. Whole px, so the back edge lands on a pixel at any screen density.
 */
export const SOFT_WALL_PX = { regular: 3, large: 5 } as const;
/**
 * The rounded front edge, px: the face colour is half gone `inset` in from the right and bottom
 * edges, blurred over `blur`. Keep blur ≤ inset, or face colour is left at the edge as a seam.
 */
export const SOFT_FRONT_EDGE_PX = {
    regular: { inset: 3, blur: 3 },
    large: { inset: 4.5, blur: 4.5 },
} as const;

/** How much darker than the wall the back edge gets where it turns out of sight. */
const BACK_EDGE_SHADE = 0.1;
/** Slices per px of side: each is one device pixel on a 3x phone. */
const SLICES_PER_PX = 3;

/** The face, as the box-shadow of a panel `panelInset` px inside the piece (clipped by the piece's rounded box). */
export function softFaceGlow(face: string, panelInset: number, { inset, blur }: { inset: number; blur: number }): string {
    // Right/bottom it stops `inset` short of the edge; top/left it runs `blur` past it, so those stay plain face.
    const right = panelInset - inset;
    const left = panelInset + blur;
    const shift = (left - right) / 2;
    return `${-shift}px ${-shift}px ${blur}px ${(left + right) / 2}px ${face}`;
}

/**
 * The side as box-shadow slices, front to back: a straight wall, then a quarter-round
 * onto the back face. Slices are spaced evenly by how far they SHOW past the face, up to
 * `reach`, so the tone changes evenly. On the round, a slice is the outline further back
 * along (1, 1) and shrunk (negative spread). The round stops at 45°, the furthest the viewer
 * can see: past that it is hidden behind itself. There it shows (√2 − 1) × `radius`.
 */
export function softSide(wall: string, reach: number, radius: number): string[] {
    const straight = reach - (Math.SQRT2 - 1) * radius;
    const slices = Math.round(reach * SLICES_PER_PX);
    return Array.from({ length: slices }, (_, i) => {
        const t = (i + 1) / slices;
        const shown = reach * t;
        let back = shown;
        let shrink = 0;
        if (shown > straight) {
            // shown − straight = radius·(sin a + cos a − 1) = radius·(√2·cos(a − 45°) − 1), solved for a.
            const cos = Math.min(1, ((shown - straight) / radius + 1) / Math.SQRT2);
            const angle = Math.PI / 4 - Math.acos(cos);
            shrink = radius * (1 - Math.cos(angle));
            back = shown + shrink;
        }
        return `${back.toFixed(3)}px ${back.toFixed(3)}px 0 ${(-shrink).toFixed(3)}px ${shadeHex(wall, BACK_EDGE_SHADE * t)}`;
    });
}
