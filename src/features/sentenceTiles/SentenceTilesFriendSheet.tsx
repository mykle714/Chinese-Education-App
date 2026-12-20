import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Box, Typography } from "@mui/material";
import SheetPanel, { type SheetPanelBodyHandle } from "../../components/sheet/SheetPanel";
import Icon from "../../components/Icon";
import { useAuth } from "../../AuthContext";
import { COLORS } from "../../theme/colors";
import { WEIGHT } from "../../theme/scale";
import { fetchFollowing, type FollowUserSummary } from "../../api/follows";
import { createSentenceTilesGame, sentenceTilesErrorMessage } from "../../api/sentenceTiles";
import type { SentenceTilesGameSummary } from "../../../server/contracts/sentenceTiles";
import { mutedTextSx, playerName } from "./sentenceTilesStyles";
import { rowMetaSx, rowSx, rowTitleSx } from "./SentenceTilesGameRows";

/**
 * SentenceTilesFriendSheet — "Challenge a friend": pick an opponent from the people you follow
 * (docs/SENTENCE_TILES_GAME.md § "Pages" → `/sentence-tiles`).
 *
 * The server accepts any opponent who isn't blocked either way (migration 219), but a picker
 * needs a list, and who you follow is the list you chose. Picking someone creates a draft and
 * opens it; your opening move is what sends the challenge. One open game per pair: a player you
 * already have a pending or active game with reads "Open game" and goes to that game.
 *
 * Layer: feature component. Data: src/api/follows.ts, src/api/sentenceTiles.ts.
 * Depended on by: SentenceTilesPage.tsx.
 */
export default function SentenceTilesFriendSheet({
    games,
    onOpen,
    onClose,
}: {
    games: SentenceTilesGameSummary[];
    onOpen: (gameId: string) => void;
    onClose: () => void;
}) {
    const { user } = useAuth();
    const bodyRef = useRef<SheetPanelBodyHandle | null>(null);
    const setBody = useCallback((node: HTMLDivElement | null) => {
        bodyRef.current = { root: node, scroll: node };
    }, []);

    /** Null while loading. */
    const [friends, setFriends] = useState<FollowUserSummary[] | null>(null);
    const [creatingFor, setCreatingFor] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!user?.id) return;
        let cancelled = false;
        fetchFollowing()
            .then((list) => { if (!cancelled) setFriends(list); })
            .catch((err) => {
                if (cancelled) return;
                console.error("SentenceTilesFriendSheet: failed to load who you follow", err);
                setFriends([]);
                setError("Couldn't load the people you follow.");
            });
        return () => { cancelled = true; };
        // Keyed on the stable auth identity, not `token` (CLAUDE.md ⛔ rule).
    }, [user?.id]);

    const challenge = useCallback(async (friend: FollowUserSummary) => {
        setCreatingFor(friend.userId);
        setError(null);
        try {
            const game = await createSentenceTilesGame(friend.userId);
            onOpen(game.id);
        } catch (err) {
            console.error("SentenceTilesFriendSheet: failed to create a game", err);
            setError(sentenceTilesErrorMessage(err));
        } finally {
            setCreatingFor(null);
        }
    }, [onOpen]);

    const openGameByOpponent = useMemo(() => new Map(
        games.filter((g) => g.status === "pending" || g.status === "active").map((g) => [g.opponent.userId, g.id]),
    ), [games]);

    return (
        <SheetPanel onClose={onClose} bodyRef={bodyRef} bodyKey="sentence-tiles-friend-sheet" title="Challenge a friend">
            <Box
                ref={setBody}
                className="sentence-tiles-friend-sheet"
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    flex: 1,
                    minHeight: 0,
                    overflow: "auto",
                    padding: "8px 16px 24px",
                    // `pan-y`, not `none`: SheetPanel leaves scroll gestures to the browser.
                    touchAction: "pan-y",
                    overscrollBehavior: "contain",
                }}
            >
                {error && <Typography className="sentence-tiles-friend-sheet__error" sx={{ ...rowMetaSx, color: COLORS.dangerInk }}>{error}</Typography>}
                {friends === null && <Typography className="sentence-tiles-friend-sheet__loading" sx={mutedTextSx}>Loading…</Typography>}
                {friends?.length === 0 && !error && (
                    <Typography className="sentence-tiles-friend-sheet__empty" sx={mutedTextSx}>
                        Follow someone first (Account → Follow → Search) to challenge them.
                    </Typography>
                )}
                {friends?.map((f) => {
                    const openGameId = openGameByOpponent.get(f.userId);
                    return (
                        <Box
                            key={f.userId}
                            component="button"
                            type="button"
                            className="sentence-tiles-friend-sheet__row"
                            disabled={creatingFor !== null}
                            onClick={() => (openGameId ? onOpen(openGameId) : challenge(f))}
                            sx={rowSx}
                        >
                            <Icon name="person" size={22} color={COLORS.onSurface} />
                            <Box className="sentence-tiles-friend-sheet__identity" sx={{ flex: 1, minWidth: 0, textAlign: "left" }}>
                                <Typography sx={rowTitleSx}>{playerName(f)}</Typography>
                                <Typography sx={rowMetaSx}>@{f.username}</Typography>
                            </Box>
                            <Typography className="sentence-tiles-friend-sheet__action" sx={{ ...rowMetaSx, fontWeight: WEIGHT.semibold, color: COLORS.onSurface }}>
                                {openGameId ? "Open game" : creatingFor === f.userId ? "Starting…" : "Challenge"}
                            </Typography>
                        </Box>
                    );
                })}
            </Box>
        </SheetPanel>
    );
}
