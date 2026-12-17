import { Box } from "@mui/material";
import Icon from "../../../components/Icon";
import { EIP_PANEL_GUTTER } from "./styled";
import { useEipColors } from "./useEipPalette";
import { CARET_GLYPH_PX, CARET_HIT_OVERHANG, CARET_HIT_PX, CARET_OPEN_TOP, CARET_TRAVEL } from "./eipBandLayout";

/**
 * EipBandCaret — the one control pinned to the top-left of an eip band face: the word face's
 * down caret (closes the panel) and the compare face's left arrow (back to the word).
 * Must sit inside EipUpperPanel's telescope frame, whose CSS variables drive its travel.
 *
 * Layer: feature component (src/features/flashcards). Depended on by: EipUpperPanel,
 * compare/CompareBand. Docs: docs/EIP_SHEET_GESTURES.md § Telescope.
 */
interface EipBandCaretProps {
    icon: string;
    label: string;
    onClick: () => void;
    className?: string;
}

const EipBandCaret: React.FC<EipBandCaretProps> = ({ icon, label, onClick, className }) => {
    const colors = useEipColors();
    return (
        <Box
            className={className ? `eip-upper__caret ${className}` : "eip-upper__caret"}
            role="button"
            aria-label={label}
            onClick={onClick}
            sx={{
                position: "absolute",
                zIndex: 1,
                left: EIP_PANEL_GUTTER - CARET_HIT_OVERHANG,
                top: CARET_OPEN_TOP - CARET_HIT_OVERHANG,
                width: CARET_HIT_PX,
                height: CARET_HIT_PX,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                // Toward max: ease onto the page header's line (`--sheet-telescope-t`).
                // Below the open height: lift by what the frame has clipped off its top
                // (`--sheet-telescope-clip`), so the caret stays on the trail row's line
                // and is clipped away with it as the panel minimizes, rather than riding
                // the descending top edge down. The two never overlap (t is 0 below open,
                // clip is 0 above it).
                transform: `translateY(calc(${CARET_TRAVEL}px * var(--sheet-telescope-t, 0) - var(--sheet-telescope-clip, 0px)))`,
                transition: "transform var(--sheet-telescope-transition, 0ms) ease-out",
            }}
        >
            <Icon name={icon} size={CARET_GLYPH_PX} color={colors.ink} />
        </Box>
    );
};

export default EipBandCaret;
