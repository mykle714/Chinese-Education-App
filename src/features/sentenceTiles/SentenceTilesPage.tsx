import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Typography } from "@mui/material";
import NodePage from "../../components/NodePage";
import { FooterSpacer } from "../../components/MobileFooter";
import Icon from "../../components/Icon";
import { useNotify } from "../../components/notifications/useNotify";
import { useAuth } from "../../AuthContext";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useSlideNavigate } from "../../hooks/useSlideNavigate";
import { navigateBackOr } from "../../utils/navigateBack";
import { COLORS, RAMP } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { SIZE, WEIGHT } from "../../theme/scale";
import { fetchSentenceTilesGames, matchSentenceTilesStranger, sentenceTilesErrorMessage, startSentenceTilesSolo } from "../../api/sentenceTiles";
import type { SentenceTilesGameSummary } from "../../../server/contracts/sentenceTiles";
import { FLP_CARD_ASPECT } from "../flashcards/constants";
import { TILES_HUE, tileStockShadow } from "./sentenceTilesStyles";
import HeaderDotButton from "./HeaderDotButton";
import SentenceTilesFriendSheet from "./SentenceTilesFriendSheet";
import SentenceTilesGamesSheet from "./SentenceTilesGamesSheet";

/**
 * SentenceTilesPage — `/sentence-tiles`, start a game (docs/SENTENCE_TILES_GAME.md § "Pages").
 *
 * A NODE page reached from the Menu popover's Sentence Tiles row (flag `sentenceTiles`, testing
 * features on). Keeps the footer with the Menu tab lit.
 *
 * Just THREE OPTIONS (owner, 2026-12-19; it was the games list until then):
 *   - **Solo** (green) opens your solo game in progress, or starts one (POST /api/sentenceTiles/solo);
 *   - **Challenge a friend** raises SentenceTilesFriendSheet, the opponent picker;
 *   - **vs Strangers** asks the server to match you (POST /api/sentenceTiles/match): it seats you
 *     second in an open game at your level, or makes a new one that you open. Either way you
 *     land on the game, with no notification (owner, 2026-12-19); only a failure raises one.
 * Games under way live in SentenceTilesGamesSheet, raised by the header's **Your games** button,
 * which wears a dot while a game is on your move.
 *
 * No polling here — the list refreshes when the page opens. The game page is the one that polls.
 * Load effect keys on `user?.id`, never `token` (CLAUDE.md ⛔ rule).
 *
 * Layer: feature page (src/features/sentenceTiles). Data: src/api/sentenceTiles.ts.
 */
function SentenceTilesPage() {
    usePageTitle("Sentence Tiles");
    const slideNavigate = useSlideNavigate();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { notify } = useNotify();

    const [games, setGames] = useState<SentenceTilesGameSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [openSheet, setOpenSheet] = useState<"friends" | "games" | null>(null);
    /** The option waiting on the server, or null. */
    const [starting, setStarting] = useState<"solo" | "stranger" | null>(null);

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

    const openGame = useCallback((id: string) => slideNavigate(`/sentence-tiles/${id}`), [slideNavigate]);
    const closeSheet = useCallback(() => setOpenSheet(null), []);

    const soloUnderWay = games.some((g) => g.isSolo && g.status === "active");

    const start = useCallback(async (mode: "solo" | "stranger") => {
        setStarting(mode);
        try {
            const game = mode === "solo" ? await startSentenceTilesSolo() : (await matchSentenceTilesStranger()).game;
            openGame(game.id);
        } catch (err) {
            console.error(`SentenceTilesPage: failed to start a ${mode} game`, err);
            // A network failure (TypeError) already has the app-wide connection notice (docs/NOTIFICATIONS.md § 3a).
            if (!(err instanceof TypeError)) {
                notify({ id: "sentence-tiles-error", tone: "error", message: sentenceTilesErrorMessage(err, "Couldn't open a game. Please try again.") });
            }
        } finally {
            setStarting(null);
        }
    }, [notify, openGame]);

    return (
        <NodePage
            title="Sentence Tiles"
            contentClassName="sentence-tiles-page-root"
            onBack={() => navigateBackOr(navigate, "/")}
            headerExtraActions={(
                <HeaderDotButton
                    className="sentence-tiles-header__games"
                    icon="list"
                    label="Your games"
                    dot={games.some((g) => g.isYourTurn)}
                    dotLabel="Your games, your move"
                    dotColor={TILES_HUE.mark}
                    onClick={() => setOpenSheet("games")}
                />
            )}
        >
            {/* Fills the space between header and footer, so the three cards sit in its middle. */}
            <Box
                className="sentence-tiles-modes"
                sx={{ flex: "1 0 auto", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "20px", padding: "14px 16px" }}
            >
                <ModeCard
                    className="sentence-tiles-modes__solo"
                    icon="person"
                    fill={RAMP.grn.surface}
                    title="Solo"
                    blurb={starting === "solo" ? "Opening…" : soloUnderWay ? "Continue your game." : "Play for a high score."}
                    disabled={starting !== null}
                    onClick={() => start("solo")}
                />
                <ModeCard
                    className="sentence-tiles-modes__friend"
                    icon="group"
                    fill={RAMP.pur.surface}
                    title="Challenge a friend"
                    blurb="Pick someone you follow. You go first."
                    disabled={starting !== null}
                    onClick={() => setOpenSheet("friends")}
                />
                <ModeCard
                    className="sentence-tiles-modes__strangers"
                    icon="public"
                    fill={RAMP.yel.surface}
                    title="vs Strangers"
                    blurb={starting === "stranger" ? "Finding a game…" : "Play someone at your level."}
                    disabled={starting !== null}
                    onClick={() => start("stranger")}
                />
            </Box>

            {openSheet === "friends" && <SentenceTilesFriendSheet games={games} onOpen={openGame} onClose={closeSheet} />}
            {openSheet === "games" && (
                <SentenceTilesGamesSheet games={games} loading={loading} error={error} userId={user?.id} onOpen={openGame} onClose={closeSheet} />
            )}
            <FooterSpacer />
        </NodePage>
    );
}

/**
 * One of the page's three options: a flashcard turned on its side (FLP_CARD_ASPECT flipped) in the
 * tiles' card stock (tileStockShadow), each in its own hue. Contents are centred. Sized so all
 * three fit a phone between the header and footer.
 */
function ModeCard({ className, icon, fill, title, blurb, disabled, onClick }: {
    className: string;
    icon: string;
    /** The face colour, from RAMP. */
    fill: string;
    title: string;
    blurb: string;
    disabled: boolean;
    onClick: () => void;
}) {
    return (
        <Box
            component="button"
            type="button"
            className={`sentence-tiles-mode-card ${className}`}
            disabled={disabled}
            onClick={onClick}
            sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                width: "min(100%, 240px)",
                aspectRatio: `${FLP_CARD_ASPECT.height} / ${FLP_CARD_ASPECT.width}`,
                flexShrink: 0,
                padding: "12px",
                // The outline is tileStockShadow's inset ring, so no CSS border on top of it.
                border: "none",
                borderRadius: "14px",
                backgroundColor: fill,
                boxShadow: tileStockShadow(fill, 0),
                font: "inherit",
                color: COLORS.onSurface,
                textAlign: "center",
                cursor: "pointer",
                touchAction: "manipulation",
                "&:disabled": { opacity: 0.6, cursor: "default" },
            }}
        >
            <Icon name={icon} size={36} color={COLORS.onSurface} />
            <Box className="sentence-tiles-mode-card__text" sx={{ maxWidth: "100%" }}>
                <Typography className="sentence-tiles-mode-card__title" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.heading, fontWeight: WEIGHT.bold }}>{title}</Typography>
                <Typography className="sentence-tiles-mode-card__blurb" sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, color: COLORS.textSecondary }}>{blurb}</Typography>
            </Box>
        </Box>
    );
}

export default SentenceTilesPage;
