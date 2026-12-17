import { Box } from "@mui/material";
import PageHeader from "../../../components/PageHeader";
import { EIP_PANEL_GUTTER } from "./styled";
import { useEipColors } from "./useEipPalette";
import { squeezeShift } from "./eipBandLayout";

/**
 * EipBandTitle — the title row of an eip band face ("More Info", "Compare"), which only a
 * maximized sheet shows. A real leaf PageHeader, so the title lands on exactly the pixels a
 * drill-in page's would. It brings its own 18px side padding, so it cancels the content's
 * gutter. Its chevron is hidden, not removed: it holds the title on the page's column, and
 * the pinned EipBandCaret draws over it.
 *
 * Layer: feature component (src/features/flashcards). Depended on by: EipUpperPanel,
 * compare/CompareBand. Docs: docs/EIP_SHEET_GESTURES.md § Telescope.
 */
interface EipBandTitleProps {
    title: string;
    /** The (hidden) chevron's action — kept equal to the pinned caret's. */
    onBack: () => void;
    showFlame: boolean;
    /** The band's whole closable spacing: shifting by it holds the title still (squeezeShift). */
    squeezable: number;
    rootRef?: React.Ref<HTMLDivElement>;
}

const EipBandTitle: React.FC<EipBandTitleProps> = ({ title, onBack, showFlame, squeezable, rootRef }) => {
    const colors = useEipColors();
    return (
        <Box
            ref={rootRef}
            className="eip-upper__title-row"
            sx={{
                flexShrink: 0,
                margin: `0 -${EIP_PANEL_GUTTER}px`,
                "& .page-header__back-icon": { visibility: "hidden" },
                ...squeezeShift(squeezable),
            }}
        >
            <PageHeader
                title={title}
                arrowDirection="down"
                onBack={onBack}
                safeAreaTop={false}
                showFlame={showFlame}
                titleColor={colors.ink}
            />
        </Box>
    );
};

export default EipBandTitle;
