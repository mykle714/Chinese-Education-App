import { Box } from "@mui/material";
import PageHeader from "../../../components/PageHeader";
import PanelDownKey from "../../../components/sheet/PanelDownKey";
import { EIP_PANEL_GUTTER } from "./styled";
import { useEipColors } from "./useEipPalette";
import { squeezeShift } from "./eipBandLayout";

/**
 * EipBandTitle — the title row of an eip band face ("More Info", "Compare"), which only a
 * maximized sheet shows. A real leaf PageHeader, so the title lands on exactly the pixels a
 * drill-in page's would (the word face's starts on the gutter: it has no back control). It brings its own 18px side padding, so it cancels the content's
 * gutter. Its own control (Compare's back chevron, the word face's down key) is hidden, not
 * removed: it keeps the title and the flame clear of the pinned EipBandCaret drawn over it.
 *
 * Layer: feature component (src/features/flashcards). Depended on by: EipUpperPanel,
 * compare/CompareBand. Docs: docs/EIP_SHEET_GESTURES.md § Telescope.
 */
interface EipBandTitleProps {
    title: string;
    /** The (hidden) back chevron's action — kept equal to the pinned caret's. */
    onBack: () => void;
    /** The pinned control is the down key in the right corner, not a back arrow on the left. */
    downKey?: boolean;
    showFlame: boolean;
    /** The band's whole closable spacing: shifting by it holds the title still (squeezeShift). */
    squeezable: number;
    rootRef?: React.Ref<HTMLDivElement>;
}

const EipBandTitle: React.FC<EipBandTitleProps> = ({ title, onBack, downKey = false, showFlame, squeezable, rootRef }) => {
    const colors = useEipColors();
    return (
        <Box
            ref={rootRef}
            className="eip-upper__title-row"
            sx={{
                flexShrink: 0,
                margin: `0 -${EIP_PANEL_GUTTER}px`,
                "& .page-header__back-icon, & .eip-upper__title-key-space": { visibility: "hidden" },
                ...squeezeShift(squeezable),
            }}
        >
            <PageHeader
                title={title}
                arrowDirection="down"
                onBack={onBack}
                showBack={!downKey}
                // Stated, because a header without a back control defaults to the hub size.
                size="leaf"
                trailingContent={downKey ? <PanelDownKey className="eip-upper__title-key-space" /> : undefined}
                safeAreaTop={false}
                showFlame={showFlame}
                titleColor={colors.ink}
            />
        </Box>
    );
};

export default EipBandTitle;
