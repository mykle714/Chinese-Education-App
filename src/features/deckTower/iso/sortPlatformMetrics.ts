/**
 * sortPlatformMetrics.ts — acp's sort-bin geometry, kept beside the iso kit it is drawn with.
 *
 * acp (src/features/discover/SortBins.tsx) lays its four full-size bins with the S piece
 * (`SORT_BIN_CELLS`, `sortBinCellOffset`) on `SORT_BIN_PLATFORM`s `SORT_BIN_THICKNESS` thick.
 * Its only reader is acp since the Deck Tower's miniature bin (IsoSortPlatform, the old Add
 * Cards button) was replaced by the menu tray's Sort Cards key (2026-11-27).
 *
 * Docs: docs/SORT_CARDS_REQUIREMENTS.md § 5.3.
 */
import type { WorldRect } from "./geometry";

/**
 * The tetromino, in ISO GRID cells (+isoX is "right", up-right on screen; +isoY is "top",
 * up-left on screen; −isoY is down-right). One cell per bin, in acp's bin order — an S
 * piece (user layout 2026-11-09, flipped from the Z): Target down-right of Unfamiliar
 * (−isoY), Comfortable up-right of Target (+isoX), Mastered down-right of Comfortable
 * (−isoY). On screen the bins zigzag left to right high, low, high, low.
 *
 *     isoY  0   [ U ]
 *     isoY −1   [ T ][ C ]
 *     isoY −2        [ M ]
 *          isoX  0    1
 */
export const SORT_BIN_CELLS = [
    { isoX: 0, isoY: 0 }, // Unfamiliar
    { isoX: 0, isoY: -1 }, // Target
    { isoX: 1, isoY: -1 }, // Comfortable
    { isoX: 1, isoY: -2 }, // Mastered
] as const;
/**
 * One acp bin's platform footprint in acp's bin coordinates (world units at acp's scale):
 * portrait, w along x, d along y, a unit wider than the deck all round (the deck sits at
 * 0 → 4.4 in x — SortBinPrint.tsx → `SORT_BIN_DECK`). The bin's print is drawn in these
 * coordinates.
 */
export const SORT_BIN_PLATFORM: WorldRect = { x: -1, y: -1, w: 6.4, d: 8, r: 1.07 };
/** An acp bin platform's thickness (acp scale). */
export const SORT_BIN_THICKNESS = 1.2;
/** World units of floor between neighbouring acp platforms (1.4 → 1.9 on 2026-11-09, "a little" further apart). */
export const SORT_BIN_GAP = 1.9;

/**
 * A cell's offset in WORLD units at acp's scale. The iso kit's world runs +x down-right and
 * +y down-left (docs/ISO_ART_FRAMEWORK.md), so +isoX (up-right) is world −y and +isoY
 * (up-left) is world −x; one cell is a platform plus the gap on that axis.
 */
export function sortBinCellOffset(cell: { isoX: number; isoY: number }): { x: number; y: number } {
    return {
        x: -cell.isoY * (SORT_BIN_PLATFORM.w + SORT_BIN_GAP),
        y: -cell.isoX * (SORT_BIN_PLATFORM.d + SORT_BIN_GAP),
    };
}
