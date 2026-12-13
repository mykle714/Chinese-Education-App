import type { Projector } from "../iso";
import { GROUND_Z, TOWER_LAYOUT } from "../towerPlatforms";

/**
 * globeGeometry — the pure maths behind the home screen's globe (home/HomeGlobe.tsx,
 * docs/HOME_SCREEN.md § "The globe"). No DOM, no data: the camera basis read off td's
 * projector, the orbit's rotation, the rotation handed to d3-geo, and the layout.
 *
 * ── THE CAMERA ──
 * td's fixed view (iso/geometry.ts → `makeProjector`) is LINEAR: a world vector (x, y, z)
 * lands on screen at A · (x, y, z) for a 2 × 3 matrix A. Its two rows are orthogonal, so the
 * view is an ORTHOGRAPHIC projection along the third direction (the view ray, `toward`)
 * followed by a different scale on each screen axis: `scaleX` across, `scaleY` down (the
 * framework's foreshortened heights make `scaleY` ≈ 0.88 · `scaleX`). A sphere therefore draws
 * as d3-geo's orthographic disc squashed vertically by `scaleY / scaleX` — which is how
 * HomeGlobe draws it (d3 for the land, a canvas transform for the squash).
 *
 * ── THE FRAMES ──
 *  - GEO: d3's own: x = cos φ cos λ, y = cos φ sin λ, z = sin φ (right-handed).
 *  - VIEW: what d3's rotated orthographic reads: x toward the viewer (depth), y screen right,
 *    z screen up (right-handed, as the viewer sees it).
 *  - td's WORLD frame is NOT right-handed as seen on screen (x runs down-right, y down-left,
 *    z up: x → y turns CLOCKWISE seen from above), so the globe never passes through it as a
 *    rotation: `globeRotation` maps geo straight into the view frame, through the world only
 *    for the directions it needs (up, the travel direction, its left).
 *
 * ── THE ORBIT ──
 * The platform hangs still; the globe turns under it about the orbit's pole, so the point
 * under the platform runs along one great circle: one of `GLOBE_ORBITS`, presets picked so the
 * first 15 s of the spin pass as many labelled cities and countries as possible (owner,
 * 2026-12-13). The surface under the platform runs DOWN AND TO THE LEFT across the
 * screen, GLOBE_FLOW_SLOPE_DEG below horizontal (owner, 2026-12-08: "diagonally downwards and to
 * the left … at a 30 degree slope"), so the platform's heading points up and to the right on
 * screen at that slope (`travelBasis`).
 *
 * Layer: feature page logic (src/features/deckTower/home), pure. Used by HomeGlobe.tsx,
 * globeData.ts (`boundingCap`). Tested by src/__tests__/globeGeometry.test.ts.
 * Docs: docs/HOME_SCREEN.md § "The globe".
 */

export type Vec3 = [number, number, number];
/** A 3 × 3 matrix as its three rows. */
export type Mat3 = [Vec3, Vec3, Vec3];

const DEG = Math.PI / 180;

export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const normalize = (a: Vec3): Vec3 => {
    const l = Math.hypot(a[0], a[1], a[2]);
    return l > 0 ? scale(a, 1 / l) : [0, 0, 0];
};

/** A longitude / latitude (degrees) as a geo unit vector (d3's cartesian convention). */
export function geoVector(lon: number, lat: number): Vec3 {
    const l = lon * DEG;
    const p = lat * DEG;
    return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
}

/** The camera basis read off a linear projector (see the header). Directions in td's world frame. */
export interface GlobeCamera {
    /** World direction that runs screen-right, unit. */
    right: Vec3;
    /** World direction that runs screen-down, unit (perpendicular to `right`). */
    down: Vec3;
    /** World direction toward the viewer along the view ray, unit (its z is positive: the camera is above). */
    toward: Vec3;
    /** Screen units per world unit along `right`. */
    scaleX: number;
    /** Screen units per world unit along `down`. */
    scaleY: number;
}

/**
 * Reads the camera basis off `proj` from the screen images of the three world axes. Only the
 * fixed (linear) view qualifies: the home stage always draws in it.
 */
export function globeCamera(proj: Projector): GlobeCamera {
    const o = proj.project(0, 0, 0);
    const ex = proj.project(1, 0, 0);
    const ey = proj.project(0, 1, 0);
    const ez = proj.project(0, 0, 1);
    // The projector's 2 × 3 matrix, as its two rows.
    const rowX: Vec3 = [ex.x - o.x, ey.x - o.x, ez.x - o.x];
    const rowY: Vec3 = [ex.y - o.y, ey.y - o.y, ez.y - o.y];
    const scaleX = Math.hypot(...rowX);
    const scaleY = Math.hypot(...rowY);
    const right = scale(rowX, 1 / scaleX);
    const down = scale(rowY, 1 / scaleY);
    // The view ray is the matrix's kernel; pick its sign so it points up, toward the camera.
    let toward = normalize(cross(right, down));
    if (toward[2] < 0) toward = scale(toward, -1);
    return { right, down, toward, scaleX, scaleY };
}

/** A great circle on the globe: where it starts and which way it heads from there. */
export interface GlobeOrbit {
    /** The point under the platform at angle 0, [lon, lat] degrees. */
    start: [number, number];
    /** The heading from `start`, degrees anticlockwise from due east (90 = due north). */
    headingDeg: number;
}

/**
 * The home globe's starting orbits (owner, 2026-12-13: "make the map start in one of many preset
 * locations and trajectories. all of which should optimize to see more cities and countries
 * within the first 15 seconds of idling"). A session picks one at random (HomeGlobe →
 * `sessionOrbit`) and keeps it.
 *
 * GENERATED by scripts/score-globe-orbits.ts: every start on a 4° grid (50°S–66°N) × every
 * heading in 15° steps, scored by how many labels (globe-labels.json) are actually placed (no
 * overlap, on screen above the footer, out of the horizon fade) for at least a second of the
 * spin's first 15 s, averaged over three phone screens; then the best, starts at least 30°
 * apart, hand-thinned to one or two per region. The comment on each is its mean score and the
 * labels that show. The old single orbit (through Beijing, heading 95°, chosen for land) showed 3.
 */
export const GLOBE_ORBITS: readonly GlobeOrbit[] = [
    { start: [4, 54], headingDeg: 270 }, // 20.0 — Paris, Berlin, Stockholm, Kyiv, Vienna, Rome, Madrid, Istanbul, Athens …
    { start: [48, 34], headingDeg: 135 }, // 19.0 — Tehran, Baghdad, Riyadh, Cairo, Istanbul, Athens, Rome, Paris …
    { start: [132, 26], headingDeg: 150 }, // 16.3 — Ōsaka, Seoul, Shanghai, Taipei, Hong Kong, Manila, Beijing, Bangkok …
    { start: [88, 22], headingDeg: 15 }, // 15.0 — Kolkata, Chengdu, Ürümqi, Beijing, Shanghai, Seoul, Hong Kong …
    { start: [-100, 38], headingDeg: 300 }, // 15.7 — New York, Chicago, Miami, Houston, Santo Domingo, San Juan, Kingston, Caracas …
    { start: [-24, 30], headingDeg: 45 }, // 14.0 — Funchal, Ponta Delgada, Las Palmas, Madrid, Casablanca, Paris, Reykjavík …
    { start: [40, 2], headingDeg: 60 }, // 13.0 — Nairobi, Addis Ababa, Riyadh, Cairo, Baghdad, Tehran …
    { start: [-120, 34], headingDeg: 345 }, // 12.0 — Los Angeles, Denver, Houston, Monterrey, Chicago, Mexico City …
    { start: [112, 2], headingDeg: 60 }, // 12.0 — Singapore, Bangkok, Manila, Hong Kong, Taipei, Shanghai, Beijing …
    { start: [20, -26], headingDeg: 75 }, // 10.7 — Johannesburg, Kinshasa, São Tomé, Malabo, Lagos …
    { start: [-64, -30], headingDeg: 75 }, // 9.7 — Santiago, Lima, Bogota, Caracas, Argentina, Brazil …
];

/** The orbit's frame at `start`: B (the start point), T (the heading), P = B × T (the pole, left of travel). */
export function orbitFrame(orbit: GlobeOrbit): { B: Vec3; T: Vec3; P: Vec3 } {
    const B = geoVector(orbit.start[0], orbit.start[1]);
    // Local east and north at B (east is undefined at a pole; the orbit never starts on one).
    const east = normalize(cross([0, 0, 1], B));
    const north = cross(B, east);
    const h = orbit.headingDeg * DEG;
    const T = add(scale(east, Math.cos(h)), scale(north, Math.sin(h)));
    return { B, T, P: cross(B, T) };
}

/**
 * The slope, on screen, of the surface's motion under the platform: degrees below horizontal,
 * running right to left (owner, 2026-12-08: "one point travels diagonally downwards and to the
 * left across the screen … at a 30 degree slope from horizontal"). Measured on the screen as
 * drawn (heights foreshortened), not on the ground.
 */
export const GLOBE_FLOW_SLOPE_DEG = 30;

/**
 * The horizontal world directions the orbit is laid along: `travel`, the platform's heading,
 * which DRAWS up and to the right at GLOBE_FLOW_SLOPE_DEG (so the surface, moving the other way,
 * draws down and to the left), and `left`, the horizontal direction to its left AS SEEN.
 *
 * With `forward` (into the screen: the view ray's horizontal part, reversed) and `right`
 * (screen-right's horizontal part) — orthonormal, and right-handed as seen with up — the pair is
 * that basis turned by θ: travel = cos θ · forward + sin θ · right, left = sin θ · forward −
 * cos θ · right (θ = 0 is "straight into the screen", left = screen left). θ comes from the
 * screen images: forward draws straight up the screen (`right` ⟂ `toward`), right draws
 * straight across, so tan(slope) = (cos θ · up px of forward) / (sin θ · px of right).
 */
export function travelBasis(cam: GlobeCamera): { travel: Vec3; left: Vec3 } {
    const forward = normalize([-cam.toward[0], -cam.toward[1], 0]);
    const right = normalize([cam.right[0], cam.right[1], 0]);
    // Screen px per world unit, up the screen for `forward`, across it for `right`.
    const forwardUpPx = -cam.scaleY * dot(cam.down, forward);
    const rightAcrossPx = cam.scaleX * dot(cam.right, right);
    const theta = Math.atan2(forwardUpPx, rightAcrossPx * Math.tan(GLOBE_FLOW_SLOPE_DEG * DEG));
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    return { travel: add(scale(forward, c), scale(right, s)), left: add(scale(forward, s), scale(right, -c)) };
}

/** The view frame's image of a world direction: (depth toward the viewer, right, up). */
const toView = (cam: GlobeCamera, w: Vec3): Vec3 => [dot(cam.toward, w), dot(cam.right, w), -dot(cam.down, w)];

/**
 * The rotation F from GEO to VIEW at orbit angle `angle` (radians): F · g is where the geo
 * unit vector g points as the viewer sees it — (depth, right, up). At angle a the point under
 * the platform is B cos a + T sin a (the platform has travelled a along the orbit).
 *
 * Built from three geo→world assignments, each sent on to the view frame (`toView`):
 *   the point under the platform → world UP (0, 0, 1);
 *   the heading there           → TRAVEL: horizontal, drawing up-right at GLOBE_FLOW_SLOPE_DEG;
 *   the pole (left of travel)   → its LEFT, horizontal (`travelBasis`).
 * At angle a the point under the platform and the heading are B and T turned by a about P:
 * B cos a + T sin a, and T cos a − B sin a. So
 *   F = up_v ⊗ (B cos a + T sin a) + travel_v ⊗ (T cos a − B sin a) + left_v ⊗ P,
 * a proper rotation (det +1) because up, travel, left are right-handed AS SEEN — tested.
 */
export function globeRotation(cam: GlobeCamera, orbit: { B: Vec3; T: Vec3; P: Vec3 }, angle: number): Mat3 {
    const { B, T, P } = orbit;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const under = add(scale(B, c), scale(T, s));
    const heading = add(scale(T, c), scale(B, -s));
    const { travel, left } = travelBasis(cam);
    const upV = toView(cam, [0, 0, 1]);
    const travelV = toView(cam, travel);
    const leftV = toView(cam, left);
    const row = (i: 0 | 1 | 2): Vec3 => add(add(scale(under, upV[i]), scale(heading, travelV[i])), scale(P, leftV[i]));
    return [row(0), row(1), row(2)];
}

/** m · v. */
export function applyMat3(m: Mat3, v: Vec3): Vec3 {
    return [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
}

/**
 * The [λ, φ, γ] (degrees) for d3-geo's `projection.rotate` that applies `f`. d3 rotates by
 * Rx(γ) · Ry(φ) · Rz(λ) in its own sign conventions (d3-geo src/rotation.js), whose first row
 * is (cos φ cos λ, −cos φ sin λ, −sin φ) and whose third column is (−sin φ, −sin γ cos φ,
 * cos γ cos φ). Gimbal lock (|φ| = 90°, the geo north pole pointing at the viewer) cannot occur
 * on GLOBE_ORBIT's camera; the clamp only keeps asin in range.
 */
export function d3RotateAngles(f: Mat3): [number, number, number] {
    const phi = Math.asin(Math.max(-1, Math.min(1, -f[0][2])));
    const lambda = Math.atan2(-f[0][1], f[0][0]);
    const gamma = Math.atan2(-f[1][2], f[2][2]);
    return [lambda / DEG, phi / DEG, gamma / DEG];
}

/** A spherical cap holding a set of points: its centre (unit) and angular radius (radians). */
export interface GlobeCap {
    center: Vec3;
    angle: number;
}

/** The cap round `points` (flat xyz triples of unit vectors): centred on their mean direction. */
export function boundingCap(points: ArrayLike<number>): GlobeCap {
    let sx = 0;
    let sy = 0;
    let sz = 0;
    for (let i = 0; i < points.length; i += 3) {
        sx += points[i];
        sy += points[i + 1];
        sz += points[i + 2];
    }
    // A shape centred on the globe's centre (impossible for one polygon) falls back to the first point.
    const center = sx * sx + sy * sy + sz * sz > 1e-12 ? normalize([sx, sy, sz]) : ([points[0], points[1], points[2]] as Vec3);
    let minDot = 1;
    for (let i = 0; i < points.length; i += 3) {
        minDot = Math.min(minDot, center[0] * points[i] + center[1] * points[i + 1] + center[2] * points[i + 2]);
    }
    return { center, angle: Math.acos(Math.max(-1, Math.min(1, minDot))) };
}

// ── THE LAYOUT ──────────────────────────────────────────────────────────────────────

/**
 * How much of the globe's arc spans the screen's width, degrees (owner, 2026-12-08: "only about
 * a 15 degree arc being visible"; then "shrink it about 20%", 15 ÷ 0.8 ≈ 18; then "another
 * 30%", 18 ÷ 0.7 ≈ 26). Sets the globe's radius: the screen's width is this arc's
 * length at the point under the platform.
 */
export const GLOBE_ARC_DEG = 26;

/**
 * The sea's height in td's world: td's own ground plane (towerPlatforms.ts → `GROUND_Z`), the
 * plane the platform's shadow has always fallen on, so the shadow lands on the globe where
 * td's lands on its sky (HomeScene passes it as the platform's `ground`).
 */
export const HOME_EARTH_Z = GROUND_Z;

/** The screen the globe is drawn for, measured by HomeStage. */
export interface GlobeViewport {
    /** The stage's width and height, px (the screen). */
    widthPx: number;
    heightPx: number;
    /** The scene box's bottom margin, px: the footer slab's height plus the bottom safe area. */
    footerPx: number;
}

/** Where and how big HomeGlobe draws the globe, in the canvas's CSS px. */
export interface GlobeLayout {
    /** The globe's centre, canvas px (far below the canvas: only its top shows). */
    cx: number;
    cy: number;
    /** The sea's radius across the screen, px (d3's orthographic `scale`). */
    radiusPx: number;
    /** Vertical ÷ horizontal screen scale (globeCamera → `scaleY / scaleX`): the disc's squash. */
    squash: number;
    /** The globe's radius in world units. */
    radiusWorld: number;
}

/**
 * The globe's layout for td's frame (`frame`: the scene viewBox's left edge, width and bottom)
 * on a measured screen. The canvas's top-left is the screen's top-left at rest; its bottom
 * runs on past the screen (HomeStage's skirt), which changes nothing here.
 *
 * The point under the platform is the platform's centre dropped to the sea (HOME_EARTH_Z); the
 * globe's centre is `radiusWorld` straight below it. Both go through td's projector, then from
 * svg units to px: the svg is the screen's full width, its bottom (`frame.maxY`) `footerPx` up
 * from the screen's bottom.
 */
export function globeLayout(proj: Projector, frame: { minX: number; width: number; maxY: number }, viewport: GlobeViewport): GlobeLayout {
    const cam = globeCamera(proj);
    const k = viewport.widthPx / frame.width; // px per svg unit
    // The screen's width is GLOBE_ARC_DEG of arc: radius (svg units across) = width ÷ arc.
    const radiusWorld = frame.width / ((GLOBE_ARC_DEG * Math.PI) / 180) / cam.scaleX;
    const p = TOWER_LAYOUT.platform;
    const centre = proj.project(p.x + p.w / 2, p.y + p.d / 2, HOME_EARTH_Z - radiusWorld);
    return {
        cx: (centre.x - frame.minX) * k,
        cy: viewport.heightPx - viewport.footerPx - (frame.maxY - centre.y) * k,
        radiusPx: radiusWorld * cam.scaleX * k,
        squash: cam.scaleY / cam.scaleX,
        radiusWorld,
    };
}

// ── THE SLIDE (docs/HOME_SCREEN.md § "Swiping the platform away") ───────────────────

/**
 * A 2D linear map as CSS `matrix(a, b, c, d, 0, 0)` reads it: x' = a·x + c·y, y' = b·x + d·y
 * (screen px, y down).
 */
export type Mat2 = [number, number, number, number];

/** The platform's slide over the globe, laid out for the scene svg's measured width. */
export interface GlobeSlide {
    /** The globe's centre, the slide's pivot: px from the svg's left edge … */
    originXPx: number;
    /** … and px BELOW the svg's bottom edge (the centre is far under the screen). */
    originBelowPx: number;
    /** How far the point under the platform swings across the screen per unit of sin(angle), px. */
    acrossPx: number;
    /** The slide angle (radians, + = toward screen-right) that puts the point under the platform `dxPx` across from rest. */
    angleFor: (dxPx: number) => number;
    /** The svg's image under a slide of `angle` about the pivot (`transform-origin` at the pivot). */
    matrixAt: (angle: number) => Mat2;
}

/**
 * The platform (and its tower) SLIDING OVER THE GLOBE'S SURFACE: a rigid turn of the whole
 * scene about the axis through the globe's centre ALONG THE VIEW RAY (`toward`). The globe
 * itself stays put (owner, 2026-12-13).
 *
 * WHY THE VIEW RAY. A turn about any axis through the centre keeps the platform on the
 * sphere, but only this one draws as a 2D map that is exact for EVERY point of a flat svg:
 * split a point's offset from the centre into t · toward + v (v ⟂ toward); the turn keeps
 * t · toward, which the view flattens to nothing, and turns v rigidly in the plane the view
 * draws as (right, down) scaled by (scaleX, scaleY). So the drawing is M = S · Rot(a) · S⁻¹,
 * S = diag(scaleX, scaleY), about the centre's image — depth included, no shear. (The first
 * cut turned about a horizontal axis, whose depth a flat svg cannot follow: the slab sheared,
 * badly on a tall tower; owner, 2026-12-13.) The view direction is unchanged, so the same faces
 * stay visible.
 *
 * On screen the point under the platform runs along an ellipse concentric with the drawn globe
 * and squashed like it (scaleY / scaleX), so it follows the globe's visible curve, dipping
 * toward the horizon, and the tower leans the way it travels.
 *
 * Pure. Layer: feature page logic. Used by HomeStage.tsx (`platformSwipe`).
 * Tested by src/__tests__/globeGeometry.test.ts → `globeSlide`.
 */
export function globeSlide(proj: Projector, frame: { minX: number; width: number; maxY: number }, svgWidthPx: number): GlobeSlide {
    const cam = globeCamera(proj);
    const k = svgWidthPx / frame.width; // px per svg unit
    // The globe's radius and centre (as globeLayout lays them out), and the point under the platform.
    const radiusWorld = frame.width / ((GLOBE_ARC_DEG * Math.PI) / 180) / cam.scaleX;
    const p = TOWER_LAYOUT.platform;
    const px = p.x + p.w / 2;
    const py = p.y + p.d / 2;
    const centre = proj.project(px, py, HOME_EARTH_Z - radiusWorld);
    const under = proj.project(px, py, HOME_EARTH_Z);
    // Across ÷ down px per unit of the turned plane: the squash's inverse.
    const ratio = cam.scaleX / cam.scaleY;
    // The point under the platform stands straight above the centre on screen (up draws
    // vertically), `risePx` up; a turn of a carries it ratio · rise · sin a across.
    const risePx = (centre.y - under.y) * k;
    const acrossPx = ratio * risePx;
    return {
        originXPx: (centre.x - frame.minX) * k,
        originBelowPx: (centre.y - frame.maxY) * k,
        acrossPx,
        // asin keeps the point under the platform under the finger; past the globe's edge it stops at ±90°.
        angleFor: (dxPx) => Math.asin(Math.max(-1, Math.min(1, dxPx / acrossPx))),
        // S · Rot(a) · S⁻¹, Rot turning screen-up toward screen-right for a > 0 (y down).
        matrixAt: (angle) => {
            const c = Math.cos(angle);
            const s = Math.sin(angle);
            return [c, s / ratio, -s * ratio, c];
        },
    };
}
