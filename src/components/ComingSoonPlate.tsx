import { Box, Typography } from "@mui/material";
import Icon from "./Icon";
import type { Tier2Look } from "../timeOfDay/tier2Look";
import { FONTS } from "../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../theme/scale";
import { CARD_SURFACE_RADIUS } from "../theme/surfaces";
import { roundedEdgeFilletDown, roundedEdgeRimLightTop } from "../theme/roundedEdge";

// The plate's straight drop lip, px — the same depth as the Dictionary's keycaps
// (DictionaryPageParts.tsx → KEYCAP_LIP), so raised objects on Tier-2 pages stand equally tall.
const PLATE_LIP = 4;

interface ComingSoonPlateProps {
    /** The page's Tier-2 look (`useTier2Look`, called once by the page itself). */
    look: Tier2Look;
    /** Material Symbols name shown above "Coming soon" — the placeholder feature's icon. */
    icon: string;
    /** BEM block for the class names (`<block>__coming-soon-plate`, …). */
    classBlock: string;
}

/**
 * ComingSoonPlate — the "Coming soon" placeholder body for a feature that is not built yet,
 * centred in the space between the header and the slab footer.
 *
 * The message sits on one raised plate: the look's `surface` with the app outline, the top
 * rim light and a straight `surfaceEdge` lip (CLAUDE.md § Buttons & cards, and the rounded
 * edge in src/theme/roundedEdge.ts).
 *
 * Layer: shared presentational component (renders only; no server calls).
 * Depended on by: features/lessons/LessonsPage.tsx, features/wordMap/WordMapPage.tsx.
 * Docs: docs/NAVIGATION.md (footer tabs), docs/DECK_TOWER.md § "The menu row".
 */
function ComingSoonPlate({ look, icon, classBlock }: ComingSoonPlateProps) {
    return (
        <Box
            className={`${classBlock}__stage`}
            sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", px: "16px" }}
        >
            <Box
                className={`${classBlock}__coming-soon-plate`}
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "10px",
                    width: "100%",
                    maxWidth: 280,
                    boxSizing: "border-box",
                    padding: "28px 20px 26px",
                    textAlign: "center",
                    backgroundColor: look.surface,
                    borderRadius: `${CARD_SURFACE_RADIUS}px`,
                    // Outline ring first, so the rim light below it is pushed under the ring
                    // (`insideRingPx`); then the fillet and the lip, the order the
                    // Dictionary's keycaps use.
                    boxShadow: [
                        `inset 0 0 0 1px ${look.outline}`,
                        roundedEdgeRimLightTop(look.surface, 1),
                        roundedEdgeFilletDown(look.surface, look.surfaceEdge),
                        `0 ${PLATE_LIP}px 0 ${look.surfaceEdge}`,
                    ].join(", "),
                }}
            >
                <Icon className={`${classBlock}__coming-soon-icon`} name={icon} size={36} color={look.ink2} />
                <Typography
                    className={`${classBlock}__coming-soon-title`}
                    sx={{
                        fontFamily: FONTS.sans,
                        fontSize: SIZE.title,
                        fontWeight: WEIGHT.semibold,
                        lineHeight: LEADING.tight,
                        color: look.ink,
                    }}
                >
                    Coming soon
                </Typography>
            </Box>
        </Box>
    );
}

export default ComingSoonPlate;
