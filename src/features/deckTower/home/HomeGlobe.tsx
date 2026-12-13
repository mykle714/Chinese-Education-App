import React, { useEffect, useMemo, useRef, useState } from "react";
import { geoOrthographic, geoPath } from "d3-geo";
import { ISO, prefersReducedMotion, washMaterial, type IsoWash, type Projector } from "../iso";
import { GLOBE_ORBIT, d3RotateAngles, globeCamera, globeLayout, globeRotation, orbitFrame, type GlobeViewport, type Mat3 } from "./globeGeometry";
import { loadGlobeData, type GlobeData, type GlobePolygon } from "./globeData";

/**
 * HomeGlobe — the Earth the home platform floats over (docs/HOME_SCREEN.md § "The globe";
 * owner, 2026-12-08: it replaced the cloud bed).
 *
 * A very large globe, so only GLOBE_ARC_DEG (26°) of it spans the screen, its curved horizon
 * partway up the screen with space above (HomeStage's backdrop). It turns under the still
 * platform along GLOBE_ORBIT, one revolution every SPIN_PERIOD_MS (4 minutes),
 * the surface running down and to the left at GLOBE_FLOW_SLOPE_DEG (30°) below horizontal. Under reduced motion it holds still.
 *
 * THE LOOK — a FLAT map (owner, 2026-12-09: "let's do away with the entire raised countries
 * thing. let's just draw a flat map" — it replaced raised slabs at popularity tiers). One land
 * material (`ISO.land`, grnSky green) on a flat sea (`ISO.ocean`); every country is filled with
 * the land's top tone and carries a thin OUTLINE in the land's right-wall tone (owner, 2026-12-08:
 * "a small outline too to help distinguish them" — a divergence: the iso framework draws no
 * outlines). Over the horizon, a GLOW of `ISO.globeGlow` fading out into space (owner,
 * 2026-12-08: "a fading light instead of something that looks like an atmosphere" — a radial
 * gradient, a divergence from the framework's no-gradients rule). Everything is washed for the
 * hour, like the platform.
 *
 * HOW IT IS DRAWN — one <canvas>, redrawn every frame (an svg of ~900 moving polygons would
 * churn the DOM every frame; the cloud bed's svg already strained the landing pan in desktop
 * Chrome). td's fixed view is an orthographic projection squashed vertically
 * (globeGeometry § THE CAMERA), so:
 *  - the SEA and the LAND are d3-geo's orthographic projection (`geoOrthographic`, rotated by
 *    `d3RotateAngles(globeRotation(…))`), which clips at the horizon properly, drawn through a
 *    canvas transform that applies the squash;
 *  - the OUTLINES are built here from the rings (globeData → `rings`), rotated with the same
 *    matrix, in SCREEN px, and stroked without the squash, so a border keeps one width whichever
 *    way it runs. Only edges in front of the horizon are drawn (the land's clipped edge along
 *    the limb has none). A shared border is stroked by both countries, on the same pixels.
 *  - Only polygons whose cap (globeData → `cap`) can reach the canvas are drawn.
 *
 * PLACEMENT. HomeStage puts the canvas in the scene box, its top on the screen's top AT REST
 * and its bottom `skirtPx` below the screen, so it scrolls with the platform (climbing a tall
 * tower leaves the globe below). Over the skirt the globe fades out (`destination-out`), so
 * Enter's shift, sliding the stage up, shows it thin into td's sky below rather than end on a
 * hard line. The platform's ground shadow is the platform's own (HomeScene → `ground`).
 *
 * Layer: feature page view (src/features/deckTower/home). Rendered by HomeStage (lazily: this
 * module and d3-geo load only with the home stage). Depends on: globeGeometry.ts, globeData.ts,
 * iso palette and wash. Docs: docs/HOME_SCREEN.md § "The globe".
 */

/** One revolution, ms (owner, 2026-12-08: "noticeable" at 3 minutes, then "slow the globe down a
 *  little" — 1.5° a second). */
const SPIN_PERIOD_MS = 4 * 60 * 1000;
/** How far the horizon's glow reaches out into space before it has faded away, px (owner,
 *  2026-12-08: "extend out twice as far" — was 40). */
const GLOW_PX = 80;
/** The glow's opacity at the horizon, where it is brightest (owner, 2026-12-08: "make the light
 *  fade lighter" — was 0.55). */
const GLOW_OPACITY = 0.4;
/** The countries' outline, px (screen px, unsquashed). Owner, 2026-12-09: "make the surface
 *  border even more pronounced" (1 → 2); 2026-12-12: "thin the border lines" (2 → 1.25). */
const OUTLINE_PX = 1.25;
/** Past the canvas's edges a polygon may still reach in, px (the outline's width, with room). */
const CULL_PAD_PX = 24;
/** Device pixels per CSS px, at most: a full-screen canvas redrawn every frame. */
const MAX_DPR = 2;

/**
 * When the spin started, shared by every mount in the session: the globe starts over Beijing
 * (GLOBE_ORBIT's start) the first time the home is up, and a return home finds it turned on
 * since, not reset.
 */
let spinEpoch: number | null = null;

interface HomeGlobeProps {
    /** td's projector (the fixed view). */
    proj: Projector;
    /** td's scene frame: the viewBox's left edge, width and bottom edge (svg units). */
    frame: { minX: number; width: number; maxY: number };
    /** The screen, measured by HomeStage. */
    viewport: GlobeViewport;
    /** How far the canvas runs on below the screen, px — the fade (HomeStage § THE SKIRT). */
    skirtPx: number;
    /** The hour's wash. */
    wash: IsoWash;
}

/** The globe's colours under the hour's wash. */
interface GlobeColours {
    ocean: string;
    glow: string;
    land: string;
    outline: string;
}

const HomeGlobe: React.FC<HomeGlobeProps> = ({ proj, frame, viewport, skirtPx, wash }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [data, setData] = useState<GlobeData | null>(null);
    useEffect(() => {
        let live = true;
        loadGlobeData()
            .then((d) => {
                if (live) setData(d);
            })
            // No data: the sea alone (a failed chunk load). The next mount retries.
            .catch((err) => console.warn("[HomeGlobe] country data failed to load", err));
        return () => {
            live = false;
        };
    }, []);

    const colours = useMemo<GlobeColours>(() => {
        const land = washMaterial(ISO.land, wash);
        return {
            ocean: wash(ISO.ocean),
            glow: wash(ISO.globeGlow),
            land: land.top,
            outline: land.right,
        };
    }, [wash]);

    const layout = useMemo(() => globeLayout(proj, frame, viewport), [proj, frame, viewport]);
    const camera = useMemo(() => globeCamera(proj), [proj]);
    const orbit = useMemo(() => orbitFrame(GLOBE_ORBIT), []);
    const canvasHeightPx = viewport.heightPx + skirtPx;

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
        const W = viewport.widthPx;
        const H = canvasHeightPx;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        const { cx, cy, radiusPx, squash } = layout;
        // d3 draws in "unsquashed" px: x as on screen, y stretched about the centre by 1/squash.
        // The canvas transform squashes it back: y_screen = cy + (y − cy) · squash.
        const d3Y = (screenY: number) => cy + (screenY - cy) / squash;
        const projection = geoOrthographic()
            .translate([cx, cy])
            .clipExtent([
                [-CULL_PAD_PX, d3Y(-CULL_PAD_PX)],
                [W + CULL_PAD_PX, d3Y(H + CULL_PAD_PX)],
            ])
            .precision(0.5);
        const path = geoPath(projection, ctx);
        // The horizon's glow (see the draw): from the glow colour at the horizon to the same
        // colour, fully clear, GLOW_PX out. Built once per layout, in d3 space like the sea.
        const glowR = radiusPx + GLOW_PX / squash;
        const glow = ctx.createRadialGradient(cx, cy, radiusPx, cx, cy, glowR);
        glow.addColorStop(0, colours.glow);
        glow.addColorStop(1, `${colours.glow.slice(0, 7)}00`);
        // The drawable rect in d3 space, for culling and the outlines.
        const minX = -CULL_PAD_PX;
        const maxX = W + CULL_PAD_PX;
        const minY = d3Y(-CULL_PAD_PX);
        const maxY = d3Y(H + CULL_PAD_PX);

        /** Whether any of `poly` can land on the canvas under rotation `f` (see the header). */
        const mayShow = (poly: GlobePolygon, f: Mat3): boolean => {
            const c = poly.cap.center;
            const depth = f[0][0] * c[0] + f[0][1] * c[1] + f[0][2] * c[2];
            // Entirely behind the horizon: its nearest point is still > 90° from the viewer.
            if (Math.acos(Math.max(-1, Math.min(1, depth))) - poly.cap.angle > Math.PI / 2) return false;
            const x = cx + radiusPx * (f[1][0] * c[0] + f[1][1] * c[1] + f[1][2] * c[2]);
            const y = cy - radiusPx * (f[2][0] * c[0] + f[2][1] * c[1] + f[2][2] * c[2]);
            // Orthographic projection never stretches: every point lies within the cap's chord of the centre.
            const reach = radiusPx * 2 * Math.sin(Math.min(poly.cap.angle, Math.PI / 2) / 2);
            return x + reach >= minX && x - reach <= maxX && y + reach >= minY && y - reach <= maxY;
        };

        const draw = (angle: number) => {
            const f = globeRotation(camera, orbit, angle);
            projection.rotate(d3RotateAngles(f));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, W, H);
            ctx.setTransform(dpr, 0, 0, dpr * squash, 0, dpr * cy * (1 - squash));

            // The glow: a disc past the horizon by GLOW_PX, lit by a radial fade from the horizon
            // out (drawn in d3 space, so the squash makes it an ellipse hugging the limb), then
            // the sea over all but the part beyond the horizon.
            ctx.globalAlpha = GLOW_OPACITY;
            ctx.fillStyle = glow;
            projection.scale(glowR);
            ctx.beginPath();
            path({ type: "Sphere" });
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.fillStyle = colours.ocean;
            projection.scale(radiusPx);
            ctx.beginPath();
            path({ type: "Sphere" });
            ctx.fill();
            if (!data) return;

            const shown = data.polygons.filter((p) => mayShow(p, f));
            // THE LAND: every shown country in one fill, in d3 space (squashed).
            ctx.fillStyle = colours.land;
            ctx.beginPath();
            for (const poly of shown) path(poly.geometry);
            ctx.fill();

            // THE OUTLINES, in SCREEN px (the squash applied here, so they are stroked without it
            // and keep one width whichever way they run): every edge with both ends in front of
            // the horizon. Consecutive drawn edges join into one run (lineTo), so the round joins hold.
            const outline = new Path2D();
            for (const poly of shown) {
                for (const ring of poly.rings) {
                    let px = 0;
                    let py = 0;
                    let pd = -1;
                    // Whether the previous edge was drawn, so this one continues its run.
                    let run = false;
                    for (let i = 0; i < ring.length; i += 3) {
                        const gx = ring[i];
                        const gy = ring[i + 1];
                        const gz = ring[i + 2];
                        const d = f[0][0] * gx + f[0][1] * gy + f[0][2] * gz;
                        const x = cx + radiusPx * (f[1][0] * gx + f[1][1] * gy + f[1][2] * gz);
                        const y = cy - radiusPx * squash * (f[2][0] * gx + f[2][1] * gy + f[2][2] * gz);
                        const drew = i > 0 && d > 0 && pd > 0 && !(Math.max(px, x) < minX || Math.min(px, x) > maxX || Math.max(py, y) < -CULL_PAD_PX || Math.min(py, y) > H + CULL_PAD_PX);
                        if (drew) {
                            if (!run) outline.moveTo(px, py);
                            outline.lineTo(x, y);
                        }
                        run = drew;
                        px = x;
                        py = y;
                        pd = d;
                    }
                }
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.lineWidth = OUTLINE_PX;
            ctx.strokeStyle = colours.outline;
            ctx.stroke(outline);

            // THE SKIRT: under the screen's bottom the globe thins out to nothing.
            if (skirtPx > 0) {
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.globalCompositeOperation = "destination-out";
                const fade = ctx.createLinearGradient(0, viewport.heightPx, 0, H);
                fade.addColorStop(0, "rgba(0,0,0,0)");
                fade.addColorStop(1, "rgba(0,0,0,1)");
                ctx.fillStyle = fade;
                ctx.fillRect(0, viewport.heightPx, W, H - viewport.heightPx);
                ctx.globalCompositeOperation = "source-over";
            }
        };

        if (prefersReducedMotion()) {
            draw(0);
            return;
        }
        if (spinEpoch === null) spinEpoch = performance.now();
        const epoch = spinEpoch;
        let raf = 0;
        const frameLoop = (now: number) => {
            draw((((now - epoch) % SPIN_PERIOD_MS) / SPIN_PERIOD_MS) * 2 * Math.PI);
            raf = requestAnimationFrame(frameLoop);
        };
        raf = requestAnimationFrame(frameLoop);
        return () => cancelAnimationFrame(raf);
    }, [data, layout, camera, orbit, colours, viewport, canvasHeightPx, skirtPx]);

    return (
        <canvas
            ref={canvasRef}
            className="home-globe"
            aria-hidden
            style={{
                position: "absolute",
                left: 0,
                width: viewport.widthPx,
                height: canvasHeightPx,
                // Its bottom on the stage's bottom plus the skirt: below the scene box by the footer gap and the skirt.
                bottom: -(viewport.footerPx + skirtPx),
                zIndex: 0,
                pointerEvents: "none",
                display: "block",
            }}
        />
    );
};

export default HomeGlobe;
