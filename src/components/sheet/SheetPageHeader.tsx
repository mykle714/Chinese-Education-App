import { forwardRef, useImperativeHandle, useRef } from "react";
import { Box } from "@mui/material";
import type { useDrag } from "@use-gesture/react";
import PageHeader from "../PageHeader";
import PanelDownKey from "./PanelDownKey";
import type { SheetTelescopeHandle } from "./SheetPanel";

/**
 * SheetPageHeader — a sheet header that BECOMES a page header at max: a real leaf
 * PageHeader (title, then the white PanelDownKey in the right corner) with no ✕. For a sheet whose maximized state
 * should be indistinguishable from a drill-in page. Today: AccountSheet.
 *
 * It matches the eip's caret at both ends of its travel (EipUpperPanel):
 *   - open height: the caret sits on the same line as the eip's trail-row caret;
 *   - max: the header lands on a leaf page's line (the title starts on the gutter: there is no back control).
 *
 * Those two positions are 10px apart, and SheetPanel's TELESCOPE supplies the difference:
 * `extra` here is a plain spacer rather than a title row, so the frame reveals it only as
 * the sheet is pulled to max. SheetPanel's merged top padding adds the status-bar inset.
 *
 * The host passes SheetPanel `telescopeRef`, `showClose={false}` and `edgePadding={false}`
 * (plus `showGrabber={false}` for no drag bar; AccountSheet keeps the bar and passes
 * `withGrabber` here instead — see the note above the props), then renders this first from the `children` render function,
 * wiring `dismiss` to `onClose`. The whole header is a resize handle; filterTaps keeps
 * the caret tappable.
 *
 * Layer: shared presentational (src/components/sheet). Depended on by: AccountSheet.
 * Docs: docs/EIP_SHEET_GESTURES.md § Page-style sheet header.
 */

// The eip's trail-row caret centre is 28px below the sheet's top (10px pad + half its 36px
// row); half the header row's height (~22px) above that puts its top at 17px.
const OPEN_HEADER_TOP_PX = 17;
// PageHeader's leaf `padTop` (SIZE_SPEC.leaf) minus the above: the max-only extra.
const MAX_EXTRA_TOP_PX = 27 - OPEN_HEADER_TOP_PX;
// With the drag bar shown, SheetPanel's grabber row (`mobile-demo-eic-drag-zone`: 14px
// above the pill under `edgePadding={false}`, the 5px pill, 8px below) already supplies the
// gap above the header — it is taller than OPEN_HEADER_TOP_PX — so the header adds none of
// its own and its row starts right under the pill's 8px. The caret then sits 10px lower
// than the eip's (which has no top pill); it cannot match it with a pill above.

interface SheetPageHeaderProps {
    title: string;
    /** The caret's action — SheetPanel's `dismiss`. */
    onClose: () => void;
    bindHeaderDrag: ReturnType<typeof useDrag>;
    /** SheetPanel draws its grabber row above this header (`showGrabber` left on). */
    withGrabber?: boolean;
}

const SheetPageHeader = forwardRef<SheetTelescopeHandle, SheetPageHeaderProps>(function SheetPageHeader(
    { title, onClose, bindHeaderDrag, withGrabber = false },
    ref,
) {
    const frameRef = useRef<HTMLDivElement | null>(null);
    const contentRef = useRef<HTMLDivElement | null>(null);
    const extraRef = useRef<HTMLDivElement | null>(null);
    useImperativeHandle(ref, () => ({
        get frame() { return frameRef.current; },
        get content() { return contentRef.current; },
        get extra() { return extraRef.current; },
    }), []);

    return (
        <Box
            ref={frameRef}
            className="sheet-page-header"
            {...bindHeaderDrag()}
            sx={{
                flexShrink: 0,
                // Height is owned by SheetPanel (writeTelescope); starts closed.
                height: 0,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                // Bottom-anchored, so the spacer is clipped off the top until max.
                justifyContent: "flex-end",
                touchAction: "none",
                userSelect: "none",
            }}
        >
            <Box ref={contentRef} className="sheet-page-header__content" sx={{ flexShrink: 0 }}>
                <Box ref={extraRef} className="sheet-page-header__max-spacer" sx={{ height: MAX_EXTRA_TOP_PX }} />
                <Box
                    className="sheet-page-header__row"
                    sx={{
                        "& .page-header": {
                            paddingTop: `${withGrabber ? 0 : OPEN_HEADER_TOP_PX}px`,
                        },
                    }}
                >
                    {/* No flame: like the pull-up sheets, this surface is not a study page,
                        and a second PageHeader flame would add a second accrual tick. */}
                    <PageHeader
                        title={title}
                        showBack={false}
                        // Stated, because a header without a back control defaults to the hub size.
                        size="leaf"
                        trailingContent={<PanelDownKey className="sheet-page-header__down-key" onClick={onClose} />}
                        safeAreaTop={false}
                        showFlame={false}
                    />
                </Box>
            </Box>
        </Box>
    );
});

export default SheetPageHeader;
