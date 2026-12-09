import { useCallback, useRef } from "react";
import { Box, Typography } from "@mui/material";
import SheetPanel, { type SheetPanelBodyHandle } from "../../components/sheet/SheetPanel";
import type { SentenceTilesGameSummary } from "../../../server/contracts/sentenceTiles";
import { GameGroup } from "./SentenceTilesGameRows";
import { mutedTextSx } from "./sentenceTilesStyles";

/**
 * SentenceTilesPastGamesSheet — your ended games as a pull-up panel
 * (docs/SENTENCE_TILES_GAME.md § "Pages" → `/sentence-tiles`, Past games).
 *
 * Raised by the games page's header **Past games** button (SentenceTilesPage). The games page
 * lists only live games (owner, 2026-12-09); finished and declined games live here instead.
 * Withdrawn challenges ('cancelled') are shown nowhere: the caller filters them out.
 *
 * The same modal SheetPanel as the game page's History sheet (SentenceTilesHistorySheet): one
 * body element that is both gesture root and scroller. Tapping a row opens that game.
 *
 * Layer: feature component, presentational. Depended on by: SentenceTilesPage.tsx.
 */
export default function SentenceTilesPastGamesSheet({
    games,
    userId,
    onOpen,
    onClose,
}: {
    /** Already filtered to the ended, non-withdrawn games, newest first. */
    games: SentenceTilesGameSummary[];
    userId: string | undefined;
    onOpen: (gameId: string) => void;
    onClose: () => void;
}) {
    const bodyRef = useRef<SheetPanelBodyHandle | null>(null);
    const setBody = useCallback((node: HTMLDivElement | null) => {
        bodyRef.current = { root: node, scroll: node };
    }, []);

    return (
        <SheetPanel onClose={onClose} bodyRef={bodyRef} bodyKey="sentence-tiles-past-games-sheet" title="Past games">
            <Box
                ref={setBody}
                className="sentence-tiles-past-games-sheet"
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    flex: 1,
                    minHeight: 0,
                    overflow: "auto",
                    padding: "4px 0 24px",
                    // `pan-y`, not `none`: SheetPanel leaves scroll gestures to the browser.
                    touchAction: "pan-y",
                    overscrollBehavior: "contain",
                }}
            >
                {games.length === 0 ? (
                    <Typography className="sentence-tiles-past-games-sheet__empty" sx={mutedTextSx}>No finished games yet.</Typography>
                ) : (
                    <GameGroup games={games} onOpen={onOpen} userId={userId} />
                )}
            </Box>
        </SheetPanel>
    );
}
