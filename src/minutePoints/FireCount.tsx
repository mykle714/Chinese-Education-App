import { useEffect, useState } from "react";
import { Box, Typography } from "@mui/material";
import BracketFlame from "./BracketFlame";
import { COLORS } from "../theme/colors";
import { DATA_TYPE } from "../theme/fonts";
import { SIZE, WEIGHT } from "../theme/scale";

/**
 * `FireCount` — the app's flame-and-number readout, as a PURE presentational
 * component: the `local_fire_department` flame (drawn by `BracketFlame` — the Material
 * Symbols Rounded glyph as an SVG) beside a mono tabular count, 4px apart. Without
 * `flameMinutes` both are in one tone; with it the flame wears that figure's progress
 * bracket (one to four tones; purple burns, gold roars) and the count stays in `tone`.
 *
 * This is the design's `.hd .fire` treatment (docs/SHELF_REDESIGN.md) extracted out of
 * `MinutePointsFireBadge` so that a SECOND caller can show a minutes figure without
 * re-deriving the glyph, the gap, the mono/tabular numerals and the fill-clip maths.
 * There are two callers today and they need opposite things from it:
 *
 *   `MinutePointsFireBadge`  the viewer's OWN live balance, in every page header. It
 *                            passes `fillPct` so the glyph doubles as the seconds
 *                            gauge, and it owns all of the state — the hooks, the
 *                            eligibility branch, the tick, the pulse.
 *   `FollowExpandedDetail`   SOMEBODY ELSE's banked minutes for ONE language, a static
 *                            figure in a friend's expanded leaderboard row. No fill, no
 *                            pulse, no ticking.
 *
 * ⚠️ THAT SECOND CALLER IS WHY THIS IS PRESENTATIONAL. `MinutePointsFireBadge` reads
 * `useMinutePoints()` internally and is therefore hard-wired to the signed-in viewer
 * and their selected language; dropping it onto a profile would have shown the
 * VIEWER'S own live count under somebody else's name. The visual is shareable, the
 * source of the number is not, so the number is a prop.
 */

/** The flame's rendered size when a caller does not ask for another, in px. */
export const FIRE_GLYPH_SIZE_PX = 22.5;

/**
 * The count's size when a caller does not ask for another. Raised from the design's
 * literal 11px to `SIZE.body` (14px) on 2026-10-26: at 11px the figure was hard to read
 * beside the 22.5px glyph, notably over the Deck Tower's sky.
 */
export const FIRE_COUNT_FONT_SIZE = SIZE.body;

/**
 * The HEADER flame's glyph and count, ~15% over the defaults above (2026-11-05 header
 * scale-up, docs/SHELF_REDESIGN.md). Separate from the defaults so a non-header caller
 * (FollowExpandedDetail) keeps its size. Read by MinutePointsFireBadge (every page header).
 */
export const HEADER_FIRE_GLYPH_PX = 26;
// Count bumped 16px (bodyLg) → 18px (subtitle) on 2026-11-05 so the figure reads at a glance
// beside the 26px glyph; the glyph itself is unchanged.
export const HEADER_FIRE_COUNT_FONT_SIZE = SIZE.subtitle;
/**
 * Digits the HEADER count always reserves (FireCount → `countMinChars`), so the flame does
 * not jump left when today's count goes from one digit to two. Two covers 0–99 minutes; a
 * 100+ day widens the readout once more.
 */
export const HEADER_FIRE_COUNT_MIN_CHARS = 2;

/**
 * The count's line weight: medium, one step over the design's regular. Bold with a
 * hairline self-outline (the Deck Tower card count's treatment) and then semibold were
 * tried on 2026-10-26 and both read as too heavy. Azeret Mono's 500 is already loaded in
 * index.html. Also read by the Writing Notebook's boxed toolbar counter
 * (`WritingNotebookPage` → `NotebookCountBox`), so its count has the flame figure's weight.
 */
export const FIRE_COUNT_INK = {
    fontWeight: WEIGHT.medium,
} as const;

/**
 * Where the flame's INK sits inside its em box, as a percentage of that box measured
 * from the bottom — read off BracketFlame's paths (base at y −80, tip at about y −816 of
 * the 960-unit box; it was 94 while the flame was a font ligature, which left the top
 * ~9% of every fill stalled above the tip). A Material Symbols glyph does not touch the edges of its em square,
 * so a raw 0–100% clip would spend its first and last ~8% moving through empty space —
 * the fill would look stalled at both ends. Clipping between these two marks makes the
 * orange line track the visible flame instead of the invisible box.
 *
 * Exported because the one caller that computes a fill level has to map its 0–100
 * progress onto this band, and a second copy of these numbers would drift.
 */
export const INK_BOTTOM_PCT = 8;

/**
 * THE SCENE GLOW. On a coloured scene ground (the Deck Tower's day sky) the readout stands on
 * a faint white glow: a soft radial wash behind the flame AND its count, so a blue flame and
 * its blue figure read against the blue sky. It replaced the white keyline ring round the
 * flame and the text-shadow outline round the count on 2026-12-13 (user).
 *
 * The layer is ALWAYS mounted and only its opacity moves, on a CSS transition, so the glow
 * fades in and fades out on every change (a bracket crossing into or out of blue, day turning
 * to night, the banking run's tier hand-off). On mount it starts at 0 and fades up too
 * (`glowArmed`), so a header that mounts already glowing does not pop.
 */
/** The glow's peak strength (the layer's opacity at its centre). Faint by design. */
const SCENE_GLOW_OPACITY = 0.55;
/** How far the glow reaches past the readout's box, px: vertical, horizontal. */
const SCENE_GLOW_BLEED_Y_PX = 16;
const SCENE_GLOW_BLEED_X_PX = 24;
/** The fade in and the fade out, both ways. */
const SCENE_GLOW_FADE = "opacity 0.45s ease-in-out";
/** `COLORS.white` with zero alpha (8-digit hex), the gradient's rim: fading to the keyword
 *  `transparent` would interpolate through transparent BLACK on older WebKit. */
const SCENE_GLOW_RIM = `${COLORS.white}00`;
export const INK_TOP_PCT = 85;

export interface FireCountProps {
    /** The figure beside the flame. A node so a caller can suffix a unit. */
    value: React.ReactNode;
    /** Ink for both glyph and numeral. Defaults to the design's `COLORS.fireActive`. */
    tone?: string;
    /**
     * Draw the flame in the progress bracket of this many minutes (its tones and, at 20+,
     * its burn; at 60+ gold's roar and aura) instead of flat `tone`. The numeral still takes
     * `tone`, so the caller passes the bracket's figure ink there (`figureInkFor`). Omit for a one-tone flame — the idle
     * grey, or a static figure that is not a day's progress.
     */
    flameMinutes?: number;
    /** Glyph size in px. The numeral scales with `countFontSize`, not with this. */
    glyphSize?: number;
    /**
     * Numeral size — a px number or any CSS length. It takes a string so a caller can
     * pass a `SIZE` token (those are `rem`, and respect the reader's browser font
     * size); the default is `FIRE_COUNT_FONT_SIZE`, which the header badge is
     * authored at.
     */
    countFontSize?: number | string;
    /**
     * Height of the bottom-anchored fill window over the glyph, as a percentage of the
     * glyph box — already mapped onto the ink band by the caller.
     *
     * Omit it for a FLAT solid flame, which is what a static figure wants: a part-full
     * gauge beside a number that cannot move is a lie the eye has to re-check. Pass it
     * only where the level means something.
     */
    fillPct?: number;
    /** Ease the fill's height over exactly one second instead of snapping to it. */
    animateFill?: boolean;
    /** Strike the numeral through — "this is not counting". */
    struck?: boolean;
    /**
     * Reserve this many digit widths for the count (left-aligned), so a count that grows
     * from 9 to 10 widens into the reserved space instead of widening the readout. The
     * header badge sits at the right end of a right-aligned cluster, so without this every
     * extra digit pushed the FLAME left. `ch` is exact here: the count is monospace
     * (`DATA_TYPE`) with tabular numerals. A longer count still grows past it.
     * Set by MinutePointsFireBadge (`HEADER_FIRE_COUNT_MIN_CHARS`); omit to hug the figure.
     */
    countMinChars?: number;
    /**
     * The readout stands on a coloured SCENE ground (the Deck Tower's day sky): fade in a
     * faint white glow behind the flame and its count (see THE SCENE GLOW). The name is from
     * the white keyline ring this replaced. Set only by MinutePointsFireBadge, which sets it
     * only for the blue flame by day.
     */
    keyline?: boolean;
    /** Accessible name for the whole readout. */
    title?: string;
    className?: string;
    /** Applied to the root, for placement (position, margin) only. */
    sx?: React.ComponentProps<typeof Box>["sx"];
}

const FireCount: React.FC<FireCountProps> = ({
    value,
    tone = COLORS.fireActive,
    flameMinutes,
    glyphSize = FIRE_GLYPH_SIZE_PX,
    countFontSize = FIRE_COUNT_FONT_SIZE,
    fillPct,
    animateFill = false,
    struck = false,
    countMinChars,
    keyline = false,
    title,
    className,
    sx,
}) => {
    // A caller that passes no level gets one solid glyph; one that does gets a faint
    // ghost with a clipped solid copy over it. The ghost only exists to be the GROUND
    // the level is read against, so without a level it would just dim the badge.
    const isGauge = fillPct !== undefined;
    // Held false for the first frame so a glow present at mount still fades in (THE SCENE GLOW).
    const [glowArmed, setGlowArmed] = useState(false);
    useEffect(() => {
        const id = requestAnimationFrame(() => setGlowArmed(true));
        return () => cancelAnimationFrame(id);
    }, []);

    return (
        <Box
            className={className ? `fire-count ${className}` : "fire-count"}
            title={title}
            sx={[
                {
                    display: "flex",
                    alignItems: "center",
                    // The design's 4px: tight enough that the glyph reads as the count's
                    // UNIT rather than as a separate icon that happens to sit nearby.
                    gap: "4px",
                    // The scene glow sits behind the readout inside its own stacking context.
                    position: "relative",
                    isolation: "isolate",
                    ...DATA_TYPE,
                    color: tone,
                    // Fade rather than snap between tones. Chromium leaves a ghost
                    // repaint when a filter is removed outright, which is why the old
                    // glow was animated to transparent instead of `none`; with the glow
                    // gone this is just a colour transition, but the reasoning holds.
                    transition: "color 0.3s ease-out",
                },
                ...(Array.isArray(sx) ? sx : [sx]),
            ]}
        >
            {/* THE SCENE GLOW: always mounted, faded by opacity only. */}
            <Box
                className="fire-count__scene-glow"
                aria-hidden
                sx={{
                    position: "absolute",
                    inset: `-${SCENE_GLOW_BLEED_Y_PX}px -${SCENE_GLOW_BLEED_X_PX}px`,
                    zIndex: -1,
                    pointerEvents: "none",
                    background: `radial-gradient(closest-side, ${COLORS.white}, ${SCENE_GLOW_RIM})`,
                    opacity: keyline && glowArmed ? SCENE_GLOW_OPACITY : 0,
                    transition: SCENE_GLOW_FADE,
                }}
            />
            <Box
                className="fire-count__flame"
                sx={{
                    position: "relative",
                    width: `${glyphSize}px`,
                    height: `${glyphSize}px`,
                    // The glyph is inline-block with line-height 1; zeroing the line box
                    // keeps the wrapper exactly one em tall so the clip maths is exact.
                    lineHeight: 0,
                    flexShrink: 0,
                }}
            >
                {/* The vessel. Filled rather than outlined: an outline would give the
                    rising level a second edge to cross and read as a gauge, and the
                    glyph's job is to be recognised at a glance. Faint ONLY as a gauge's
                    ground — a flat flame is drawn at full strength and is the whole
                    readout. */}
                {/* Gold's aura sits behind everything and overflows the box, so a gauge
                    draws it once, first, unclipped and at full strength (BracketFlame's
                    `layers="aura"`); it draws nothing for any other bracket. A flat flame
                    draws its own aura with `layers="all"`. */}
                {isGauge && flameMinutes !== undefined && (
                    <BracketFlame
                        className="fire-count__aura"
                        minutes={flameMinutes}
                        size={glyphSize}
                        layers="aura"
                        sx={{ position: "absolute", left: 0, bottom: 0, pointerEvents: "none" }}
                    />
                )}
                <BracketFlame
                    className="fire-count__icon"
                    minutes={flameMinutes ?? 0}
                    size={glyphSize}
                    // No bracket asked for → the one-tone glyph in `tone`. On a scene ground the
                    // ghost stays a faint copy of its own hue: the scene glow is its ground.
                    color={flameMinutes === undefined ? tone : undefined}
                    // A gauge draws the sparks once, unclipped and at full strength, below.
                    layers={isGauge ? "flame" : "all"}
                    sx={{
                        position: "absolute",
                        left: 0,
                        bottom: 0,
                        opacity: isGauge ? 0.24 : 1,
                        transition: "opacity 0.3s ease-out",
                    }}
                />
                {/* The level. A bottom-anchored window over an identical glyph: the
                    window grows, the glyph inside it does not move (it is pinned to the
                    window's bottom edge, which is the wrapper's bottom edge). Not
                    rendered at all without a level, rather than held at 100% — an
                    unmounted layer cannot animate on the way in or out, and the solid
                    base glyph above already reads as a full flame. */}
                {isGauge && (
                    <Box
                        className="fire-count__flame-fill"
                        aria-hidden
                        sx={{
                            position: "absolute",
                            left: 0,
                            right: 0,
                            bottom: 0,
                            overflow: "hidden",
                            // Linear, and exactly the tick interval: the level should
                            // arrive at each second's value just as the next tick starts,
                            // with no easing that would make it visibly accelerate
                            // mid-second.
                            transition: animateFill ? "height 1s linear" : "none",
                            willChange: "height",
                        }}
                        // The level in `style`, not `sx`: it changes every second on the
                        // live badge and every FRAME during the td banking run, and each
                        // distinct sx value mints a new emotion CSS class.
                        style={{ height: `${fillPct}%` }}
                    >
                        {/* The same flame as the vessel, so a burning purple level sways
                            in step with its ghost (BracketFlame keys its phase off the
                            wall clock). Idle passes no `flameMinutes`, so the level goes
                            one-tone `tone` — desaturated, never discarded. Grey-on-grey
                            then makes the whole glyph read flat, which is the idle
                            state's point. */}
                        <BracketFlame
                            minutes={flameMinutes ?? 0}
                            size={glyphSize}
                            color={flameMinutes === undefined ? tone : undefined}
                            layers="flame"
                            sx={{ position: "absolute", left: 0, bottom: 0 }}
                        />
                    </Box>
                )}
                {/* The purple flame's sparks and the blue one's weld arcs fly outside the glyph's box, so they cannot
                    live in the clipped fill window (they would be cut off) or on the faint
                    ghost (they would be dim). One sparks-only layer on top, at full strength;
                    BracketFlame draws nothing here for a flame without sparks. */}
                {isGauge && flameMinutes !== undefined && (
                    <BracketFlame
                        className="fire-count__sparks"
                        minutes={flameMinutes}
                        size={glyphSize}
                        layers="sparks"
                        sx={{ position: "absolute", left: 0, bottom: 0, pointerEvents: "none" }}
                    />
                )}
            </Box>
            <Typography
                className="fire-count__count"
                component="span"
                sx={{
                    ...DATA_TYPE,
                    fontSize: countFontSize,
                    ...FIRE_COUNT_INK,
                    // Tabular so the row does not shift width as the count ticks over.
                    fontVariantNumeric: "tabular-nums",
                    color: tone,
                    lineHeight: 1,
                    // See `countMinChars`. Left-aligned so the figure stays against the flame.
                    minWidth: countMinChars ? `${countMinChars}ch` : undefined,
                    textAlign: "left",
                    textDecoration: struck ? "line-through" : "none",
                }}
            >
                {value}
            </Typography>
        </Box>
    );
};

export default FireCount;
