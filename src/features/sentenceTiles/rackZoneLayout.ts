import { type RampHue } from "../../theme/colors";
import type { SentenceTilesBagId, SentenceTilesRackTile } from "../../../server/contracts/sentenceTiles";
import { TILE_WALL_ALLOWANCE_PX } from "./sentenceTilesStyles";

/**
 * rackZoneLayout — the rack's POS-band layout: each bag's colour + caption, the rack cut into
 * rows and same-bag runs, and the tile size that fits every row (docs/SENTENCE_TILES_GAME.md
 * § "Pages" → rack zones). Pure helpers, split from RackZones.tsx so that file exports only
 * a component (fast refresh).
 *
 * Read by: RackZones.tsx, SentenceTilesGamePage.tsx.
 */

/** Each bag's hue and caption. */
export const BAG_ZONE: Record<SentenceTilesBagId, { hue: RampHue; label: string }> = {
    noun: { hue: "blu", label: "Noun" },
    describer: { hue: "pur", label: "Desc" },
    verb: { hue: "org", label: "Verb" },
    misc: { hue: "yel", label: "Misc" },
};

/** Space between tiles inside a band, beyond each tile's wall (as the old flat rack). */
export const RACK_TILE_GAP_PX = 6;
/** A band's inner padding: sides, top (room for the caption) and bottom. */
export const BAND_PAD_X = 5;
export const BAND_PAD_TOP = 16;
export const BAND_PAD_BOTTOM = 5;
/** Space between two bands in a row, and between rows. */
export const ZONE_GAP_PX = 6;
export const ROW_GAP_PX = 6;
/** Gap between neighbouring tiles; includes the left tile's wall, which draws right of its face. */
export const INNER_GAP_PX = RACK_TILE_GAP_PX + TILE_WALL_ALLOWANCE_PX;

export interface Zone {
    bag: SentenceTilesBagId | null;
    tiles: SentenceTilesRackTile[];
}

/** The rack cut into rows of `perRow`, each row into runs of same-bag slots. */
export function rackZoneRows(rack: readonly SentenceTilesRackTile[], perRow: number): Zone[][] {
    const rows: Zone[][] = [];
    for (let start = 0; start < rack.length; start += perRow) {
        const zones: Zone[] = [];
        for (const t of rack.slice(start, start + perRow)) {
            const bag = t.bag ?? null;
            const last = zones[zones.length - 1];
            if (last && last.bag === bag) last.tiles.push(t);
            else zones.push({ bag, tiles: [t] });
        }
        rows.push(zones);
    }
    return rows;
}

/**
 * The largest tile side (≤ maxPx) at which every row fits `width`: a row of n tiles in z bands
 * needs n faces + (n − z) inner gaps + z × (both side pads + the last tile's wall) + (z − 1) band gaps.
 */
export function rackZoneTilePx(rows: Zone[][], width: number, maxPx: number): number {
    if (width <= 0) return maxPx;
    let px = maxPx;
    for (const zones of rows) {
        const n = zones.reduce((sum, z) => sum + z.tiles.length, 0);
        if (n === 0) continue;
        const z = zones.length;
        const chrome = (n - z) * INNER_GAP_PX + z * (BAND_PAD_X * 2 + TILE_WALL_ALLOWANCE_PX) + (z - 1) * ZONE_GAP_PX;
        px = Math.min(px, Math.floor((width - chrome) / n));
    }
    return Math.max(0, px);
}

