import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import { COLORS, RAMP } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import type { SentenceTilesRackTile } from "../../../server/contracts/sentenceTiles";
import { TILE_RADIUS_PX, TILE_WALL_ALLOWANCE_PX } from "./sentenceTilesStyles";
import { BAG_ZONE, BAND_PAD_BOTTOM, BAND_PAD_TOP, BAND_PAD_X, INNER_GAP_PX, ROW_GAP_PX, ZONE_GAP_PX, type Zone } from "./rackZoneLayout";

/**
 * RackZones — the rack laid out in rows, each run of slots that draws from one POS bag sitting on
 * its own coloured band with a tiny caption (docs/SENTENCE_TILES_GAME.md § "Pages" → rack zones).
 *
 * The server deals the rack in SENTENCE_TILES_RACK_SPLIT order (noun 4, misc 2 | verb 3,
 * describer 3; since 2026-12-09), so with two rows of 6 every bag's band sits inside one row:
 *
 *     ╭ NOUN ─────────────╮ ╭ MISC ─╮
 *     │ ▢  ▢  ▢  ▢        │ │ ▢  ▢  │
 *     ╰───────────────────╯ ╰───────╯
 *     ╭ VERB ───────╮ ╭ DESC ───────╮
 *     │ ▢  ▢  ▢     │ │ ▢  ▢  ▢     │
 *
 * A band is drawn per RUN of consecutive same-bag slots within a row, from each tile's `bag` (the
 * game view adds it). So a rack dealt before the POS bags (any mix, any order) still gets truthful
 * colours, just in shorter runs. A slot emptied this turn (its tile is on the board) keeps its
 * place on the band, so the band shows which bag the replacement will come from.
 *
 * COLOURS (owner, 2026-12-02): noun blu, describer pur, verb org, misc yel, at RAMP's
 * `surface` tier. The paler `tint` tier (97.5% L) vanished against the page. Moss is the game's own
 * hue and is not used here. Bands carry no outline: they are zones on the page, not tappable cards.
 *
 * Geometry + colours: rackZoneLayout.ts (rackZoneRows, rackZoneTilePx, BAG_ZONE).
 *
 * Layer: feature component (presentational). The page supplies each slot's content via
 * `renderSlot`, so the drag / select / exchange behaviour stays in SentenceTilesGamePage.tsx.
 */

interface RackZonesProps {
    rows: Zone[][];
    renderSlot: (tile: SentenceTilesRackTile) => ReactNode;
}

export default function RackZones({ rows, renderSlot }: RackZonesProps) {
    return (
        <Box className="sentence-tiles-rack__rows" sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: `${ROW_GAP_PX}px` }}>
            {rows.map((zones, r) => (
                <Box key={r} className="sentence-tiles-rack__row" sx={{ display: "flex", justifyContent: "center", alignItems: "flex-start", gap: `${ZONE_GAP_PX}px` }}>
                    {zones.map((zone, z) => {
                        const look = zone.bag ? BAG_ZONE[zone.bag] : null;
                        return (
                            <Box
                                key={`${r}-${z}`}
                                className={`sentence-tiles-rack__zone sentence-tiles-rack__zone--${zone.bag ?? "none"}`}
                                sx={{
                                    position: "relative",
                                    display: "flex",
                                    alignItems: "flex-start",
                                    gap: `${INNER_GAP_PX}px`,
                                    // The right / bottom padding also make room for the last tile's wall.
                                    padding: `${BAND_PAD_TOP}px ${BAND_PAD_X + TILE_WALL_ALLOWANCE_PX}px ${BAND_PAD_BOTTOM + TILE_WALL_ALLOWANCE_PX}px ${BAND_PAD_X}px`,
                                    borderRadius: `${TILE_RADIUS_PX + BAND_PAD_X}px`,
                                    backgroundColor: look ? RAMP[look.hue].surface : "transparent",
                                }}
                            >
                                {look && (
                                    <Typography
                                        className="sentence-tiles-rack__zone-label"
                                        aria-hidden
                                        sx={{
                                            position: "absolute",
                                            top: 3,
                                            left: BAND_PAD_X + 2,
                                            fontFamily: FONTS.sans,
                                            fontSize: SIZE.micro,
                                            fontWeight: WEIGHT.semibold,
                                            lineHeight: LEADING.none,
                                            letterSpacing: "0.06em",
                                            textTransform: "uppercase",
                                            color: COLORS.textSecondary,
                                        }}
                                    >
                                        {look.label}
                                    </Typography>
                                )}
                                {zone.tiles.map((t) => renderSlot(t))}
                            </Box>
                        );
                    })}
                </Box>
            ))}
        </Box>
    );
}
