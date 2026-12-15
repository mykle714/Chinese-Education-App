import { COLORS } from "../../theme/colors";
import { FONTS } from "../../theme/fonts";
import { LEADING, SIZE, WEIGHT } from "../../theme/scale";

/**
 * Shared `sx` fragments for the Follow tab, its three action bodies and the Blocked accounts
 * page (docs/FOLLOW_FEATURE.md).
 *
 * Kept out of the page components so each of those files exports only its
 * component — the react-refresh rule this repo lints for (mixing component and
 * constant exports breaks Fast Refresh for the whole module).
 */

// ⚠️ `navButtonSx` and `cornerBadgeSx` lived here until the shelf redesign's entry 8.
// FollowBody's three action buttons are `BentoTile`s now (a toggle group since 2026-11-13 —
// FollowActionTiles.tsx). Do not reinstate either; if another screen needs a counted
// destination, it needs a Bento tile (its `pin`).
// (`sendButtonSx`, `acceptButtonSx`, `declineButtonSx` and `withdrawButtonSx` went with the
// friend-request flow, 2026-12-14 — the follow system has no requests.)

/**
 * A FILLED row button — every per-row control on the Follow tab's bodies and the Blocked
 * accounts page: text only, no icon.
 *
 * v2 buttons are a MID-tier fill with INK text (hue never carries text), so a "red" button
 * is the ramp's `redM` ground, not red letters. It carries the app's button outline
 * (`COLORS.border`, CLAUDE.md § "Buttons & cards"), which on a pastel this small is what
 * keeps it reading as a shape. Compact — it sits in a list row's actions slot beside a 36px
 * avatar, so it stays caption-sized and tight.
 *
 * `radius` is explicit px on purpose: MUI reads a bare number as a multiple of
 * theme.shape.borderRadius (8), so `2` would be 16px — already a pill at this height.
 */
const filledRowButtonSx = (fill: string, radius: string) => ({
    textTransform: "none",
    fontFamily: FONTS.sans,
    fontSize: SIZE.caption,
    fontWeight: WEIGHT.semibold,
    color: COLORS.onSurface,
    backgroundColor: fill,
    border: `1px solid ${COLORS.border}`,
    borderRadius: radius,
    minWidth: 0,
    px: 1.5,
    py: 0.5,
    whiteSpace: "nowrap",
    "&:hover": { backgroundColor: fill, filter: "brightness(0.97)" },
} as const);

/** Follow — a blue PILL: starting a follow of someone who does not follow you
 *  (2026-12-14, user). Shares Unblock's `bluM` ground; the two never sit on the same page. */
export const followButtonSx = filledRowButtonSx(COLORS.bluM, "999px");

/** Follow back — a green PILL: returning a follow (Accept's recipe before the follow
 *  system). Kept green, distinct from a cold Follow, on the user's call (2026-12-14). */
export const followBackButtonSx = filledRowButtonSx(COLORS.grnM, "999px");

/** "Following" — the state of a follow you already have, on a search result. A WHITE pill:
 *  it reads as a status rather than a call to action, and tapping it unfollows. */
export const followingButtonSx = filledRowButtonSx(COLORS.white, "999px");

/** Unfollow (Following body) and Block (Followers body) — a red rounded RECTANGLE (10px,
 *  the old Remove box). The rectangle, not a pill, marks the subtractive action in a row
 *  that may also hold a pill. */
export const removeButtonSx = filledRowButtonSx(COLORS.redM, "10px");

/** Unblock (Settings → Blocked accounts) — a neutral blue pill: it undoes a setting rather
 *  than affirming a relationship, so it does not borrow Follow's green. */
export const unblockButtonSx = filledRowButtonSx(COLORS.bluM, "999px");

/** A Follow-tab section card's header — "Your username" (FollowBody) and "Find people"
 *  (SearchUsersBody). `SIZE.subtitle` is the scale's sub-header step; the two share this
 *  so they read as the same kind of heading. */
export const sectionHeadingSx = {
    fontFamily: FONTS.sans,
    fontSize: SIZE.subtitle,
    fontWeight: WEIGHT.bold,
    lineHeight: LEADING.tight,
    color: COLORS.onSurface,
} as const;

/** Centred loading / empty-state copy. */
export const mutedTextSx = {
    fontFamily: FONTS.sans,
    fontSize: SIZE.body,
    color: COLORS.textSecondary,
    textAlign: "center",
    py: 3,
} as const;

/** Inline error line; also used (recoloured) for the success notice. */
export const messageSx = {
    fontFamily: FONTS.sans,
    fontSize: SIZE.caption,
    color: COLORS.dangerInk,
} as const;

// ⚠️ `sectionCardSx` also lived here, and in `arenaStyles.ts`, and inline in a third
// place — three copies of the design's `.card`, all three of which had drifted from it
// (a 24px radius where the design says 18px, 12px of padding where it says 14/16). It is
// the `SectionCard` primitive now (src/components/primitives/SectionCard.tsx).
