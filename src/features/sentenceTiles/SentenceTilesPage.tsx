import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, Typography } from "@mui/material";
import NodePage from "../../components/NodePage";
import { FooterSpacer } from "../../components/MobileFooter";
import Icon from "../../components/Icon";
import { useAuth } from "../../AuthContext";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useSlideNavigate } from "../../hooks/useSlideNavigate";
import { navigateBackOr } from "../../utils/navigateBack";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { fetchFollowing, type FollowUserSummary } from "../../api/follows";
import { createSentenceTilesGame, fetchSentenceTilesGames, sentenceTilesErrorMessage } from "../../api/sentenceTiles";
import type { SentenceTilesGameSummary } from "../../../server/contracts/sentenceTiles";
import { TILES_HUE, mutedTextSx, pillButtonSx, playerName } from "./sentenceTilesStyles";
import { HeaderIconButton } from "../../components/PageHeader";
import { GameGroup, rowMetaSx, rowSx, rowTitleSx } from "./SentenceTilesGameRows";
import SentenceTilesPastGamesSheet from "./SentenceTilesPastGamesSheet";

/**
 * SentenceTilesPage — `/sentence-tiles`, your games (docs/SENTENCE_TILES_GAME.md § "Pages").
 *
 * A NODE page reached from the Menu popover's Sentence Tiles row (flag `sentenceTiles`, testing
 * features on). Keeps the footer with the Menu tab lit.
 *
 * Two groups of LIVE games: waiting on you (including challenges to answer) and waiting on your
 * opponent. Ended games are not on the page (owner, 2026-12-09): the header's **Past games**
 * button raises SentenceTilesPastGamesSheet with the finished and declined ones. Withdrawn
 * challenges ('cancelled') are shown nowhere. **New game** opens the opponent picker (the people you follow) inline; picking someone
 * creates a draft and opens it, because the challenger plays the opening move to send the
 * challenge (the opponent never sees a draft). Leaving that draft without an opening scraps it
 * (useDiscardDraftOnLeave), so no draft ever appears in this list.
 *
 * No polling here — the list refreshes when the page opens. The game page is the one that polls.
 * Load effect keys on `user?.id`, never `token` (CLAUDE.md ⛔ rule).
 *
 * Layer: feature page (src/features/sentenceTiles). Data: src/api/sentenceTiles.ts, src/api/follows.ts.
 */
function SentenceTilesPage() {
    usePageTitle("Sentence Tiles");
    const slideNavigate = useSlideNavigate();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [games, setGames] = useState<SentenceTilesGameSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [picking, setPicking] = useState(false);
    const [candidates, setCandidates] = useState<FollowUserSummary[] | null>(null);
    const [creatingFor, setCreatingFor] = useState<string | null>(null);
    const [createError, setCreateError] = useState<string | null>(null);

    useEffect(() => {
        if (!user?.id) return;
        let cancelled = false;
        setLoading(true);
        fetchSentenceTilesGames()
            .then((res) => {
                if (cancelled) return;
                setGames(res.games);
                setError(null);
            })
            .catch((err) => {
                if (cancelled) return;
                console.error("SentenceTilesPage: failed to load games", err);
                setError(sentenceTilesErrorMessage(err, "Couldn't load your games. Please try again later."));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => { cancelled = true; };
        // Keyed on the stable auth identity, not `token` (CLAUDE.md ⛔ rule).
    }, [user?.id]);

    const openPicker = useCallback(() => {
        setPicking((open) => !open);
        setCreateError(null);
        if (candidates === null) {
            // The picker lists the people you FOLLOW. The server accepts any opponent who
            // isn't blocked either way (migration 219), but the picker needs a list, and
            // who you follow is the list you chose.
            fetchFollowing()
                .then(setCandidates)
                .catch((err) => {
                    console.error("SentenceTilesPage: failed to load who you follow", err);
                    setCandidates([]);
                    setCreateError("Couldn't load the people you follow.");
                });
        }
    }, [candidates]);

    const challenge = useCallback(async (opponent: FollowUserSummary) => {
        setCreatingFor(opponent.userId);
        setCreateError(null);
        try {
            const game = await createSentenceTilesGame(opponent.userId);
            slideNavigate(`/sentence-tiles/${game.id}`);
        } catch (err) {
            console.error("SentenceTilesPage: failed to create a game", err);
            setCreateError(sentenceTilesErrorMessage(err));
        } finally {
            setCreatingFor(null);
        }
    }, [slideNavigate]);

    /**
     * One open game per pair (docs/SENTENCE_TILES_GAME.md § Rules; the server enforces it): a
     * player you already have a pending or active game with gets "Open game" in the picker, which
     * goes to that game instead of starting a second one.
     */
    const openGameByOpponent = useMemo(() => new Map(
        games.filter((g) => g.status === "pending" || g.status === "active").map((g) => [g.opponent.userId, g.id]),
    ), [games]);

    const groups = useMemo(() => {
        const live = (g: SentenceTilesGameSummary) => g.status === "draft" || g.status === "pending" || g.status === "active";
        return {
            yourTurn: games.filter((g) => live(g) && g.isYourTurn),
            theirTurn: games.filter((g) => live(g) && !g.isYourTurn),
            // For the Past games sheet; a withdrawn challenge never happened as far as the list goes.
            past: games.filter((g) => !live(g) && g.status !== "cancelled"),
        };
    }, [games]);
    const [pastOpen, setPastOpen] = useState(false);
    const hasLiveGames = groups.yourTurn.length + groups.theirTurn.length > 0;

    return (
        <NodePage
            title="Sentence Tiles"
            contentClassName="sentence-tiles-page-root"
            onBack={() => navigateBackOr(navigate, "/")}
            headerExtraActions={(
                <HeaderIconButton className="sentence-tiles-header__past-games" icon="history" label="Past games" onClick={() => setPastOpen(true)} />
            )}
        >
            <Box className="sentence-tiles-toolbar" sx={{ display: "flex", alignItems: "center", gap: 1.5, padding: "13px 16px 0" }}>
                <Button className="sentence-tiles-toolbar__new-game" onClick={openPicker} sx={pillButtonSx(TILES_HUE.mid)}>
                    {picking ? "Close" : "New game"}
                </Button>
                <Typography className="sentence-tiles-toolbar__hint" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, color: COLORS.textSecondary }}>
                    Build sentences from word tiles. Every line must be a real sentence.
                </Typography>
            </Box>

            {picking && (
                <Box className="sentence-tiles-opponent-picker" sx={{ padding: "10px 16px 0", display: "flex", flexDirection: "column", gap: "8px" }}>
                    {candidates === null && <Typography sx={mutedTextSx}>Loading…</Typography>}
                    {candidates?.length === 0 && !createError && (
                        <Typography sx={mutedTextSx}>Follow someone first (Account → Follow → Search) to challenge them.</Typography>
                    )}
                    {candidates?.map((f) => {
                        const openGameId = openGameByOpponent.get(f.userId);
                        return (
                        <Box
                            key={f.userId}
                            component="button"
                            type="button"
                            className="sentence-tiles-opponent-picker__row"
                            disabled={creatingFor !== null}
                            onClick={() => (openGameId ? slideNavigate(`/sentence-tiles/${openGameId}`) : challenge(f))}
                            sx={rowSx}
                        >
                            <Icon name="person" size={22} color={COLORS.onSurface} />
                            <Box sx={{ flex: 1, textAlign: "left" }}>
                                <Typography sx={rowTitleSx}>{playerName(f)}</Typography>
                                <Typography sx={rowMetaSx}>@{f.username}</Typography>
                            </Box>
                            <Typography sx={{ ...rowMetaSx, fontWeight: WEIGHT.semibold, color: COLORS.onSurface }}>
                                {openGameId ? "Open game" : creatingFor === f.userId ? "Starting…" : "Challenge"}
                            </Typography>
                        </Box>
                        );
                    })}
                    {createError && <Typography className="sentence-tiles-opponent-picker__error" sx={{ ...rowMetaSx, color: COLORS.dangerInk }}>{createError}</Typography>}
                </Box>
            )}

            {loading && <Typography className="sentence-tiles-loading" sx={mutedTextSx}>Loading…</Typography>}
            {!loading && error && <Typography className="sentence-tiles-error" sx={mutedTextSx}>{error}</Typography>}
            {!loading && !error && !hasLiveGames && (
                <Typography className="sentence-tiles-empty" sx={mutedTextSx}>No games going. Challenge someone you follow to start one.</Typography>
            )}

            <GameGroup label="Your move" games={groups.yourTurn} onOpen={(id) => slideNavigate(`/sentence-tiles/${id}`)} userId={user?.id} />
            <GameGroup label="Their move" games={groups.theirTurn} onOpen={(id) => slideNavigate(`/sentence-tiles/${id}`)} userId={user?.id} />
            {pastOpen && (
                <SentenceTilesPastGamesSheet
                    games={groups.past}
                    userId={user?.id}
                    onOpen={(id) => slideNavigate(`/sentence-tiles/${id}`)}
                    onClose={() => setPastOpen(false)}
                />
            )}
            <FooterSpacer />
        </NodePage>
    );
}

export default SentenceTilesPage;
