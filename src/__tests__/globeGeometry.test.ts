import { describe, expect, it } from "vitest";
import { geoRotation } from "d3-geo";
import { makeProjector } from "../features/deckTower/iso/geometry";
import { TOWER_LAYOUT } from "../features/deckTower/towerPlatforms";
import {
    GLOBE_FLOW_SLOPE_DEG,
    GLOBE_ORBITS,
    applyMat3,
    boundingCap,
    cross,
    d3RotateAngles,
    dot,
    geoVector,
    globeCamera,
    globeRotation,
    globeSlide,
    HOME_EARTH_Z,
    orbitFrame,
    type Mat3,
    type Vec3,
} from "../features/deckTower/home/globeGeometry";

// Docs: docs/HOME_SCREEN.md § "The globe". Code: src/features/deckTower/home/globeGeometry.ts.

const proj = makeProjector(20, 0, 0);
const cam = globeCamera(proj);
const orbit = orbitFrame(GLOBE_ORBITS[0]);

const det = (m: Mat3) => dot(m[0], cross(m[1], m[2]));
const close = (a: Vec3, b: Vec3) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 9));

describe("globeCamera", () => {
    it("reads an orthonormal basis and reproduces the projector", () => {
        expect(dot(cam.right, cam.down)).toBeCloseTo(0, 12);
        expect(dot(cam.right, cam.toward)).toBeCloseTo(0, 12);
        expect(cam.toward[2]).toBeGreaterThan(0);
        // The view ray projects to a point (iso/geometry.ts → VIEW_RAY_Z).
        const a = proj.project(cam.toward[0], cam.toward[1], cam.toward[2]);
        const o = proj.project(0, 0, 0);
        expect(a.x - o.x).toBeCloseTo(0, 9);
        expect(a.y - o.y).toBeCloseTo(0, 9);
        // Any world vector lands at (scaleX · right·w, scaleY · down·w).
        const w: Vec3 = [0.3, -1.2, 0.7];
        const p = proj.project(...w);
        expect(p.x - o.x).toBeCloseTo(cam.scaleX * dot(cam.right, w), 9);
        expect(p.y - o.y).toBeCloseTo(cam.scaleY * dot(cam.down, w), 9);
        // The foreshortening: heights shorter than widths.
        expect(cam.scaleY / cam.scaleX).toBeGreaterThan(0.8);
        expect(cam.scaleY / cam.scaleX).toBeLessThan(0.95);
    });
});

describe("globeRotation", () => {
    for (const angle of [0, 0.7, 2.5, -1.3]) {
        it(`is a proper rotation at angle ${angle}`, () => {
            const f = globeRotation(cam, orbit, angle);
            for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) expect(dot(f[i], f[j])).toBeCloseTo(i === j ? 1 : 0, 12);
            expect(det(f)).toBeCloseTo(1, 12);
        });
        it(`matches d3's own rotation through d3RotateAngles at angle ${angle}`, () => {
            const f = globeRotation(cam, orbit, angle);
            const rotate = geoRotation(d3RotateAngles(f));
            for (const [lon, lat] of [[0, 0], [116.4, 39.9], [-70, -33], [150, 60], [10, -80]]) {
                const [rl, rp] = rotate([lon, lat]);
                close(geoVector(rl, rp), applyMat3(f, geoVector(lon, lat)));
            }
        });
    }

    it("puts the orbit's start straight under the platform at angle 0, and travels along T", () => {
        const up: Vec3 = [dot(cam.toward, [0, 0, 1]), dot(cam.right, [0, 0, 1]), -dot(cam.down, [0, 0, 1])];
        close(applyMat3(globeRotation(cam, orbit, 0), orbit.B), up);
        const a = 0.4;
        const under: Vec3 = orbit.B.map((b, i) => b * Math.cos(a) + orbit.T[i] * Math.sin(a)) as Vec3;
        close(applyMat3(globeRotation(cam, orbit, a), under), up);
    });

    // A geo point's position on SCREEN relative to the platform's spot, (px right, px up), per unit radius.
    const screenOf = (f: Mat3, g: Vec3): [number, number] => {
        const v = applyMat3(f, g);
        return [v[1] * cam.scaleX, v[2] * cam.scaleY];
    };

    it("is not mirrored: heading north from Beijing, east is a quarter turn clockwise of north on screen", () => {
        const f = globeRotation(cam, orbitFrame({ start: [116.4, 39.9], headingDeg: 90 }), 0);
        const [ux, uy] = screenOf(f, geoVector(116.4, 39.9));
        const [ex, ey] = screenOf(f, geoVector(116.41, 39.9));
        const [nx, ny] = screenOf(f, geoVector(116.4, 39.91));
        // (north × east) < 0: east is clockwise of north as seen (y up), as on a map.
        expect((nx - ux) * (ey - uy) - (ny - uy) * (ex - ux)).toBeLessThan(0);
    });

    it(`moves the surface under the platform down and to the left, ${GLOBE_FLOW_SLOPE_DEG}° below horizontal on screen`, () => {
        const a = 0.3;
        const under: Vec3 = orbit.B.map((b, i) => b * Math.cos(a) + orbit.T[i] * Math.sin(a)) as Vec3;
        const [x0, y0] = screenOf(globeRotation(cam, orbit, a), under);
        const [x1, y1] = screenOf(globeRotation(cam, orbit, a + 1e-6), under);
        expect(x1 - x0).toBeLessThan(0); // left
        expect(y1 - y0).toBeLessThan(0); // down
        expect(Math.atan2(y0 - y1, x0 - x1) / (Math.PI / 180)).toBeCloseTo(GLOBE_FLOW_SLOPE_DEG, 4);
    });
});

describe("boundingCap", () => {
    it("holds every point", () => {
        const pts = [geoVector(10, 10), geoVector(20, 5), geoVector(15, 25)];
        const cap = boundingCap(pts.flat());
        for (const p of pts) expect(Math.acos(Math.min(1, dot(cap.center, p)))).toBeLessThanOrEqual(cap.angle + 1e-12);
    });
});

describe("globeSlide", () => {
    // A frame 400 svg units wide drawn 400 px wide (1 px per unit), bottom at y = 100.
    const frame = { minX: -200, width: 400, maxY: 100 };
    const slide = globeSlide(proj, frame, 400);
    // td's world → the svg's px, y measured DOWN from the svg's bottom edge.
    const px = (w: Vec3): [number, number] => {
        const p = proj.project(...w);
        return [p.x - frame.minX, p.y - frame.maxY];
    };
    // Rodrigues: v turned by `a` about the unit axis k.
    const turn = (v: Vec3, k: Vec3, a: number): Vec3 => {
        const kv = cross(k, v);
        const kd = dot(k, v) * (1 - Math.cos(a));
        return [0, 1, 2].map((i) => v[i] * Math.cos(a) + kv[i] * Math.sin(a) + k[i] * kd) as Vec3;
    };
    const pl = TOWER_LAYOUT.platform;
    const cx = pl.x + pl.w / 2;
    const cy = pl.y + pl.d / 2;
    // The pivot's world height, read off its screen place (straight under the platform's centre).
    const pivotZ = (() => {
        const top = px([cx, cy, 0]);
        const one = px([cx, cy, 1]);
        return (slide.originBelowPx - top[1]) / (one[1] - top[1]);
    })();
    const pivot: Vec3 = [cx, cy, pivotZ];
    // The turn's sign: the one that carries the point under the platform to the RIGHT for a > 0.
    const sideOf = (a: number) => px(turn([0, 0, -pivotZ], cam.toward, a).map((v, i) => v + pivot[i]) as Vec3)[0];
    const sign = sideOf(0.1) > px(pivot)[0] ? 1 : -1;

    it("draws a turn about the view ray through the globe's centre exactly, depth included", () => {
        expect(px(pivot)[0]).toBeCloseTo(slide.originXPx, 6);
        // Points on the platform's floor, off its centre in DEPTH as well as across, and high up a tower.
        const points: Vec3[] = [
            [cx, cy, 0],
            [pl.x, pl.y, 0],
            [pl.x + pl.w, pl.y, -1],
            [pl.x, pl.y + pl.d, 0],
            [cx + 1, cy - 1, 400],
        ];
        for (const angle of [0.1, -0.25, 0.4]) {
            const m = slide.matrixAt(angle);
            for (const w of points) {
                const rel: Vec3 = [w[0] - pivot[0], w[1] - pivot[1], w[2] - pivot[2]];
                const t = turn(rel, cam.toward, sign * angle);
                const want = px([t[0] + pivot[0], t[1] + pivot[1], t[2] + pivot[2]]);
                const from = px(w);
                const dx = from[0] - slide.originXPx;
                const dy = from[1] - slide.originBelowPx;
                expect(slide.originXPx + m[0] * dx + m[2] * dy).toBeCloseTo(want[0], 6);
                expect(slide.originBelowPx + m[1] * dx + m[3] * dy).toBeCloseTo(want[1], 6);
            }
        }
    });

    it("moves right for a positive angle, and keeps the point under the platform under the finger", () => {
        const m = slide.matrixAt(0.2);
        const under = px([cx, cy, HOME_EARTH_Z]);
        const dy = under[1] - slide.originBelowPx;
        expect(m[2] * dy).toBeGreaterThan(0);
        const angle = slide.angleFor(120);
        expect(slide.acrossPx * Math.sin(angle)).toBeCloseTo(120, 6);
        expect(m[2] * dy).toBeCloseTo(slide.acrossPx * Math.sin(0.2), 6);
        expect(slide.angleFor(-1e6)).toBeCloseTo(-Math.PI / 2, 9);
    });
});
