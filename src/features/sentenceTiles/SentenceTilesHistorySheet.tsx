import { useCallback, useRef } from "react";
import { Box, Typography } from "@mui/material";
import SheetPanel, { type SheetPanelBodyHandle } from "../../components/sheet/SheetPanel";
import type { SentenceTilesGameView, SentenceTilesMoveView } from "../../../server/contracts/sentenceTiles";
import SentenceTilesMoveLog from "./SentenceTilesMoveLog";
import { mutedTextSx } from "./sentenceTilesStyles";

/**
 * SentenceTilesHistorySheet — the game's move history as a pull-up panel
 * (docs/SENTENCE_TILES_GAME.md § "Pages" → the History sheet).
 *
 * Raised by the game page's header **History** button (SentenceTilesGamePage). The move log
 * used to sit on the page under the action buttons; it moved in here (2026-12-08) so the page
 * keeps its height for the board and rack.
 *
 * A standard modal SheetPanel (titled "History", ✕ + drag-down to dismiss, opens at the
 * default 60% and drags up to full screen). The body is one element that is both the
 * gesture root and the scroller (the SkippedCardsSheet / NotebookWordPickerSheet pattern).
 *
 * Tapping a judged row opens its verdict popup ABOVE this sheet (SentenceTilesVerdictPopup's
 * zIndex clears SheetPanel's 1200+ layers); closing the verdict lands back on the list.
 *
 * Mounted only while open: the host unmounts it on `onClose` (fired after the dismiss
 * animation). The rows read the live `game`, so a heartbeat update while the sheet is
 * open shows up in place.
 *
 * Layer: feature component, presentational. Depended on by: SentenceTilesGamePage.tsx.
 */
export default function SentenceTilesHistorySheet({
    game,
    onOpenVerdict,
    loadingMoveId,
    onClose,
}: {
    game: SentenceTilesGameView;
    onOpenVerdict: (move: SentenceTilesMoveView) => void;
    /** The row whose verdict is being fetched (dimmed, not re-tappable), or null. */
    loadingMoveId: number | null;
    onClose: () => void;
}) {
    const bodyRef = useRef<SheetPanelBodyHandle | null>(null);
    const setBody = useCallback((node: HTMLDivElement | null) => {
        bodyRef.current = { root: node, scroll: node };
    }, []);

    return (
        <SheetPanel onClose={onClose} bodyRef={bodyRef} bodyKey="sentence-tiles-history-sheet" title="History">
            <Box
                ref={setBody}
                className="sentence-tiles-history-sheet"
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    flex: 1,
                    minHeight: 0,
                    overflow: "auto",
                    paddingBottom: "24px",
                    // `pan-y`, not `none`: SheetPanel leaves scroll gestures to the browser.
                    touchAction: "pan-y",
                    overscrollBehavior: "contain",
                }}
            >
                {game.moves.length === 0 ? (
                    <Typography className="sentence-tiles-history-sheet__empty" sx={mutedTextSx}>No moves yet.</Typography>
                ) : (
                    <SentenceTilesMoveLog game={game} onOpenVerdict={onOpenVerdict} loadingMoveId={loadingMoveId} />
                )}
            </Box>
        </SheetPanel>
    );
}
