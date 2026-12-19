import React from "react";
import { Box, Button, Typography } from "@mui/material";
import MinimizablePopup from "./MinimizablePopup";
import { COLORS, SIZE, WEIGHT } from "../theme";

/**
 * ProvisionalSortDonePopup — the end of the provisional SET-MODE sort flow.
 *
 * A fixed set (`/discover/sort/:language?set=provisional`) is DONE once its queue
 * empties. The page used to bounce straight back with `navigate(-1)`, which meant the
 * learner's last card vanished under an instant route change with no confirmation that
 * anything happened. Instead the page now stops on this popup and hands the exit back to
 * them: return to whatever opened the offer (a game's end screen, flp), or go to the Deck Tower.
 *
 * Deliberately NOT minimizable — there is no board left underneath to look at, so the
 * popup gates the exit the same way flp's offer does. Every route out of set mode goes
 * through these buttons or the page's own back control.
 *
 * Referenced by: src/features/discover/AddCardsPage.tsx. See docs/PROVISIONAL_CARDS.md § 7.
 */
export interface ProvisionalSortDonePopupProps {
    /**
     * Name of the page the flow was entered from (`originLabelFor`), or null when it is
     * unknown (deep link, reload, an origin with no label) — the button then reads
     * "Go back".
     */
    originLabel: string | null;
    /** Return to the origin page. */
    onBack: () => void;
    /**
     * Go to the Deck Tower (`/`, the landing page). Omit it when the origin IS the Deck
     * Tower: "Back to Deck Tower" already goes there, so a second button would repeat it.
     */
    onDeckTower?: () => void;
}

const ProvisionalSortDonePopup: React.FC<ProvisionalSortDonePopupProps> = ({
    originLabel,
    onBack,
    onDeckTower,
}) => (
    <MinimizablePopup
        classPrefix="provisional-sort-done"
        puckColor={COLORS.infoInk}
        accentContrast={COLORS.white}
        zIndex={210}
    >
        <Typography
            className="provisional-sort-done__title"
            sx={{ fontSize: SIZE.heading, fontWeight: WEIGHT.bold, color: COLORS.onSurface }}
        >
            All sorted!
        </Typography>
        <Typography
            className="provisional-sort-done__body"
            sx={{ fontSize: SIZE.body, color: COLORS.textSecondary, lineHeight: 1.4 }}
        >
            {/* Count-free: the pass may include skipped cards, and may be a single card. */}
            What you kept is in your deck now, progress included.
        </Typography>

        <Box
            className="provisional-sort-done__actions"
            sx={{ display: "flex", flexDirection: "column", gap: 1.25, width: "100%" }}
        >
            <Button
                className="provisional-sort-done__back-btn"
                variant="contained"
                onClick={onBack}
                sx={{
                    py: 1.25,
                    borderRadius: "14px",
                    textTransform: "none",
                    fontSize: SIZE.bodyLg,
                    fontWeight: WEIGHT.bold,
                    backgroundColor: COLORS.infoInk,
                    "&:hover": { backgroundColor: COLORS.infoInk },
                }}
            >
                {originLabel ? `Back to ${originLabel}` : "Go back"}
            </Button>
            {onDeckTower && (
                <Button
                    className="provisional-sort-done__deck-tower-btn"
                    variant="outlined"
                    onClick={onDeckTower}
                    sx={{ py: 1, borderRadius: "14px", textTransform: "none", fontWeight: WEIGHT.medium }}
                >
                    Go to Deck Tower
                </Button>
            )}
        </Box>
    </MinimizablePopup>
);

export default ProvisionalSortDonePopup;
