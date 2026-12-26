import { Box } from "@mui/material";
import { alpha } from "@mui/material/styles";
import { useAuth } from "../AuthContext";
import { API_BASE_URL } from "../constants";
import { COLORS } from "../theme/colors";
import { FONTS } from "../theme/fonts";
import { WEIGHT } from "../theme/scale";
import { floatingPlateSx } from "../theme/floatingPlate";
import NotificationBadge from "./NotificationBadge";

// The signed-in learner's profile picture as a header button, at the Deck Tower
// header's LEFT edge (MobileTabScreen `headerLeadingContent`; moved from the far-right
// corner, right of the flame, 2026-12-22). The host decides what a tap does — td raises the AccountSheet
// (there is no /account page; Dictionary took its footer slot on 2026-10-09).
//
// Its only caller is `BankingAvatarButton` (src/minutePoints/dailyBanking), rendered by
// DeckTowerAvatar. A 32px header copy also sat in the old Home page's header until that
// page was deleted on 2026-11-04, which is why this lives in src/components rather than
// in the deckTower feature folder.
//
// Shape: a FLOATING PLATE (theme/floatingPlate.ts → `floatingPlateSx`: face, inset --line2
// ring, a 1px diagonal wall, a cast shadow detached down-right, the snap press) — the skin of
// td's menu row, which stands on the same sky (owner 2026-12-14; until then a 46px circle on
// `SHADOW.float`). Its face is the SAME SQUARE as the AccountSheet's avatar
// (pages/account/AccountPane.tsx → `avatarButton`): `ACCOUNT_AVATAR_PX` square with
// `ACCOUNT_AVATAR_RADIUS_PX` corners, so the button you tap and the picture it opens match.
// The cast shadow darkens with td's `nightShare`, like the menu row's.
//
// GLOW: the td daily banking run charges this button up as embers land in it
// (docs/DAILY_MINUTE_BANKING.md § 3, § 7). Drawn as a halo in `glowColor` — the colour of
// the ember that last landed, i.e. its minute's progress bracket (orange / light blue /
// purple; src/minutePoints/progressBracket.ts), so the flame's colours arrive in the avatar —
// drawn on a layer BEHIND the plate (`header-avatar-button__glow`), not appended to the
// button's own box-shadow: the glow changes every frame so it must be an inline `style`,
// and an inline box-shadow would override the plate's rest AND pressed shadows (its wall
// and cast shadow would vanish mid-run). The host never passes it directly:
// `BankingAvatarButton` subscribes to the run and forwards `glowPx`, so the run's
// per-frame updates stay inside that leaf.
//
// NOTIFICATIONS: `notifyCount` hangs the app's numbered NotificationBadge off the plate's
// top-right corner — the SUM of the AccountSheet's tab counts (today only the Follow tab's
// new followers; DeckTowerAvatar computes it). It is a sibling of the button, not a child:
// the button clips its content (`overflow: hidden`) to keep the icon on the face.
//
// Docs: docs/DECK_TOWER.md (§ "Layers"), docs/DAILY_MINUTE_BANKING.md (glow),
// docs/SHELF_REDESIGN.md (flame position).
/** The avatar square's side, px — shared with the AccountSheet's avatar (AccountPane). */
export const ACCOUNT_AVATAR_PX = 48;
/** The avatar square's corner radius, px — shared with the AccountSheet's avatar (AccountPane). */
export const ACCOUNT_AVATAR_RADIUS_PX = 15;
/** The initial's font size and the icon's inset, px — the AccountSheet avatar's. */
export const ACCOUNT_AVATAR_INITIAL_FONT_PX = 17;
export const ACCOUNT_AVATAR_IMAGE_INSET_PX = 6;
/** Halo opacity; the spread is a fixed share of the blur so a brighter glow is also wider. */
const GLOW_ALPHA = 0.6;
const GLOW_SPREAD_SHARE = 0.35;

interface HeaderAvatarButtonProps {
    onClick: () => void;
    /** Banking-run halo blur in px; 0 / omitted = no glow. */
    glowPx?: number;
    /** Banking-run halo colour; defaults to the orange `COLORS.fireActive`. */
    glowColor?: string;
    /** Registers the button as the banking embers' destination. */
    buttonRef?: (node: HTMLElement | null) => void;
    /** Night's share of the light, 0 → 1: deepens the plate's cast shadow (td's `TowerLight.nightShare`). Default 0. */
    nightShare?: number;
    /** The notification count on the plate's corner (see NOTIFICATIONS); 0 / omitted = none. */
    notifyCount?: number;
    className?: string;
}

/** How far the notification badge overhangs the plate's top-right corner, px. */
const BADGE_OVERHANG_PX = 6;

function HeaderAvatarButton({
    onClick,
    glowPx = 0,
    glowColor = COLORS.fireActive,
    buttonRef,
    nightShare = 0,
    notifyCount = 0,
    className,
}: HeaderAvatarButtonProps) {
    const { user } = useAuth();

    // Signed out there is no profile to show (the flame renders null in that case too).
    if (!user) return null;

    // Name is optional (docs/LOGIN_REWORK.md Q19); the username is required, so the initial
    // is never empty.
    const initial = (user.name || user.username || "?").charAt(0).toUpperCase();

    const glowShadow = glowPx > 0
        ? `0 0 ${glowPx}px ${glowPx * GLOW_SPREAD_SHARE}px ${alpha(glowColor, GLOW_ALPHA)}`
        : "none";

    return (
        <Box
            className="header-avatar-button-root"
            sx={{ position: "relative", width: ACCOUNT_AVATAR_PX, height: ACCOUNT_AVATAR_PX, flexShrink: 0 }}
        >
            {/* The banking halo, behind the plate (see GLOW). Changes every frame, so it goes
                in `style`: as `sx` it would mint a new CSS class per frame. */}
            <Box
                className="header-avatar-button__glow"
                aria-hidden
                sx={{ position: "absolute", inset: 0, borderRadius: `${ACCOUNT_AVATAR_RADIUS_PX}px`, pointerEvents: "none" }}
                style={{ boxShadow: glowShadow }}
            />
            <Box
                className={className ? `header-avatar-button ${className}` : "header-avatar-button"}
                component="button"
                type="button"
                aria-label="Account"
                onClick={onClick}
                ref={buttonRef}
                sx={{
                    // The floating plate on the avatar's blue MID tier (Artboard 5's avatar
                    // fill, as AccountPane's square): face, inset --line2 ring (CLAUDE.md
                    // "Buttons & cards"), wall, detached cast shadow, snap press.
                    ...floatingPlateSx({ face: COLORS.bluM, nightShare }),
                    position: "relative",
                    width: "100%",
                    height: "100%",
                    borderRadius: `${ACCOUNT_AVATAR_RADIUS_PX}px`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    // Clips the icon to the face; box-shadows (wall, cast) paint outside regardless.
                    overflow: "hidden",
                    padding: 0,
                    cursor: "pointer",
                    color: COLORS.onSurface,
                    fontFamily: FONTS.sans,
                    fontSize: ACCOUNT_AVATAR_INITIAL_FONT_PX,
                    fontWeight: WEIGHT.semibold,
                    WebkitTapHighlightColor: "transparent",
                }}
            >
                {user.avatarIconId ? (
                    <Box
                        component="img"
                        className="header-avatar-button__image"
                        src={`${API_BASE_URL}/api/icons8/${encodeURIComponent(user.avatarIconId)}/image`}
                        alt=""
                        sx={{ width: "100%", height: "100%", objectFit: "contain", padding: `${ACCOUNT_AVATAR_IMAGE_INSET_PX}px` }}
                    />
                ) : (
                    initial
                )}
            </Box>
            <NotificationBadge
                count={notifyCount}
                className="header-avatar-button__notify-badge"
                sx={{ position: "absolute", top: -BADGE_OVERHANG_PX, right: -BADGE_OVERHANG_PX }}
            />
        </Box>
    );
}

export default HeaderAvatarButton;
