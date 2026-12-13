import { useId, useState } from "react";
import { Box } from "@mui/material";
import { bracketPaintFor } from "./progressBracket";
import { COLORS } from "../theme/colors";

/**
 * BracketFlame — the minute-points flame drawn as an inline SVG so that its layers can
 * take separate colours. A Material Symbols ligature (the `Icon` primitive) is ONE glyph
 * in ONE colour, so it can only ever swap palette. The user asked (2026-12-10) for each
 * higher bracket to gain DEPTH instead:
 *
 *   grey   (under 3 min)   the plain glyph, one tone, in `textSecondary` (lit but under
 *                          the streak goal — progressBracket.ts)
 *   orange (3–9)           the plain glyph, one tone — pixel-identical to the font's
 *                          filled `local_fire_department`
 *   blue   (10–19)         two tone: the solid silhouette, with a pale hot core inside it,
 *                          and about once a second a yellow welding arc — a bright streak
 *                          that shoots up and slightly out of the core and fades (user,
 *                          2026-12-10: "every secondish a yellow arc like welding has
 *                          should fly off of the center flame"). It SIMMERS: the same
 *                          sway, flicker and swell as purple at about half the
 *                          amplitude, without the pop ("a lighter version of the purple
 *                          flame liveliness")
 *   purple (20–59)         three tone in the flame itself: silhouette, hot-pink core and
 *                          a yellow heart inside the core (user, 2026-12-10: "make the
 *                          purple flame itself 3 toned"), plus yellow sparks, and it
 *                          BURNS — the body sways and keeps swelling and popping as if
 *                          about to burst, the core flickers on its own period, and
 *                          sparks shoot off the flame's upper edge on arcs, twinkle and
 *                          die (user, 2026-12-10: "sparky and active and about to
 *                          explode"; they replaced streaks that rose INSIDE the flame)
 *   gold   (60+)           everything purple has and more (user, 2026-12-12: "even more
 *                          elaborate than the purple flame"): FOUR tones — a bronze RIM
 *                          stroked round a gold body, a butter core and a WHITE-hot heart
 *                          (the one flame hot enough to burn white); a glowing AURA behind
 *                          it (a soft glow that fades out and breathes); a
 *                          metal GLINT that sweeps across the body every few seconds; it
 *                          ROARS — purple's burn with ten more sparks, sixteen two-tone
 *                          stars (rimmed in bronze, so they hold their shape on paper) — and it
 *                          throws blue's weld arcs too, in the streak orange
 *
 * The colours come from src/minutePoints/progressBracket.ts → `bracketPaintFor`
 * (`flame`, `flameRim`, `flameCore`, `flameHeart`, `flameSpark`, `flameAura`, `flameGlint`,
 * `flameWeld`, `flameMotion`). Pass `color` to force the one-tone
 * glyph in that ink instead (the header badge's idle grey): an idle flame has nothing to
 * celebrate, so it drops the extra layers along with its colour.
 *
 * GEOMETRY. All three paths are Google's Material Symbols Rounded (weight 400) SVGs in
 * their native `0 -960 960 960` box, which is the font glyph's em square, so the SVG sits
 * exactly where the ligature did and FireCount's ink-band clip (INK_BOTTOM_PCT /
 * INK_TOP_PCT) still lines up:
 *   FILLED_GLYPH  the font's filled flame: a body with a bite out of its base, and a
 *                 separate teardrop core inside the bite
 *   SILHOUETTE    the outer contour alone (from the OUTLINED glyph), with no bite. The
 *                 multi-tone flames fill this, so their core sits on body colour rather
 *                 than on a gap of page background, where a pale core would wash out
 *   CORE          the filled glyph's teardrop. On the purple flame it is drawn a little
 *                 larger (CORE_THREE_TONE_TRANSFORM) and holds a HEART, the same teardrop
 *                 scaled down (HEART_TRANSFORM), both about the core's base, so the three
 *                 tones nest; the user asked twice for the two inner tiers "just a little" bigger
 *
 * MOTION. One `@keyframes` set, shared by every instance. Each instance's animations are
 * delayed by minus the wall clock (`phaseMs`), so every burning flame on screen is in step
 * — the header badge's ghost and fill layers are two SVGs and must sway as one. A caller
 * that WANTS a flame out of step (a calendar of purple days) passes `phaseOffsetMs`.
 * `still` (or the OS's reduced-motion setting) freezes the flame in its rest pose, which
 * keeps all three tones: the sparks are drawn at the top of their arcs rather than removed.
 * The blue flame's welding arcs are different: they are a flash, not a tone, so a still
 * blue flame simply has none. Gold's glint is a flash too; its aura is a tone, so a still
 * gold flame keeps its glow, motionless.
 *
 * SPARKS OVERFLOW THE BOX. Sparks and welding arcs fly up to ~25% of the size beyond the em
 * square (the svg is `overflow: visible`), so a container that clips (FireCount's fill
 * window) must not hold them: `layers` splits the flame from its sparks (arcs included), and
 * FireCount draws the sparks once, as their own unclipped layer over its ghost and fill.
 * Gold's AURA overflows too (its glow ~15% past the box's sides and ~20% below
 * it) but sits BEHIND the flame, so it is a fourth layer,
 * `layers="aura"`, which FireCount draws under its ghost.
 * "flame" never includes it (it would be clipped in the fill window and faded on the ghost).
 *
 * THE GLINT'S CLIP. The glint is clipped to the silhouette by an SVG <clipPath>, which needs a
 * document-unique id: each instance mints one with `useId` (the header gauge draws two flames).
 *
 * KEYLINE. A flame standing on a coloured SCENE ground (the Deck Tower's sky, which fades to
 * navy at height) passes `keyline`: a paper-white ring drawn round the silhouette, behind
 * the body, like a sticker's die-cut edge (user, 2026-12-12: the blue flame "has poor
 * contrast against our blue sky background" — fireBlue is 1.39:1 on bluMk, and orange
 * and purple are under 2.2:1 too). It is a stroke of the SILHOUETTE with no fill, so the
 * flame's own interior (orange's bite included) is untouched and only its outer edge gains
 * the ring; it sits inside the body's sway/swell groups, so it moves with the flame. On
 * paper or white it would be invisible, so no other surface asks for it. `layers="keyline"`
 * draws the ring alone, for FireCount's gauge, whose ghost is faded and must not fade the
 * ring with it.
 *
 * LAYER: client presentational component. Read by FireCount (header badge), BankingEmbers,
 * BankBanner and MonthlyCalendar. Documented in docs/MINUTE_POINTS_SYSTEM.md
 * § "Bracketed progress".
 */

const FILLED_GLYPH =
    "M160-400q0-116 71.5-225T428-811q17-11 34.5-.5T480-780v72q0 34 23.5 57t57.5 23q18 0 33.5-7.5T622-658q8-9 18-12.5t19 2.5q66 45 103.5 116T800-400q0 95-49 171.5T622-113q23-26 35.5-58t12.5-67q0-38-14-71.5T615-370L480-502 346-370q-28 27-42 60.5T290-238q0 35 12.5 67t35.5 58q-80-39-129-115.5T160-400Zm320-18 92 90q18 18 28 41t10 49q0 53-38 90.5T480-110q-54 0-92-37.5T350-238q0-26 9.5-49t28.5-41l92-90Z";
const SILHOUETTE =
    "M253-173q-93-93-93-227 0-116 71.5-225T428-811q17-11 34.5-.5T480-780v72q0 34 23.5 57t57.5 23q18 0 33.5-7.5T622-658q8-9 18-12.5t19 2.5q66 45 103.5 116T800-400q0 134-93 227T480-80q-134 0-227-93Z";
const CORE =
    "M480-418l92 90q18 18 28 41t10 49q0 53-38 90.5T480-110q-54 0-92-37.5T350-238q0-26 9.5-49t28.5-41l92-90Z";

/** A four-point twinkle centred on the origin — one spark. */
const SPARK = "M0-95L20-20L95 0L20 20L0 95L-20 20L-95 0L-20-20Z";

/**
 * A star about the origin: `points` tips, alternating `long` and `short` reach (all `long`
 * when they are equal), with a `waist` between each pair of tips. Tip 0 points straight up.
 */
const starPath = (points: number, long: number, short: number, waist: number): string => {
    const at = (deg: number, r: number) => {
        const rad = (deg * Math.PI) / 180;
        return `${(r * Math.sin(rad)).toFixed(1)} ${(-r * Math.cos(rad)).toFixed(1)}`;
    };
    const step = 360 / points;
    const corners: string[] = [];
    for (let i = 0; i < points; i++) {
        corners.push(at(i * step, i % 2 === 0 ? long : short));
        corners.push(at(i * step + step / 2, waist));
    }
    return `M${corners.join("L")}Z`;
};

/**
 * The gold flame's spark (user, 2026-12-12: "a new more elaborate two-tone shape"): an
 * eight-point star, long on the four cardinals and short on the diagonals, in the body gold
 * rimmed in bronze; and inside it a four-point twinkle set on the DIAGONALS in the pale
 * core tone, so the two layers' tips interleave rather than stack. Purple keeps SPARK.
 */
const GOLD_SPARK_OUTER = starPath(8, 105, 60, 24);
const GOLD_SPARK_INNER = starPath(4, 52, 52, 11);
/** The inner twinkle's turn: onto the diagonals. */
const GOLD_SPARK_INNER_TRANSFORM = "rotate(45)";

/**
 * The purple flame's sparks. Each leaves the flame's upper edge at (x, y), drifts `dx`
 * sideways while it rises `rise` and then falls `fall` back below that peak: a parabola,
 * with `fall` well past `rise` so a spark drops below where it left the flame before it
 * burns out — the lowest reach the flame's base (user, 2026-12-10, asked twice: "fall
 * farther before extinguishing"). The parabola is made of two nested animations (the drift is linear in x, the arc decelerates up and
 * accelerates down in y) because one element carries one transform. A spark lives for the
 * first 75% of its period and is gone for the rest, so they read as bursts, and six
 * unequal periods keep the pattern from visibly repeating. Start points sit just inside
 * the silhouette's edge (tip, left flank, right lobe), so each spark emerges FROM the flame.
 */
const SPARKS = [
    { x: 460, y: -780, dx: -230, rise: 210, fall: 520, periodS: 1.15, delayS: 0, scale: 1 },
    { x: 640, y: -650, dx: 270, rise: 190, fall: 580, periodS: 1.4, delayS: 0.35, scale: 0.9 },
    { x: 270, y: -580, dx: -250, rise: 140, fall: 600, periodS: 1.7, delayS: 0.8, scale: 0.75 },
    { x: 730, y: -540, dx: 220, rise: 130, fall: 580, periodS: 1.25, delayS: 0.6, scale: 0.8 },
    { x: 480, y: -790, dx: 70, rise: 290, fall: 480, periodS: 0.95, delayS: 0.15, scale: 0.85 },
    { x: 370, y: -720, dx: -120, rise: 250, fall: 500, periodS: 1.55, delayS: 1.0, scale: 0.7 },
] as const;

/**
 * The roaring (gold) flame's extra volleys, thrown on top of SPARKS: lower off both flanks
 * (down to the body's widest point) and higher off the tip, on periods unequal to the first
 * six and to each other so the volleys never sync up. Ten extra, sixteen in all (the third
 * volley, the last six, added 2026-12-12: user, "more sparks").
 */
const EXTRA_SPARKS = [
    { x: 560, y: -760, dx: 180, rise: 260, fall: 520, periodS: 1.05, delayS: 0.5, scale: 0.8 },
    { x: 220, y: -470, dx: -200, rise: 120, fall: 420, periodS: 1.35, delayS: 0.2, scale: 0.7 },
    { x: 770, y: -450, dx: 210, rise: 150, fall: 440, periodS: 1.6, delayS: 0.9, scale: 0.75 },
    { x: 420, y: -800, dx: -40, rise: 320, fall: 460, periodS: 1.2, delayS: 0.7, scale: 0.65 },
    { x: 300, y: -680, dx: -170, rise: 230, fall: 500, periodS: 1.45, delayS: 0.25, scale: 0.7 },
    { x: 680, y: -720, dx: 150, rise: 240, fall: 520, periodS: 1.1, delayS: 0.85, scale: 0.75 },
    { x: 190, y: -380, dx: -230, rise: 100, fall: 360, periodS: 1.5, delayS: 0.45, scale: 0.6 },
    { x: 790, y: -360, dx: 240, rise: 110, fall: 360, periodS: 1.3, delayS: 1.05, scale: 0.65 },
    { x: 500, y: -800, dx: 140, rise: 340, fall: 470, periodS: 1.65, delayS: 0.4, scale: 0.7 },
    { x: 250, y: -520, dx: -90, rise: 200, fall: 450, periodS: 0.9, delayS: 0.6, scale: 0.6 },
] as const;
const ROARING_SPARKS = [...SPARKS, ...EXTRA_SPARKS];

/** The bronze rim round a sparks' twinkle, in the spark's own (unscaled) units. */
const SPARK_RIM_STROKE = 16;
/** The gold body's bronze rim, in em units: ~1.3px at the header badge's 26px. */
const RIM_STROKE = 48;

/**
 * The gold flame's AURA: one soft glow (the halo) centred a little above the body's middle.
 * Nothing else: triangular rays (a fan, then a full ring) and outward light pulses (rings
 * spreading from the glow) were tried and dropped on 2026-12-12 (user: "very crusader-y",
 * "it's the radial bands that i dont like", "drop the pulsing outwards bands as well"); the
 * halo grew 470 → 620 and brightened to carry the radiance on its own.
 */
const AURA_CX = 480;
const AURA_CY = -430;
const AURA_HALO_R = 620;
/**
 * The halo's fade, centre → rim, as [offset, stop-opacity]. Mostly hidden behind the body
 * at its centre; what shows past the silhouette is a soft glow thinning to nothing.
 */
const HALO_STOPS: readonly (readonly [string, number])[] = [
    ["0%", 0.85],
    ["45%", 0.65],
    ["75%", 0.3],
    ["100%", 0],
];

/**
 * The glint: a slanted band, parked left of the flame, that sweeps right across the body
 * (GLINT_TRAVEL) inside a silhouette clip. Leans like a light reflection off a curved metal
 * face. Swept in the first ~quarter of GLINT_PERIOD_S, then rests.
 */
const GLINT_BAND = "M-130-960h120l-260 960h-120Z";
const GLINT_TRAVEL = 1250;
const GLINT_PERIOD_S = 3.4;

/** The three-tone (purple) flame's core: the teardrop grown 24% about its base (two "just a little" steps of 12%). */
const CORE_THREE_TONE_TRANSFORM = "translate(480 -110) scale(1.24) translate(-480 110)";
/** The purple flame's yellow heart: the core teardrop at 70% about its base. */
const HEART_TRANSFORM = "translate(480 -110) scale(0.7) translate(-480 110)";

/**
 * The blue flame's welding arcs. Each is a curve from a point on the pale core's upper edge
 * (the smaller zone), and the eight points spread across it from the left flank to the right
 * flank (user, 2026-12-10: "not from dead center but from the sides of the smaller zone",
 * then "let them come from anywhere in between"). An arc leans toward its own side, and
 * leans out farther the nearer to a flank it starts. It shoots UP and slightly out, bending
 * outward as it goes (user, 2026-12-10: first "too arced", then "too straight": the bend
 * sits between the two). A bright streak (WELD_STREAK of the curve's length, via
 * `pathLength` = 100 and a dash) races along it and fades out barely halfway, well before
 * the curve would turn over (user, 2026-12-10: "they should shoot up and slightly out but
 * fade out before it ever hits the top of the arc"), then the arc rests until its next
 * turn. Eight arcs on ~8s periods, staggered about a second apart in a scattered order
 * (never two neighbours in a row), give "a yellow arc every second or so" from a different
 * spot each time; the periods are unequal so the order drifts instead of ticking like a
 * clock. The `bracketFlameWeld` keyframes are written against this ~8s period (the flash
 * is its first 5%, ~0.4s).
 */
const WELD_ARCS = [
    { d: "M376-300Q345-680 200-890", periodS: 8.1, delayS: 0 },
    { d: "M408-325Q395-720 280-960", periodS: 7.6, delayS: 4.1 },
    { d: "M440-365Q435-740 360-990", periodS: 8.5, delayS: 2.05 },
    { d: "M468-392Q465-760 420-1000", periodS: 7.9, delayS: 7.0 },
    { d: "M492-392Q497-760 545-995", periodS: 8.3, delayS: 5.0 },
    { d: "M520-365Q528-740 610-985", periodS: 7.7, delayS: 1.0 },
    { d: "M552-325Q570-720 690-955", periodS: 8.8, delayS: 6.05 },
    { d: "M584-300Q620-680 765-890", periodS: 7.4, delayS: 3.0 },
] as const;
/** The streak's length, as a share (of 100) of its arc. */
const WELD_STREAK = 30;
/** Stroke width in em units (960 = the box): ~1px at the header badge's 26px. */
const WELD_STROKE = 38;

/**
 * The keyline's stroke in em units. Half of it is hidden under the body, so the visible ring
 * is ~37 units: 1px at the header badge's 26px (960 / 26 ≈ 37 units per px). Thinned to
 * 1px on 2026-12-13 (user); it was ~2.5px from 2026-12-12, ~1.5px before that.
 */
const KEYLINE_STROKE = 74;

/** The share of the rest pose's sideways drift (a still spark is drawn at its peak). */
const SPARK_REST_DRIFT = 0.4;

const SWAY_PERIOD_S = 2.1;
const CORE_PERIOD_S = 0.95;
/** The body's build-and-pop swell: unequal to the sway, so the two drift in and out of step. */
const SWELL_PERIOD_S = 1.3;

/** Wraps the wall clock so the shared negative delay stays a modest number. */
const PHASE_WRAP_MS = 600_000;

export interface BracketFlameProps {
    /** The minutes whose bracket picks the flame (a day's total, or one ember's minute). */
    minutes: number;
    /** Rendered size in px — the same box an `Icon` of this size occupies. */
    size: number;
    /** Force the one-tone glyph in this ink (e.g. idle grey) instead of the bracket's. */
    color?: string;
    /** Freeze a burning flame in its rest pose (still three-tone; gold keeps its aura). */
    still?: boolean;
    /** Shift this flame's burn out of step with the others, in ms. */
    phaseOffsetMs?: number;
    className?: string;
    /**
     * Which layers to draw: everything (default), the flame without its sparks, or the sparks
     * alone. FireCount splits them because its fill window clips (see SPARKS OVERFLOW above).
     * "keyline" draws only the KEYLINE ring (see KEYLINE above), whether or not `keyline` is set.
     * "aura" draws only gold's aura, for a caller that stacks the layers itself (FireCount).
     */
    layers?: "all" | "flame" | "sparks" | "keyline" | "aura";
    /** Ring the silhouette in white, for a flame on a coloured scene ground (see KEYLINE above). */
    keyline?: boolean;
    /** Placement only (position, opacity). */
    sx?: React.ComponentProps<typeof Box>["sx"];
}

const BracketFlame: React.FC<BracketFlameProps> = ({
    minutes,
    size,
    color,
    still = false,
    phaseOffsetMs = 0,
    layers = "all",
    keyline = false,
    className,
    sx,
}) => {
    const paint = bracketPaintFor(minutes);
    // Read once per mount: the clock-derived phase is what keeps separate instances in
    // step (see MOTION above); re-reading it each render would make the flame jump.
    const [clockPhaseMs] = useState(() => Date.now() % PHASE_WRAP_MS);
    // Per-instance ids for the glint's clip and the halo's gradient (see THE GLINT'S CLIP).
    // useId's output is not a plain CSS identifier, so keep only safe characters for url(#…).
    const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
    const glintClipId = `bracket-flame-glint-${instanceId}`;
    const haloGradientId = `bracket-flame-halo-${instanceId}`;

    const isOneTone = color !== undefined || paint.flameCore === null;
    // Body motion: gold roars, purple burns, blue simmers (the same motion, lighter); see FLAME_SX.
    const motion = isOneTone || still ? null : paint.flameMotion;
    const keylineOnly = layers === "keyline";
    const drawsFlame = layers === "all" || layers === "flame";
    const drawsKeyline = keylineOnly || (drawsFlame && keyline);
    const drawsSparks = (layers === "all" || layers === "sparks") && !isOneTone && paint.flameSpark !== null;
    // Weld arcs are a flash, so a still flame has none (see MOTION above).
    const drawsWeld = (layers === "all" || layers === "sparks") && !isOneTone && !still && paint.flameWeld !== null;
    // Gold's aura: behind everything, and a tone, so a still flame keeps it.
    const drawsAura = (layers === "all" || layers === "aura") && !isOneTone && paint.flameAura !== null;
    // The glint is a flash, like the weld arcs: none on a still flame.
    const drawsGlint = drawsFlame && !isOneTone && !still && paint.flameGlint !== null;
    const sparks = paint.flameMotion === "roaring" ? ROARING_SPARKS : SPARKS;
    // Gold's sparks are the two-tone star (needs the rim and the core tone to draw it).
    const isGoldSpark = paint.flameMotion === "roaring" && paint.flameRim !== null && paint.flameCore !== null;
    // A sparks-only layer of a flame that has no sparks draws nothing at all.
    if (!drawsFlame && !drawsKeyline && !drawsSparks && !drawsWeld && !drawsAura) return null;
    // The ring: behind everything in the flame, inside the moving groups (see KEYLINE above).
    const keylinePath = drawsKeyline ? (
        <path
            className="bracket-flame__keyline"
            d={SILHOUETTE}
            fill="none"
            stroke={COLORS.white}
            strokeWidth={KEYLINE_STROKE}
            strokeLinejoin="round"
        />
    ) : null;
    const classes = [
        "bracket-flame",
        isOneTone
            ? "bracket-flame--one-tone"
            : paint.flameRim ? "bracket-flame--four-tone" : paint.flameSpark ? "bracket-flame--three-tone" : "bracket-flame--two-tone",
        // Roaring IS burning plus more, so it carries both classes and FLAME_SX layers on top.
        motion === "roaring" ? "bracket-flame--burning bracket-flame--roaring" : motion ? `bracket-flame--${motion}` : "",
        drawsWeld ? "bracket-flame--welding" : "",
        className ?? "",
    ].filter(Boolean).join(" ");

    return (
        <Box
            component="svg"
            className={classes}
            viewBox="0 -960 960 960"
            width={size}
            height={size}
            aria-hidden
            sx={[FLAME_SX, ...(Array.isArray(sx) ? sx : [sx])]}
            style={{ "--bracket-flame-phase": `${-(clockPhaseMs + phaseOffsetMs)}ms` } as React.CSSProperties}
        >
            {(drawsGlint || drawsAura) && (
                <defs>
                    {drawsGlint && (
                        <clipPath id={glintClipId}>
                            <path d={SILHOUETTE} />
                        </clipPath>
                    )}
                    {drawsAura && (
                        // The halo is emitted light, so it fades out to nothing at its rim
                        // rather than ending in a hard-edged disc (user, 2026-12-12: "too
                        // opaque … more faded").
                        <radialGradient id={haloGradientId}>
                            {HALO_STOPS.map(([offset, opacity]) => (
                                <stop key={offset} offset={offset} stopColor={paint.flameAura ?? undefined} stopOpacity={opacity} />
                            ))}
                        </radialGradient>
                    )}
                </defs>
            )}
            {drawsAura && (
                // Behind the flame and not inside its sway: the sun does not lean with the fire.
                <g className="bracket-flame__aura" transform={`translate(${AURA_CX} ${AURA_CY})`}>
                    <circle className="bracket-flame__aura-halo" r={AURA_HALO_R} fill={`url(#${haloGradientId})`} />
                </g>
            )}
            {(drawsFlame || keylineOnly) && (isOneTone ? (
                <>
                    {keylinePath}
                    {drawsFlame && <path className="bracket-flame__glyph" d={FILLED_GLYPH} fill={color ?? paint.flame} />}
                </>
            ) : keylineOnly ? (
                // The ring alone, in the same moving groups, so it sways in step with the
                // separately drawn flame (both key their phase off the wall clock).
                <g className="bracket-flame__body">
                    <g className="bracket-flame__swell">{keylinePath}</g>
                </g>
            ) : (
                <g className="bracket-flame__body">
                    <g className="bracket-flame__swell">
                        {keylinePath}
                        <path
                            className="bracket-flame__silhouette"
                            d={SILHOUETTE}
                            fill={paint.flame}
                            stroke={paint.flameRim ?? undefined}
                            strokeWidth={paint.flameRim ? RIM_STROKE : undefined}
                            strokeLinejoin="round"
                        />
                        {/* The core group flickers as one, so the heart stays nested in it. */}
                        <g className="bracket-flame__core">
                            <path
                                className="bracket-flame__core-fill"
                                d={CORE}
                                transform={paint.flameHeart ? CORE_THREE_TONE_TRANSFORM : undefined}
                                fill={paint.flameCore ?? undefined}
                            />
                            {paint.flameHeart && (
                                <path className="bracket-flame__heart" d={CORE} transform={HEART_TRANSFORM} fill={paint.flameHeart} />
                            )}
                        </g>
                        {drawsGlint && (
                            // Inside the swell group, so the clip and the band move with the body.
                            <g className="bracket-flame__glint" clipPath={`url(#${glintClipId})`}>
                                <path className="bracket-flame__glint-band" d={GLINT_BAND} fill={paint.flameGlint ?? undefined} />
                            </g>
                        )}
                    </g>
                </g>
            ))}
            {drawsSparks && (
                // Not inside the body: sparks have left the flame, so they do not sway with it.
                <g className="bracket-flame__sparks">
                    {sparks.map((spark, i) => (
                        <g key={i} transform={`translate(${spark.x} ${spark.y})`}>
                            <g
                                className="bracket-flame__spark-drift"
                                style={{
                                    "--spark-dx": `${spark.dx}px`,
                                    "--spark-peak": `${-spark.rise}px`,
                                    "--spark-end": `${spark.fall - spark.rise}px`,
                                    "--spark-period": `${spark.periodS}s`,
                                    "--spark-delay": `calc(var(--bracket-flame-phase) - ${spark.delayS}s)`,
                                } as React.CSSProperties}
                            >
                                <g className="bracket-flame__spark-arc">
                                    <g transform={`scale(${spark.scale})`}>
                                        {isGoldSpark ? (
                                            // Two tones in one group, so the life's pop, spin and
                                            // fade carry both layers together.
                                            <g className="bracket-flame__spark bracket-flame__spark--star">
                                                <path
                                                    className="bracket-flame__spark-outer"
                                                    d={GOLD_SPARK_OUTER}
                                                    fill={paint.flameSpark ?? undefined}
                                                    stroke={paint.flameRim ?? undefined}
                                                    strokeWidth={SPARK_RIM_STROKE}
                                                    strokeLinejoin="round"
                                                />
                                                <path
                                                    className="bracket-flame__spark-inner"
                                                    d={GOLD_SPARK_INNER}
                                                    transform={GOLD_SPARK_INNER_TRANSFORM}
                                                    fill={paint.flameCore ?? undefined}
                                                />
                                            </g>
                                        ) : (
                                            <path
                                                className="bracket-flame__spark"
                                                d={SPARK}
                                                fill={paint.flameSpark ?? undefined}
                                                stroke={paint.flameRim ?? undefined}
                                                strokeWidth={paint.flameRim ? SPARK_RIM_STROKE : undefined}
                                                strokeLinejoin="round"
                                            />
                                        )}
                                    </g>
                                </g>
                            </g>
                        </g>
                    ))}
                </g>
            )}
            {drawsWeld && (
                // Over the body: each arc starts at the core and crosses the flame on its way out.
                <g className="bracket-flame__weld">
                    {WELD_ARCS.map((arc, i) => (
                        <path
                            key={i}
                            className="bracket-flame__weld-arc"
                            d={arc.d}
                            pathLength={100}
                            fill="none"
                            stroke={paint.flameWeld ?? undefined}
                            strokeWidth={WELD_STROKE}
                            strokeLinecap="round"
                            style={{
                                animationDuration: `${arc.periodS}s`,
                                animationDelay: `calc(var(--bracket-flame-phase) - ${arc.delayS}s)`,
                            }}
                        />
                    ))}
                </g>
            )}
        </Box>
    );
};

/**
 * One static style object, so every instance shares one emotion class. The animations
 * are declared on the `--burning` modifier only; everything else is the rest pose.
 */
const FLAME_SX = {
    display: "block",
    overflow: "visible",
    flexShrink: 0,
    // The badge's idle ↔ active change fades, as the ligature's `color` did.
    "& path": { transition: "fill 0.3s ease-out" },
    "& .bracket-flame__body, & .bracket-flame__core": {
        // Sway and flicker about the base of the flame, not the box's centre.
        transformBox: "fill-box",
        transformOrigin: "50% 100%",
    },
    "& .bracket-flame__swell": { transformBox: "fill-box", transformOrigin: "50% 100%" },
    // Gold's glow breathes about its own centre; at rest it shows at 0.9 (its fade is in
    // its gradient, HALO_STOPS).
    "& .bracket-flame__aura-halo": {
        transformBox: "fill-box",
        transformOrigin: "50% 50%",
        opacity: 0.9,
    },
    // The glint parks left of the body and is invisible between sweeps.
    "& .bracket-flame__glint-band": {
        opacity: 0,
        animation: `bracketFlameGlint ${GLINT_PERIOD_S}s linear infinite`,
        animationDelay: "var(--bracket-flame-phase)",
        "@media (prefers-reduced-motion: reduce)": { display: "none" },
    },
    // Rest pose: each spark at the top of its arc, fully visible — a still purple flame keeps
    // its third tone.
    "& .bracket-flame__spark-drift": { transform: `translateX(calc(var(--spark-dx) * ${SPARK_REST_DRIFT}))` },
    "& .bracket-flame__spark-arc": { transform: "translateY(var(--spark-peak))" },
    "& .bracket-flame__spark": { opacity: 0.95 },
    // A streak WELD_STREAK long and a gap longer than the whole arc, so one streak at a time;
    // it starts parked just before the arc's start (offset = +streak), i.e. invisible.
    "& .bracket-flame__weld-arc": {
        strokeDasharray: `${WELD_STREAK} 200`,
        strokeDashoffset: WELD_STREAK,
        opacity: 0,
        animationName: "bracketFlameWeld",
        animationIterationCount: "infinite",
        animationTimingFunction: "linear",
        "@media (prefers-reduced-motion: reduce)": { display: "none" },
    },
    // Blue's lighter liveliness: purple's three body motions on the same periods (so a
    // blue and a purple flame side by side breathe together), at about half the amplitude.
    "&.bracket-flame--simmering": {
        "& .bracket-flame__body": {
            animation: `bracketFlameSwayLight ${SWAY_PERIOD_S}s ease-in-out infinite`,
            animationDelay: "var(--bracket-flame-phase)",
        },
        "& .bracket-flame__core": {
            animation: `bracketFlameFlickerLight ${CORE_PERIOD_S}s ease-in-out infinite`,
            animationDelay: "var(--bracket-flame-phase)",
        },
        "& .bracket-flame__swell": {
            animation: `bracketFlameSwellLight ${SWELL_PERIOD_S}s ease-in-out infinite`,
            animationDelay: "var(--bracket-flame-phase)",
        },
        "@media (prefers-reduced-motion: reduce)": {
            "& .bracket-flame__body, & .bracket-flame__core, & .bracket-flame__swell": { animation: "none" },
        },
    },
    "&.bracket-flame--burning": {
        "& .bracket-flame__body": {
            animation: `bracketFlameSway ${SWAY_PERIOD_S}s ease-in-out infinite`,
            animationDelay: "var(--bracket-flame-phase)",
        },
        "& .bracket-flame__core": {
            animation: `bracketFlameFlicker ${CORE_PERIOD_S}s ease-in-out infinite`,
            animationDelay: "var(--bracket-flame-phase)",
        },
        "& .bracket-flame__swell": {
            animation: `bracketFlameSwell ${SWELL_PERIOD_S}s ease-in-out infinite`,
            animationDelay: "var(--bracket-flame-phase)",
        },
        // Period and delay are per spark (custom properties on its drift group, inherited).
        "& .bracket-flame__spark-drift, & .bracket-flame__spark-arc, & .bracket-flame__spark": {
            animationDuration: "var(--spark-period)",
            animationDelay: "var(--spark-delay)",
            animationIterationCount: "infinite",
        },
        "& .bracket-flame__spark-drift": { animationName: "bracketFlameSparkDrift", animationTimingFunction: "linear" },
        "& .bracket-flame__spark-arc": { animationName: "bracketFlameSparkArc" },
        "& .bracket-flame__spark": { animationName: "bracketFlameSparkLife", animationTimingFunction: "ease-out" },
        "@media (prefers-reduced-motion: reduce)": {
            "& .bracket-flame__body, & .bracket-flame__core, & .bracket-flame__swell, & .bracket-flame__spark-drift, & .bracket-flame__spark-arc, & .bracket-flame__spark": {
                animation: "none",
            },
        },
    },
    // Gold's extras, on top of the burning rules above.
    "&.bracket-flame--roaring": {
        "& .bracket-flame__aura-halo": {
            animation: `bracketFlameAuraHalo ${SWELL_PERIOD_S * 2}s ease-in-out infinite`,
            animationDelay: "var(--bracket-flame-phase)",
        },
        "@media (prefers-reduced-motion: reduce)": {
            "& .bracket-flame__aura-halo": { animation: "none" },
        },
    },
    "@keyframes bracketFlameAuraHalo": {
        "0%, 100%": { transform: "scale(0.95)", opacity: 0.75 },
        "50%": { transform: "scale(1.06)", opacity: 1 },
    },
    // Fades in as it enters the body, sweeps across, and is gone for the rest of the period.
    "@keyframes bracketFlameGlint": {
        "0%": { transform: "translateX(0px)", opacity: 0 },
        "3%": { opacity: 0.7 },
        "20%": { opacity: 0.7 },
        "24%, 100%": { transform: `translateX(${GLINT_TRAVEL}px)`, opacity: 0 },
    },
    "@keyframes bracketFlameSway": {
        "0%, 100%": { transform: "scale(1, 1) skewX(0deg)" },
        "30%": { transform: "scale(0.96, 1.05) skewX(-3deg)" },
        "60%": { transform: "scale(1.03, 0.97) skewX(2deg)" },
        "80%": { transform: "scale(0.98, 1.03) skewX(-1deg)" },
    },
    "@keyframes bracketFlameFlicker": {
        "0%, 100%": { transform: "scale(1, 1)" },
        "40%": { transform: "scale(0.9, 1.12)" },
        "70%": { transform: "scale(1.05, 0.94)" },
    },
    "@keyframes bracketFlameSwayLight": {
        "0%, 100%": { transform: "scale(1, 1) skewX(0deg)" },
        "30%": { transform: "scale(0.98, 1.025) skewX(-1.5deg)" },
        "60%": { transform: "scale(1.015, 0.985) skewX(1deg)" },
        "80%": { transform: "scale(0.99, 1.015) skewX(-0.5deg)" },
    },
    "@keyframes bracketFlameFlickerLight": {
        "0%, 100%": { transform: "scale(1, 1)" },
        "40%": { transform: "scale(0.95, 1.06)" },
        "70%": { transform: "scale(1.025, 0.97)" },
    },
    // A gentle breath: rises to a soft peak and settles back, with no tremble and no
    // overshoot past rest — blue is lively, not about to burst.
    "@keyframes bracketFlameSwellLight": {
        "0%, 100%": { transform: "scale(1, 1)" },
        "55%": { transform: "scale(1.015, 1.02)" },
        "80%": { transform: "scale(1, 1)" },
    },
    // Pressure: the body swells (with a slight tremble) then pops back past rest — the
    // "about to explode" beat. Small, because it stacks on the sway.
    "@keyframes bracketFlameSwell": {
        "0%, 100%": { transform: "translate(0px, 0px) scale(1, 1)" },
        "48%": { transform: "translate(-10px, 0px) scale(1.02, 1.03)" },
        "54%": { transform: "translate(10px, 0px) scale(1.03, 1.04)" },
        "60%": { transform: "translate(-8px, 0px) scale(1.04, 1.055)" },
        "66%": { transform: "translate(0px, 0px) scale(0.97, 0.95)" },
        "74%": { transform: "translate(0px, 0px) scale(1.015, 1.015)" },
        "82%": { transform: "translate(0px, 0px) scale(1, 1)" },
    },
    // The spark's flight: sideways at a constant speed, while the arc decelerates up to its
    // peak and accelerates back down — together, a thrown spark's parabola. Both hold their
    // end for the last quarter, while the spark is invisible.
    "@keyframes bracketFlameSparkDrift": {
        "0%": { transform: "translateX(0px)" },
        "75%, 100%": { transform: "translateX(var(--spark-dx))" },
    },
    "@keyframes bracketFlameSparkArc": {
        "0%": { transform: "translateY(0px)", animationTimingFunction: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
        "30%": { transform: "translateY(var(--spark-peak))", animationTimingFunction: "cubic-bezier(0.6, 0, 0.8, 0.4)" },
        "75%, 100%": { transform: "translateY(var(--spark-end))" },
    },
    // A weld streak: flashes on at the core, races up its arc (fast, then slowing), and has
    // faded out by the time its head is ~85% along, its tail ~55%, so it never reaches the
    // curve's end. The flight is the first ~10% of a ~4s period (~0.4s); the rest is rest.
    "@keyframes bracketFlameWeld": {
        "0%": { strokeDashoffset: WELD_STREAK, opacity: 0, animationTimingFunction: "cubic-bezier(0.15, 0.6, 0.35, 1)" },
        "0.5%": { opacity: 1 },
        "2.5%": { opacity: 1 },
        "5%, 100%": { strokeDashoffset: -55, opacity: 0 },
    },
    // Pops in oversized, stays lit well into its fall, then shrinks and spins as it burns out.
    "@keyframes bracketFlameSparkLife": {
        "0%": { transform: "scale(0.3) rotate(0deg)", opacity: 0 },
        "6%": { transform: "scale(1.35) rotate(20deg)", opacity: 1 },
        "60%": { transform: "scale(0.85) rotate(130deg)", opacity: 1 },
        "75%, 100%": { transform: "scale(0.2) rotate(200deg)", opacity: 0 },
    },
} as const;

export default BracketFlame;
