import { progressBracketFor, type ProgressBracketId } from "../../server/contracts/wire";
import { COLORS } from "../theme/colors";

/**
 * progressBracket.ts — the COLOURS of bracketed progress (docs/MINUTE_POINTS_SYSTEM.md
 * § "Bracketed progress"). The bands' ids and floors are the wire contract's
 * (server/contracts/wire.ts → `PROGRESS_BRACKETS`, `progressBracketFor`); this file only
 * says how each band is painted, so every flame in the app picks its colour here.
 *
 *   band     minutes   flame                                   cell ground
 *   penalty  0–2       orange*, one tone                       none
 *   lit      3–9       orange, one tone                        orgTint   (pill: org)
 *   bright   10–19     light blue + pale core (two tone),      bluTint   (pill: blu)
 *                      yellow welding arcs off the core
 *   blazing  20+       purple + pink core + yellow heart       purTint   (pill: pur)
 *                      (three tone), yellow sparks, burns
 *
 * The flame's layers are drawn by BracketFlame.tsx; this table only names their colours.
 *
 * * `penalty` flames are ORANGE, not grey (user, 2026-12-10: "it's weird to show grey
 *   flames"): the live header badge before the third minute, and the first three embers
 *   of a banking run, are simply the start of the orange run. The one surface that still
 *   marks an under-goal day as such is the calendar, which keeps its outlined grey flame
 *   (MonthlyCalendar → `dayTone`), because there the day is OVER and was penalized.
 *
 * Purely visual: no band changes streaks, penalties or minute points.
 *
 * LAYER: client view-model (pure; no React). Read by MinutePointsFireBadge,
 * BankingEmbers, BankingAvatarButton, BankBanner and MonthlyCalendar.
 */

export interface BracketPaint {
    /** The flame glyph and its figure's ink. */
    flame: string;
    /**
     * The flame's hot CORE, drawn inside the body as a second tone; null = the plain
     * one-tone glyph. Depth grows with the bracket (user, 2026-12-10): orange is flat,
     * blue is two-tone, purple is three-tone and burns. Drawn by BracketFlame.
     */
    flameCore: string | null;
    /** A third tone nested inside the core (the flame's hottest point); null = none. */
    flameHeart: string | null;
    /** Sparks arcing off the flame (third tone); null = none. */
    flameSpark: string | null;
    /**
     * Welding arcs: a bright streak that shoots out of the core about once a second (a
     * flash, not a tone, so a still flame drops it); null = none.
     */
    flameWeld: string | null;
    /**
     * How the flame moves (all of it held still under `still` or reduced motion):
     * "burning" sways, flickers, swells-and-pops and throws its sparks; "simmering" is the
     * same body motion at about half the amplitude, with no build-and-pop tremble (user,
     * 2026-12-10: "a lighter version of the purple flame liveliness"); null = motionless.
     */
    flameMotion: "burning" | "simmering" | null;
    /** A palest ground under a figure in this band (calendar cell, bank-banner column). */
    tint: string;
    /** A stronger surface for a pill holding the figure (bank banner's today pill). */
    surface: string;
}

const BRACKET_PAINT: Record<ProgressBracketId, BracketPaint> = {
    penalty: { flame: COLORS.fireActive, flameCore: null, flameHeart: null, flameSpark: null, flameWeld: null, flameMotion: null, tint: COLORS.orgTint, surface: COLORS.org },
    lit: { flame: COLORS.fireActive, flameCore: null, flameHeart: null, flameSpark: null, flameWeld: null, flameMotion: null, tint: COLORS.orgTint, surface: COLORS.org },
    bright: { flame: COLORS.fireBlue, flameCore: COLORS.fireBlueCore, flameHeart: null, flameSpark: null, flameWeld: COLORS.fireSpark, flameMotion: "simmering", tint: COLORS.bluTint, surface: COLORS.blu },
    blazing: { flame: COLORS.firePurple, flameCore: COLORS.firePurpleCore, flameHeart: COLORS.fireSpark, flameSpark: COLORS.fireSpark, flameWeld: null, flameMotion: "burning", tint: COLORS.purTint, surface: COLORS.pur },
};

/** How a day of `minutes` is painted. */
export function bracketPaintFor(minutes: number): BracketPaint {
    return BRACKET_PAINT[progressBracketFor(minutes)];
}

/**
 * The flame colour for a day of `minutes`, or — read per ember during the banking run —
 * for the `minutes`-th minute of a day (minute 10 is the first blue one, minute 20 the
 * first purple one).
 */
export function flameToneFor(minutes: number): string {
    return bracketPaintFor(minutes).flame;
}
