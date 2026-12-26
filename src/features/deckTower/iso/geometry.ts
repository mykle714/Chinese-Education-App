import { cornerExponentFor, g2CornerPoints } from "../../../theme/corners";

/**
 * geometry.ts — the projection + shape math of the iso art framework
 * (docs/ISO_ART_FRAMEWORK.md § "Geometry").
 *
 * ── The projection ────────────────────────────────────────────────────────────
 * Dimetric, tilted VIEW_PITCH from straight down: world +x runs down-RIGHT on screen, world
 * +y runs down-LEFT, and +z is straight UP. Slightly more top-down than the Night Market's
 * 2:1 grid (that feature is removed 2026-11-09, archived — docs/ARCHIVED_FEATURES.md), which was this kit's view
 * until 2026-10-31 and is pitch 60°:
 *
 *     sx = (x − y) · unit
 *     sy = (x + y) · unit · FLOOR_SLOPE − z · unit · HEIGHT_FACTOR
 *
 * ── Why everything is an EXTRUDED ROUNDED RECT ────────────────────────────────
 * The art style is built from chunky, softly bevelled boxes with no outlines — edges are
 * told apart purely by the value change between the top and the two visible sides. Every
 * object in the framework (platform, card, and every shadow) is a rounded
 * rectangle in the world XY plane pushed up along z, so one primitive covers all of it.
 *
 * For a CONVEX shape extruded straight up, the screen silhouette of the solid is simply
 * the convex hull of its top outline and its bottom outline (both project to the same
 * shape, offset vertically). So a solid is drawn as two paths:
 *   1. the HULL, filled with the side shading (see IsoSolid.tsx), then
 *   2. the TOP outline on top of it.
 * The two sides are separated by a hard-ish colour step at the screen x of the shape's
 * FRONT corner (world xMax, yMax) — that is where the left-facing and right-facing walls
 * meet. Blending the step across the corner's arc width reads as the rounded bevel.
 *
 * The corners are the app's G2 corner (theme/corners.ts), not quarter circles — see
 * `roundedRectWorld`.
 *
 * Depended on by: every file in this folder, and DeckTowerPage.tsx (viewBox fitting).
 * Referenced by docs/ISO_ART_FRAMEWORK.md.
 */

export interface Pt {
    x: number;
    y: number;
}

/** A rounded rectangle lying in the world XY plane. */
export interface WorldRect {
    /** World x of the back-left edge. */
    x: number;
    /** World y of the back-right edge. */
    y: number;
    /** Extent along world x. */
    w: number;
    /** Extent along world y. */
    d: number;
    /** Corner radius in world units (clamped to half the shorter side). */
    r: number;
}

/** The fixed view's tilt from straight down (iso/camera.ts → `CameraView.pitch`). */
export const VIEW_PITCH = (55 * Math.PI) / 180;
/** The fixed view's foreshortening of z before the tilt (`CameraView.zScale`). */
export const DIMETRIC_Z_SCALE = Math.sqrt(2 / 3);
/** Screen y per screen x along a floor axis. 0.5 would be the 2:1 grid. */
const FLOOR_SLOPE = Math.cos(VIEW_PITCH);
/** Screen px of one unit of z, in `unit`s of the fixed view. */
const HEIGHT_FACTOR = Math.SQRT2 * DIMETRIC_Z_SCALE * Math.sin(VIEW_PITCH);
/**
 * The z of the fixed view's ray: every world point along (1, 1, VIEW_RAY_Z) lands on the same
 * screen point, so x + y + z · VIEW_RAY_Z orders things by depth along it.
 */
export const VIEW_RAY_Z = (2 * FLOOR_SLOPE) / HEIGHT_FACTOR;

/**
 * World → screen. Two kinds exist: the fixed dimetric one below (`makeProjector`, the
 * framework's default view) and the moving camera of camera.ts (`makeCameraProjector`,
 * the Deck Tower's dive onto its top card — docs/DECK_TOWER.md § "Studying the tower").
 * Every object draws through `project`, so it works under either; anything that sizes
 * itself in screen px should prefer `scaleAt` over `unit`, which is exact only for the
 * fixed view, and anything that moves up the screen by a world height uses `heightUnit`.
 */
export interface Projector {
    /** Screen px per world unit of FLOOR at the view's centre (the fixed view: everywhere). */
    unit: number;
    /**
     * Screen px per world unit of height, for a move drawn as a screen-y offset (a CSS
     * translate, not a re-projection). The floor's `unit` is not this: the tilt stretches the
     * floor and shortens heights. A camera reports its floor `unit` here (camera.ts →
     * `makeCameraProjector`), because looking straight down a height has no screen length
     * and those moves still have to read.
     */
    heightUnit: number;
    project: (x: number, y: number, z: number) => Pt;
    /**
     * Screen px per world unit AT a point: the square root of the floor plane's area scale
     * there. Equals `unit` everywhere under the fixed view; under a perspective camera it
     * shrinks with distance, so a pawn far below the camera draws small.
     */
    scaleAt: (x: number, y: number, z: number) => number;
    /**
     * Screen px per world unit of a length FACING the camera at a point — the projected
     * radius of a unit sphere there. Larger than `scaleAt` under the tilted views (the
     * fixed view: unit·√2, because the floor is foreshortened but a sphere is not). For
     * round things drawn in true 3D, e.g. IsoPawn's capsule body and ball head
     * (iso/pawnFigure.ts).
     */
    facingScaleAt: (x: number, y: number, z: number) => number;
    /**
     * Whether the camera sees the vertical world plane `axis = at` from its HIGH side (the
     * side where that coordinate is greater). Depth sorting reads it: something past a
     * box's high-x (or high-y) face is in front of the box exactly when that face is seen.
     * The fixed view looks in from +x/+y, so always true there; a camera that tips over to
     * look straight down (iso/camera.ts) stops seeing a face once it is over the face's
     * plane, which is when the tower starts hiding what stands in front of it
     * (usePawnMotion.ts → `depthRankAmong`, `backToFront`).
     */
    seesHighSide: (axis: "x" | "y", at: number) => boolean;
}

/** `unit` is the screen px per world unit of x − y, i.e. across the screen. */
export function makeProjector(unit: number, originX = 0, originY = 0): Projector {
    // |det| of the screen images of a world x and y step, as in camera.ts → `scaleAt`.
    const floorUnit = unit * Math.sqrt(2 * FLOOR_SLOPE);
    const heightUnit = unit * HEIGHT_FACTOR;
    return {
        unit: floorUnit,
        heightUnit,
        project: (x, y, z) => ({
            x: originX + (x - y) * unit,
            y: originY + (x + y) * unit * FLOOR_SLOPE - z * heightUnit,
        }),
        scaleAt: () => floorUnit,
        // The fixed view is camera.ts's `dimetricView`, whose `scale` is unit·√2.
        facingScaleAt: () => unit * Math.SQRT2,
        seesHighSide: () => true,
    };
}

/** A rect shrunk by `by` on every side (grown when negative), radius shrunk with it. */
export function insetRect(rect: WorldRect, by: number): WorldRect {
    return { x: rect.x + by, y: rect.y + by, w: rect.w - 2 * by, d: rect.d - 2 * by, r: Math.max(0, rect.r - by) };
}

/**
 * Whether the world point lies inside the rounded rect (its corner arcs included).
 * With `insetRect(rect, R)` it answers "does a circle of radius R centred here fit inside
 * `rect`?" — the inset keeps radius max(0, r − R), which is exactly that circle-fit region.
 *
 * Deliberately tests against CIRCULAR corners, although `roundedRectWorld` draws G2
 * (superellipse) ones: the superellipse quadrant contains the quarter circle of the same r,
 * so this region is a conservative subset of the drawn shape (it only gives up a sliver in
 * each corner), and it keeps the exact circle-fit meaning above, which an inset superellipse
 * would not have.
 */
export function insideRoundedRect(p: { x: number; y: number }, rect: WorldRect): boolean {
    if (p.x < rect.x || p.x > rect.x + rect.w || p.y < rect.y || p.y > rect.y + rect.d) return false;
    // Nearest point of the rect's core (the rect shrunk by its radius); inside when within r of it.
    const r = Math.min(rect.r, rect.w / 2, rect.d / 2);
    const cx = Math.min(rect.x + rect.w - r, Math.max(rect.x + r, p.x));
    const cy = Math.min(rect.y + rect.d - r, Math.max(rect.y + r, p.y));
    return Math.hypot(p.x - cx, p.y - cy) <= r;
}

/** A rect slid by (dx, dy) in the world plane — same size and radius. */
export function translateRect(rect: WorldRect, dx: number, dy: number): WorldRect {
    return { ...rect, x: rect.x + dx, y: rect.y + dy };
}

/**
 * Segments per corner. The corners are G2 superellipse quadrants (theme/corners.ts), which
 * bend harder in the middle than a circle does, so they take a few more points than the
 * quarter circles' old 6 to stay smooth at the sizes this page draws.
 */
const CORNER_SEGMENTS = 8;

/**
 * The rounded rect's outline as WORLD points, walked clockwise starting at the
 * back corner. Kept in world space so callers can project it at any height.
 *
 * Each corner is the app's G2 corner (theme/corners.ts → `g2CornerPoints`, a superellipse
 * quadrant meeting the straight sides with matching curvature), not a quarter circle — the
 * same curve CSS `corner-shape` draws on the app's HTML boxes. The quadrant spans the same
 * r × r box the circle did, so every footprint, hull and bound is unchanged in size.
 */
export function roundedRectWorld(rect: WorldRect): Pt[] {
    const { x, y, w, d } = rect;
    const r = Math.max(0, Math.min(rect.r, w / 2, d / 2));
    const x1 = x + w;
    const y1 = y + d;
    // No r = 0 shortcut: a sharp corner collapses its points onto the vertex, so every outline
    // keeps the same point count (4 × (CORNER_SEGMENTS + 1)) whatever its radius.
    // [start tangent point, sharp vertex, end tangent point] per corner, in walk order.
    const corners: [Pt, Pt, Pt][] = [
        [{ x, y: y + r }, { x, y }, { x: x + r, y }],              // back   (xMin, yMin)
        [{ x: x1 - r, y }, { x: x1, y }, { x: x1, y: y + r }],     // right  (xMax, yMin)
        [{ x: x1, y: y1 - r }, { x: x1, y: y1 }, { x: x1 - r, y: y1 }], // front  (xMax, yMax)
        [{ x: x + r, y: y1 }, { x, y: y1 }, { x, y: y1 - r }],     // left   (xMin, yMax)
    ];
    // A disc (a square cloud puff, r = w/2 = d/2) has no straight side and stays a circle.
    const n = cornerExponentFor(w, d, r);
    return corners.flatMap(([start, vertex, end]) => g2CornerPoints(start, vertex, end, CORNER_SEGMENTS, n));
}

/** Projects a world outline at height z. */
export function projectOutline(proj: Projector, world: Pt[], z: number): Pt[] {
    return world.map((p) => proj.project(p.x, p.y, z));
}

/** A rounded rect lying flat at height z, as a closed SVG path (decals, floors, shadows). */
export function flatPath(proj: Projector, rect: WorldRect, z: number): string {
    return toPath(projectOutline(proj, roundedRectWorld(rect), z));
}

/** Closed SVG path through screen points. */
export function toPath(pts: Pt[]): string {
    if (pts.length === 0) return "";
    return `M${pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join("L")}Z`;
}

/** Open SVG polyline path (no Z) — used for the card-edge stripes. */
export function toOpenPath(pts: Pt[]): string {
    if (pts.length === 0) return "";
    return `M${pts.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join("L")}`;
}

/** Andrew's monotone-chain convex hull. */
export function convexHull(points: Pt[]): Pt[] {
    const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
    if (pts.length < 3) return pts;
    const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lower: Pt[] = [];
    for (const p of pts) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
        lower.push(p);
    }
    const upper: Pt[] = [];
    for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
        upper.push(p);
    }
    upper.pop();
    lower.pop();
    return lower.concat(upper);
}

/** Screen geometry of one extruded rounded rect. */
export interface PrismGeometry {
    /** Path of the top face. */
    top: string;
    /** Path of the whole silhouette (sides + top) — fill with the side gradient. */
    hull: string;
    /**
     * The hull minus the part only the top face covers — what IsoSolid fills as the walls.
     * The top is painted over the walls, so if both reached the silhouette their antialiased
     * edge pixels would add up and the top would look wider than the walls below it. This
     * shape stops at a straight line between the top's two side corners, hidden under the top.
     */
    walls: string;
    /** Screen x of the front corner, where the two visible walls meet. */
    frontX: number;
    /** Half the screen width of the front corner's arc — the bevel blend width. */
    bevelHalfWidth: number;
    /** Screen-space bounding box of the silhouette. */
    bounds: { minX: number; minY: number; maxX: number; maxY: number };
    /**
     * The top face's outline split at its leftmost and rightmost screen points, as open
     * paths: FRONT is the lower chain (where the top meets the walls), BACK the upper chain
     * (where it meets the sky). IsoSolid's `roundedEdge` strokes them. Both stop
     * `EDGE_STROKE_INSET_PX` short of the silhouette (`trimChainEnds`).
     */
    topFront: string;
    topBack: string;
    /** The rounded top edge (`filletedPrism` only): IsoSolid paints it between walls and top. */
    fillet?: FilletGeometry;
}

/** How a solid's top edge is rounded over: a quarter-ellipse from the wall to the top face. */
export interface EdgeFillet {
    /** How far in from the footprint the top face starts, world units. */
    run: number;
    /** How far below the top face the wall ends, world units. */
    drop: number;
    /** Slices the curve is drawn in. */
    steps: number;
}

/** The rounded edge as flat slices, bottom to top, each covering all but the edge of the last. */
export interface FilletGeometry {
    /** Slice outline, and how far its surface has turned: 0 = facing out like the wall, 1 = up like the top. */
    slices: { d: string; turn: number }[];
    /**
     * A screen line across the solid from its lit (back) edges to its shaded (front) ones.
     * It runs square to the line joining the two side corners and blends over their arcs.
     */
    lightAxis: { x1: number; y1: number; x2: number; y2: number };
}

/**
 * A `prism` whose top edge is ROUNDED OVER by `fillet`: the walls stop `drop` below `zTop`,
 * the top face is inset by `run`, and `fillet.slices` fills the curve between. The slices are
 * flat outlines stacked bottom to top (painter's order), so the silhouette rounds too.
 */
export function filletedPrism(proj: Projector, rect: WorldRect, zBottom: number, zTop: number, fillet: EdgeFillet): PrismGeometry {
    const { run, steps } = fillet;
    // A solid thinner than the fillet rounds over its whole height.
    const drop = Math.min(fillet.drop, zTop - zBottom);
    const body = prism(proj, rect, zBottom, zTop - drop);
    const topPts = projectOutline(proj, roundedRectWorld(insetRect(rect, run)), zTop);
    const edges = splitChains(topPts);
    const sliceAt = (angle: number) => projectOutline(proj, roundedRectWorld(insetRect(rect, run * (1 - Math.cos(angle)))), zTop - drop * (1 - Math.sin(angle)));
    const stepAngle = Math.PI / 2 / steps;
    const outlines = Array.from({ length: steps }, (_, k) => sliceAt(k * stepAngle));
    const hullPts = convexHull([...projectOutline(proj, roundedRectWorld(rect), zBottom), ...outlines.flat(), ...topPts]);

    const left = proj.project(rect.x, rect.y + rect.d, zTop);
    const right = proj.project(rect.x + rect.w, rect.y, zTop);
    const length = Math.hypot(right.x - left.x, right.y - left.y) || 1;
    // Left → right turned a quarter clockwise on screen (y down) points at the front.
    const toFront = { x: -(right.y - left.y) / length, y: (right.x - left.x) / length };
    const mid = { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
    const reach = Math.max(1, rect.r * proj.scaleAt(rect.x + rect.w / 2, rect.y + rect.d / 2, zTop) * 0.6);
    return {
        ...body,
        top: toPath(topPts),
        hull: toPath(hullPts),
        topFront: toOpenPath(trimChainEnds(edges.front)),
        topBack: toOpenPath(trimChainEnds(edges.back)),
        bounds: boundsOf(hullPts),
        fillet: {
            // Each slice is toned for the middle of the strip it leaves showing.
            slices: outlines.map((pts, k) => ({ d: toPath(pts), turn: Math.sin((k + 0.5) * stepAngle) })),
            lightAxis: {
                x1: mid.x - toFront.x * reach,
                y1: mid.y - toFront.y * reach,
                x2: mid.x + toFront.x * reach,
                y2: mid.y + toFront.y * reach,
            },
        },
    };
}

export function prism(proj: Projector, rect: WorldRect, zBottom: number, zTop: number): PrismGeometry {
    const world = roundedRectWorld(rect);
    const topPts = projectOutline(proj, world, zTop);
    const hullPts = convexHull(topPts.concat(projectOutline(proj, world, zBottom)));
    const r = Math.max(0, Math.min(rect.r, rect.w / 2, rect.d / 2));
    const front = proj.project(rect.x + rect.w, rect.y + rect.d, zTop);
    const edges = splitChains(topPts);
    return {
        top: toPath(topPts),
        hull: toPath(hullPts),
        walls: toPath(wallOutline(edges, hullPts)),
        topFront: toOpenPath(trimChainEnds(edges.front)),
        topBack: toOpenPath(trimChainEnds(edges.back)),
        frontX: front.x,
        bevelHalfWidth: Math.max(1, r * proj.scaleAt(rect.x + rect.w, rect.y + rect.d, zTop) * 0.9),
        bounds: boundsOf(hullPts),
    };
}

/**
 * `PrismGeometry.walls`: the hull without the points above the line joining the top's two
 * side corners. Falls back to the whole hull when the top's back edge is not the hull's own
 * upper edge (a moving camera that sees a wall past it), so a wall is never left unpainted.
 */
function wallOutline(edges: { front: Pt[]; back: Pt[] }, hullPts: Pt[]): Pt[] {
    if (edges.front.length < 2) return hullPts;
    const a = edges.front[0];
    const b = edges.front[edges.front.length - 1];
    const [left, right] = a.x <= b.x ? [a, b] : [b, a];
    const above = (p: Pt) => (right.x - left.x) * (p.y - left.y) - (right.y - left.y) * (p.x - left.x) < -1e-6;
    const back = new Set(edges.back);
    if (hullPts.some((p) => above(p) && !back.has(p))) return hullPts;
    return convexHull([left, right, ...hullPts.filter((p) => !above(p))]);
}

/** How far inside the silhouette (screen px) a stroke along an edge chain ends: one pixel. */
const EDGE_STROKE_INSET_PX = 1;

/**
 * An edge chain (`splitChains`, `frontContour`) cut back at both ends to
 * `EDGE_STROKE_INSET_PX` inside its leftmost and rightmost x. A chain ends ON the
 * silhouette, so a stroke along all of it spills past the walls and repaints their
 * antialiased edge pixels: a nub on the side of the solid. Stroke the result with butt caps.
 */
export function trimChainEnds(pts: Pt[]): Pt[] {
    const { minX, maxX } = boundsOf(pts);
    const lo = minX + EDGE_STROKE_INSET_PX;
    const hi = maxX - EDGE_STROKE_INSET_PX;
    if (!(hi > lo)) return [];
    const out: Pt[] = [];
    for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const prev = pts[i - 1];
        if (prev) {
            // Where this segment crosses either limit, in walk order.
            const crossings = [lo, hi]
                .filter((x) => (prev.x - x) * (p.x - x) < 0)
                .map((x) => ({ x, y: prev.y + ((p.y - prev.y) * (x - prev.x)) / (p.x - prev.x) }));
            if (p.x < prev.x) crossings.reverse();
            out.push(...crossings);
        }
        if (p.x >= lo && p.x <= hi) out.push(p);
    }
    return out;
}

/**
 * The FRONT half of a rounded rect's outline at height z — the part of the edge a
 * viewer sees, running from the leftmost screen point through the front corner to the
 * rightmost. Stroked at successive heights it draws the thin seams between stacked
 * cards on the tower's walls.
 */
export function frontContour(proj: Projector, rect: WorldRect, z: number): Pt[] {
    return splitChains(projectOutline(proj, roundedRectWorld(rect), z)).front;
}

/**
 * A closed screen outline split at its leftmost and rightmost points into two chains, both
 * in outline order: FRONT is the lower one on screen (for a prism's
 * top face, the edge it shares with the walls), BACK the upper one (the edge against the sky).
 */
export function splitChains(pts: Pt[]): { front: Pt[]; back: Pt[] } {
    if (pts.length === 0) return { front: [], back: [] };
    let iMin = 0;
    let iMax = 0;
    pts.forEach((p, i) => {
        if (p.x < pts[iMin].x) iMin = i;
        if (p.x > pts[iMax].x) iMax = i;
    });
    // Two chains join the extremes; the front one is the lower one on screen.
    const walk = (from: number, to: number) => {
        const chain: Pt[] = [];
        for (let i = from; ; i = (i + 1) % pts.length) {
            chain.push(pts[i]);
            if (i === to) break;
        }
        return chain;
    };
    const a = walk(iMax, iMin);
    const b = walk(iMin, iMax);
    const avgY = (c: Pt[]) => c.reduce((s, p) => s + p.y, 0) / c.length;
    return avgY(a) > avgY(b) ? { front: a, back: b } : { front: b, back: a };
}

export function boundsOf(pts: Pt[]) {
    return pts.reduce(
        (b, p) => ({
            minX: Math.min(b.minX, p.x),
            minY: Math.min(b.minY, p.y),
            maxX: Math.max(b.maxX, p.x),
            maxY: Math.max(b.maxY, p.y),
        }),
        { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
    );
}

/**
 * SVG `transform` that maps a FLAT drawing (world units, x right / y down) onto the
 * top face of a solid at height z — so text and decals on a card lie flat on it like a
 * print, instead of floating upright. Draw content in world coordinates (the same ones
 * passed to `roundedRectWorld`) inside a `<g transform={…}>`.
 *
 * `at` is the world point the map is measured around — pass the print's centre. Under
 * the fixed view the plane map is affine and `at` changes nothing; under a perspective
 * camera (camera.ts) it is only LOCALLY affine, so it is exact at `at` and drifts
 * slightly away from it — a print a few units across stays true to a fraction of a px.
 */
export function faceTransform(proj: Projector, z: number, at: Pt = { x: 0, y: 0 }): string {
    return affineToSvg(faceAffine(proj, z, at));
}

/** `faceTransform` as an `Affine`, for composing with other plane maps (e.g. a hinge). */
export function faceAffine(proj: Projector, z: number, at: Pt = { x: 0, y: 0 }): Affine {
    // The images of `at` and its two unit neighbours fix the map: world x̂ → (a, b),
    // world ŷ → (c, d), translated so `at` lands where it projects. (Under the fixed
    // view that is (u, u/2), (−u, u/2) — the matrix this used to hard-code.)
    const o = proj.project(at.x, at.y, z);
    const px = proj.project(at.x + 1, at.y, z);
    const py = proj.project(at.x, at.y + 1, z);
    const a = px.x - o.x;
    const b = px.y - o.y;
    const c = py.x - o.x;
    const d = py.y - o.y;
    return { a, b, c, d, e: o.x - a * at.x - c * at.y, f: o.y - b * at.x - d * at.y };
}

// ── Affine maps ─────────────────────────────────────────────────────────────────
// The projection of a flat plane is affine, so a print laid on one (`faceAffine`) is one
// SVG `matrix(…)` rather than a re-projection of every path in it.

/** A 2-D affine map in SVG matrix order: (x, y) → (a·x + c·y + e, b·x + d·y + f). */
export interface Affine {
    a: number;
    b: number;
    c: number;
    d: number;
    e: number;
    f: number;
}

export function affineToSvg(m: Affine): string {
    return `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map((v) => v.toFixed(4)).join(" ")})`;
}

/** A point in world space. */
export interface Pt3 {
    x: number;
    y: number;
    z: number;
}
