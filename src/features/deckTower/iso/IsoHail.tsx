import React, { useEffect, useRef } from "react";
import type { WorldRect } from "./geometry";
import { openFloorSpot, type FloorSolid } from "./openFloor";
import { ISO } from "./palette";
import { useIsoProjector } from "./sceneContext";
import { prefersReducedMotion } from "./skyTraffic";

/**
 * IsoHail — hail pellets falling IN FRONT of what stands on a platform and bouncing once
 * off it (docs/ISO_ART_FRAMEWORK.md § "IsoHail"; the Deck Tower's hail — freezing drizzle /
 * rain and thunderstorm-with-hail, towerWeather.ts → `HAIL_CODES`, docs/DECK_TOWER.md § "Weather").
 *
 * The hail counterpart of IsoRain and IsoSnow, for the same reason: the sky's hail
 * (src/features/deckTower/WeatherLayer.tsx) is a canvas BEHIND the scene's svg, so the
 * platform and the tower hide it and no pellet ever reaches the floor. Every pellet here has
 * a LANDING POINT on open floor or on a standing solid's top (openFloor.ts → the same rule
 * as IsoRain's), falls straight down the screen onto it (hail does not lean or sway), then
 * BOUNCES ONCE — a single parabolic hop that drifts a little sideways and fades out as it
 * comes back down — and is gone. Pellets never lie on the floor (owner, 2026-11-29: one
 * bounce, then gone).
 *
 * Drawing: flat `ISO.hail` dots at the sky's pellet opacity (NOT washed, like the sky's, so
 * the two layers read as one hailfall). Four <path>s of round-capped zero-length strokes,
 * rewritten from one rAF loop by direct attribute writes (no React state per frame): small
 * and large falling pellets (a path has one stroke width, so radii are bucketed in two), and
 * bouncing pellets young and old (a path has one opacity, so the fade is bucketed, as
 * IsoRain's splashes are). Sizes and speeds are CSS px, converted to viewBox units every
 * frame from the svg's screen matrix, which carries the scroll, the bob and a pan's slide.
 *
 * Only what is on screen is simulated, and the pellet COUNT follows the visible column
 * (density × platform width × column height), as IsoRain's drops do.
 *
 * `prefers-reduced-motion`: draws nothing (as the sky's hail).
 *
 * Depends on: openFloor.ts, palette.ts (`ISO.hail`), sceneContext.ts, skyTraffic.ts.
 * Depended on by: src/features/deckTower/DeckTowerPlatform.tsx (fed by DeckTowerPage from
 * towerWeather.ts → `weatherEffect` and the shared `HAIL_*` pellet look).
 */

/** The hail's look, in CSS px (towerWeather.ts `HAIL_*`, shared with the sky's hail). */
export interface IsoHailFall {
    /** Pellets per 100,000 CSS px² of the platform's column. */
    density: number;
    alpha: number;
    /** Radius range, CSS px. */
    radius: readonly [number, number];
    /** Fall speed range, CSS px/s. */
    speed: readonly [number, number];
}

interface IsoHailProps {
    rect: WorldRect;
    floorZ: number;
    fall: IsoHailFall;
    solids?: FloorSolid[];
    /** The highest viewBox y hail starts from (IsoRain `ceilingY`). */
    ceilingY?: number;
}

/** Share of the backdrop's density used here (IsoRain's reason: the column overlaps open sky). */
const FRONT_SHARE = 0.75;
const MAX_PELLETS = 220;
/** Pellets at or over this radius (CSS px) draw in the large bucket. */
const LARGE_FROM_PX = 1.75;
/** The bounce: its life (s), hop height range (CSS px) and sideways drift range (CSS px, either way). */
const BOUNCE_S = 0.34;
const HOP_PX = [6, 11] as const;
const DRIFT_PX = [3, 9] as const;
/** Bounce buckets' opacity, relative to the pellets': young (rising) and old (falling back, fading). */
const YOUNG_ALPHA = 1;
const OLD_ALPHA = 0.45;
/** How far the floor sampling stays off the platform's edge (world units). */
const RIM_INSET = 0.25;

const between = ([lo, hi]: readonly [number, number]) => lo + Math.random() * (hi - lo);

/** One falling pellet: where it lands (viewBox), its height now, and its own speed and size bucket. */
interface Pellet {
    landX: number;
    landY: number;
    y: number;
    /** CSS px/s. */
    speed: number;
    large: boolean;
}

/** One bounce: where it started (viewBox), its age, and its hop and drift in CSS px. */
interface Bounce {
    x: number;
    y: number;
    age: number;
    hopPx: number;
    driftPx: number;
}

const IsoHail: React.FC<IsoHailProps> = ({ rect, floorZ, fall, solids = [], ceilingY }) => {
    const proj = useIsoProjector();
    const groupRef = useRef<SVGGElement>(null);
    const smallRef = useRef<SVGPathElement>(null);
    const largeRef = useRef<SVGPathElement>(null);
    const youngRef = useRef<SVGPathElement>(null);
    const oldRef = useRef<SVGPathElement>(null);
    const reducedMotion = prefersReducedMotion();

    // Read by the loop through a ref: the tower's height (`solids`) changes as it grows,
    // and restarting the loop for it would drop every pellet in the air (IsoRain's reason).
    const sceneRef = useRef({ rect, floorZ, solids, ceilingY, proj });
    sceneRef.current = { rect, floorZ, solids, ceilingY, proj };

    const { density, alpha, radius, speed } = fall;
    const [rLo, rHi] = radius;
    const [vLo, vHi] = speed;

    useEffect(() => {
        const group = groupRef.current;
        const paths = [smallRef.current, largeRef.current, youngRef.current, oldRef.current];
        if (!group || paths.some((p) => !p) || reducedMotion || density <= 0) return;
        const [smallPath, largePath, youngPath, oldPath] = paths as SVGPathElement[];

        const pellets: Pellet[] = [];
        let bounces: Bounce[] = [];
        // The two buckets' drawn radii: each bucket's midpoint.
        const split = Math.min(rHi, Math.max(rLo, LARGE_FROM_PX));
        const smallR = (rLo + split) / 2;
        const largeR = (split + rHi) / 2;

        // A fresh landing point, in viewBox coordinates, or null if none was found.
        const land = (): { x: number; y: number } | null => {
            const { rect: r, floorZ: z0, solids: ss, proj: p } = sceneRef.current;
            const spot = openFloorSpot(r, ss, { inset: RIM_INSET, onSolids: true });
            return spot ? p.project(spot.at.x, spot.at.y, spot.on ? spot.on.zTop : z0) : null;
        };
        const newPellet = (at: { x: number; y: number }, y: number): Pellet => {
            const r = between([rLo, rHi]);
            return { landX: at.x, landY: at.y, y, speed: between([vLo, vHi]), large: r >= split };
        };

        // The platform's screen width (viewBox units), for the pellet count.
        const platformWidth = () => {
            const { rect: r, floorZ: z0, proj: p } = sceneRef.current;
            const left = p.project(r.x, r.y + r.d, z0).x;
            const right = p.project(r.x + r.w, r.y, z0).x;
            return Math.abs(right - left);
        };

        let frame = 0;
        let last = performance.now();
        const tick = (now: number) => {
            frame = requestAnimationFrame(tick);
            // Clamp the step: returning to a backgrounded tab must not teleport every pellet.
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;

            // The window in this group's coordinates (read before any write, as IsoRain does).
            const ctm = group.getScreenCTM();
            if (!ctm || ctm.a <= 0 || ctm.d <= 0) return;
            const k = 1 / ctm.a; // viewBox units per CSS px
            const winTop = (0 - ctm.f) / ctm.d;
            const winBottom = (window.innerHeight - ctm.f) / ctm.d;
            const ceiling = sceneRef.current.ceilingY;
            const top = ceiling === undefined ? winTop : Math.max(winTop, ceiling);

            // Hold the count to the visible column (IsoRain's rule).
            const { rect: r, floorZ: z0, proj: p0 } = sceneRef.current;
            const floorY = p0.project(r.x + r.w, r.y + r.d, z0).y;
            const column = Math.max(0, Math.min(winBottom, floorY) - top);
            const target = Math.min(
                MAX_PELLETS,
                Math.round((density * FRONT_SHARE * (platformWidth() / k) * (column / k)) / 100_000),
            );
            while (pellets.length > target) pellets.pop();
            while (pellets.length < target) {
                const at = land();
                if (!at) break;
                // Spread new pellets down their column, so a resize doesn't arrive as one sheet.
                pellets.push(newPellet(at, top + Math.random() * Math.max(0, at.y - top)));
            }

            // ── Falling pellets ──
            let small = "";
            let large = "";
            for (const p of pellets) {
                p.y += p.speed * k * dt;
                const landed = p.y >= p.landY;
                // Off the bottom of the window above its landing: recycle without a bounce.
                const gone = !landed && p.y > winBottom;
                if (landed || gone) {
                    if (landed && p.landY >= winTop && p.landY <= winBottom) {
                        bounces.push({
                            x: p.landX,
                            y: p.landY,
                            age: 0,
                            hopPx: between(HOP_PX),
                            driftPx: between(DRIFT_PX) * (Math.random() < 0.5 ? -1 : 1),
                        });
                    }
                    const at = land();
                    if (at) Object.assign(p, newPellet(at, top - Math.random() * 40 * k));
                    else p.y = top;
                    continue;
                }
                if (p.y < winTop) continue;
                const dot = `M${p.landX.toFixed(1)} ${p.y.toFixed(1)}h0.01`;
                if (p.large) large += dot;
                else small += dot;
            }
            smallPath.setAttribute("d", small);
            largePath.setAttribute("d", large);
            smallPath.setAttribute("stroke-width", (2 * smallR * k).toFixed(2));
            largePath.setAttribute("stroke-width", (2 * largeR * k).toFixed(2));

            // ── Bounces: one hop each — up and sideways, back down to the surface, fading ──
            let young = "";
            let old = "";
            bounces = bounces.filter((b) => (b.age += dt) < BOUNCE_S);
            for (const b of bounces) {
                const u = b.age / BOUNCE_S; // 0 → 1 over the hop
                const x = b.x + b.driftPx * k * u;
                const y = b.y - b.hopPx * k * 4 * u * (1 - u); // a parabola peaking at u = 0.5
                const dot = `M${x.toFixed(1)} ${y.toFixed(1)}h0.01`;
                if (u < 0.5) young += dot;
                else old += dot;
            }
            youngPath.setAttribute("d", young);
            oldPath.setAttribute("d", old);
            // A bounced pellet keeps the average size (one stroke width per path).
            const bounceW = ((smallR + largeR) * k).toFixed(2);
            youngPath.setAttribute("stroke-width", bounceW);
            oldPath.setAttribute("stroke-width", bounceW);
        };
        frame = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(frame);
            for (const p of paths) p?.setAttribute("d", "");
        };
    }, [density, rLo, rHi, vLo, vHi, reducedMotion]);

    if (reducedMotion) return null;
    // Shared stroke look: flat white, round ends (a round-capped zero-length line is a dot).
    const dot = { fill: "none", stroke: ISO.hail, strokeLinecap: "round" as const };
    return (
        <g ref={groupRef} className="iso-hail" pointerEvents="none">
            <path ref={oldRef} className="iso-hail__bounces iso-hail__bounces--old" {...dot} opacity={alpha * OLD_ALPHA} />
            <path ref={youngRef} className="iso-hail__bounces iso-hail__bounces--young" {...dot} opacity={Math.min(1, alpha * YOUNG_ALPHA)} />
            <path ref={smallRef} className="iso-hail__pellets iso-hail__pellets--small" {...dot} opacity={alpha} />
            <path ref={largeRef} className="iso-hail__pellets iso-hail__pellets--large" {...dot} opacity={alpha} />
        </g>
    );
};

export default IsoHail;
