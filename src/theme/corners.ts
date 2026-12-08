import type { CSSProperties } from "react";

/**
 * corners — the app's G2 (curvature-continuous) rounded corner, in one place.
 *
 * ── What a G2 corner is ──────────────────────────────────────────────────────
 * A plain rounded corner (CSS `border-radius`, SVG `rx`, an `A` arc) is a quarter CIRCLE
 * glued to a straight edge. The tangent matches at the seam (G1) but the curvature JUMPS
 * from 0 (the edge) to 1/r (the arc), which the eye reads as a faint pinch where the corner
 * starts. Every rounded corner in the app is instead a quarter SUPERELLIPSE
 *
 *     |x|ⁿ + |y|ⁿ = 1,   n = 2^CORNER_SUPERELLIPSE_K
 *
 * whose curvature falls to 0 at both ends for any n > 2, so it meets the straight edge with
 * matching curvature (G2): the corner grows out of the edge instead of being attached to it.
 * The corner still fits the same r × r box as the circular one, so no layout moves; it is
 * fuller (its 45° point sits nearer the box corner), so a corner of the same radius reads a
 * little tighter than the circle did.
 *
 * ── The one curve, three renderers ───────────────────────────────────────────
 * The exponent is CSS's own `corner-shape: superellipse(K)` parameter (round = 1,
 * squircle = 2), so all three renderers draw the SAME curve:
 *   1. HTML boxes — the global rule in src/index.css (`corner-shape: superellipse(K)` on every
 *      element, behind `@supports`). CSS mirrors CORNER_SUPERELLIPSE_K as
 *      `--corner-superellipse-k`; keep the two in lock-step. Chromium only (Android app,
 *      desktop Chrome/Edge) — WebKit (the iOS app, Safari) and Firefox draw plain round
 *      corners until they ship `corner-shape`; nothing breaks. See CLAUDE.md § Target
 *      Platforms and docs/designGuidelines.md § "G2 corners".
 *   2. SVG shapes — `g2RoundedRectPath` / `g2CornerPoints` below, drawn as paths in every
 *      engine (MiniCardSvg, the sort-bin bubble + number box, HoldProgressRing, the mastery
 *      bar outline, the key balloon).
 *   3. The iso world — features/deckTower/iso/geometry.ts → `roundedRectWorld` walks its
 *      corners with `superellipseCorner`, so every platform, card, shadow and decal is G2.
 *
 * ── True circles opt out ─────────────────────────────────────────────────────
 * A circle (or an ellipse: `border-radius: 50%`) has no straight edge, its curvature is
 * already continuous everywhere, and the superellipse would turn it into a squircle. Spread
 * `ROUND_CORNERS` into the style of any element that must stay a circle (avatars, dots,
 * round icon buttons, the orb). Pills (`999px` on a box wider than tall) are NOT circles:
 * their ends become G2 like every other corner.
 *
 * LAYER: design token (pure; no React runtime import, the CSSProperties import is type-only,
 * so the iso geometry may use it).
 * Docs: docs/designGuidelines.md § "G2 corners"; docs/ISO_ART_FRAMEWORK.md § "Geometry".
 * Tests: src/__tests__/corners.test.ts.
 */

/**
 * CSS `corner-shape: superellipse(K)` parameter for every corner in the app. 1 would be the
 * old circle (G1); anything above 1 is G2; 2 is CSS's `squircle` keyword. 1.5 (owner,
 * 2026-12-07): the squircle read too sharp — its 45° point sits 0.16r from the box corner
 * against the circle's 0.29r — so the corners were softened to 0.22r, between the two.
 * Lower K = rounder corners at the same radius, without moving any layout. Mirrored in
 * src/index.css as `--corner-superellipse-k`.
 */
export const CORNER_SUPERELLIPSE_K = 1.5;

/** The superellipse exponent n = 2^K (≈ 2.83; the squircle's would be 4). */
export const CORNER_EXPONENT = 2 ** CORNER_SUPERELLIPSE_K;

/**
 * Whether THIS engine draws HTML boxes with G2 corners (it supports CSS `corner-shape`).
 * True on Chromium (the Android app, desktop Chrome/Edge); false on WebKit (the iOS app,
 * Safari) and Firefox, which draw plain circular `border-radius` corners.
 */
export const HTML_CORNERS_ARE_G2: boolean =
    typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("corner-shape", `superellipse(${CORNER_SUPERELLIPSE_K})`);

/**
 * The exponent an SVG outline must use to LINE UP with an HTML box's corner on this engine:
 * the G2 one where `corner-shape` is drawn, the circle (2) where it is not. For SVG that
 * traces or stands in for an HTML element (HoldProgressRing round its host, the mastery
 * bar's outline round its plate, MiniCardSvg beside its HTML MiniCard twin, the key
 * balloon's foot over its key) — so an iPhone never shows a G2 outline round a round box.
 * Pure SVG art (the iso world, the sort-bin bubble) uses CORNER_EXPONENT everywhere.
 */
export const HTML_CORNER_EXPONENT = HTML_CORNERS_ARE_G2 ? CORNER_EXPONENT : 2;

/**
 * Spread into the style (`style` or MUI `sx`) of an element that must stay a true circle or
 * ellipse. `corner-shape` is not in React's CSSProperties yet, hence the cast; engines without
 * it simply ignore the property (they draw circles anyway).
 */
export const ROUND_CORNERS = { cornerShape: "round" } as CSSProperties;

export interface CornerPt {
    x: number;
    y: number;
}

/** Points per corner for the SVG renderer: well under a tenth of a px of error at r ≤ 40. */
export const SVG_CORNER_SEGMENTS = 12;

/**
 * The corner's parameter warp. A superellipse sampled at evenly spaced angles crowds its
 * points in the middle and leaves long chords at both ends (near an end, the curve moves
 * like θ^(2/n), steeply). Feeding the angle through u^a / (u^a + (1−u)^a) with a = n/2
 * makes the curve move ~linearly in u at both ends, so even steps of u give roughly even
 * chords. Symmetric, so the two halves of a corner mirror exactly.
 */
function warpedAngle(u: number, n: number): number {
    const a = n / 2;
    const ua = u ** a;
    const va = (1 - u) ** a;
    return (Math.PI / 2) * (ua / (ua + va));
}

/**
 * One G2 corner as points, from `start` to `end` (both included), bending toward `vertex`
 * (the sharp corner the round replaces). `start` and `end` are where the corner meets its
 * two straight edges, so `start − vertex` and `end − vertex` must be perpendicular; they
 * need not be the same length (an elliptical corner works).
 *
 * The quadrant is centred on c = start + end − vertex:
 *     P(θ) = c + (start − c)·cos(θ)^(2/n) + (end − c)·sin(θ)^(2/n),  θ: 0 → π/2
 * which at n = 2 is exactly the circular arc the corner used to be.
 */
export function g2CornerPoints(
    start: CornerPt,
    vertex: CornerPt,
    end: CornerPt,
    segments: number = SVG_CORNER_SEGMENTS,
    n: number = CORNER_EXPONENT,
): CornerPt[] {
    const cx = start.x + end.x - vertex.x;
    const cy = start.y + end.y - vertex.y;
    const ax = start.x - cx;
    const ay = start.y - cy;
    const bx = end.x - cx;
    const by = end.y - cy;
    const pts: CornerPt[] = [];
    for (let i = 0; i <= segments; i++) {
        const t = warpedAngle(i / segments, n);
        // Pin the ends exactly: cos(π/2) is ~6e-17, not 0, and its fractional power is ~1e-8
        // — enough to leave a hairline step where the corner meets its edge. In between,
        // clamp at 0 before the fractional power (a negative base would give NaN).
        const p = i === segments ? 0 : Math.max(0, Math.cos(t)) ** (2 / n);
        const q = i === 0 ? 0 : Math.max(0, Math.sin(t)) ** (2 / n);
        pts.push({ x: cx + ax * p + bx * q, y: cy + ay * p + by * q });
    }
    return pts;
}

/**
 * The exponent for a rounded rect's corners: the G2 one, UNLESS the radius eats both sides
 * (r ≥ w/2 and r ≥ h/2), which leaves no straight edge at all — a circle when w = h. A
 * circle is already curvature-continuous, so it keeps n = 2 (exactly round). The SVG and
 * iso renderers apply this automatically; the CSS renderer cannot see a box's size, which
 * is why HTML circles opt out by hand with `ROUND_CORNERS`.
 */
export function cornerExponentFor(w: number, h: number, r: number, n: number = CORNER_EXPONENT): number {
    return r >= w / 2 && r >= h / 2 ? 2 : n;
}

/** Number formatting for path data: 2 decimals, no "-0.00". */
function fmt(v: number): string {
    const s = v.toFixed(2);
    return s === "-0.00" ? "0.00" : s;
}

/** Path-data `L` commands through points (the caller supplies the leading M or prior point). */
export function lineTo(pts: CornerPt[]): string {
    return pts.map((p) => `L${fmt(p.x)},${fmt(p.y)}`).join("");
}

/**
 * The closed outline of a G2 rounded rect as points, clockwise from the top-left corner's
 * top tangent point. `r` is clamped to half the shorter side, so `999` makes a G2 pill.
 */
export function g2RoundedRectPoints(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    segments: number = SVG_CORNER_SEGMENTS,
    exponent: number = CORNER_EXPONENT,
): CornerPt[] {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    const x1 = x + w;
    const y1 = y + h;
    if (rr === 0) return [{ x, y }, { x: x1, y }, { x: x1, y: y1 }, { x, y: y1 }];
    const n = cornerExponentFor(w, h, rr, exponent);
    return [
        ...g2CornerPoints({ x: x1 - rr, y }, { x: x1, y }, { x: x1, y: y + rr }, segments, n), // top-right
        ...g2CornerPoints({ x: x1, y: y1 - rr }, { x: x1, y: y1 }, { x: x1 - rr, y: y1 }, segments, n), // bottom-right
        ...g2CornerPoints({ x: x + rr, y: y1 }, { x, y: y1 }, { x, y: y1 - rr }, segments, n), // bottom-left
        ...g2CornerPoints({ x, y: y + rr }, { x, y }, { x: x + rr, y }, segments, n), // top-left
    ];
}

/**
 * The perimeter of a G2 rounded rect, for fitting a dash pattern round it (a superellipse
 * corner is a little LONGER than the quarter circle's πr/2). Measured on a finely sampled
 * outline, so it agrees with the drawn path to well under a px.
 */
export function g2RoundedRectPerimeter(w: number, h: number, r: number, exponent: number = CORNER_EXPONENT): number {
    const pts = g2RoundedRectPoints(0, 0, w, h, r, 64, exponent);
    let length = 0;
    for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        length += Math.hypot(b.x - a.x, b.y - a.y);
    }
    return length;
}

/**
 * SVG path data for a G2 rounded rect — the drop-in for `<rect rx={r}>`. Starts at the top
 * edge's left tangent point and runs clockwise, like the `<rect>` it replaces, so a
 * `pathLength` + dash animation (HoldProgressRing) still starts top-left and runs clockwise.
 * Pass `HTML_CORNER_EXPONENT` when the outline must line up with an HTML box.
 */
export function g2RoundedRectPath(x: number, y: number, w: number, h: number, r: number, exponent: number = CORNER_EXPONENT): string {
    const pts = g2RoundedRectPoints(x, y, w, h, r, SVG_CORNER_SEGMENTS, exponent);
    // Rotate so the path begins at the top-left corner's END (the top edge's left tangent point).
    const first = pts[pts.length - 1];
    return `M${fmt(first.x)},${fmt(first.y)}${lineTo(pts)}Z`;
}
