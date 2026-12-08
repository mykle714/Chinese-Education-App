import React, { memo, useMemo } from "react";
import { IsoSolid, prism, useIsoPalette, type PrismGeometry, type Projector, type WorldRect } from "../iso";
import { useIsoProjector } from "../iso/sceneContext";
import { TOWER_LAYOUT } from "../towerPlatforms";

/**
 * HomeCloudBed — the bed of clouds the home platform rests in (docs/HOME_SCREEN.md § "The cloud
 * bed"; owner, 2026-12-07: "the entire bottom half of the background a bed of clouds that the
 * platform rests in").
 *
 * A field of the sky's own toy clouds (IsoCloud's look: PILL prisms in the palette's `cloud`
 * material, three-tone, washed by the hour), packed edge to edge on one level just under the
 * platform's floor, so the slab sits sunk in it. It fills the screen
 * from `topY` (the screen's middle at rest — HomeStage measures it) down to the screen's
 * bottom (`bottomY`), side to side; above it, the sky (the ring round the slab may rise past
 * that edge).
 *
 * THE NEAR EDGE ENDS NATURALLY, below the screen. Past `bottomY` the bed runs on for
 * `EDGE_ROWS` more rows with no fill under them, the outermost puffs thinned at random
 * (`EDGE_DROP`), so its end is the puffs' own lumpy walls, not a straight cut. It is off
 * screen at rest; Enter's shift slides the stage up and shows it (owner, 2026-12-07: the bed
 * was "cut off abruptly by the original screen edge"). `cloudBedSkirt` is how far below
 * `bottomY` that edge can reach, so HomeStage can extend its scroller that far down and not
 * clip it.
 *
 * THE GRID IS SCREEN-ALIGNED. Puffs are laid on a lattice in u = x − y (across the screen) and
 * v = x + y (down it), so "every puff whose centre falls in this screen rectangle" is a plain
 * rectangle in (u, v): the bed's far edge is level across the screen. Each lattice cell's
 * jitter comes from a hash of its own indices, so a resize that moves the edges keeps every
 * other puff where it was.
 *
 CARVED TIGHT ROUND THE SLAB. The bed has a hole the slab's exact footprint (plus
 * RING_GAP): no puff reaches into it, and a RING of puffs (`ringPuffs`) lines each of its four
 * edges, every puff's inner side RING_GAP off the slab's wall, so the clouds press right up
 * against it (owner, 2026-12-07: "a space carved out for the bed, it just needed to be
 * tighter"). Lattice puffs give way near the slab (a centre within RING_KEEP_OUT of the
 * footprint, or any part inside the hole), so the edge is not doubled up.
 *
 * DEPTH. The platform is one box at x, y ∈ [0, 11]; the view looks in from +x/+y. A puff is
 * IN FRONT of it once it is past the box's high-x or high-y face (`part="front"`, drawn after
 * DeckTowerPlatform — it covers the lower walls, so the slab sits sunk in the bed) and behind
 * it otherwise (`part="back"`, drawn before). Within a part, painter's order is back to front
 * (v ascending). (Drawing the whole bed under the slab was tried on 2026-12-07 and read as the
 * platform floating over the clouds.)
 *
 * OUTLINED. Every puff strokes its silhouette in `palette.cloudOutline` (IsoSolid `outline`,
 * the framework's one outline; owner, 2026-12-07: the bed "needs a stronger outline … they
 * are all blending together").
 *
 * QUIET ZONE (`bounds.quiet`). Behind the "Swipe down to enter" words the outlines fade to
 * QUIET_REMAIN of their strength, so the ink words read on a calm patch of cloud rather than a
 * web of puff edges (owner, 2026-12-07). Puff by puff: each outline's stroke opacity (IsoSolid
 * `outline.opacity`) is graded by where its puff's centre falls in an ellipse round the words
 * — QUIET_REMAIN inside its core, easing back to full at its rim (`quietOpacity`). It was an
 * svg <mask> (pixel-smooth) until the same day: the masks were the suspected cause of the landing pan lagging on desktop
 * Chrome (an off-screen pass per masked stroke per paint). The zone lives in the scene's units, so it sits under the
 * words at rest (the only time Enter is armed); climbing the tower carries it down with the bed.
 *
 * Under the puffs, a flat fill in the clouds' shaded wall tone runs from just under the far
 * edge to `bottomY`, so the gaps between puffs read as shade, never sky.
 *
 * Layer: feature page view (src/features/deckTower/home). Rendered by HomeScene, inside its
 * IsoScene (it reads the scene's projector and washed palette).
 */

/** The bed's surface, world z: a little under the floor (z 0), so the slab (z −1.5 → 0) sits sunk in it. */
const BED_Z = -0.75;
/** How far a puff's top may rise over BED_Z, world units (the bed's lumpy surface). */
const PUFF_RISE = 0.55;
/** A puff's depth below its top: deep enough that walls, not sky, show between rows. */
const PUFF_DEPTH = 1.6;
/** Lattice spacing, world units along u and v. */
const STEP_U = 4.1;
const STEP_V = 2.6;
/** A puff's footprint, world units (each side, before jitter). */
const PUFF_SIZE = 3.1;
const PUFF_SIZE_JITTER = 1.1;
/** A lattice puff whose centre comes this close to the footprint gives way to the ring, world units. */
const RING_KEEP_OUT = 2.6;
/** The ring's spacing along each edge, world units. */
const RING_STEP = 2.8;
/** The carve-out's margin round the slab: the gap between its walls and the nearest puff, world units. */
const RING_GAP = 0.05;
/** The puff outline's width, viewBox px (≈ screen px). */
const OUTLINE_PX = 1;
/** Rows of puffs past `bottomY` (no fill under them): the bed's natural near edge. */
const EDGE_ROWS = 1;
/** The chance a puff past `bottomY` is left out, so the near edge is ragged. */
const EDGE_DROP = 0.3;

/** The outline's strength left at the quiet zone's core (0 = gone, 1 = untouched). */
const QUIET_REMAIN = 0.25;
/** The quiet zone round the enter hint (HomeStage measures it), svg units: an ellipse. */
export interface CloudBedQuietZone {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    /** Where the fade starts, 0–1 along the radius (HomeStage sets it so the core covers the words). */
    core: number;
}

export interface CloudBedBounds {
    /** The bed's far edge, svg y (the screen's middle at rest). */
    topY: number;
    /** The screen's bottom at rest, svg y: the fill ends here, the near edge's puffs run on past it. */
    bottomY: number;
    /** The screen's left and right edges, svg x (td's frame — `minX`, `minX + width`). */
    minX: number;
    maxX: number;
    /** The quiet zone behind the enter hint; undefined until the hint is measured. */
    quiet?: CloudBedQuietZone;
}

interface Puff {
    geometry: PrismGeometry;
    front: boolean;
    v: number;
}

/** A stable 0–1 hash of a lattice cell (and a salt per property). */
function cellRandom(i: number, j: number, salt: number): number {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(salt, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}

/** A puff's footprint (each side), drawn from the cell hash (i, j). */
function puffSize(i: number, j: number): { w: number; d: number } {
    return {
        w: PUFF_SIZE + (cellRandom(i, j, 3) - 0.5) * PUFF_SIZE_JITTER,
        d: PUFF_SIZE + (cellRandom(i, j, 4) - 0.5) * PUFF_SIZE_JITTER,
    };
}

/** The slab's footprint grown by `by` on every side. */
function grownPlatform(by: number): { x0: number; y0: number; x1: number; y1: number } {
    const p = TOWER_LAYOUT.platform;
    return { x0: p.x - by, y0: p.y - by, x1: p.x + p.w + by, y1: p.y + p.d + by };
}

/**
 * One puff centred on world (cx, cy), its size and rise drawn from the cell hash (i, j); null
 * if any of it reaches into the carve-out. In FRONT of the slab once wholly past its high-x
 * or high-y face.
 */
function puffAt(proj: Projector, cx: number, cy: number, i: number, j: number): Puff | null {
    const { w, d } = puffSize(i, j);
    const rect: WorldRect = { x: cx - w / 2, y: cy - d / 2, w, d, r: Math.min(w, d) / 2 };
    // A hair of slack, so a ring puff placed exactly on the carve-out's line is not refused for rounding.
    const hole = grownPlatform(RING_GAP - 1e-6);
    if (rect.x < hole.x1 && rect.x + w > hole.x0 && rect.y < hole.y1 && rect.y + d > hole.y0) return null;
    const plat = grownPlatform(0);
    const top = BED_Z + cellRandom(i, j, 5) * PUFF_RISE;
    return {
        geometry: prism(proj, rect, top - PUFF_DEPTH, top),
        front: rect.x >= plat.x1 || rect.y >= plat.y1,
        v: cx + cy,
    };
}

/**
 * The ring round the slab: puffs along each of its four edges, each centred so its inner
 * side sits RING_GAP off the wall — the clouds pressed up against the slab. Hashed on
 * (side, index) with a salt clear of the lattice's cells.
 */
function ringPuffs(proj: Projector): Puff[] {
    const { x, y, w, d } = TOWER_LAYOUT.platform;
    const puffs: Puff[] = [];
    const along = (len: number) => Math.max(1, Math.round(len / RING_STEP));
    // `at(t, size)`: the centre at fraction t along the side, for a puff of this footprint.
    type Side = { n: number; at: (t: number, size: { w: number; d: number }) => [number, number] };
    const sides: Side[] = [
        { n: along(w), at: (t, s) => [x + t * w, y - RING_GAP - s.d / 2] }, // far-right edge (low y)
        { n: along(d), at: (t, s) => [x - RING_GAP - s.w / 2, y + t * d] }, // far-left edge (low x)
        { n: along(w), at: (t, s) => [x + t * w, y + d + RING_GAP + s.d / 2] }, // near-left face (high y)
        { n: along(d), at: (t, s) => [x + w + RING_GAP + s.w / 2, y + t * d] }, // near-right face (high x)
    ];
    sides.forEach((side, s) => {
        for (let k = 0; k <= side.n; k++) {
            const i = 1000 + s;
            const jitter = (cellRandom(i, k, 6) - 0.5) * 0.4;
            const [cx, cy] = side.at(Math.min(1, Math.max(0, (k + jitter) / side.n)), puffSize(i, k));
            const puff = puffAt(proj, cx, cy, i, k);
            if (puff) puffs.push(puff);
        }
    });
    return puffs;
}

/** The projector's screen steps: per unit of u across, per unit of v down, per unit of z up. */
function screenSteps(proj: Projector) {
    const o = proj.project(0, 0, 0);
    return {
        o,
        perU: proj.project(0.5, -0.5, 0).x - o.x,
        perV: proj.project(0.5, 0.5, 0).y - o.y,
        perZ: o.y - proj.project(0, 0, 1).y,
    };
}

/**
 * How far below `bottomY` the bed's near edge can reach, svg units: its EDGE_ROWS of puff
 * centres, plus the largest puff's reach down the screen (half its footprint each way along v,
 * an upper bound for a pill) and its wall hanging under the bed's level, plus the outline.
 * HomeStage extends its scroller this far below the screen, so the edge is never clipped.
 */
export function cloudBedSkirt(proj: Projector): number {
    const { perV, perZ } = screenSteps(proj);
    const reachV = PUFF_SIZE + PUFF_SIZE_JITTER / 2; // (w + d) / 2 at the largest jitter
    return (EDGE_ROWS * STEP_V + reachV) * perV + PUFF_DEPTH * perZ + OUTLINE_PX;
}

function layPuffs(proj: Projector, b: CloudBedBounds): Puff[] {
    const { o, perU, perV, perZ } = screenSteps(proj);
    if (perU <= 0 || perV <= 0) return [];
    const bedY0 = o.y - BED_Z * perZ; // screen y of (u, v) = (0, 0) on the bed's level
    // The lattice range covering the screen rectangle, a puff's width beyond each side.
    const pad = PUFF_SIZE + PUFF_SIZE_JITTER;
    const uLo = Math.floor(((b.minX - o.x) / perU - pad) / STEP_U);
    const uHi = Math.ceil(((b.maxX - o.x) / perU + pad) / STEP_U);
    const vLo = Math.ceil((b.topY - bedY0) / perV / STEP_V);
    // The near edge: no puff centre past EDGE_ROWS rows beyond the screen's bottom.
    const bottomV = (b.bottomY - bedY0) / perV;
    const edgeV = bottomV + EDGE_ROWS * STEP_V;
    const vHi = Math.floor(edgeV / STEP_V) + 1;
    const plat = TOWER_LAYOUT.platform;
    const puffs: Puff[] = [];
    for (let j = vLo; j <= vHi; j++) {
        // Alternate rows shift half a step, so the puffs interlock rather than stack in columns.
        const rowShift = (j & 1) * 0.5;
        for (let i = uLo; i <= uHi; i++) {
            const u = (i + rowShift + (cellRandom(i, j, 1) - 0.5) * 0.5) * STEP_U;
            const v = (j + (cellRandom(i, j, 2) - 0.5) * 0.4) * STEP_V;
            // The far row stays on the edge line: no puff centre above `topY`.
            if (j === vLo && v < (b.topY - bedY0) / perV) continue;
            // The near edge: none past it, and a few of its outermost puffs left out, so it ends
            // in a ragged line rather than a straight cut. (Only the outer half-row: a gap
            // nearer `bottomY` could bare the fill's straight bottom line.)
            if (v > edgeV) continue;
            if (v > bottomV + STEP_V / 2 && cellRandom(i, j, 7) < EDGE_DROP) continue;
            const cx = (v + u) / 2;
            const cy = (v - u) / 2;
            // Near the slab the ring takes over (and a puff centred on it would hide under it).
            const k = RING_KEEP_OUT;
            const nearPlatform = cx > plat.x - k && cx < plat.x + plat.w + k && cy > plat.y - k && cy < plat.y + plat.d + k;
            if (nearPlatform) continue;
            const puff = puffAt(proj, cx, cy, i, j);
            if (puff) puffs.push(puff);
        }
    }
    // The ring's far edges may sit above the bed's far edge on screen; keep them anyway —
    // they hug the slab, which stands in the bed.
    puffs.push(...ringPuffs(proj));
    puffs.sort((a, c) => a.v - c.v);
    return puffs;
}

interface HomeCloudBedProps {
    bounds: CloudBedBounds;
    /** `back`: the fill and the puffs behind the platform; `front`: the puffs in front of it. */
    part: "back" | "front";
}

/**
 * A puff's outline opacity in the quiet zone: QUIET_REMAIN when its screen centre is inside the
 * ellipse's core, 1 at or past its rim, smoothstepped between (by the ellipse's normalised radius).
 */
function quietOpacity(p: Puff, q: CloudBedQuietZone): number {
    const b = p.geometry.bounds;
    const dx = ((b.minX + b.maxX) / 2 - q.cx) / q.rx;
    const dy = ((b.minY + b.maxY) / 2 - q.cy) / q.ry;
    const r = Math.hypot(dx, dy);
    if (r >= 1) return 1;
    const t = Math.min(1, Math.max(0, (r - q.core) / (1 - q.core || 1)));
    const ease = t * t * (3 - 2 * t);
    return QUIET_REMAIN + (1 - QUIET_REMAIN) * ease;
}

const HomeCloudBed: React.FC<HomeCloudBedProps> = ({ bounds, part }) => {
    const proj = useIsoProjector();
    const palette = useIsoPalette();
    const puffs = useMemo(() => layPuffs(proj, bounds), [proj, bounds]);
    const shown = useMemo(() => puffs.filter((p) => p.front === (part === "front")), [puffs, part]);
    const outline = useMemo(() => ({ color: palette.cloudOutline, widthPx: OUTLINE_PX }), [palette.cloudOutline]);
    // Each puff's outline, faded in the quiet zone (most puffs are outside it and share `outline`).
    const quiet = bounds.quiet;
    const outlines = useMemo(
        () =>
            shown.map((p) => {
                const opacity = quiet ? quietOpacity(p, quiet) : 1;
                return opacity < 1 ? { ...outline, opacity } : outline;
            }),
        [shown, quiet, outline]
    );
    // The fill starts a little under the far edge, so the far row's puffs cover its top line.
    const fillTop = bounds.topY + screenSteps(proj).perV * STEP_V;
    return (
        <g className={`home-cloud-bed home-cloud-bed--${part}`} pointerEvents="none">
            {part === "back" && (
                <rect
                    className="home-cloud-bed__fill"
                    x={bounds.minX}
                    y={fillTop}
                    width={bounds.maxX - bounds.minX}
                    height={Math.max(0, bounds.bottomY - fillTop)}
                    fill={palette.cloud.right}
                />
            )}
            {shown.map((p, k) => (
                <IsoSolid key={k} geometry={p.geometry} material={palette.cloud} outline={outlines[k]} className="home-cloud-bed__puff" />
            ))}
        </g>
    );
};

export default memo(HomeCloudBed);
