import React from "react";
import { Box, Typography } from "@mui/material";
import { useAuth } from "../../AuthContext";
import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";
import { towerPlateShadow, type PlateTones } from "../../theme/towerPlate";
import CreateAccountButton from "../../components/guest/CreateAccountButton";

/**
 * GuestBanner — the Deck Tower's standing notice for a GUEST account (docs/GUEST_MODE.md):
 * "this is a guest account and its progress can be lost", with a gold Create account button
 * that opens the sign-up flow (`/login`, which a guest session sees as a form rather than a
 * redirect — LoginPage → `signedIn`).
 *
 * PERMANENT by the owner's call (2026-12-16): no dismiss, no soft introduction. It renders
 * nothing for an account, so finishing the account (the same user id, `isGuest` flipping to
 * false) removes it with no further wiring.
 *
 * Skin: the same plates as the login screen's buttons (pages/login/loginUi.tsx → PlateButton),
 * so the button reads as the first step of the flow it opens: a white slab for the banner
 * (resting, it never presses) and the gold primary plate for the button (CreateAccountButton,
 * shared with Settings → Account & security). Both carry the
 * straight-lip rounded edge through `towerPlateShadow` (CLAUDE.md "Buttons & cards").
 *
 * Placement: DeckTowerPage's header layer, under the header row, so it rides with the tower
 * page and fades with the header (gone while a study session is up, like the header itself).
 *
 * Layer: page-private component (feature module `src/features/deckTower`); reads AuthContext.
 * Depended on by: DeckTowerPage.tsx; docs/GUEST_MODE.md, docs/DECK_TOWER.md.
 */

/** The banner's slab: white face on the card-grey wall — loginUi's SECONDARY_TONES. */
const BANNER_TONES: PlateTones = { top: COLORS.white, left: COLORS.card, right: COLORS.card };

const GuestBanner: React.FC = () => {
    const { user } = useAuth();
    if (!user?.isGuest) return null;

    return (
        <Box
            className="deck-tower-guest-banner"
            role="status"
            sx={{
                mx: 2,
                mt: 0.5,
                // Room for the slab's wall below it.
                mb: 1.5,
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                px: 1.75,
                py: 1.25,
                borderRadius: "14px",
                backgroundColor: BANNER_TONES.top,
                outline: `1px solid ${COLORS.border}`,
                outlineOffset: -1,
                boxShadow: towerPlateShadow(BANNER_TONES, 0),
            }}
        >
            <Box className="deck-tower-guest-banner__text" sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                    className="deck-tower-guest-banner__title"
                    sx={{ fontFamily: FONTS.sans, fontSize: SIZE.body, fontWeight: WEIGHT.bold, lineHeight: LEADING.tight, color: COLORS.onSurface }}
                >
                    This is a guest account
                </Typography>
                <Typography
                    className="deck-tower-guest-banner__body"
                    sx={{ fontFamily: FONTS.sans, fontSize: SIZE.caption, lineHeight: LEADING.normal, color: COLORS.textSecondary, mt: 0.25 }}
                >
                    You could suddenly lose your progress. Create an account to keep it.
                </Typography>
            </Box>
            <CreateAccountButton className="deck-tower-guest-banner__create-account" />
        </Box>
    );
};

export default GuestBanner;
