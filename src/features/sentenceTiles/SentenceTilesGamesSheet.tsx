import { useCallback, useMemo, useRef } from "react";
import { Box, Typography } from "@mui/material";
import SheetPanel, { type SheetPanelBodyHandle } from "../../components/sheet/SheetPanel";
import type { SentenceTilesGameSummary } from "../../../server/contracts/sentenceTiles";
import { GameGroup } from "./SentenceTilesGameRows";
import { mutedTextSx } from "./sentenceTilesStyles";
import { SENTENCE_TILES_ENDED_STATUSES } from "./sentenceTilesStatus";

/**
 * SentenceTilesGamesSheet — all your games as a pull-up panel
 * (docs/SENTENCE_TILES_GAME.md § "Pages" → `/sentence-tiles`, Your games).
 *
 * Raised by the header's **Your games** button (SentenceTilesPage), whose page shows only the two
 * ways to start a game (owner, 2026-12-19). Three groups: Your move (including challenges to
 * answer), Their move (including a stranger game nobody has joined yet), and Past games. A
 * withdrawn game ('cancelled') is shown nowhere.
 *
 * The same modal SheetPanel as the game page's History sheet (SentenceTilesHistorySheet): one
 * body element that is both gesture root and scroller. Tapping a row opens that game.
 *
 * Layer: feature component, presentational. Depended on by: SentenceTilesPage.tsx.
 */
export default function SentenceTilesGamesSheet({
    games,
    loading,
    error,
    userId,
    onOpen,
    onClose,
}: {
    /** Every game the list endpoint returned, newest activity first. */
    games: SentenceTilesGameSummary[];
    loading: boolean;
    error: string | null;
    userId: string | undefined;
    onOpen: (gameId: string) => void;
    onClose: () => void;
}) {
    const bodyRef = useRef<SheetPanelBodyHandle | null>(null);
    const setBody = useCallback((node: HTMLDivElement | null) => {
        bodyRef.current = { root: node, scroll: node };
    }, []);

    const groups = useMemo(() => {
        const shown = games.filter((g) => g.status !== "cancelled");
        const live = shown.filter((g) => !SENTENCE_TILES_ENDED_STATUSES.has(g.status));
        return {
            yourMove: live.filter((g) => g.isYourTurn),
            theirMove: live.filter((g) => !g.isYourTurn),
            past: shown.filter((g) => SENTENCE_TILES_ENDED_STATUSES.has(g.status)),
        };
    }, [games]);
    const empty = groups.yourMove.length + groups.theirMove.length + groups.past.length === 0;
    const message = loading ? "Loading…" : error ?? (empty ? "No games yet." : null);

    return (
        <SheetPanel onClose={onClose} bodyRef={bodyRef} bodyKey="sentence-tiles-games-sheet" title="Your games">
            <Box
                ref={setBody}
                className="sentence-tiles-games-sheet"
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
                {message ? (
                    <Typography className="sentence-tiles-games-sheet__message" sx={mutedTextSx}>{message}</Typography>
                ) : (
                    <>
                        <GameGroup label="Your move" games={groups.yourMove} onOpen={onOpen} userId={userId} />
                        <GameGroup label="Their move" games={groups.theirMove} onOpen={onOpen} userId={userId} />
                        <GameGroup label="Past games" games={groups.past} onOpen={onOpen} userId={userId} />
                    </>
                )}
            </Box>
        </SheetPanel>
    );
}
