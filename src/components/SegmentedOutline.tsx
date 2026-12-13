import { useId, useLayoutEffect, useRef, useState } from "react";
import { Box } from "@mui/material";

/**
 * SegmentedOutline — a rounded-rectangle outline drawn as back-to-back dashes that cycle
 * through `colors`, with NO gap between dashes (user, 2026-12-12: "dotted lines each line
 * being one color, except there is no space in between the dashes").
 *
 * HOW: one SVG `<rect>` stroke per colour, all on the same path. Each stroke's dash pattern
 * is "one segment on, (n − 1) segments off", offset by its index, so the n strokes tile the
 * path between them. The segment length is nudged so the perimeter holds a whole number of
 * full colour cycles: the pattern then closes on itself with no seam where the path starts.
 *
 * The perimeter is computed from the measured box (2(w + h) − (8 − 2π)r, the rounded
 * rect's exact length), not `getTotalLength()`, so it reads the same in every engine
 * (WebKit included — CLAUDE.md § Target Platforms) and needs no layout of the SVG itself.
 *
 * BLEND (`blend`, user 2026-12-12: "have the colors in the calendar border blend together"):
 * instead of flat dashes, each dash fades from its colour into the NEXT one, so the ring is
 * one continuous colour wheel with no hard edges. Drawn as one stroke PER DASH (a few dozen
 * on a calendar-sized box), each painted by its own `userSpaceOnUse` linear gradient running
 * from the dash's start point to its end point on the path (`pointOnRoundedRect`). A dash on
 * a straight edge is blended exactly; one that turns a corner follows its chord, which the
 * arc projects onto monotonically (a dash spans at most one 90° corner), so the fade stays
 * smooth. A pure colour shows only at each dash boundary.
 *
 * PLACEMENT: absolutely positioned over its `position: relative` host, OUTSIDE the host's
 * box — the stroke runs from the host's edge outwards by `strokePx`, as a box-shadow spread
 * would. Like a spread it takes no layout space, so the host must leave `strokePx` of room.
 * `pointerEvents: none`, `aria-hidden`: decoration only.
 *
 * Layer: shared presentational component (src/components). No data.
 * Used by: components/MonthlyCalendar.tsx (the board's UTCM outline).
 * Docs: docs/MINUTE_POINTS_SYSTEM.md (UI surfaces → MonthlyCalendar).
 */

interface SegmentedOutlineProps {
    /** The colours, in path order (clockwise from the top edge's start). At least one. */
    colors: readonly string[];
    /** The stroke's thickness, px; drawn entirely outside the host's edge. */
    strokePx: number;
    /** The HOST's corner radius, px; the stroke's centreline is rounded to match. */
    radiusPx: number;
    /** The wanted length of one segment, px; the drawn length is within a few % of it. */
    segmentPx: number;
    /** Fade each dash into the next colour (see BLEND) instead of hard colour changes. */
    blend?: boolean;
    className?: string;
}

/**
 * Adjacent strokes overlap by this much, px, so antialiasing at a dash's square end does
 * not leave a faint seam of the background between two colours.
 */
const SEAM_OVERLAP_PX = 0.5;

/**
 * How far the stroke reaches INWARD over the host's edge, px. The ring and the host's face
 * are two separate antialiased edges laid exactly on the same line; where both are partly
 * transparent the page behind shows through as a faint seam. Under a zoom (the sticker
 * scene scales the calendar up to ~6×) that seam is scaled too and reads as a gap between
 * the ring and the face. Reaching half a px over the face (the outline is a later sibling, so
 * it paints on top) covers the face's soft edge, which is one device pixel (≤ 0.5 CSS px on a
 * 2×+ screen); the ring still spans `strokePx` outside, so the silhouette does not move.
 */
const FACE_OVERLAP_PX = 0.5;

/**
 * The point `distance` px along a rounded rect's outline, following the path an SVG
 * `<rect rx>` draws: starting at (r, 0) on the top edge and running clockwise.
 */
function pointOnRoundedRect(width: number, height: number, r: number, distance: number): { x: number; y: number } {
    const arc = (Math.PI / 2) * r;
    const top = width - 2 * r;
    const side = height - 2 * r;
    const perimeter = 2 * (top + side) + 4 * arc;
    let d = ((distance % perimeter) + perimeter) % perimeter;
    // A point on a quarter arc round (cx, cy), `t` px into it, from `startAngle` clockwise.
    const onArc = (cx: number, cy: number, startAngle: number, t: number) => {
        const angle = startAngle + (r > 0 ? t / r : 0);
        return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
    };
    if (d <= top) return { x: r + d, y: 0 };
    d -= top;
    if (d <= arc) return onArc(width - r, r, -Math.PI / 2, d);
    d -= arc;
    if (d <= side) return { x: width, y: r + d };
    d -= side;
    if (d <= arc) return onArc(width - r, height - r, 0, d);
    d -= arc;
    if (d <= top) return { x: width - r - d, y: height };
    d -= top;
    if (d <= arc) return onArc(r, height - r, Math.PI / 2, d);
    d -= arc;
    if (d <= side) return { x: 0, y: height - r - d };
    d -= side;
    return onArc(r, r, Math.PI, Math.min(d, arc));
}

/** One stroke of the ring: a flat colour, or (BLEND) a gradient from `color` to `toColor`. */
interface OutlineStroke {
    color: string;
    toColor?: string;
    from?: { x: number; y: number };
    to?: { x: number; y: number };
    dashArray: string;
    dashOffset: number;
}

function SegmentedOutline({ colors, strokePx, radiusPx, segmentPx, blend = false, className }: SegmentedOutlineProps) {
    // Gradient ids must be unique per instance; React's ids carry characters a `url(#…)` reference can trip on.
    const gradientIdPrefix = `segmented-outline-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
    const boxRef = useRef<HTMLDivElement>(null);
    const [size, setSize] = useState<{ width: number; height: number } | null>(null);

    // Track the outline box's size (it follows the host via `inset`). Layout effect so the
    // first paint already has the ring.
    useLayoutEffect(() => {
        const box = boxRef.current;
        if (!box) return;
        // The ring needs the box's UNROUNDED layout size. `clientWidth/Height` round to whole
        // px, which drew the ring up to 1px short of a fractional-width host on the right and
        // bottom: invisible at 1×, a visible gap once the sticker scene zooms in. The
        // observer's `contentRect` is exact and untransformed (getBoundingClientRect would
        // include the zoom's scale). The rounded size only covers the first paint; the
        // observer fires on observe and replaces it.
        setSize({ width: box.clientWidth, height: box.clientHeight });
        const observer = new ResizeObserver((entries) => {
            const rect = entries[0]?.contentRect;
            if (rect) setSize({ width: rect.width, height: rect.height });
        });
        observer.observe(box);
        return () => observer.disconnect();
    }, []);

    // The stroke is centred on the rect's edge, so the rect is the host's box grown by half
    // a stroke on every side (the `inset` below) and its radius grows by the same.
    // FACE_OVERLAP_PX widens the stroke inward only: the centreline moves in by half of it.
    const drawnStroke = strokePx + FACE_OVERLAP_PX;
    const half = strokePx / 2 - FACE_OVERLAP_PX / 2;
    const centerRadius = radiusPx + half;

    let strokes: OutlineStroke[] = [];
    if (size && size.width > 0 && size.height > 0 && colors.length > 0) {
        const r = Math.min(centerRadius, size.width / 2, size.height / 2);
        const perimeter = 2 * (size.width + size.height) - (8 - 2 * Math.PI) * r;
        // A whole number of colour cycles round the path, so the pattern closes seamlessly.
        const cycles = Math.max(1, Math.round(perimeter / (segmentPx * colors.length)));
        const segment = perimeter / (cycles * colors.length);
        const on = segment + SEAM_OVERLAP_PX;
        const off = Math.max(0, segment * (colors.length - 1) - SEAM_OVERLAP_PX);
        if (blend) {
            // One stroke per dash: the dash alone on the path (its gap is longer than the
            // path), shifted to its start, fading into the colour of the dash after it.
            const dashCount = cycles * colors.length;
            strokes = Array.from({ length: dashCount }, (_, k) => {
                const start = k * segment;
                return {
                    color: colors[k % colors.length],
                    toColor: colors[(k + 1) % colors.length],
                    from: pointOnRoundedRect(size.width, size.height, r, start),
                    to: pointOnRoundedRect(size.width, size.height, r, start + segment),
                    dashArray: `${on} ${perimeter}`,
                    dashOffset: -start,
                };
            });
        } else {
            strokes = colors.map((color, i) => ({ color, dashArray: `${on} ${off}`, dashOffset: -i * segment }));
        }
    }

    return (
        <Box
            ref={boxRef}
            className={className ? `segmented-outline ${className}` : "segmented-outline"}
            aria-hidden
            sx={{ position: "absolute", inset: `${-half}px`, pointerEvents: "none" }}
        >
            {size && (
                <svg
                    className="segmented-outline__svg"
                    width={size.width}
                    height={size.height}
                    // The stroke's outer half lies outside the box.
                    style={{ position: "absolute", inset: 0, overflow: "visible" }}
                >
                    {blend && (
                        <defs>
                            {strokes.map((stroke, i) => (
                                <linearGradient
                                    key={i}
                                    id={`${gradientIdPrefix}-${i}`}
                                    gradientUnits="userSpaceOnUse"
                                    x1={stroke.from?.x}
                                    y1={stroke.from?.y}
                                    x2={stroke.to?.x}
                                    y2={stroke.to?.y}
                                >
                                    <stop offset="0" stopColor={stroke.color} />
                                    <stop offset="1" stopColor={stroke.toColor ?? stroke.color} />
                                </linearGradient>
                            ))}
                        </defs>
                    )}
                    {strokes.map((stroke, i) => (
                        <rect
                            key={i}
                            className="segmented-outline__stroke"
                            x={0}
                            y={0}
                            width={size.width}
                            height={size.height}
                            rx={centerRadius}
                            ry={centerRadius}
                            fill="none"
                            stroke={blend ? `url(#${gradientIdPrefix}-${i})` : stroke.color}
                            strokeWidth={drawnStroke}
                            strokeDasharray={stroke.dashArray}
                            strokeDashoffset={stroke.dashOffset}
                        />
                    ))}
                </svg>
            )}
        </Box>
    );
}

export default SegmentedOutline;
