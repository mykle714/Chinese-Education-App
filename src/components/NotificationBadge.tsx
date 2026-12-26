import { Box } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { notificationBadgeFaceSx, notificationBadgeFontSx, notificationBadgeLabel } from "./notificationBadgeFace";

/**
 * NotificationBadge — the app's ONE notification mark: a red CIRCLE (always — never a pill,
 * user 2026-12-22) with the count in white, ringed in white so it separates from whatever it sits on.
 *
 * EVERY NOTIFICATION SHOWS A NUMBER (user, 2026-12-22): there is no plain "something is
 * here" dot any more. A surface with nothing to count (the Add Cards key) counts itself as
 * 1. A PARENT shows the SUM of its children's counts — the Deck Tower menu toggle sums its
 * keys; the account avatar sums the AccountSheet's tabs; the Follow tab sums its tiles.
 *
 * Positioning is the caller's (`sx`, usually `position: absolute` over a corner); this owns
 * only the face. Renders nothing for a count under 1. Counts past `MAX_SHOWN` read "99+".
 *
 * Users: TowerMenuRow, TowerMenuToggle, HeaderAvatarButton (via DeckTowerAvatar),
 * SheetSegmentedTabs (a tab's `badge`), and CardShell's `pinTone="alert"` pin shares its
 * face through `notificationBadgeFaceSx` (notificationBadgeFace.ts — split out so this
 * module exports only its component, the react-refresh rule).
 * Docs: docs/designGuidelines.md § "Notification badges", docs/FOLLOW_FEATURE.md.
 * Layer: shared presentational component.
 */

interface NotificationBadgeProps {
    count: number;
    className?: string;
    sx?: SxProps<Theme>;
}

function NotificationBadge({ count, className, sx }: NotificationBadgeProps) {
    if (!(count >= 1)) return null;
    return (
        <Box
            component="span"
            className={className ? `notification-badge ${className}` : "notification-badge"}
            aria-label={`${count} new`}
            sx={[notificationBadgeFaceSx, notificationBadgeFontSx(count), ...(Array.isArray(sx) ? sx : [sx])]}
        >
            {notificationBadgeLabel(count)}
        </Box>
    );
}

export default NotificationBadge;
