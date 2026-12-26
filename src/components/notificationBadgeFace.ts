import { COLORS } from "../theme/colors";
import { ROUND_CORNERS } from "../theme/corners";
import { DATA_TYPE } from "../theme/fonts";
import { WEIGHT } from "../theme/scale";

/**
 * The notification badge's face and label — the app's one notification mark
 * (src/components/NotificationBadge.tsx has the full rules). Kept out of the component file
 * so it exports only its component (react-refresh). Users: NotificationBadge, CardShell's
 * `pinTone="alert"` pin, FollowActionTiles (a tile pin's label).
 * Layer: shared presentational constants.
 */

/** The largest count drawn as digits; anything above reads `${MAX_SHOWN}+`. */
const MAX_SHOWN = 99;
/**
 * The badge's diameter, px. ALWAYS A CIRCLE (user, 2026-12-22): width = height whatever the
 * count, never a pill. 20px holds two bold 10px digits inside the ring.
 */
const BADGE_PX = 20;
/** The separating white ring, px. */
const RING_PX = 2;

/** The badge's face, without position — shared with CardShell's alert pin. */
export const notificationBadgeFaceSx = {
    ...DATA_TYPE,
    boxSizing: "border-box",
    width: BADGE_PX,
    height: BADGE_PX,
    flexShrink: 0,
    padding: 0,
    borderRadius: "50%",
    // A TRUE circle: opt out of the app-wide `corner-shape: superellipse` (src/index.css),
    // which would otherwise square the 50% radius off into a squircle in Chromium.
    ...ROUND_CORNERS,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.notificationRed,
    border: `${RING_PX}px solid ${COLORS.white}`,
    color: COLORS.white,
    fontSize: 10,
    fontWeight: WEIGHT.bold,
    lineHeight: 1,
    whiteSpace: "nowrap",
    pointerEvents: "none",
} as const;

/** The text a count is drawn as. "99+" is three glyphs in a two-glyph circle, so it is
 *  drawn smaller (`OVERFLOW_FONT_PX`, applied by NotificationBadge / CardShell). */
export function notificationBadgeLabel(count: number): string {
    return count > MAX_SHOWN ? `${MAX_SHOWN}+` : String(count);
}

/** The font size for the "99+" overflow label, so it fits the circle. */
export const OVERFLOW_FONT_PX = 7;

/** The per-count font override: only the overflow label shrinks. */
export function notificationBadgeFontSx(count: number) {
    return count > MAX_SHOWN ? { fontSize: OVERFLOW_FONT_PX } : {};
}
