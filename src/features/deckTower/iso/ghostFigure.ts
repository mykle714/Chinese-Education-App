import type { Projector, Pt } from "./geometry";
import { bendAxis, HEAD_CENTRE, HEAD_RADIUS, type PawnFigure, type PawnPose } from "./pawnFigure";

/**
 * ghostFigure.ts — the GHOST form of the IsoPawn (IsoPawn `ghost`, the 03:00–05:00 ghost
 * hour — src/timeOfDay/ghostHour.ts; docs/ISO_ART_FRAMEWORK.md § "IsoPawn" → "Ghost").
 *
 * A sheet ghost: a round HEAD — a ball, like the pawn's — on a sheet that drapes from a
 * narrow NECK just under it, rounds out over the shoulders and flares to a wavy HEM, with no
 * face. The neck is narrower than the head, so the outline pinches in under it and the head
 * reads as its own ball (owner, 2026-12-14: "a more defined head like the pawn"); with no
 * outline, that pinch is the only thing that sets it apart. Like the pawn (pawnFigure.ts) it is a true 3D solid projected through
 * the scene's camera, so it reads from the fixed iso view and from the study camera's
 * straight-down dive alike:
 *
 *   - The head is a sphere; its outline is a circle (returned as `head`, so everything
 *     anchored to the pawn's head — the "!" bubble, idle marks, smoke, the "ouch" bubble's
 *     `headRef` — rides it unchanged).
 *   - The sheet is a SURFACE OF REVOLUTION round the (leaning) axis, from the neck (inside
 *     the head's lower half) down to the hem. It is drawn as quads between rings of the surface, every
 *     quad wound the SAME way on screen (`pushQuad` flips the ones that come out backward),
 *     so under the default nonzero fill rule their overlaps fill as their union: one
 *     seamless silhouette, front and back sheet included, under any camera.
 *   - The hem's height waves round the axis (GHOST_SCALLOPS crests), and its phase
 *     `ripple` turns, so the hem ripples as the ghost glides (usePawnMotion advances it).
 *
 * Returns the same `PawnFigure` shape as pawnFigure, so usePawnMotion draws either into the
 * same elements. The pose's `lean`, `sx`, `sy` and `bendHeading` apply as for the pawn; an
 * `arch` (the back stretch) tilts the whole sheet by half its bend — a sheet has no spine.
 *
 * Pure: no React, no DOM. Depended on by: iso/usePawnMotion.ts. Tested by
 * src/features/deckTower/__tests__/ghostFigure.test.ts.
 */

/**
 * How high a ghost hovers over its surface, world units (usePawnMotion's GHOST lifts the
 * figure's "feet", the hem's lowest points, by this plus its bob).
 */
export const GHOST_HOVER = 0.18;
/**
 * Height of the head's centre above the hem's lowest point (the "feet"), world units: set
 * so that, hovering, the ghost's head centre is exactly where the pawn's head centre is.
 * Anything aimed at the head from outside the figure (the flp's bubble tail and "ouch" tip,
 * which use HEAD_CENTRE — HintPawn.tsx) then points at it with no ghost case of its own.
 */
const GHOST_HEAD_CENTRE = HEAD_CENTRE - GHOST_HOVER;
/**
 * The neck: the sheet's top ring, this many head radii below the head's centre, and its
 * radius as a fraction of the head's. Narrower than the head, it pinches the outline in
 * under the head; low in the head's lower half, the head's ball hides the ring itself.
 */
const GHOST_NECK_DROP = 0.8;
const GHOST_NECK_RADIUS = 0.42;
/** The hem's radius: the sheet widens from the neck out to this. */
const GHOST_HEM_RADIUS = 0.35;
/**
 * How fast the sheet widens below the neck (radius = neck + (hem − neck)·(1 − (1 − v)^p),
 * v = 0 at the neck … 1 at the hem): above 1 it widens fast at first — rounded shoulders
 * under the pinch — then drapes nearly straight down to the hem.
 */
const GHOST_SHOULDER_POWER = 2.4;
/** How far the hem's crests rise above its lowest points (the scallops' depth), world units. */
const GHOST_HEM_WAVE = 0.15;
/** Crests round the hem. */
const GHOST_SCALLOPS = 5;
/** Samples round the axis (a multiple of GHOST_SCALLOPS keeps every scallop the same). */
const GHOST_RING_SAMPLES = 40;
/** Rings from the hem up to the neck (enough to round the shoulders). */
const GHOST_BANDS = 6;

/** Rounds a screen coordinate for the path string (the figure redraws every moving frame). */
const fmt = (v: number) => Math.round(v * 100) / 100;

/** Appends the quad a→b→c→d to `out`, wound clockwise on screen (see the header). */
function pushQuad(out: string[], a: Pt, b: Pt, c: Pt, d: Pt): void {
    // Round first, then judge the winding on the rounded points: rounding can flip a
    // near-edge-on sliver, and a counter-clockwise sliver would punch a hairline hole in
    // the nonzero union.
    const [ra, rb, rc, rd] = [a, b, c, d].map((p) => ({ x: fmt(p.x), y: fmt(p.y) }));
    // Shoelace: twice the signed area. Screen y points down, so > 0 is clockwise.
    const area = (ra.x * rb.y - rb.x * ra.y) + (rb.x * rc.y - rc.x * rb.y) + (rc.x * rd.y - rd.x * rc.y) + (rd.x * ra.y - ra.x * rd.y);
    if (Math.abs(area) < 1e-6) return; // edge-on: draws nothing
    const pts = area > 0 ? [ra, rb, rc, rd] : [ra, rd, rc, rb];
    out.push(`M${pts[0].x} ${pts[0].y}L${pts[1].x} ${pts[1].y}L${pts[2].x} ${pts[2].y}L${pts[3].x} ${pts[3].y}Z`);
}

/**
 * The ghost whose hem's lowest points are at world `feet` (usePawnMotion lifts `feet` by
 * its hover), in `pose`, under `proj`. `ripple` is the hem wave's phase, radians.
 */
export function ghostFigure(proj: Projector, feet: { x: number; y: number; z: number }, pose: PawnPose, ripple = 0): PawnFigure {
    const tilt = ((pose.lean + (pose.arch ?? 0) / 2) * Math.PI) / 180;
    const axis = bendAxis(pose);
    // Per unit of height up the axis: sideways along the bend direction, and up.
    const dx = Math.sin(tilt) * axis.x;
    const dy = Math.sin(tilt) * axis.y;
    const up = Math.cos(tilt);
    const headH = GHOST_HEAD_CENTRE * pose.sy;
    // The head keeps its area under squash, as the pawn's does (pawnFigure).
    // The head is the pawn's own size (HEAD_RADIUS, owner 2026-12-14).
    const headR = HEAD_RADIUS * Math.sqrt(pose.sx * pose.sy);
    const neckH = headH - GHOST_NECK_DROP * HEAD_RADIUS * pose.sy;
    const neckR = GHOST_NECK_RADIUS * HEAD_RADIUS * pose.sx;
    const hemR = GHOST_HEM_RADIUS * pose.sx;

    // The hem's height at sample i: 0 at a trough, GHOST_HEM_WAVE · sy at a crest.
    const hemH = (i: number) => {
        const a = (i / GHOST_RING_SAMPLES) * 2 * Math.PI;
        return GHOST_HEM_WAVE * pose.sy * (0.5 + 0.5 * Math.cos(GHOST_SCALLOPS * a + ripple));
    };
    // The surface point at sample i round the axis, band k up from the hem (k = GHOST_BANDS:
    // the neck). Rings are horizontal; their centres ride the leaning axis.
    const point = (i: number, k: number): Pt => {
        const u = k / GHOST_BANDS; // 0 at the hem, 1 at the neck
        const h0 = hemH(i % GHOST_RING_SAMPLES);
        const h = h0 + (neckH - h0) * u;
        const r = neckR + (hemR - neckR) * (1 - Math.pow(u, GHOST_SHOULDER_POWER));
        const a = (i / GHOST_RING_SAMPLES) * 2 * Math.PI;
        return proj.project(feet.x + h * dx + r * Math.cos(a), feet.y + h * dy + r * Math.sin(a), feet.z + h * up);
    };

    // Every ring's points once (GHOST_BANDS + 1 rings), then the quads between them.
    const rings: Pt[][] = [];
    for (let k = 0; k <= GHOST_BANDS; k++) {
        const ring: Pt[] = [];
        for (let i = 0; i < GHOST_RING_SAMPLES; i++) ring.push(point(i, k));
        rings.push(ring);
    }
    const pieces: string[] = [];
    for (let k = 0; k < GHOST_BANDS; k++) {
        for (let i = 0; i < GHOST_RING_SAMPLES; i++) {
            const j = (i + 1) % GHOST_RING_SAMPLES;
            pushQuad(pieces, rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]);
        }
    }

    const headWorld = { x: feet.x + headH * dx, y: feet.y + headH * dy, z: feet.z + headH * up };
    const headC = proj.project(headWorld.x, headWorld.y, headWorld.z);
    const k = proj.facingScaleAt(headWorld.x, headWorld.y, headWorld.z);
    return {
        bodyPath: pieces.join(""),
        head: { cx: headC.x, cy: headC.y, r: headR * k },
        headScale: k,
    };
}
