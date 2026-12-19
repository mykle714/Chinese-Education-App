import React, { useEffect, useState } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import PersonalBestLine from "../../../../games/shared/PersonalBestLine";
import ReviewWordList from "../../../../games/shared/ReviewWordList";
import RunTierMeters from "../../../../games/shared/RunTierMeters";
import { beatEarlierBest, type PersonalBestVerdict } from "../../../../games/shared/personalBestVerdict";
import { isStrongRun } from "../../../../games/shared/runTiers";
import ConfettiBurst from "../../../../components/ConfettiBurst";
import type { FlpBreakResults } from "../../../../games/flpBreak";
import type { GameDef } from "../../../../games/types";
import { COLORS, RAMP } from "../../../../theme/colors";
import { DATA_TYPE } from "../../../../theme";
import { LEADING, SIZE, WEIGHT } from "../../../../theme/scale";
import { formatTimeMs } from "../../../../utils/timeUtils";
import GameBreakToken from "./GameBreakToken";
import { hueTones, plateButtonSx } from "./interimCardPlate";

/** Clear space between the panel's edge and the card's content (`GameBreakCard`'s). */
const PANEL_PAD = "calc(var(--card-stock-inset, 0px) + 16px)";

/**
 * GameBreakResultCard — the break's card after the game (docs/FLP_GAME_BREAKS.md § 5b): the
 * run's results, on the card the game opened from.
 *
 *   Header      — the game's token, its name and the run's heading, pairing it with the
 *                 title card.
 *   Finished    — (`results.tiers` set) the time as the headline, the personal best line,
 *                 the game's `note`, and the tier meters.
 *   Unfinished  — (`tiers` null: left early, out of cards) `score` and `details`.
 *   Both        — the words worth another look, and Continue.
 *
 * Continue has no handler of its own: its tap bubbles to `BreakCardLayer`, which takes a tap
 * or a swipe anywhere on the card. The plate is the affordance, the card is the target (as
 * ReadyOutCardLayer's "Got it!").
 *
 * Celebration: ONE confetti burst, once the card has LANDED (`landed`, the break's `results`
 * phase), not while it is still under the closing circle. Only for something to celebrate:
 * a strong run (`isStrongRun`), a beaten personal best, a game's own `celebrate`, or a
 * cards-seen milestone.
 *
 * Cards-seen milestone (`milestone`, docs/DECK_TOWER.md § "Cards seen today"): a line above
 * Continue. Its row is always there, because the milestone can arrive a moment after landing.
 * It is not the card stack's CardsSeenMilestoneBurst, whose centred label would cover the results.
 *
 * Always upright, even after a landscape game (`FlpBreakGame.sideways`, Speed Reading) whose
 * title card was turned: the run is over, and the cards that follow are upright.
 *
 * Layer: feature component (features/flashcards). Rendered through `BreakCardLayer`.
 */
const GameBreakResultCard: React.FC<{
    game: GameDef;
    results: FlpBreakResults;
    /** The card has settled on the stack (the break's `results` phase): the confetti's cue. */
    landed?: boolean;
    /** A cards-seen milestone (25, 50, …) reached during the game, or null. */
    milestone?: number | null;
}> = ({ game, results, landed = false, milestone = null }) => {
    const [personalBest, setPersonalBest] = useState<PersonalBestVerdict | null>(null);
    useEffect(() => {
        let live = true;
        setPersonalBest(null);
        void results.personalBest.then((verdict) => {
            if (live) setPersonalBest(verdict);
        });
        return () => { live = false; };
    }, [results]);

    const { tiers } = results;
    const celebrate = milestone !== null
        || (tiers !== null && (results.celebrate === true || isStrongRun(tiers) || beatEarlierBest(personalBest)));

    return (
        <Box
            className="game-break-result-card"
            // `position: relative` anchors the confetti burst (it fills its nearest positioned ancestor).
            sx={{ position: "relative", width: "100%", height: "100%", boxSizing: "border-box", padding: PANEL_PAD, display: "flex", flexDirection: "column", textAlign: "center" }}
        >
            <Box
                className="game-break-result-card__header"
                sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1.5, textAlign: "left" }}
            >
                <GameBreakToken game={game} variant="result" />
                <Box className="game-break-result-card__heading">
                    <Typography className="game-break-result-card__game" sx={{ fontSize: SIZE.body, lineHeight: LEADING.tight, color: COLORS.textSecondary }}>
                        {game.title}
                    </Typography>
                    <Typography className="game-break-result-card__title" sx={{ fontSize: SIZE.title, fontWeight: WEIGHT.bold, lineHeight: LEADING.tight, color: COLORS.onSurface }}>
                        {results.title}
                    </Typography>
                </Box>
            </Box>
            <Box
                className="game-break-result-card__info"
                sx={{
                    flex: 1,
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 2,
                }}
            >
                <Box
                    className="game-break-result-card__summary"
                    sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0.75, width: "100%" }}
                >
                    {tiers ? (
                        <>
                            <Typography className="game-break-result-card__time" sx={{ ...DATA_TYPE, fontSize: SIZE.display, fontWeight: WEIGHT.bold, lineHeight: LEADING.none, color: COLORS.onSurface }}>
                                {formatTimeMs(tiers.speed.elapsedMs)}
                            </Typography>
                            <PersonalBestLine verdict={personalBest} className="game-break-result-card__personal-best" />
                            {results.note && (
                                <Typography className="game-break-result-card__note" sx={{ fontSize: SIZE.body, lineHeight: LEADING.tight, color: COLORS.onSurface }}>
                                    {results.note}
                                </Typography>
                            )}
                        </>
                    ) : (
                        <>
                            <Typography className="game-break-result-card__score" sx={{ fontSize: SIZE.subtitle, fontWeight: WEIGHT.bold, lineHeight: LEADING.tight, color: COLORS.onSurface }}>
                                {results.score}
                            </Typography>
                            {results.details.map((detail) => (
                                <Typography key={detail} className="game-break-result-card__detail" sx={{ fontSize: SIZE.body, lineHeight: LEADING.normal, color: COLORS.textSecondary }}>
                                    {detail}
                                </Typography>
                            ))}
                        </>
                    )}
                </Box>
                {tiers && (
                    <Box className="game-break-result-card__tiers" sx={{ display: "flex", justifyContent: "center", width: "100%" }}>
                        <RunTierMeters tiers={tiers} hue={game.hue} />
                    </Box>
                )}
                <ReviewWordList words={results.reviewWords} className="game-break-result-card__review" />
            </Box>
            <Typography
                className="game-break-result-card__milestone"
                aria-live="polite"
                sx={{ minHeight: 24, fontSize: SIZE.body, fontWeight: WEIGHT.bold, lineHeight: LEADING.normal, color: COLORS.onSurface }}
            >
                {landed && milestone !== null ? `${milestone} cards seen today!` : null}
            </Typography>
            <ButtonBase
                className="game-break-result-card__continue"
                sx={{
                    ...plateButtonSx(hueTones(RAMP[game.hue].mid)),
                    flexShrink: 0,
                    width: "100%",
                }}
            >
                Continue
            </ButtonBase>
            {/* Mounts once, on the first cue after landing, so the one-shot burst plays where it
                is seen and a later cue doesn't fire a second. Taps pass through. */}
            {landed && celebrate && <ConfettiBurst className="game-break-result-card__confetti" zIndex={1} />}
        </Box>
    );
};

export default GameBreakResultCard;
