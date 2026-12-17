import React from "react";
import { ButtonBase } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { COLORS } from "../../theme/colors";
import { SIZE } from "../../theme/scale";
import { towerPlateSx, type PlateTones } from "../../theme/towerPlate";

/**
 * CreateAccountButton — a GUEST account's one way into the sign-up flow (docs/GUEST_MODE.md):
 * the gold primary plate of the login screen (pages/login/loginUi.tsx → PlateButton's
 * PRIMARY_TONES), so it reads as the first step of the flow it opens. Navigates to `/login`,
 * which a guest session sees as the form (LoginPage → `signedIn`), not a redirect; finishing
 * the account there fills in this same guest row.
 *
 * Shared because it has two hosts: the Deck Tower's GuestBanner and the guest view of
 * Settings → Account & security (AccountSecurityBody).
 *
 * Layer: shared view (src/components). Depended on by: features/deckTower/GuestBanner.tsx,
 * pages/account/AccountSecurityBody.tsx; docs/GUEST_MODE.md.
 */

/** The gold primary plate — loginUi's PRIMARY_TONES. */
export const CREATE_ACCOUNT_TONES: PlateTones = { top: COLORS.gld, left: COLORS.gldFrame, right: COLORS.gldFrame };

interface CreateAccountButtonProps {
    className: string;
    /** Stretch to the host's width (the settings section) instead of hugging the label (the banner). */
    fullWidth?: boolean;
    /** Runs before the navigation, e.g. to close a sheet over the page. */
    onBeforeNavigate?: () => void;
}

const CreateAccountButton: React.FC<CreateAccountButtonProps> = ({ className, fullWidth, onBeforeNavigate }) => {
    const navigate = useNavigate();
    return (
        <ButtonBase
            className={`create-account-button ${className}`}
            onClick={() => {
                onBeforeNavigate?.();
                navigate("/login");
            }}
            disableRipple
            sx={{
                ...towerPlateSx(CREATE_ACCOUNT_TONES),
                flexShrink: 0,
                width: fullWidth ? "100%" : undefined,
                minHeight: fullWidth ? 48 : 40,
                px: 1.5,
                borderRadius: fullWidth ? "14px" : "12px",
                fontSize: fullWidth ? SIZE.body : SIZE.caption,
            }}
        >
            Create account
        </ButtonBase>
    );
};

export default CreateAccountButton;
