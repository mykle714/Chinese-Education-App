import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Box } from "@mui/material";
import { shadowTone, type FogCloud, type IsoRainFall, type IsoSnowFall, type IsoWash, type Projector } from "../iso";
import type { TowerWorld } from "../towerWorlds";
import type { ScreenPoint } from "../../../utils/pageTransition";
import { SLAB_FOOTER_BOTTOM, SLAB_FOOTER_TOTAL_HEIGHT } from "../../../components/MobileFooter";
import HomeScene, { homeSceneHeadroom, type HomeSceneFrame } from "./HomeScene";
import { cloudBedSkirt, type CloudBedBounds } from "./HomeCloudBed";
import HomeButtons from "./HomeButtons";
import HomeTitle from "./HomeTitle";
import { useEnterSwipe } from "./useHomePull";
import { COLORS } from "../../../theme/colors";
import { prefersReducedMotion } from "../../../utils/pageTransition";
import { landingTimeline } from "./useHomeEntrance";
import { useScrollEdgeBand } from "../../../hooks/useScrollEdgeBand";

/**
 * HomeStage — the home screen the app opens on (docs/HOME_SCREEN.md): the app's title at the
 * top, the home platform (its Mastered tower and plate, no pawn), and under it the footer row: the Dictionary key
 * (bottom left) and the "Swipe down to enter" hint (bottom right). The learner's Mastered deck stands on the platform as a tower, and
 * the stage scrolls up to climb it (§ SCROLLING, in the component). A swipe that scrolls
 * down toward the tower, once the stage is at its bottom, enters (`useEnterSwipe`); so does
 * a tap on the hint.
 *
 * It is a STAGE OF THE DECK TOWER PAGE, not a route: a layer over td's scroller, transparent
 * so td's own sky (SpaceBackdrop — the hour, the weather, the stars, the aurora) is its
 * backdrop. That is what lets Enter and the pull back home read as camera moves: the sky
 * never remounts, only the two scenes move across it (useHomeEntrance).
 *
 * No header and no footer while it is up (DeckTowerPage hides both): the screen is the sky,
 * the title, the platform, the Dictionary key and the enter hint.
 *
 * LAYOUT — td's, exactly. The scene is laid out the way td's scroller lays out its own: full
 * width, its bottom edge on the footer slab's top (`SLAB_FOOTER_TOTAL_HEIGHT` up from the
 * screen's bottom), drawn in td's frame (HomeScene) — so the platform stands at td's size and
 * on td's spot, and Enter's shift lands td's platform exactly where the home's stood. The
 * footer row (HomeButtons: the Dictionary key and the enter hint) hangs off the scene box's
 * bottom, in its footer margin, so at rest it takes the hidden footer slab's footprint (its
 * 16px side insets, standing on its bottom gap `SLAB_FOOTER_BOTTOM`, which carries the safe
 * area, tops on the slab's top line) and it SCROLLS with the scene: climbing the tower carries
 * it down off the screen.
 * The title (HomeTitle — a placeholder wordmark) sits `TITLE_TOP_PX` under the safe area's
 * top, centred, in the sky the missing header leaves.
 *
 * THE LANDING PAN (docs/HOME_SCREEN.md § "The landing pan"). On the launch, one screen of
 * extra sky (`home-stage__landing-sky`) stands over the scene, and the scroller starts with the
 * deck's top a third up from the screen's bottom (`LANDING_DECK_TOP_SHARE`, sky above it; owner,
 * 2026-12-07). Once `landingGo` (the launch circle has started to open), the camera pans DOWN
 * the Mastered tower to the platform's
 * resting line: from rest, up to a top speed, and back down to rest (`landingTimeline`). The title and the
 * footer row are away until it lands, then fade in. The stage takes no gesture meanwhile.
 * Read once at mount (`landing`), so a later return home never replays it. Only a tower of
 * more than LANDING_MIN_CARDS (150) Mastered cards pans; a shorter one opens at rest.
 *
 * `shiftY` is the shift's offset for this layer, in stage heights (0 at rest, −1 parked above
 * the screen). One "stage height" here is the screen PLUS the cloud bed's skirt (§ THE SKIRT),
 * so the slide up scrolls the bed's hidden end into view and on off the top, and −1 parks the
 * whole stage, skirt included, above the screen.
 * the screen — the home stands above the tower).
 *
 * Layer: feature page view (src/features/deckTower/home). Rendered by DeckTowerPage.
 */

/** The title's gap under the top safe area, px. */
const TITLE_TOP_PX = 56;

interface HomeStageProps {
    proj: Projector;
    /** td's scene frame (left edge, width, bottom edge, rain ceiling), so the platform is drawn where td draws it. */
    frame: HomeSceneFrame;
    /** The main world, lit for the hour. */
    world: TowerWorld;
    wash: IsoWash;
    rain?: IsoRainFall;
    /** The weather's platform snow, when it is snowing (DeckTowerPage → `snowFall`). */
    snowFall?: IsoSnowFall;
    fog?: { opacity: number; clouds: FogCloud[] };
    /** The sky colour (the key's and the title's cast shadow is a shade of it). */
    sky: string;
    shiftY: number;
    /** Keys dead (the shift has started). */
    busy: boolean;
    /** The main world's Mastered count, drawn as the home's tower (HomeScene `masteredCount`). */
    masteredCount?: number;
    /** Open on empty sky and pan down to the platform (the launch's landing; read at mount). */
    landing?: boolean;
    /** The landing pan may start (the launch circle has begun to open). */
    landingGo?: boolean;
    onDictionary: (at: ScreenPoint) => void;
    onEnter: () => void;
}

/** Within this many px of the scroller's bottom is "at the platform" (a fractional scroll, or a bounce). */
const BOTTOM_EPS_PX = 2;
/**
 * The cloud bed's quiet zone round the enter hint (HomeCloudBed § QUIET ZONE): how far its
 * outlines' fade runs past the words, px. The core (full quiet) is the words' box scaled by √2,
 * the smallest ellipse that holds a rectangle's corners.
 */
const QUIET_FADE_PX = 28;
/**
 * The landing pan's first frame (docs/HOME_SCREEN.md § "The landing pan"): the deck's top
 * stands this far down the screen, as a share of its height — a third up from the bottom
 * (owner, 2026-12-07).
 */
const LANDING_DECK_TOP_SHARE = 2 / 3;
/**
 * The landing pan plays only over a tower TALLER than this many Mastered cards: roughly where
 * the tower's top starts to leave a generic phone's screen at rest (owner's estimate,
 * 2026-12-07). At or under it — or with no count — the home opens at rest, with nothing
 * hidden above to pan down from.
 */
const LANDING_MIN_CARDS = 150;
/** The landing pan's keyframe spacing, ms: its profile sampled about once a 60 Hz frame. */
const LANDING_KEYFRAME_MS = 16;
/** The title and footer row's fade-in once the landing pan has landed, ms. */
const LANDED_FADE_MS = 320;

const HomeStage: React.FC<HomeStageProps> = ({ proj, frame, world, wash, rain, snowFall, fog, sky, shiftY, busy, masteredCount, landing = false, landingGo = true, onDictionary, onEnter }) => {
    const stageRef = useRef<HTMLDivElement>(null);
    // The landing pan: "pending" (its first frame, waiting for the circle) → "panning" → "landed".
    // Under reduced motion the stage opens at rest.
    const [landingState, setLandingState] = useState<"pending" | "panning" | "landed">(() =>
        landing && !prefersReducedMotion() ? "pending" : "landed",
    );
    const landed = landingState === "landed";
    const stageBusy = busy || !landed;
    // ── SCROLLING (docs/HOME_SCREEN.md § "Scrolling") ─────────────────────────────
    // The Mastered tower is drawn at full height, so the stage scrolls vertically, like td's
    // scroller: it rests at the BOTTOM (the platform on the footer slab's line) and the
    // learner scrolls up to climb the tower. `pinnedToBottom` keeps it there while it rests,
    // so the tower growing in once the count arrives (or a resize) does not lift the
    // platform off its line; scrolling up unpins it, coming back down re-pins it.
    const scrollerRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    // Not pinned while the landing pan holds its first frame.
    const pinnedToBottom = useRef(landingState === "landed");
    // THE CLOUD BED's screen rectangle (HomeCloudBed), in the scene svg's units: from the
    // screen's middle at rest (scrolled to the bottom) down to its bottom. Measured with the
    // pin, since it moves with the stage's size and the footer gap (which carries the safe area).
    // The screen's height is the STAGE's (the scroller reaches past the screen — § THE SKIRT).
    // `hint`: the enter hint's words + chevron (HomeEnterHint's float), for the bed's quiet zone —
    // centre x from the scene box's left, centre y up from the stage's bottom, and its size.
    const hintRef = useRef<HTMLSpanElement>(null);
    type HintBox = { cxPx: number; cyUpPx: number; wPx: number; hPx: number };
    const [viewport, setViewport] = useState<{ heightPx: number; widthPx: number; footerPx: number; hint: HintBox | null } | null>(null);
    // Where the landing pan starts: the scrollTop that puts the deck's top
    // LANDING_DECK_TOP_SHARE down the screen (the stage's height — the scroller reaches past
    // it by the skirt). Read through a ref, since the mount-only layout effect below calls it.
    const landingPendingRef = useRef(landingState === "pending");
    landingPendingRef.current = landingState === "pending";
    // Whether this tower earns the pan (LANDING_MIN_CARDS). Read live, since the count may
    // arrive after mount (under the launch cover).
    const panWanted = (masteredCount ?? 0) > LANDING_MIN_CARDS;
    const panWantedRef = useRef(panWanted);
    panWantedRef.current = panWanted;
    const landingStartTop = useRef<(el: HTMLDivElement, content: HTMLDivElement, stage: HTMLDivElement) => number>(() => 0);
    landingStartTop.current = (el, content, stage) => {
        const contentTop = content.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop;
        const deckTop = contentTop + homeSceneHeadroom(proj) * (content.clientWidth / frame.width);
        const max = el.scrollHeight - el.clientHeight;
        return Math.min(max, Math.max(0, deckTop - stage.clientHeight * LANDING_DECK_TOP_SHARE));
    };
    const atBottom = (el: HTMLDivElement) => el.scrollTop + el.clientHeight >= el.scrollHeight - BOTTOM_EPS_PX;
    useLayoutEffect(() => {
        const el = scrollerRef.current;
        const content = contentRef.current;
        const stage = stageRef.current;
        if (!el || !content || !stage) return;
        const pin = () => {
            if (pinnedToBottom.current) el.scrollTop = el.scrollHeight;
            // Until the pan starts, hold its first frame (the tower may still grow in under the cover).
            // A short tower that will not pan waits at rest instead.
            else if (landingPendingRef.current) el.scrollTop = panWantedRef.current ? landingStartTop.current(el, content, stage) : el.scrollHeight;
            // The hint scrolls with the scene (it hangs off the scene box's bottom — § the footer
            // row, below), so its offset is measured against the scene box, not the screen: the
            // stage's bottom AT REST is the scene box's bottom plus its footer margin. That makes
            // the reading the same at any scroll position. Its float moves it ≤ FLOAT_PX (4 px) —
            // well inside the zone's fade.
            const footerPx = parseFloat(getComputedStyle(content).marginBottom) || 0;
            const hintEl = hintRef.current;
            let hint: HintBox | null = null;
            if (hintEl) {
                const h = hintEl.getBoundingClientRect();
                const c = content.getBoundingClientRect();
                const restBottom = c.bottom + footerPx;
                hint = { cxPx: Math.round(h.left + h.width / 2 - c.left), cyUpPx: Math.round(restBottom - (h.top + h.height / 2)), wPx: Math.round(h.width), hPx: Math.round(h.height) };
            }
            const next = { heightPx: stage.clientHeight, widthPx: content.clientWidth, footerPx, hint };
            const sameHint = (a: HintBox | null, b: HintBox | null) =>
                a === b || (a !== null && b !== null && a.cxPx === b.cxPx && a.cyUpPx === b.cyUpPx && a.wPx === b.wPx && a.hPx === b.hPx);
            setViewport((v) =>
                v && v.heightPx === next.heightPx && v.widthPx === next.widthPx && v.footerPx === next.footerPx && sameHint(v.hint, next.hint) ? v : next
            );
        };
        pin();
        const ro = new ResizeObserver(pin);
        ro.observe(content);
        ro.observe(el);
        ro.observe(stage);
        // The words' size settles when the font loads.
        if (hintRef.current) ro.observe(hintRef.current);
        return () => ro.disconnect();
    }, []);
    const onScroll = (e: React.UIEvent<HTMLDivElement>) => {
        // The landing pan's own scrolls do not move the pin; it pins on landing.
        if (landingState !== "landed") return;
        pinnedToBottom.current = atBottom(e.currentTarget);
    };
    // The pan itself: from its first frame (the deck's top a third up from the screen's bottom
    // — `landingStartTop`) down to the scroller's bottom, on its own profile (`landingTimeline`):
    // a hold at rest, a long speed-up to a top speed, a cruise, then a long slow-down to rest
    // on the platform line.
    //
    // ON THE COMPOSITOR (owner, 2026-12-07: the scrollTop-per-rAF pan was "laggy"). A pan that
    // writes scrollTop every frame needs the main thread every frame, and td under the stage,
    // the launch circle and React all compete for it. So the scroller stays at the first frame
    // and the scene box is slid UP by a Web Animation on its `transform`, which the browser
    // plays off the main thread (the box is promoted ahead of time — `willChange` below — so
    // its layer is rasterised during the hold, not mid-pan). The profile is sampled into
    // keyframes every LANDING_KEYFRAME_MS with linear easing between them. On finish the
    // scroller jumps to its bottom and the transform is dropped in the same task: one frame,
    // same picture. The target is fixed at the start (the launch cover waited for the count).
    useEffect(() => {
        if (landingState !== "pending" || !landingGo) return;
        const el = scrollerRef.current;
        if (!el) return;
        const land = () => {
            el.scrollTop = el.scrollHeight;
            pinnedToBottom.current = true;
            setLandingState("landed");
        };
        // A tower at or under LANDING_MIN_CARDS does not pan: it lands at once, at rest.
        const content = contentRef.current;
        const stage = stageRef.current;
        if (!panWantedRef.current || !content || !stage || typeof content.animate !== "function") {
            land();
            return;
        }
        const from = landingStartTop.current(el, content, stage);
        const distance = Math.max(0, el.scrollHeight - el.clientHeight - from);
        el.scrollTop = from;
        setLandingState("panning");
        const timeline = landingTimeline(distance);
        const steps = Math.max(1, Math.ceil(timeline.durationMs / LANDING_KEYFRAME_MS));
        const keyframes = Array.from({ length: steps + 1 }, (_, i) => ({
            transform: `translateY(${(-timeline.at((i / steps) * timeline.durationMs)).toFixed(2)}px)`,
        }));
        const anim = content.animate(keyframes, { duration: timeline.durationMs, easing: "linear", fill: "forwards" });
        anim.onfinish = () => {
            // Scroll first, then drop the transform: both land in the same frame.
            el.scrollTop = el.scrollHeight;
            anim.cancel();
            land();
        };
        // An unmount mid-pan (the stage cannot leave before it lands — Enter is dead until then).
        return () => {
            anim.onfinish = null;
            anim.cancel();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- starts once, when the circle opens
    }, [landingGo]);
    // Removing the extra sky on landing shortens the content from the top; keep the platform on its line.
    useLayoutEffect(() => {
        const el = scrollerRef.current;
        if (landed && el && pinnedToBottom.current) el.scrollTop = el.scrollHeight;
    }, [landed]);
    // THE TOP GIVES (docs/HOME_SCREEN.md § "Scrolling"): the app's drawn rubber band, the one
    // td's scroller has (useScrollEdgeBand), on touch, wheel and trackpad alike. The top only:
    // the bottom is Enter's pull. The scroller turns the browser's own bounce off (below).
    useScrollEdgeBand(scrollerRef, { enabled: !stageBusy, top: "band", bottom: "off" });
    // Enter is the pull past the BOTTOM — the mirror of td's pull home past the deck's top:
    // armed only when a gesture starts with the platform in place (a notched mouse wheel
    // arms on reaching it, mid-stream — useHomePull § notch).
    useEnterSwipe({
        stageRef,
        enabled: !stageBusy,
        canArm: () => {
            const el = scrollerRef.current;
            return el === null || atBottom(el);
        },
        onEnter,
    });
    const bed = useMemo<CloudBedBounds | undefined>(() => {
        if (!viewport || viewport.widthPx <= 0) return undefined;
        const k = frame.width / viewport.widthPx; // svg units per px
        const screenBottomY = frame.maxY + viewport.footerPx * k; // the svg's bottom sits footerPx above the screen's
        // The quiet zone (HomeCloudBed § QUIET ZONE): an ellipse whose core holds the words' box
        // (half-size × √2) and whose rim is QUIET_FADE_PX further out. One gradient fades both
        // axes in the same fraction, so the core stop is the tighter axis's — its fade runs the
        // full QUIET_FADE_PX, the other axis's a little longer.
        const h = viewport.hint;
        let quiet: CloudBedBounds["quiet"];
        if (h && h.wPx > 0 && h.hPx > 0) {
            const coreX = (h.wPx / 2) * Math.SQRT2;
            const coreY = (h.hPx / 2) * Math.SQRT2;
            const rxPx = coreX + QUIET_FADE_PX;
            const ryPx = coreY + QUIET_FADE_PX;
            quiet = {
                cx: frame.minX + h.cxPx * k,
                cy: screenBottomY - h.cyUpPx * k,
                rx: rxPx * k,
                ry: ryPx * k,
                core: Math.min(coreX / rxPx, coreY / ryPx),
            };
        }
        return {
            quiet,
            topY: screenBottomY - (viewport.heightPx / 2) * k,
            bottomY: screenBottomY,
            minX: frame.minX,
            maxX: frame.minX + frame.width,
        };
    }, [viewport, frame.width, frame.maxY, frame.minX]);
    // ── THE SKIRT (docs/HOME_SCREEN.md § "The cloud bed" → "The near edge") ──────────
    // The bed runs on past the screen's bottom to a natural, ragged edge (HomeCloudBed), which
    // Enter's shift shows as it slides the stage up. The scroller clips its content to its own
    // box, so it reaches `skirtPx` below the screen, and a spacer of that height under the scene
    // box keeps the platform on its line when pinned to the bottom. Off screen at rest. The
    // shift's travel counts it (the stage's `transform`): Enter's slide up scrolls the bed's
    // end into view and past, and the parked stage hides it.
    const skirtPx = useMemo(() => {
        if (!viewport || viewport.widthPx <= 0) return 0;
        return Math.ceil(cloudBedSkirt(proj) * (viewport.widthPx / frame.width));
    }, [proj, viewport, frame.width]);
    // White painted on the sky, dimmed with the hour like everything else on it (TapToStartHint's paint).
    const skyWhite = wash(COLORS.white);
    // The enter hint sits on the cloud bed (white), so it is painted in ink, under the same wash.
    const hintInk = wash(COLORS.onSurface);
    return (
        <Box
            ref={stageRef}
            className="home-stage"
            sx={{
                position: "absolute",
                inset: 0,
                // Over td's scroller (1) and header layer (2); under nothing else td draws while it is up.
                zIndex: 4,
                // The screen plus the skirt hanging under it (§ THE SKIRT): parked at −1, nothing shows.
                transform: shiftY !== 0 ? `translateY(calc(${shiftY.toFixed(4)} * (100% + ${skirtPx}px)))` : undefined,
                pointerEvents: stageBusy ? "none" : undefined,
                // The title and keys take no gesture; the scroller below opts in to pan-y.
                touchAction: "none",
                ["--home-ground-shadow" as string]: shadowTone(sky),
            }}
        >
            {/* The scroll surface: the scene and its footer row, under the fixed title.
                A flex column whose scene is pushed to the bottom (`marginTop: auto`, td's own
                layout), so a short tower leaves sky above and a tall one overflows upward. */}
            <Box
                ref={scrollerRef}
                className="home-stage__scroller"
                onScroll={onScroll}
                sx={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    // Past the screen's bottom by the skirt (§ THE SKIRT).
                    bottom: -skirtPx,
                    overflowX: "hidden",
                    overflowY: stageBusy ? "hidden" : "auto",
                    // No native bounce: the drawn band (useScrollEdgeBand) is the one on every platform.
                    overscrollBehavior: "none",
                    touchAction: stageBusy ? "none" : "pan-y",
                    scrollbarWidth: "none",
                    "&::-webkit-scrollbar": { display: "none" },
                    display: "flex",
                    flexDirection: "column",
                }}
            >
                {/* The landing pan's extra sky: one screen over the scene (room for its first frame over a short tower), gone once it lands. */}
                {!landed && <Box className="home-stage__landing-sky" sx={{ flexShrink: 0, height: `calc(100% - ${skirtPx}px)` }} />}
                {/* Full width, bottom on the footer slab's top: td's scroller's placement of its scene. */}
                <Box
                    ref={contentRef}
                    className="home-stage__scene-box"
                    sx={{
                        position: "relative",
                        flexShrink: 0,
                        marginTop: "auto",
                        mb: SLAB_FOOTER_TOTAL_HEIGHT,
                        // Its own layer while the landing pan is ahead or running (the pan slides
                        // it by `transform`), so it is rasterised before the pan, not mid-pan.
                        willChange: landed ? undefined : "transform",
                    }}
                >
                    <HomeScene proj={proj} frame={frame} world={world} wash={wash} rain={rain} snowFall={snowFall} fog={fog} masteredCount={masteredCount} bed={bed} />
                    {/* THE FOOTER ROW: hung off the scene box's bottom, in the footer margin it
                        stands on, so it scrolls WITH the scene (owner, 2026-12-07): at rest it is in
                        the footer slab's footprint (its side insets, its bottom gap, tops on its
                        top line); scrolling up to climb the tower carries it down off the screen. */}
                    <Box
                        className="home-stage__keys"
                        sx={{ position: "absolute", left: "16px", right: "16px", top: "100%", height: `calc(${SLAB_FOOTER_TOTAL_HEIGHT} - ${SLAB_FOOTER_BOTTOM})`, opacity: landed ? 1 : 0, transition: `opacity ${LANDED_FADE_MS}ms ease-out` }}
                    >
                        <HomeButtons onDictionary={onDictionary} onEnter={onEnter} hintPaint={hintInk} hintRef={hintRef} disabled={stageBusy} />
                    </Box>
                </Box>
                {/* Under the screen's bottom: room for the cloud bed's near edge (§ THE SKIRT). */}
                <Box className="home-stage__bed-skirt" sx={{ flexShrink: 0, height: skirtPx }} />
            </Box>
            <Box
                className="home-stage__title-box"
                sx={{ position: "absolute", left: 0, right: 0, top: `calc(env(safe-area-inset-top, 0px) + ${TITLE_TOP_PX}px)`, pointerEvents: "none", opacity: landed ? 1 : 0, transition: `opacity ${LANDED_FADE_MS}ms ease-out` }}
            >
                <HomeTitle paint={skyWhite} />
            </Box>
        </Box>
    );
};

export default HomeStage;
