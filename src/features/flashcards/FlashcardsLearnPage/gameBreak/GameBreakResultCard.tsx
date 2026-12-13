import React, { useEffect, useState } from "react";
import { Box, Typography } from "@mui/material";
import PersonalBestLine from "../../../../games/shared/PersonalBestLine";
import RunTierPanels from "../../../../games/shared/RunTierPanels";
import ConfettiBurst from "../../../../components/ConfettiBurst";
import type { FlpBreakPersonalBest, FlpBreakResults } from "../../../../games/flpBreak";
import { COLORS } from "../../../../theme/colors";
import { LEADING, SIZE, WEIGHT } from "../../../../theme/scale";
import SidewaysCardFace from "./SidewaysCardFace";
import CardsSeenMilestoneBurst from "../CardsSeenMilestoneBurst";

/** Clear space between the panel's edge and the card's content (`GameBreakCard`'s). */
const PANEL_PAD = "calc(var(--card-stock-inset, 0px) + 16px)";

/**
 * GameBreakResultCard — the break's card after the game (docs/FLP_GAME_BREAKS.md § 5b): the
 * run's results, on the card the game opened from.
 *
 *   Finished run (`results.tiers` set): the heading and the two run-tier panels, and
 *     nothing else — the time and personal best live in the speed panel, the accuracy
 *     fraction in the accuracy panel (`RunTierPanels`). `score` / `details` are not shown.
 *   Unfinished run (`tiers` null — left early, out of cards): the heading, `score`,
 *     `details` and the personal best line, as there are no tiers to carry them. It has no buttons: `BreakCardLayer`
 * takes a tap or a swipe, so the hint line is the only instruction.
 *
 * Layer: feature component (features/flashcards). Rendered through `BreakCardLayer`; reads
 * display strings only, so it needs no change when another game gets an adapter.
 *
 * Celebration: a FINISHED run (`tiers` set, headed `FINISHED_RUN_TITLE`, "Done!") bursts
 * confetti (`ConfettiBurst`) once the card has LANDED (`landed`, the break's `results`
 * phase) — not while it is still shrinking back under the closing circle, where the burst
 * would play unseen. The same moment as the flp's "Done for the day!" card
 * (ReadyOutCardLayer). An unfinished run gets none.
 *
 * Cards-seen milestone (`milestone`, docs/DECK_TOWER.md § "Cards seen today"): when the
 * learner's unique cards seen today crossed a multiple of 25 during the game, the same
 * overlay as over the card stack plays on this card (CardsSeenMilestoneBurst: confetti and a
 * centred "25 cards seen today!" that appears and fades away), finished run or not.
 * Decided by useCardsSeenMilestone; it may arrive a moment after landing (a fresh read).
 *
 * `sideways` (a landscape game's adapter, `FlpBreakGame.sideways`) turns the face 90° the
 * game's way, as the title card did: the learner is still holding the phone sideways when
 * the game closes onto this card.
 */
const GameBreakResultCard: React.FC<{
    results: FlpBreakResults;
    sideways?: boolean;
    /** The card has settled on the stack (the break's `results` phase): the confetti's cue. */
    landed?: boolean;
    /** A cards-seen milestone (25, 50, …) reached during the game, or null. */
    milestone?: number | null;
}> = ({ results, sideways = false, landed = false, milestone = null }) => {
    const [personalBest, setPersonalBest] = useState<FlpBreakPersonalBest | null>(null);
    useEffect(() => {
        let live = true;
        void results.personalBest.then((best) => {
            if (live) setPersonalBest(best);
        });
        return () => { live = false; };
    }, [results]);

    return (
        <SidewaysCardFace sideways={sideways}>
        <Box
            className="game-break-result-card"
            // `position: relative` anchors the confetti burst (it fills its nearest positioned ancestor).
            sx={{ position: "relative", width: "100%", height: "100%", boxSizing: "border-box", padding: PANEL_PAD, display: "flex", flexDirection: "column", textAlign: "center" }}
        >
            <Box
                className="game-break-result-card__info"
                sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1 }}
            >
                <Typography className="game-break-result-card__title" sx={{ fontSize: SIZE.heading, fontWeight: WEIGHT.bold, lineHeight: LEADING.tight, color: COLORS.onSurface }}>
                    {results.title}
                </Typography>
                {results.tiers ? (
                    <RunTierPanels tiers={results.tiers} personalBest={personalBest} className="game-break-result-card__tiers" />
                ) : (
                    <>
                        <Typography className="game-break-result-card__score" sx={{ fontSize: SIZE.bodyLg, fontWeight: WEIGHT.bold, lineHeight: LEADING.tight, color: COLORS.onSurface }}>
                            {results.score}
                        </Typography>
                        {results.details.map((detail) => (
                            <Typography key={detail} className="game-break-result-card__detail" sx={{ fontSize: SIZE.body, lineHeight: LEADING.normal, color: COLORS.textSecondary }}>
                                {detail}
                            </Typography>
                        ))}
                        {personalBest && (
                            <PersonalBestLine
                                game={personalBest.game}
                                best={personalBest.best}
                                isNewBest={personalBest.isNewBest}
                                className="game-break-result-card__personal-best"
                            />
                        )}
                    </>
                )}
            </Box>
            <Typography className="game-break-result-card__hint" sx={{ fontSize: SIZE.body, lineHeight: LEADING.normal, color: COLORS.textSecondary }}>
                Tap or swipe to continue
            </Typography>
            {/* Mounts once the card lands, so the one-shot burst plays where it is seen.
                Over the face; taps pass through to BreakCardLayer. */}
            {landed && results.tiers && <ConfettiBurst className="game-break-result-card__confetti" zIndex={1} />}
            {/* The cards-seen milestone: the same one-shot overlay as over the stack, keyed so
                a higher milestone arriving later replays it. */}
            {landed && milestone !== null && <CardsSeenMilestoneBurst key={milestone} count={milestone} />}
        </Box>
        </SidewaysCardFace>
    );
};

export default GameBreakResultCard;
