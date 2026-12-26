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
 * anything happened. Instead the page now stops on this popup: "All added!" and one Exit
 * button to the Deck Tower.
 *
 * ONE VERSION WHEREVER THE LEARNER CAME FROM (since 2026-12-22). It used to name its back
 * button after the page that opened the offer ("Back to Word Search", via the deleted
 * `originLabelFor`) with a second "Go to Deck Tower" button; now Exit always goes to the
 * Deck Tower. The page's own back arrow still returns to the origin (AddCardsPage →
 * `exitToOrigin`).
 *
 * Title only, no body: the cards just added are the confirmation.
 *
 * Deliberately NOT minimizable — there is no board left underneath to look at, so the
 * popup gates the exit the same way flp's offer does.
 *
 * Referenced by: src/features/discover/AddCardsPage.tsx. See docs/PROVISIONAL_CARDS.md § 7.
 */
export interface ProvisionalSortDonePopupProps {
    /** Leave for the Deck Tower (`/`). */
    onExit: () => void;
}

const ProvisionalSortDonePopup: React.FC<ProvisionalSortDonePopupProps> = ({ onExit }) => (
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
            All added!
        </Typography>

        <Box className="provisional-sort-done__actions" sx={{ display: "flex", flexDirection: "column", width: "100%" }}>
            <Button
                className="provisional-sort-done__exit-btn"
                variant="contained"
                onClick={onExit}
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
                Exit
            </Button>
        </Box>
    </MinimizablePopup>
);

export default ProvisionalSortDonePopup;
