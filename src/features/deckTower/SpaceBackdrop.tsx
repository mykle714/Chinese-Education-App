import React, { useEffect, useLayoutEffect, useRef } from "react";
import { Box } from "@mui/material";
import { mixHex, shadeHex } from "./iso";
import { setFooterCastShadow, translucentShadow } from "../../components/footerCastShadow";
import AuroraLayer from "./AuroraLayer";
import ShootingStars from "./ShootingStars";
import StarField, { STAR_LAYERS, starLayerTransform } from "./StarField";
import WeatherLayer from "./WeatherLayer";
import type { WeatherEffect } from "./towerWeather";
import { heightAbovePlatform, towerSceneOf } from "./towerScroll";

/**
 * SpaceBackdrop — the Deck Tower's sky, which darkens into star-filled space as the
 * learner scrolls up a tall tower (docs/DECK_TOWER.md § "Sky → space").
 *
 * Layer: page-private component (feature module `src/features/deckTower`). It is NOT part
 * of the iso framework: it is drawn in SCREEN space, behind the svg, and never projected.
 *
 * How it works:
 *   - The page hands it the SPACE BAND as two viewBox y's: `yFrom`, where the darkening
 *     starts (lower on screen), and `yTo`, where it is complete. Both are points on the
 *     tower's axis (cards 450 and 650 today, `SPACE_BAND_CARDS` in DeckTowerPage).
 *   - On every scroll it finds the viewBox y at the MIDDLE of the visible scroller and
 *     turns it into `t`, 0 below the band → 1 above it. The background colour blends
 *     the world's sky → space (`palette`) on a smoothstep of `t`, and the stars fade in on the last
 *     part of it (`STARS_FADE_FROM`), so they never show on a still-light sky.
 *   - SPACE IS THE WORLD'S NIGHT SKY under the weather shown (`palette.space`, timeOfDay.ts →
 *     `phaseSky(world, "night")`, owner 2026-12-07): by day the climb darkens into tonight's
 *     version of today's sky; at night sky and space are the same colour, so the climb never
 *     changes it (only the stars brighten, and the weather and aurora thin out).
 *   - It is altitude, not a timer: scrolling back down brings the sky back.
 *   - The altitude is CAPPED at the tower's own top (`ceilingY`): the headroom above the
 *     tower and any overscroll stretch past the top of the scroll do not climb further,
 *     and a tower that never reaches the band never sees space.
 *   - The time of day (timeOfDay.ts) arrives through `palette.sky` (the world's sky at
 *     this hour) and `groundStars` (night's faint stars from the ground). At night it
 *     also hosts the ShootingStars layer (`shootingStars`), over the star field.
 *   - The reading world's rare aurora (towerAurora.ts) arrives as `palette.aurora`, its
 *     strength (blended mid-pan like the sky). AuroraLayer draws it over the stars and under
 *     the meteors; it fades out over the whole climb into space (`AURORA_FADE_TO`).
 *   - The learner's weather (towerWeather.ts) arrives as `weather` — the particles
 *     WeatherLayer draws, over the stars. The weather FADES OUT on the first half of the climb
 *     (`WEATHER_FADE_TO`): it belongs to the sky, not to space.
 *   - `palette` changes every frame during a world pan (useWorldPan blends one world's
 *     colours into the next); each change re-applies at once, without a scroll.
 *   - `altitudeY` OVERRIDES the scroll: while the tower is being studied
 *     (docs/DECK_TOWER.md § "Studying the tower") the page hands in the altitude the view
 *     stood at when the stack was tapped — a viewBox y on the tower's axis in the same
 *     frame as `band` — and the sky HOLDS it for the whole session. It does not follow
 *     the camera's dive or the tower's growth, so the sky never changes mid-study.
 *
 *   - THE SKY FADES (docs/LAUNCH_SCREEN.md § "The sky fade"). A change of `palette.sky` or
 *     `palette.space` that is not a world pan (the weather arriving or changing, the clock
 *     moving through a twilight) eases from the colours on screen to the new ones over
 *     SKY_FADE_MS instead of snapping. Sky and space fade TOGETHER, on one clock: space
 *     follows the weather too, and a space that snapped while the sky faded would show a
 *     colour change on a night climb for the length of the fade. `snapSky` follows the palette at once instead: during a world pan, and while
 *     the launch screen fully covers td (so the circle opens onto the true time of day and
 *     whatever weather is known by then). Only the backdrop (and
 *     the footer's cast shadow, which is derived from it) fades: the iso scene's own
 *     sky-derived tones (the ground plane under the platform) take the new colour at once.
 *     The platform's shadow on that plane still follows the fade: it is drawn see-through
 *     (IsoShadow `seeThrough`), darkening this backdrop rather than painting over it.
 *
 * ⚡ Scroll handling writes the styles directly to the DOM (rAF-throttled), NOT through
 * React state. A state update per scroll frame would re-render the whole scene (tower,
 * pawn, clouds, wind) at 60 fps for a colour change.
 *
 * It sits BESIDE the scroller with the same box (top of the screen → footer bar) and the
 * same z-index, but earlier in the DOM, so the scroller (and the svg in it) paints over
 * it, and whatever covers the scroller covers it too.
 *
 * Depends on: iso/palette.ts (`mixHex`); timeOfDay.ts (`phaseSky`, via the page — `palette.space`); StarField.tsx; AuroraLayer.tsx; ShootingStars.tsx; WeatherLayer.tsx; towerWorlds.ts (the palettes, via the page).
 * Depended on by: DeckTowerPage.tsx. Docs: docs/DECK_TOWER.md § "Sky → space", docs/LAUNCH_SCREEN.md § "The sky fade".
 */

/** The space band in the scene's viewBox coordinates (see the header comment). */
export interface SpaceBand {
    /** The viewBox's top edge and width — to map the rendered svg back to viewBox units. */
    viewBoxMinY: number;
    viewBoxWidth: number;
    /** viewBox y where the darkening starts (the lower, larger y). */
    yFrom: number;
    /** viewBox y where it is complete (the higher, smaller y). */
    yTo: number;
    /**
     * viewBox y of the settled tower's top on its axis: the HIGHEST altitude the sky ever
     * reads. The view's middle is clamped to it, so (a) scrolling or rubber-banding past
     * the tower's top (the native overscroll stretch, the TOP_HEADROOM above it) never
     * darkens the sky further, and (b) a tower whose top stays below `yFrom` never sees
     * space at all — one that stops inside the band gets only that far into it.
     */
    ceilingY: number;
}

interface SpaceBackdropProps {
    /** The page's scroll surface. Its one direct `<svg>` child is the scene (other children, e.g. a `<style>`, are skipped). */
    scrollerRef: React.RefObject<HTMLDivElement | null>;
    band: SpaceBand;
    /** The current world's sky, the space above it and its aurora strength (all blending mid-pan). */
    palette: { sky: string; space: string; aurora: number };
    /**
     * The star field's opacity on the ground — above 0 at night (timeOfDay.ts
     * `groundStars`), so stars show over a night sky before any climb. The climb's own
     * fade-in takes over wherever it is stronger.
     */
    groundStars?: number;
    /** Fire occasional meteors over the sky (timeOfDay.ts `shootingStars`: night). */
    shootingStars?: boolean;
    /** Feature testing (ShootingStarChip): each bump fires one meteor burst now (ShootingStars `burstRequest`). */
    shootingStarRequest?: number;
    /** Rain / snow / lightning to draw over the sky (fog is ignored here — DeckTowerPlatform draws it; towerWeather.ts `weatherEffect`), or undefined for none. */
    weather?: WeatherEffect;
    /** Bumps per lightning flash (DeckTowerPage → useLightningFlashes), for WeatherLayer. */
    flashId?: number;
    /** The backdrop's bottom edge (the footer bar's height), matching the scroller's. */
    bottom: number | string;
    /** The altitude to show instead of the scroll's (see the header), or null to follow the scroll. */
    altitudeY?: number | null;
    /**
     * Px at the scroller's bottom hidden behind the footer bar: the scroller runs to the
     * screen's bottom edge (so a study session's scene can fill it), and its last
     * `scrollerBottomInset` px are a spacer under the footer — not part of the view whose
     * middle is the altitude.
     */
    scrollerBottomInset?: number;
    /** Follow `palette.sky` at once, with no fade: a world pan is blending the palette, or the launch screen hides td (see the header). */
    snapSky?: boolean;
}

/** The two colours the sky fade eases: the sky at ground level and the space above it. */
interface SkyPair {
    sky: string;
    space: string;
}

/**
 * How long a sky colour change takes when it is not a pan (owner, 2026-11-11: "fade over
 * much longer", ~10 s): long enough to read as the weather rolling in, not a UI change.
 */
export const SKY_FADE_MS = 10_000;
/** A fade repaints at most this often: the colour moves slowly, and `apply` measures layout. */
const SKY_FADE_FRAME_MS = 50;

/** Stars only start to show once the blend is this far along, so they never sit on a light sky. */
const STARS_FADE_FROM = 0.35;
/** The weather is fully gone once the sky → space blend is this far along. */
const WEATHER_FADE_TO = 0.5;
/** The aurora is fully gone once the sky has turned to space: it belongs to the night sky, not to space. */
const AURORA_FADE_TO = 1;

/** Hermite smoothstep of `x` between `edge0` and `edge1`. */
function smoothstep(edge0: number, edge1: number, x: number): number {
    const u = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return u * u * (3 - 2 * u);
}

const SpaceBackdrop: React.FC<SpaceBackdropProps> = ({ scrollerRef, band, palette, bottom, altitudeY = null, scrollerBottomInset = 0, groundStars = 0, shootingStars = false, shootingStarRequest = 0, weather, flashId, snapSky = false }) => {
    const backdropRef = useRef<HTMLDivElement>(null);
    const starsRef = useRef<HTMLDivElement>(null);
    const starLayerRefs = useRef<(HTMLDivElement | null)[]>([]);
    const weatherRef = useRef<HTMLDivElement>(null);
    const auroraRef = useRef<HTMLDivElement>(null);
    // Read by `apply` through refs: the palette changes per frame during a pan, and
    // re-subscribing the scroll listener that often would be wasted work.
    const paletteRef = useRef(palette);
    paletteRef.current = palette;
    const groundStarsRef = useRef(groundStars);
    groundStarsRef.current = groundStars;
    const altitudeRef = useRef(altitudeY);
    altitudeRef.current = altitudeY;
    const applyRef = useRef<(() => void) | null>(null);

    // ── The sky fade (see the header) ────────────────────────────────────────────
    // `skyShown`: the sky and space colours on screen before the climb's mix between them,
    // so a new fade starts from wherever the last one had got to. `skyFade`: the fade in progress.
    const skyShown = useRef<SkyPair>({ sky: palette.sky, space: palette.space });
    const skyFade = useRef<{ from: SkyPair; t0: number } | null>(null);
    /** The sky and space right now (before the climb's mix): mid-fade, or the palette's own. */
    const skyBase = (now: number): SkyPair => {
        const target = { sky: paletteRef.current.sky, space: paletteRef.current.space };
        const fade = skyFade.current;
        if (!fade) return target;
        const u = (now - fade.t0) / SKY_FADE_MS;
        if (u >= 1) {
            skyFade.current = null;
            return target;
        }
        const k = smoothstep(0, 1, u);
        return { sky: mixHex(fade.from.sky, target.sky, k), space: mixHex(fade.from.space, target.space, k) };
    };
    const skyBaseRef = useRef(skyBase);
    skyBaseRef.current = skyBase;

    // Re-subscribes when the band changes (the deck count arriving refits the viewBox).
    // A LAYOUT effect, so the colour is set before the first paint. (It runs BEFORE the
    // page's scroll-to-bottom layout effect — children first — but that jump fires a
    // scroll event, which re-applies in the same frame.)
    useLayoutEffect(() => {
        const scroller = scrollerRef.current;
        const backdrop = backdropRef.current;
        const stars = starsRef.current;
        if (!scroller || !backdrop || !stars) return;

        // What `apply` last wrote, so a scroll frame that changes nothing writes nothing (a
        // style write invalidates even when the value is the same).
        let lastSky = "";
        let lastStarsOpacity = "";
        let lastWeatherOpacity = "";
        let lastAuroraOpacity = "";
        const lastStarTransforms: string[] = [];
        const apply = () => {
            // The scene's svg, found by class (towerScroll → towerSceneOf): it sits in the
            // tower section, and the scroller also holds a <style> whose empty rect would read
            // as "not laid out yet" and silently freeze the sky.
            const svg = towerSceneOf(scroller);
            if (!svg) return;
            const svgRect = svg.getBoundingClientRect();
            const scrollerRect = scroller.getBoundingClientRect();
            if (svgRect.width <= 0 || band.viewBoxWidth <= 0) return;
            // Rendered px per viewBox unit (the svg is full-width; its height follows).
            const scale = svgRect.width / band.viewBoxWidth;
            const viewHeight = scrollerRect.height - scrollerBottomInset;
            const viewMidY = altitudeRef.current ?? band.viewBoxMinY + (scrollerRect.top + viewHeight / 2 - svgRect.top) / scale;
            // Locked to the tower's height (`ceilingY`): a smaller y is higher, so max() caps the climb.
            const midY = Math.max(viewMidY, band.ceilingY);
            const t = (band.yFrom - midY) / (band.yFrom - band.yTo);
            const base = skyBaseRef.current(performance.now());
            skyShown.current = base;
            const skyNow = mixHex(base.sky, base.space, smoothstep(0, 1, t));
            if (skyNow !== lastSky) {
                lastSky = skyNow;
                backdrop.style.backgroundColor = skyNow;
            }
            // The floating slab footer stands on this sky and casts its shadow onto it: the
            // sky one iso step darker (the design's `shade(sky, .1)`), following the sky into
            // space as the tower is climbed. Painted as a translucent black of that depth, not
            // the shaded colour itself, so it also falls on the cards page as that scrolls
            // under the slab instead of covering it in a sky-coloured patch.
            // See components/footerCastShadow.ts → `translucentShadow`.
            setFooterCastShadow(translucentShadow(skyNow, shadeHex(skyNow, 0.1)));
            const starsOpacity = Math.max(groundStarsRef.current, smoothstep(STARS_FADE_FROM, 1, t)).toFixed(3);
            if (starsOpacity !== lastStarsOpacity) {
                lastStarsOpacity = starsOpacity;
                stars.style.opacity = starsOpacity;
            }
            // The weather thins out as the sky turns to space. Read through the ref: the
            // layer mounts and unmounts with no weather, and this effect does not re-run.
            const weatherEl = weatherRef.current;
            if (weatherEl) {
                const weatherOpacity = (1 - smoothstep(0, WEATHER_FADE_TO, t)).toFixed(3);
                if (weatherOpacity !== lastWeatherOpacity || weatherEl.style.opacity === "") {
                    lastWeatherOpacity = weatherOpacity;
                    weatherEl.style.opacity = weatherOpacity;
                }
            }
            // The aurora thins out over the whole climb (it is always mounted; its own loop
            // idles at strength 0).
            const auroraEl = auroraRef.current;
            if (auroraEl) {
                const auroraOpacity = (1 - smoothstep(0, AURORA_FADE_TO, t)).toFixed(3);
                if (auroraOpacity !== lastAuroraOpacity) {
                    lastAuroraOpacity = auroraOpacity;
                    auroraEl.style.opacity = auroraOpacity;
                }
            }
            // Parallax: how far the learner has scrolled UP from the platform. Content moves
            // down the screen as they climb; each star layer follows at its own fraction
            // (starLayerTransform). Measured from the platform LINE, not the scroll's end —
            // the cards page runs on below it (towerScroll). Held at 0 down in the cards: the
            // sky there is a backdrop at infinity, and a negative offset would pull a star
            // tile up off its edge.
            const climbed = Math.max(0, heightAbovePlatform(scroller));
            STAR_LAYERS.forEach((l, i) => {
                const el = starLayerRefs.current[i];
                const transform = starLayerTransform(climbed, l);
                if (!el || transform === lastStarTransforms[i]) return;
                lastStarTransforms[i] = transform;
                el.style.transform = transform;
            });
        };

        let frame = 0;
        const schedule = () => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                apply();
            });
        };
        applyRef.current = apply;
        apply();
        scroller.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);
        return () => {
            applyRef.current = null;
            cancelAnimationFrame(frame);
            setFooterCastShadow(null);
            scroller.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", schedule);
        };
    }, [scrollerRef, band, scrollerBottomInset]);

    // A new sky or space colour: under `snapSky` (a pan, the launch cover) it is taken at once;
    // anything else fades to it from the colours on screen. Runs before the repaint effect
    // below, so that repaint already reads the new fade.
    useLayoutEffect(() => {
        const shown = skyShown.current;
        if (snapSky) skyFade.current = null;
        else if (shown.sky !== palette.sky || shown.space !== palette.space) skyFade.current = { from: shown, t0: performance.now() };
        // `snapSky` is read, not a trigger: a pan ending (or the cover opening) must not start
        // a fade by itself.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [palette.sky, palette.space]);

    // A new palette (a world pan's colour blend), or a study starting / ending (`altitudeY`), repaints straight away.
    useLayoutEffect(() => {
        applyRef.current?.();
    }, [palette.sky, palette.space, altitudeY, groundStars, weather]);

    // While a fade runs, repaint on a slow frame until it ends (`skyBase` clears it).
    useEffect(() => {
        if (!skyFade.current) return;
        let raf = 0;
        let lastAt = 0;
        const tick = (now: number) => {
            if (now - lastAt >= SKY_FADE_FRAME_MS) {
                lastAt = now;
                applyRef.current?.();
            }
            if (skyFade.current) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [palette.sky, palette.space]);

    return (
        <Box
            ref={backdropRef}
            className="deck-tower-page__space-backdrop"
            sx={{ position: "absolute", zIndex: 1, top: 0, left: 0, right: 0, bottom, backgroundColor: palette.sky, pointerEvents: "none" }}
        >
            <StarField fieldRef={starsRef} layerRefs={starLayerRefs} opacity={0} />
            <AuroraLayer strength={palette.aurora} rootRef={auroraRef} />
            <ShootingStars active={shootingStars} burstRequest={shootingStarRequest} />
            {weather && <WeatherLayer effect={weather} rootRef={weatherRef} flashId={flashId} />}
        </Box>
    );
};

export default SpaceBackdrop;
