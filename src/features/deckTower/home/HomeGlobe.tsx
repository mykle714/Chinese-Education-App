import React, { useEffect, useMemo, useRef, useState } from "react";
import { geoOrthographic, geoPath } from "d3-geo";
import { ISO, prefersReducedMotion, SHADOW_GLAZE_OPACITY, washMaterial, type IsoWash, type Projector } from "../iso";
import { GLOBE_ORBITS, d3RotateAngles, globeCamera, globeLayout, globeRotation, orbitFrame, type GlobeOrbit, type GlobeViewport, type Mat3 } from "./globeGeometry";
import { loadGlobeData, type GlobeData, type GlobePolygon } from "./globeData";
import { buildLabelSprites, drawLabels, LABEL_FONTS, type LabelColours, type LabelDecisions, type LabelSprite } from "./globeLabels";

/**
 * HomeGlobe — the Earth the home platform floats over (docs/HOME_SCREEN.md § "The globe";
 * owner, 2026-12-08: it replaced the cloud bed).
 *
 * A very large globe, so only GLOBE_ARC_DEG (26°) of it spans the screen, its curved horizon
 * partway up the screen with space above (HomeStage's backdrop). It turns under the still
 * platform along one of GLOBE_ORBITS (picked per session), one revolution every SPIN_PERIOD_MS (5 minutes),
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
 * THE SURFACE (owner, 2026-12-13: "polar ice … limb shading … lakes and big rivers"; the biome
 * tints that came with it were removed the same day: "i dont like the new colors"), flat like the
 * land except the limb shading:
 *  - ANTARCTICA is ice (`ISO.globeIce`), from its country shape (globeData → `antarctica`).
 *  - LAKES in the sea's colour over the land, outlined like a coast; RIVERS as RIVER_PX lines in
 *    the sea's colour, under the outlines.
 *  - LIMB SHADING: a smooth `ink` glaze over the last LIMB_DEPTH_PX inside the horizon, sea and
 *    land alike, clear at its inner edge and LIMB_OPACITY at the horizon, so the surface darkens
 *    toward the horizon and reads as curved (owner, 2026-12-13: "smoothen out the limb shading",
 *    replacing two flat steps — a radial gradient, a second divergence from the framework's
 *    no-gradients rule, after the glow).
 *  - LABELS: the major cities on red map pins and the major countries' names, upright, over
 *    everything but the skirt (globeLabels.ts; sprites built once per colours / dpr / font load,
 *    each label's show/hide decision kept across frames in `labelDecisions`).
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
 *  - Only polygons (and rivers) whose cap (globeData → `cap`) can reach the canvas are drawn.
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
 *  little" — 4 minutes, 1.5° a second; 2026-12-13: "slow the globe rotation just a little bit
 *  too" — 5 minutes, 1.2° a second). scripts/score-globe-orbits.ts → SPIN_MS mirrors it. */
const SPIN_PERIOD_MS = 5 * 60 * 1000;
/** How far the horizon's glow reaches out into space before it has faded away, px (owner,
 *  2026-12-08: "extend out twice as far" — was 40). */
const GLOW_PX = 80;
/** The glow's opacity at the horizon, where it is brightest (owner, 2026-12-08: "make the light
 *  fade lighter" — was 0.55). */
const GLOW_OPACITY = 0.4;
/** The countries' outline, px (screen px, unsquashed). Owner, 2026-12-09: "make the surface
 *  border even more pronounced" (1 → 2); 2026-12-12: "thin the border lines" (2 → 1.25). */
const OUTLINE_PX = 1.25;
/** The rivers' width, px (screen px, unsquashed, like the outlines). */
const RIVER_PX = 1.25;
/**
 * How far the limb shading reaches in from the horizon, px (screen px, measured at the horizon's
 * top; the squash makes it thinner down the sides, as a curved surface would).
 */
const LIMB_DEPTH_PX = 40;
/**
 * The limb shading's `ink` opacity at the horizon, where it is darkest: the iso framework's glaze
 * shadow, so the horizon's edge is about as dark as a cloud's shadow.
 */
const LIMB_OPACITY = SHADOW_GLAZE_OPACITY;
/**
 * The limb's fade, as (position, share of LIMB_OPACITY) stops from its inner edge (0) to the
 * horizon (1). Eased, not linear, so most of the darkening gathers near the horizon, as light
 * falling off a sphere does, and the inner edge leaves no visible line.
 */
const LIMB_FADE: readonly (readonly [number, number])[] = [
    [0, 0],
    [0.5, 0.2],
    [0.8, 0.55],
    [1, 1],
];
/** Past the canvas's edges a polygon may still reach in, px (the outline's width, with room). */
const CULL_PAD_PX = 24;
/** Device pixels per CSS px, at most: a full-screen canvas redrawn every frame. */
const MAX_DPR = 2;

/**
 * When the spin started, shared by every mount in the session: the globe starts at its orbit's
 * start the first time the home is up, and a return home finds it turned on since, not reset.
 */
let spinEpoch: number | null = null;

/** The session's orbit: one of GLOBE_ORBITS at random, picked on the first mount and kept. */
let pickedOrbit: GlobeOrbit | null = null;
function sessionOrbit(): GlobeOrbit {
    pickedOrbit ??= GLOBE_ORBITS[Math.floor(Math.random() * GLOBE_ORBITS.length)];
    return pickedOrbit;
}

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
    ice: string;
    limb: string;
    labels: LabelColours;
}

const HomeGlobe: React.FC<HomeGlobeProps> = ({ proj, frame, viewport, skirtPx, wash }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    /** Each label's show/hide decision (globeLabels.ts → drawLabels), kept across the draw
     *  effect's re-runs so a new hour's wash does not re-decide them; `frameKey` is the layout
     *  they were decided under, and a new one (a resize) starts them afresh. */
    const labelDecisions = useRef<{ decisions: LabelDecisions; frameKey: string } | null>(null);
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
        const paper = washMaterial(ISO.paper, wash);
        return {
            ocean: wash(ISO.ocean),
            glow: wash(ISO.globeGlow),
            land: land.top,
            outline: land.right,
            ice: wash(ISO.globeIce),
            limb: wash(ISO.ink),
            labels: {
                paper: paper.top,
                ink: wash(ISO.ink),
                pinHead: wash(ISO.pinHead),
                glazeOpacity: SHADOW_GLAZE_OPACITY,
            },
        };
    }, [wash]);

    const layout = useMemo(() => globeLayout(proj, frame, viewport), [proj, frame, viewport]);
    const camera = useMemo(() => globeCamera(proj), [proj]);
    const orbit = useMemo(() => orbitFrame(sessionOrbit()), []);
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
        // THE LABELS' sprites (globeLabels.ts): built now, and again once the fonts they print
        // in have loaded (a sprite drawn before then would keep the fallback face for good).
        let live = true;
        let sprites: LabelSprite[] = data ? buildLabelSprites(data.labels, colours.labels, dpr) : [];
        if (data && typeof document !== "undefined" && document.fonts) {
            Promise.all(LABEL_FONTS.map((font) => document.fonts.load(font)))
                .then(() => {
                    if (!live) return;
                    sprites = buildLabelSprites(data.labels, colours.labels, dpr);
                    onSpritesRebuilt();
                })
                .catch(() => {}); // a failed font load keeps the fallback-face sprites
        }
        // Each label's decision survives a redraw setup (a new hour's wash must not re-decide
        // them), unless the layout changed: decisions are about screen positions.
        const frameKey = [cx, cy, radiusPx, squash, W, H].join(",");
        if (data && (labelDecisions.current?.decisions.length !== data.labels.length || labelDecisions.current.frameKey !== frameKey))
            labelDecisions.current = { decisions: new Int8Array(data.labels.length), frameKey };
        const decisions = labelDecisions.current?.decisions;
        // A still globe (reduced motion) redraws once the font-loaded sprites arrive; a spinning one
        // picks them up on its next frame.
        let onSpritesRebuilt = () => {};
        // The horizon's glow (see the draw): from the glow colour at the horizon to the same
        // colour, fully clear, GLOW_PX out. Built once per layout, in d3 space like the sea.
        const glowR = radiusPx + GLOW_PX / squash;
        const glow = ctx.createRadialGradient(cx, cy, radiusPx, cx, cy, glowR);
        glow.addColorStop(0, colours.glow);
        glow.addColorStop(1, `${colours.glow.slice(0, 7)}00`);
        // The limb shading (see the draw): the ink at LIMB_FADE's opacities from LIMB_DEPTH_PX
        // inside the horizon out to it. Every stop is the same colour at its own alpha (a 2-digit
        // hex suffix), so the fade never passes through another colour. Built once per layout, in
        // d3 space, so the squash bends it round the limb (a depth at the horizon's top is that
        // depth / squash in d3 space).
        const limbInnerR = Math.max(0, radiusPx - LIMB_DEPTH_PX / squash);
        const limb = ctx.createRadialGradient(cx, cy, limbInnerR, cx, cy, radiusPx);
        const limbInk = colours.limb.slice(0, 7);
        for (const [at, share] of LIMB_FADE) {
            const a = Math.round(share * LIMB_OPACITY * 255);
            limb.addColorStop(at, `${limbInk}${a.toString(16).padStart(2, "0")}`);
        }
        // The drawable rect in d3 space, for culling and the outlines.
        const minX = -CULL_PAD_PX;
        const maxX = W + CULL_PAD_PX;
        const minY = d3Y(-CULL_PAD_PX);
        const maxY = d3Y(H + CULL_PAD_PX);

        /** Whether any of `item` (a polygon or a river) can land on the canvas under rotation `f` (see the header). */
        const mayShow = (item: Pick<GlobePolygon, "cap">, f: Mat3): boolean => {
            const c = item.cap.center;
            const depth = f[0][0] * c[0] + f[0][1] * c[1] + f[0][2] * c[2];
            // Entirely behind the horizon: its nearest point is still > 90° from the viewer.
            if (Math.acos(Math.max(-1, Math.min(1, depth))) - item.cap.angle > Math.PI / 2) return false;
            const x = cx + radiusPx * (f[1][0] * c[0] + f[1][1] * c[1] + f[1][2] * c[2]);
            const y = cy - radiusPx * (f[2][0] * c[0] + f[2][1] * c[1] + f[2][2] * c[2]);
            // Orthographic projection never stretches: every point lies within the cap's chord of the centre.
            const reach = radiusPx * 2 * Math.sin(Math.min(item.cap.angle, Math.PI / 2) / 2);
            return x + reach >= minX && x - reach <= maxX && y + reach >= minY && y - reach <= maxY;
        };

        /**
         * Appends to `out`, in SCREEN px, every edge of `points` (flat xyz triples) with both ends
         * in front of the horizon and near the canvas. Consecutive drawn edges join into one run
         * (lineTo), so the round joins hold. Used for the outlines (rings) and the rivers (lines).
         */
        const appendFrontEdges = (out: Path2D, points: Float64Array, f: Mat3) => {
            let px = 0;
            let py = 0;
            let pd = -1;
            // Whether the previous edge was drawn, so this one continues its run.
            let run = false;
            for (let i = 0; i < points.length; i += 3) {
                const gx = points[i];
                const gy = points[i + 1];
                const gz = points[i + 2];
                const d = f[0][0] * gx + f[0][1] * gy + f[0][2] * gz;
                const x = cx + radiusPx * (f[1][0] * gx + f[1][1] * gy + f[1][2] * gz);
                const y = cy - radiusPx * squash * (f[2][0] * gx + f[2][1] * gy + f[2][2] * gz);
                const drew = i > 0 && d > 0 && pd > 0 && !(Math.max(px, x) < minX || Math.min(px, x) > maxX || Math.max(py, y) < -CULL_PAD_PX || Math.min(py, y) > H + CULL_PAD_PX);
                if (drew) {
                    if (!run) out.moveTo(px, py);
                    out.lineTo(x, y);
                }
                run = drew;
                px = x;
                py = y;
                pd = d;
            }
        };

        /** Fills `polys` (those that may show) in one path, in the current (d3-space) transform. */
        const fillPolygons = (polys: GlobePolygon[], colour: string, f: Mat3) => {
            ctx.fillStyle = colour;
            ctx.beginPath();
            for (const poly of polys) if (mayShow(poly, f)) path(poly.geometry);
            ctx.fill();
        };

        /** The spin the labels' look-ahead follows (globeLabels.ts → LabelSpin). */
        const rotationAt = (a: number) => globeRotation(camera, orbit, a);
        /** One frame at spin `angle`; `spinning` false for a still globe (no look-ahead). */
        const draw = (angle: number, spinning: boolean) => {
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
            const surface = data.surface;
            // THE LAND: every shown country in one fill, in d3 space (squashed), then
            // Antarctica's ice over its own shape.
            fillPolygons(shown, colours.land, f);
            fillPolygons(data.antarctica, colours.ice, f);
            // THE LAKES, in the sea's colour.
            const lakes = surface ? surface.lakes.filter((p) => mayShow(p, f)) : [];
            if (lakes.length > 0) fillPolygons(lakes, colours.ocean, f);

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            // THE RIVERS, in SCREEN px like the outlines, under them.
            if (surface) {
                const rivers = new Path2D();
                for (const river of surface.rivers) if (mayShow(river, f)) appendFrontEdges(rivers, river.points, f);
                ctx.lineWidth = RIVER_PX;
                ctx.strokeStyle = colours.ocean;
                ctx.stroke(rivers);
            }

            // THE OUTLINES, in SCREEN px (the squash applied in appendFrontEdges, so they are
            // stroked without it and keep one width whichever way they run): countries and lakes.
            const outline = new Path2D();
            for (const poly of shown) for (const ring of poly.rings) appendFrontEdges(outline, ring, f);
            for (const lake of lakes) for (const ring of lake.rings) appendFrontEdges(outline, ring, f);
            ctx.lineWidth = OUTLINE_PX;
            ctx.strokeStyle = colours.outline;
            ctx.stroke(outline);

            // THE LIMB SHADING: the prebuilt fade (see the header), filled over just the ring it
            // covers (evenodd: the disc less the clear inner disc), so the inside costs nothing.
            ctx.setTransform(dpr, 0, 0, dpr * squash, 0, dpr * cy * (1 - squash));
            ctx.fillStyle = limb;
            ctx.beginPath();
            ctx.arc(cx, cy, radiusPx, 0, 2 * Math.PI);
            ctx.arc(cx, cy, limbInnerR, 0, 2 * Math.PI);
            ctx.fill("evenodd");

            // THE LABELS, upright in SCREEN px, over the limb shading (pins and labels, not surface).
            if (decisions) {
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                const spin = spinning ? { angle, rotationAt } : null;
                drawLabels(ctx, data.labels, sprites, decisions, f, { cx, cy, radiusPx, squash, width: W, height: H }, spin, dpr);
            }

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
            draw(0, false);
            onSpritesRebuilt = () => draw(0, false);
            return () => {
                live = false;
            };
        }
        if (spinEpoch === null) spinEpoch = performance.now();
        const epoch = spinEpoch;
        let raf = 0;
        const frameLoop = (now: number) => {
            draw((((now - epoch) % SPIN_PERIOD_MS) / SPIN_PERIOD_MS) * 2 * Math.PI, true);
            raf = requestAnimationFrame(frameLoop);
        };
        raf = requestAnimationFrame(frameLoop);
        return () => {
            live = false;
            cancelAnimationFrame(raf);
        };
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
