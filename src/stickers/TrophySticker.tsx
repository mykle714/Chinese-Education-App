import { useId, useState } from "react";
import { Box } from "@mui/material";
import { COLORS } from "../theme/colors";

/**
 * TrophySticker — the arena PROMOTION sticker (docs/CALENDAR_STICKERS.md § 2a): a sparkly
 * gold trophy cup, earned by finishing a week in the arena's promotion zone.
 *
 * EMBELLISHMENT LEVEL = THE PURPLE FLAME'S (owner, 2026-12-14: "a purple-flame-level
 * embellishment sparkly trophy"). The purple flame is three-toned, throws sparks and
 * burns; the trophy matches each of those, and stops short of the gold flame's extras (no
 * aura, no sweeping glint), so a trophy never out-shines a 60-minute day:
 *   TONES    the cup's body (`gld`, the arena's own action metal), a shaded right flank
 *            (`gldFrame`, the arena's locked-board gold) clipped to the cup, and a white
 *            highlight stripe down the left of the bowl; a star emblem (`fireSpark`) on
 *            the bowl. Every shape carries a bronze edge so the gold holds on paper.
 *   SPARKLES six four-point twinkles around the cup that pop in, spin and wink out on
 *            unequal periods, so the pattern never visibly repeats (the purple flame has six
 *            sparks too).
 *   MOTION   the cup rocks a few degrees about its foot and gives a small proud swell — a
 *            calmer beat than the flame's burn; a trophy stands, it does not flicker.
 *
 * COLOURS. `gld` / `gldFrame` are the arena's metal (src/theme/colors.ts), which is why the
 * cup is that gold and not the gold flame's. ⚠️ FRAMEWORK GAP: the arena metal has no DARK
 * edge tone, so the edge borrows the gold flame's bronze (`fireGoldRim`); if the trophy
 * keeps it, it deserves its own token (e.g. `gldRim`). Sparkles are `fireSpark`, the flames'
 * one yellow, edged the same bronze.
 *
 * MOTION RULES follow BracketFlame: every instance is phased off the wall clock (so a month
 * of trophies twinkles in step unless `phaseOffsetMs` shifts one), `still` or the OS's
 * reduced-motion setting freezes it in its rest pose (sparkles drawn lit, not removed),
 * and StickerLayer pauses it off screen. The art is drawn in a 0–100 box; the sparkles
 * reach the box's edges, so the svg is `overflow: visible` for the pop overshoot.
 *
 * LAYER: client presentational component (src/stickers). Drawn by src/stickers/StickerArt.tsx
 * for kind 'trophy'. Docs: docs/CALENDAR_STICKERS.md § 2a.
 */

/** The bronze edge round every shape, in box units (~1px at a 40px sticker). */
const EDGE = 2.2;

/** The cup: a rim across the top, a bowl curving into the stem's neck. */
const BOWL = "M24 14H76V23C76 41 66 53 55 56V60H45V56C34 53 24 41 24 23Z";
/** The handles, as centre lines (stroked twice: a bronze edge under a gold band). */
const HANDLE_LEFT = "M25 20H17C12 20 10.5 25 12 30C14 37 20 41 28 43";
const HANDLE_RIGHT = "M75 20H83C88 20 89.5 25 88 30C86 37 80 41 72 43";
const HANDLE_WIDTH = 4.2;
/** Stem, its knot, the plinth and the foot. */
const STEM = "M46 59H54V68H46Z";
const KNOT = "M41 66H59Q61 66 61 68.5Q61 71 59 71H41Q39 71 39 68.5Q39 66 41 66Z";
const PLINTH = "M35 71H65L68 82H32Z";
const FOOT = "M27 82H73Q75 82 75 84V88Q75 90 73 90H27Q25 90 25 88V84Q25 82 27 82Z";
/** The shaded flank (the second tone), clipped to the bowl. */
const SHADE = "M58 10H80V62H58Z";
/** The highlight (the third tone): a stroke down the bowl's left. */
const HIGHLIGHT = "M31 19C31 30 34 39 40 46";

/** A five-point star about the origin, tip up. */
function starPath(outer: number, inner: number): string {
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = (Math.PI / 5) * i;
        pts.push(`${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`);
    }
    return `M${pts.join("L")}Z`;
}
const EMBLEM = starPath(8, 3.6);
const EMBLEM_AT = "translate(50 31)";

/** A four-point twinkle of reach 1 about the origin (scaled per sparkle). */
const TWINKLE = "M0-1L0.24-0.24L1 0L0.24 0.24L0 1L-0.24 0.24L-1 0L-0.24-0.24Z";

/** The sparkles: centre, reach, period and stagger. Placed in the air round the cup. */
const SPARKLES = [
    { x: 12, y: 9, r: 7, periodS: 1.7, delayS: 0 },
    { x: 89, y: 7, r: 8, periodS: 2.1, delayS: 0.55 },
    { x: 94, y: 49, r: 5.5, periodS: 1.45, delayS: 1.1 },
    { x: 6, y: 51, r: 6, periodS: 1.9, delayS: 0.3 },
    { x: 84, y: 74, r: 5, periodS: 2.35, delayS: 1.4 },
    { x: 16, y: 74, r: 4.5, periodS: 1.6, delayS: 0.8 },
] as const;

const ROCK_PERIOD_S = 2.8;
const SWELL_PERIOD_S = 1.9;
/** Wraps the wall clock so the shared negative delay stays a modest number. */
const PHASE_WRAP_MS = 600_000;

export interface TrophyStickerProps {
    /** Rendered size in px (a caller may override width/height via `sx`). */
    size: number;
    /** Freeze in the rest pose (sparkles lit). */
    still?: boolean;
    /** Shift this trophy's motion out of step with the others, in ms. */
    phaseOffsetMs?: number;
    className?: string;
    /** Placement only (position, size override). */
    sx?: React.ComponentProps<typeof Box>["sx"];
}

export default function TrophySticker({ size, still = false, phaseOffsetMs = 0, className, sx }: TrophyStickerProps) {
    // Read once per mount, as BracketFlame does, so the phase never jumps on a re-render.
    const [clockPhaseMs] = useState(() => Date.now() % PHASE_WRAP_MS);
    const clipId = `trophy-sticker-bowl-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
    const phase = `${-((clockPhaseMs + phaseOffsetMs) % PHASE_WRAP_MS)}ms`;
    const edge = { stroke: COLORS.fireGoldRim, strokeWidth: EDGE, strokeLinejoin: "round" as const };

    return (
        <Box
            component="svg"
            className={`trophy-sticker${still ? "" : " trophy-sticker--live"}${className ? ` ${className}` : ""}`}
            viewBox="0 0 100 100"
            width={size}
            height={size}
            aria-hidden
            style={{ "--trophy-phase": phase } as React.CSSProperties}
            sx={[TROPHY_SX, ...(Array.isArray(sx) ? sx : [sx])]}
        >
            <defs>
                <clipPath id={clipId}>
                    <path d={BOWL} />
                </clipPath>
            </defs>

            {/* The cup, rocking about its foot; the swell nests inside so the two motions add. */}
            <g className="trophy-sticker__rock">
                <g className="trophy-sticker__swell">
                    <path className="trophy-sticker__handle-edge" d={HANDLE_LEFT} fill="none" stroke={COLORS.fireGoldRim} strokeWidth={HANDLE_WIDTH + EDGE * 2} strokeLinecap="round" />
                    <path className="trophy-sticker__handle-edge" d={HANDLE_RIGHT} fill="none" stroke={COLORS.fireGoldRim} strokeWidth={HANDLE_WIDTH + EDGE * 2} strokeLinecap="round" />
                    <path className="trophy-sticker__handle" d={HANDLE_LEFT} fill="none" stroke={COLORS.gld} strokeWidth={HANDLE_WIDTH} strokeLinecap="round" />
                    <path className="trophy-sticker__handle" d={HANDLE_RIGHT} fill="none" stroke={COLORS.gldFrame} strokeWidth={HANDLE_WIDTH} strokeLinecap="round" />
                    <path className="trophy-sticker__foot" d={FOOT} fill={COLORS.gldFrame} {...edge} />
                    <path className="trophy-sticker__plinth" d={PLINTH} fill={COLORS.gld} {...edge} />
                    <path className="trophy-sticker__stem" d={STEM} fill={COLORS.gldFrame} {...edge} />
                    <path className="trophy-sticker__knot" d={KNOT} fill={COLORS.gld} {...edge} />
                    <path className="trophy-sticker__bowl" d={BOWL} fill={COLORS.gld} />
                    <path className="trophy-sticker__shade" d={SHADE} fill={COLORS.gldFrame} clipPath={`url(#${clipId})`} />
                    <path className="trophy-sticker__highlight" d={HIGHLIGHT} fill="none" stroke={COLORS.white} strokeWidth={3.6} strokeLinecap="round" />
                    <path className="trophy-sticker__bowl-edge" d={BOWL} fill="none" {...edge} />
                    <path className="trophy-sticker__emblem" d={EMBLEM} transform={EMBLEM_AT} fill={COLORS.fireSpark} {...edge} strokeWidth={EDGE * 0.8} />
                </g>
            </g>

            {/* Sparkles in the air round the cup; they do not rock with it. */}
            <g className="trophy-sticker__sparkles">
                {SPARKLES.map((s, i) => (
                    <g key={i} transform={`translate(${s.x} ${s.y}) scale(${s.r})`}>
                        <path
                            className="trophy-sticker__sparkle"
                            d={TWINKLE}
                            fill={COLORS.fireSpark}
                            stroke={COLORS.fireGoldRim}
                            // In the twinkle's own (reach-1) units: the same ~EDGE on screen.
                            strokeWidth={EDGE / s.r / 1.4}
                            strokeLinejoin="round"
                            style={{
                                animationDuration: `${s.periodS}s`,
                                animationDelay: `calc(var(--trophy-phase) - ${s.delayS}s)`,
                            }}
                        />
                    </g>
                ))}
            </g>
        </Box>
    );
}

/** One static style object, so every instance shares one emotion class. */
const TROPHY_SX = {
    display: "block",
    overflow: "visible",
    flexShrink: 0,
    "& .trophy-sticker__rock": { transformBox: "view-box", transformOrigin: "50px 90px" },
    "& .trophy-sticker__swell": { transformBox: "view-box", transformOrigin: "50px 90px" },
    // Rest pose: each sparkle lit at a slight tilt.
    "& .trophy-sticker__sparkle": { transformBox: "fill-box", transformOrigin: "50% 50%", transform: "scale(0.85) rotate(12deg)" },
    "&.trophy-sticker--live": {
        "& .trophy-sticker__rock": {
            animation: `trophyStickerRock ${ROCK_PERIOD_S}s ease-in-out infinite`,
            animationDelay: "var(--trophy-phase)",
        },
        "& .trophy-sticker__swell": {
            animation: `trophyStickerSwell ${SWELL_PERIOD_S}s ease-in-out infinite`,
            animationDelay: "var(--trophy-phase)",
        },
        // Duration and delay are per sparkle (inline style).
        "& .trophy-sticker__sparkle": { animationName: "trophyStickerTwinkle", animationTimingFunction: "ease-out", animationIterationCount: "infinite" },
        "@media (prefers-reduced-motion: reduce)": {
            "& .trophy-sticker__rock, & .trophy-sticker__swell, & .trophy-sticker__sparkle": { animation: "none" },
        },
    },
    "@keyframes trophyStickerRock": {
        "0%, 100%": { transform: "rotate(-3deg)" },
        "50%": { transform: "rotate(3deg)" },
    },
    // A proud little lift: up and a touch bigger, a settle, then rest.
    "@keyframes trophyStickerSwell": {
        "0%, 100%": { transform: "translateY(0px) scale(1)" },
        "35%": { transform: "translateY(-2.5px) scale(1.04)" },
        "55%": { transform: "translateY(0.5px) scale(0.99)" },
        "70%": { transform: "translateY(0px) scale(1)" },
    },
    // Pops in oversized, spins as it shrinks back, then is gone for the rest of the period.
    "@keyframes trophyStickerTwinkle": {
        "0%": { transform: "scale(0) rotate(0deg)", opacity: 0 },
        "12%": { transform: "scale(1.3) rotate(35deg)", opacity: 1 },
        "45%": { transform: "scale(0.8) rotate(90deg)", opacity: 1 },
        "65%, 100%": { transform: "scale(0) rotate(140deg)", opacity: 0 },
    },
} as const;
