import { progressBracketFor, type ProgressBracketId } from "../../server/contracts/wire";
import { COLORS } from "../theme/colors";

/**
 * progressBracket.ts — the COLOURS of bracketed progress (docs/MINUTE_POINTS_SYSTEM.md
 * § "Bracketed progress"). The bands' ids and floors are the wire contract's
 * (server/contracts/wire.ts → `PROGRESS_BRACKETS`, `progressBracketFor`); this file only
 * says how each band is painted, so every flame in the app picks its colour here.
 *
 *   band     minutes   flame                                   cell ground
 *   penalty  0–2       grey* (textSecondary), one tone          iconBg    (pill: iconBg)
 *   lit      3–9       orange, one tone                        orgTint   (pill: org)
 *   bright   10–19     light blue + pale core (two tone),      bluTint   (pill: blu)
 *                      yellow welding arcs off the core
 *   blazing  20–39     purple + pink core + yellow heart       purTint   (pill: pur)
 *                      (three tone), yellow sparks, burns
 *   radiant  40+       gold + bronze rim + butter core +       yelTint   (pill: yel)
 *                      white heart (four tone), a glowing
 *                      aura behind, a metal glint across,
 *                      rimmed gold sparks (more than purple's)
 *                      and orange weld arcs; roars
 *
 * The flame's layers are drawn by BracketFlame.tsx; this table only names their colours.
 *
 * * `penalty` flames are GREY (`textSecondary`, user, 2026-12-12 — reversing the
 *   2026-12-10 "orange from the first second" rule): a day with SOME study but under the
 *   3-minute streak goal is lit but not yet orange, so crossing the goal reads as the
 *   flame catching. The idle/paused header flame steps down to the lighter `textFaint`
 *   (MinutePointsFireBadge → `IDLE_FLAME_TONE`) so "lit, under goal" and "not earning
 *   right now" stay distinct. The calendar keeps its own under-goal treatment
 *   (MonthlyCalendar → `dayTone`).
 *
 * Purely visual: no band changes streaks, penalties or minute points.
 *
 * LAYER: client view-model (pure; no React). Read by MinutePointsFireBadge,
 * BankingEmbers, BankingAvatarButton, BankBanner, MonthlyCalendar and the sticker layer.
 */

export interface BracketPaint {
    /** The flame glyph's body colour. */
    flame: string;
    /**
     * The ink of a FIGURE printed in this band (the header count, a calendar day's minutes).
     * The flame colour itself, except where that is too pale to read as text: the gold
     * flame's body is 1.75:1 on paper, so gold figures take its bronze rim instead.
     */
    ink: string;
    /**
     * A darker edge stroked round the body's silhouette; null = none. Only gold has one:
     * its light body needs the edge to hold its shape on paper. Its sparks are rimmed too.
     */
    flameRim: string | null;
    /**
     * The flame's hot CORE, drawn inside the body as a second tone; null = the plain
     * one-tone glyph. Depth grows with the bracket (user, 2026-12-10): orange is flat,
     * blue is two-tone, purple is three-tone and burns, gold is four-tone (rim) and roars. Drawn by BracketFlame.
     */
    flameCore: string | null;
    /** A third tone nested inside the core (the flame's hottest point); null = none. */
    flameHeart: string | null;
    /** Sparks arcing off the flame (third tone); null = none. */
    flameSpark: string | null;
    /**
     * A glow behind the flame (a soft fading halo that breathes);
     * null = none. A tone, so a still flame keeps it (motionless). Gold only.
     */
    flameAura: string | null;
    /**
     * A metal glint: a bright band that sweeps across the body every few seconds; null =
     * none. A flash, like the weld arcs, so a still flame drops it. Gold only.
     */
    flameGlint: string | null;
    /**
     * Welding arcs: a bright streak that shoots out of the core about once a second (a
     * flash, not a tone, so a still flame drops it); null = none.
     */
    flameWeld: string | null;
    /**
     * How the flame moves (all of it held still under `still` or reduced motion):
     * "burning" sways, flickers, swells-and-pops and throws its sparks; "simmering" is the
     * same body motion at about half the amplitude, with no build-and-pop tremble (user,
     * 2026-12-10: "a lighter version of the purple flame liveliness"); "roaring" is
     * burning plus a second volley of sparks (gold, user 2026-12-12: "even more elaborate
     * than the purple flame"); null = motionless.
     */
    flameMotion: "roaring" | "burning" | "simmering" | null;
    /** A palest ground under a figure in this band (calendar cell, bank-banner column). */
    tint: string;
    /** A stronger surface for a pill holding the figure (bank banner's today pill). */
    surface: string;
}

/** The layers a band does not have, so each row below names only what it adds. */
const NO_LAYERS = { flameRim: null, flameCore: null, flameHeart: null, flameSpark: null, flameAura: null, flameGlint: null, flameWeld: null, flameMotion: null } as const;

const BRACKET_PAINT: Record<ProgressBracketId, BracketPaint> = {
    // Under the streak goal: today's grey, on a neutral ground (not yet the orange run).
    penalty: { ...NO_LAYERS, flame: COLORS.textSecondary, ink: COLORS.textSecondary, tint: COLORS.iconBg, surface: COLORS.iconBg },
    lit: { ...NO_LAYERS, flame: COLORS.fireActive, ink: COLORS.fireActive, tint: COLORS.orgTint, surface: COLORS.org },
    bright: {
        ...NO_LAYERS,
        flame: COLORS.fireBlue, ink: COLORS.fireBlue, flameCore: COLORS.fireBlueCore,
        flameWeld: COLORS.fireSpark, flameMotion: "simmering",
        tint: COLORS.bluTint, surface: COLORS.blu,
    },
    blazing: {
        ...NO_LAYERS,
        flame: COLORS.firePurple, ink: COLORS.firePurple, flameCore: COLORS.firePurpleCore, flameHeart: COLORS.fireSpark,
        flameSpark: COLORS.fireSpark, flameMotion: "burning",
        tint: COLORS.purTint, surface: COLORS.pur,
    },
    // Every layer the lower flames have, plus a rim, an aura and a glint (BracketFlame.tsx).
    // Weld arcs in the streak orange: yellow ones would vanish against a gold body.
    radiant: {
        flame: COLORS.fireGold, ink: COLORS.fireGoldRim, flameRim: COLORS.fireGoldRim,
        flameCore: COLORS.fireGoldCore, flameHeart: COLORS.white,
        flameSpark: COLORS.fireGold, flameAura: COLORS.fireGoldAura, flameGlint: COLORS.white,
        flameWeld: COLORS.fireActive, flameMotion: "roaring",
        tint: COLORS.yelTint, surface: COLORS.yel,
    },
};

/** How a day of `minutes` is painted. */
export function bracketPaintFor(minutes: number): BracketPaint {
    return BRACKET_PAINT[progressBracketFor(minutes)];
}

/**
 * The flame colour for a day of `minutes`, or — read per ember during the banking run —
 * for the `minutes`-th minute of a day (minutes 1–2 are grey, minute 3 the first orange
 * one, minute 10 the first blue one, minute 20 the first purple one, minute 40 the first
 * gold one). A glow or a flame; for TEXT use `figureInkFor`.
 */
export function flameToneFor(minutes: number): string {
    return bracketPaintFor(minutes).flame;
}

/** The ink of a figure (a count, a day's minutes) printed for a day of `minutes`. */
export function figureInkFor(minutes: number): string {
    return bracketPaintFor(minutes).ink;
}
