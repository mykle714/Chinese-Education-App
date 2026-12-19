import { Box } from "@mui/material";
import Icon from "../../../components/Icon";
import PanelDownKey from "../../../components/sheet/PanelDownKey";
import { SWITCH_KEY_WIDTH } from "../../beginnerKeyboard/keycapStyle";
import { EIP_PANEL_GUTTER } from "./styled";
import { useEipColors } from "./useEipPalette";
import { CARET_GLYPH_PX, CARET_HIT_OVERHANG, CARET_HIT_PX, CARET_OPEN_TOP, CARET_TRAVEL, DOWN_KEY_OPEN_TOP, DOWN_KEY_TRAVEL } from "./eipBandLayout";

/**
 * EipBandCaret — the one control pinned to the top corner of an eip band face: the word face's
 * white down key (`kind="down"`, PanelDownKey, top-RIGHT: closes the panel) and the compare face's bare
 * left arrow (`kind="back"`, top-LEFT: back to the word).
 * Must sit inside EipUpperPanel's telescope frame, whose CSS variables drive its travel.
 *
 * Layer: feature component (src/features/flashcards). Depended on by: EipUpperPanel,
 * compare/CompareBand. Docs: docs/EIP_SHEET_GESTURES.md § Telescope.
 */
interface EipBandCaretProps {
    kind: "down" | "back";
    label: string;
    onClick: () => void;
    className?: string;
}

const EipBandCaret: React.FC<EipBandCaretProps> = ({ kind, label, onClick, className }) => {
    const colors = useEipColors();
    const isDown = kind === "down";
    const openTop = isDown ? DOWN_KEY_OPEN_TOP : CARET_OPEN_TOP;
    const travel = isDown ? DOWN_KEY_TRAVEL : CARET_TRAVEL;
    return (
        <Box
            className={className ? `eip-upper__caret ${className}` : "eip-upper__caret"}
            role="button"
            aria-label={label}
            onClick={onClick}
            sx={{
                position: "absolute",
                zIndex: 1,
                [isDown ? "right" : "left"]: EIP_PANEL_GUTTER - CARET_HIT_OVERHANG,
                top: openTop - CARET_HIT_OVERHANG,
                boxSizing: "border-box",
                padding: `${CARET_HIT_OVERHANG}px`,
                // The key is wide enough to tap, and the Add key ends just left of it,
                // so its tap target does not overhang that side.
                paddingLeft: isDown ? 0 : `${CARET_HIT_OVERHANG}px`,
                width: isDown ? CARET_HIT_OVERHANG + SWITCH_KEY_WIDTH : CARET_HIT_PX,
                display: "flex",
                alignItems: "flex-start",
                cursor: "pointer",
                // Toward max: ease onto the page header's line (`--sheet-telescope-t`).
                // Below the open height: lift by what the frame has clipped off its top
                // (`--sheet-telescope-clip`), so the caret stays on the trail row's line
                // and is clipped away with it as the panel minimizes, rather than riding
                // the descending top edge down. The two never overlap (t is 0 below open,
                // clip is 0 above it).
                transform: `translateY(calc(${travel}px * var(--sheet-telescope-t, 0) - var(--sheet-telescope-clip, 0px)))`,
                transition: "transform var(--sheet-telescope-transition, 0ms) ease-out",
            }}
        >
            {isDown ? <PanelDownKey /> : <Icon name="arrow_back" size={CARET_GLYPH_PX} color={colors.ink} />}
        </Box>
    );
};

export default EipBandCaret;
