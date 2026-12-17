import { Box } from "@mui/material";
import type { useDrag } from "@use-gesture/react";
import { InfoSheetGrabber } from "../../../components/sheet/sheetStyled";
import type { EipPalette } from "./eipPalette";
import { useEipColors } from "./useEipPalette";

/**
 * EipShelf — the LOWER panel of an upper-band sheet (design `.tabw` + `.body`): the white
 * shelf under the tinted upper panel. Rounded top corners, a solid 3px `edge` lip above
 * it, its own small grabber (a resize handle, like the whole upper panel), then the
 * host's content. The sheet's ground shows in its corners.
 *
 * Holds both of the eip's shelf contents: the word's content tabs, and Compare's dictionary
 * search and AI comparison. The shelf itself stays put while they trade places
 * (compare/useCompareSwap); only its lip and grabber take the band's hue (`tint`).
 *
 * Reads the palette from `EipPaletteProvider` (useEipColors), so it must sit under one.
 *
 * Layer: feature component (src/features/flashcards).
 * Depended on by: InfoCardSection, compare/useCompareSwap (the radius).
 * Docs: docs/EIP_SHEET_GESTURES.md § Telescope; docs/WORD_COMPARE_FEATURE.md § Layout.
 */
interface EipShelfProps {
    /** SheetPanel's header-drag binder — the grabber zone resizes the sheet. */
    bindHeaderDrag: ReturnType<typeof useDrag>;
    /** The palette of the band above, when it is not the shelf's own (the compare face). */
    tint?: EipPalette;
    rootRef?: React.Ref<HTMLDivElement>;
    children: React.ReactNode;
}

// The shelf's top corner radius and the lip that stands above it (design `.tabw`).
export const EIP_SHELF_RADIUS_PX = 24;
const SHELF_LIP_PX = 3;
// The lip and grabber change hue as the bands trade places (useCompareSwap's midpoint).
const TINT_TRANSITION = "200ms ease 200ms";

export default function EipShelf({ bindHeaderDrag, tint, rootRef, children }: EipShelfProps) {
    const colors = useEipColors();
    const lipColors = tint ?? colors;
    return (
        <Box
            ref={rootRef}
            className="eip-shelf"
            sx={{
                // Positioned so it paints over the band's ground and content, which drop behind it.
                position: "relative",
                display: "flex",
                flexDirection: "column",
                flex: 1,
                minHeight: 0,
                background: colors.shelf,
                borderRadius: `${EIP_SHELF_RADIUS_PX}px ${EIP_SHELF_RADIUS_PX}px 0 0`,
                boxShadow: `0 -${SHELF_LIP_PX}px 0 ${lipColors.edge}`,
                transition: `box-shadow ${TINT_TRANSITION}`,
                paddingTop: "8px",
            }}
        >
            <Box
                className="eip-shelf__drag-zone"
                {...bindHeaderDrag()}
                sx={{ display: "flex", justifyContent: "center", paddingBottom: "11px", touchAction: "none", flexShrink: 0 }}
            >
                <InfoSheetGrabber
                    className="eip-shelf__grabber"
                    style={{ width: 40, background: lipColors.shelfGrab, transition: `background ${TINT_TRANSITION}` }}
                />
            </Box>
            {children}
        </Box>
    );
}
