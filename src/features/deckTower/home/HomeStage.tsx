import React, { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Box } from "@mui/material";
import { shadowTone, type IsoWash, type Projector } from "../iso";
import type { TowerWorld } from "../towerWorlds";
import type { ScreenPoint } from "../../../utils/pageTransition";
import { SLAB_FOOTER_BOTTOM, SLAB_FOOTER_TOTAL_HEIGHT } from "../../../components/MobileFooter";
import HomeScene, { homeSceneHeadroom, type HomeSceneFrame } from "./HomeScene";
import StarField from "../StarField";
import type { GlobeViewport } from "./globeGeometry";
import HomeButtons from "./HomeButtons";
import HomeTitle, { TITLE_CAST_PX, TITLE_FONT_PX } from "./HomeTitle";
import { useEnterSwipe } from "./useHomePull";
import { COLORS } from "../../../theme/colors";
import { prefersReducedMotion } from "../../../utils/pageTransition";
import { landingTimeline } from "./useHomeEntrance";
import { useScrollEdgeBand } from "../../../hooks/useScrollEdgeBand";

// The globe and d3-geo load only with the home stage (HomeGlobe § "How it is drawn").
const HomeGlobe = lazy(() => import("./HomeGlobe"));

/**
 * HomeStage — the home screen the app opens on (docs/HOME_SCREEN.md): the app's title at the
 * top, the home platform (its Mastered tower and plate, no pawn), and under it the footer row: the Dictionary key
 * (bottom left) and the "Swipe down to enter" hint (bottom right). The learner's Mastered deck stands on the platform as a tower, and
 * the stage scrolls up to climb it (§ SCROLLING, in the component). A swipe that scrolls
 * down toward the tower, once the stage is at its bottom, enters (`useEnterSwipe`); so does
 * a tap on the hint.
 *
 * It is a STAGE OF THE DECK TOWER PAGE, not a route: a layer over td's scroller. Its backdrop
 * is SPACE (owner, 2026-12-08: "the background should always be space"): its own layer
 * (`home-stage__space`) in td's space colour (`space`: the world's night sky under the weather,
 * SpaceBackdrop's `palette.space`) with td's StarField, no weather and no aurora. Under the
 * platform, the globe (HomeGlobe). The space layer and the globe both run on past the screen's
 * bottom (§ THE SKIRT) and fade out there, so Enter's shift, which slides the stage up, shows
 * them thin into td's own sky below — the camera dropping out of space — and the pull back home
 * brings them down the same way.
 *
 * No header and no footer while it is up (DeckTowerPage hides both): the screen is space,
 * the title, the globe, the platform, the Dictionary key and the enter hint.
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
 * top, centred, in the space the missing header leaves. It is PINNED there (outside the
 * scroller, so climbing the tower never moves it) and drawn IN FRONT of the deck
 * (`TITLE_Z_INDEX`): a tall Mastered tower passes behind it.
 *
 * THE LANDING PAN (docs/HOME_SCREEN.md § "The landing pan"). On the launch, one screen of
 * extra space (`home-stage__landing-space`) stands over the scene, and the scroller starts with the
 * deck's top a third up from the screen's bottom (`LANDING_DECK_TOP_SHARE`, space above it; owner,
 * 2026-12-07). Once `landingGo` (the launch circle has started to open), the camera pans DOWN
 * the Mastered tower to the platform's
 * resting line: from rest, up to a top speed, and back down to rest (`landingTimeline`). The title and the
 * footer row are away until it lands, then fade in. The stage takes no gesture meanwhile.
 * Read once at mount (`landing`), so a later return home never replays it. Only a tower of
 * more than LANDING_MIN_CARDS (150) Mastered cards pans; a shorter one opens at rest.
 *
 * `shiftY` is the shift's offset for this layer, in stage heights (0 at rest, −1 parked above
 * the screen — the home stands above the tower). One "stage height" here is the screen PLUS the
 * skirt (§ THE SKIRT), so the slide up scrolls the fade into view and on off the top, and −1
 * parks the whole stage, skirt included, above the screen.
 *
 * Layer: feature page view (src/features/deckTower/home). Rendered by DeckTowerPage.
 */

/** The title's gap under the top safe area, px. */
const TITLE_TOP_PX = 56;
/**
 * The title's stacking order inside the stage. Above the scene's svg (HomeScene, zIndex 1)
 * and the globe (HomeGlobe, zIndex 0), which stack in the stage's context because the
 * scroller makes none — so without this the tower is painted over the title.
 */
const TITLE_Z_INDEX = 2;
/** Clear space between the title's bottom (its cast shadow included) and the scene's top, px. */
const TITLE_CLEARANCE_GAP_PX = 16;
/**
 * The scroller's top room (`home-stage__title-clearance`): from the screen's top to just under
 * the pinned title. The title is drawn over the deck, so without it a tall tower scrolled to
 * its top ends with its count hidden behind the title; with it, the scroll runs that much
 * farther past the top and the count comes to rest below the title.
 */
const TITLE_CLEARANCE = `calc(env(safe-area-inset-top, 0px) + ${TITLE_TOP_PX + TITLE_FONT_PX + TITLE_CAST_PX + TITLE_CLEARANCE_GAP_PX}px)`;

interface HomeStageProps {
    proj: Projector;
    /** td's scene frame (left edge, width, bottom edge), so the platform is drawn where td draws it. */
    frame: HomeSceneFrame;
    /** The main world, lit for the hour. */
    world: TowerWorld;
    wash: IsoWash;
    /** Space's colour (SpaceBackdrop's `palette.space`): the backdrop, and the title's cast shadow is a shade of it. */
    space: string;
    shiftY: number;
    /** Keys dead (the shift has started). */
    busy: boolean;
    /** The main world's Mastered count, drawn as the home's tower (HomeScene `masteredCount`). */
    masteredCount?: number;
    /** Open on empty space and pan down to the platform (the launch's landing; read at mount). */
    landing?: boolean;
    /** The landing pan may start (the launch circle has begun to open). */
    landingGo?: boolean;
    onDictionary: (at: ScreenPoint) => void;
    onEnter: () => void;
}

/** Within this many px of the scroller's bottom is "at the platform" (a fractional scroll, or a bounce). */
const BOTTOM_EPS_PX = 2;
/**
 * The skirt under the screen (§ THE SKIRT), as a share of the screen's height: how far space
 * and the globe run on below it while they fade out.
 */
const SKIRT_SHARE = 0.25;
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

const HomeStage: React.FC<HomeStageProps> = ({ proj, frame, world, wash, space, shiftY, busy, masteredCount, landing = false, landingGo = true, onDictionary, onEnter }) => {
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
    // THE SCREEN the globe is laid out for (HomeGlobe, globeGeometry → `globeLayout`): the
    // stage's height (the screen — the scroller reaches past it, § THE SKIRT), the scene's width
    // and the footer gap (the scene box's bottom margin, which carries the safe area). Measured
    // with the pin, since all three move with the stage's size.
    const [viewport, setViewport] = useState<GlobeViewport | null>(null);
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
            const footerPx = parseFloat(getComputedStyle(content).marginBottom) || 0;
            const next: GlobeViewport = { heightPx: stage.clientHeight, widthPx: content.clientWidth, footerPx };
            setViewport((v) => (v && v.heightPx === next.heightPx && v.widthPx === next.widthPx && v.footerPx === next.footerPx ? v : next));
        };
        pin();
        const ro = new ResizeObserver(pin);
        ro.observe(content);
        ro.observe(el);
        ro.observe(stage);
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
    // Removing the extra space on landing shortens the content from the top; keep the platform on its line.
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
    // ── THE SKIRT (docs/HOME_SCREEN.md § "The globe" → "The skirt") ──────────────────
    // Space and the globe run on SKIRT_SHARE of a screen past its bottom, fading out, so Enter's
    // shift — sliding the stage up over td's sky — shows them thin away instead of ending on a
    // hard line. The scroller clips its content to its own box, so it reaches `skirtPx` below
    // the screen, and a spacer of that height under the scene box keeps the platform on its line
    // when pinned to the bottom. Off screen at rest. The shift's travel counts it (the stage's
    // `transform`): Enter's slide up scrolls the fade into view and past, and the parked stage
    // hides it.
    const skirtPx = viewport ? Math.round(viewport.heightPx * SKIRT_SHARE) : 0;
    // White painted on space, dimmed with the hour like everything else on it (TapToStartHint's
    // paint): the title, and the enter hint over the globe (HomeEnterHint casts a shadow under it).
    const skyWhite = wash(COLORS.white);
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
                ["--home-ground-shadow" as string]: shadowTone(space),
            }}
        >
            {/* SPACE: the backdrop, still while the scene scrolls (it is far away). It runs on into
                the skirt and fades out there, onto td's sky (§ THE SKIRT). */}
            <Box
                className="home-stage__space"
                sx={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: -skirtPx,
                    backgroundColor: space,
                    pointerEvents: "none",
                    maskImage: skirtPx > 0 ? `linear-gradient(to bottom, #000 calc(100% - ${skirtPx}px), transparent)` : undefined,
                    WebkitMaskImage: skirtPx > 0 ? `linear-gradient(to bottom, #000 calc(100% - ${skirtPx}px), transparent)` : undefined,
                }}
            >
                <StarField opacity={1} />
            </Box>
            {/* The scroll surface: the globe, the scene and its footer row, under the fixed title.
                A flex column whose scene is pushed to the bottom (`marginTop: auto`, td's own
                layout), so a short tower leaves space above and a tall one overflows upward. */}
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
                {/* Room for the pinned title (TITLE_CLEARANCE): the top of the scroll stops with the
                    tower's count under the title, not behind it. Only felt when the tower overflows
                    (the scene's `marginTop: auto` swallows it otherwise). */}
                <Box className="home-stage__title-clearance" sx={{ flexShrink: 0, height: TITLE_CLEARANCE }} />
                {/* The landing pan's extra space: one screen over the scene (room for its first frame over a short tower), gone once it lands. */}
                {!landed && <Box className="home-stage__landing-space" sx={{ flexShrink: 0, height: `calc(100% - ${skirtPx}px)` }} />}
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
                    {/* THE GLOBE under the platform (HomeGlobe): a canvas from the screen's top at
                        rest down through the skirt, anchored to this box's bottom so it scrolls with
                        the platform. Under the scene's svg (z-index 0 vs 1). */}
                    {viewport && viewport.widthPx > 0 && (
                        <Suspense fallback={null}>
                            <HomeGlobe proj={proj} frame={frame} viewport={viewport} skirtPx={skirtPx} wash={wash} />
                        </Suspense>
                    )}
                    <HomeScene proj={proj} frame={frame} world={world} wash={wash} masteredCount={masteredCount} />
                    {/* THE FOOTER ROW: hung off the scene box's bottom, in the footer margin it
                        stands on, so it scrolls WITH the scene (owner, 2026-12-07): at rest it is in
                        the footer slab's footprint (its side insets, its bottom gap, tops on its
                        top line); scrolling up to climb the tower carries it down off the screen. */}
                    <Box
                        className="home-stage__keys"
                        sx={{ position: "absolute", left: "16px", right: "16px", top: "100%", height: `calc(${SLAB_FOOTER_TOTAL_HEIGHT} - ${SLAB_FOOTER_BOTTOM})`, opacity: landed ? 1 : 0, transition: `opacity ${LANDED_FADE_MS}ms ease-out` }}
                    >
                        <HomeButtons onDictionary={onDictionary} onEnter={onEnter} hintPaint={skyWhite} disabled={stageBusy} />
                    </Box>
                </Box>
                {/* Under the screen's bottom: room for the globe's fade (§ THE SKIRT). */}
                <Box className="home-stage__skirt" sx={{ flexShrink: 0, height: skirtPx }} />
            </Box>
            <Box
                className="home-stage__title-box"
                sx={{ position: "absolute", left: 0, right: 0, top: `calc(env(safe-area-inset-top, 0px) + ${TITLE_TOP_PX}px)`, zIndex: TITLE_Z_INDEX, pointerEvents: "none", opacity: landed ? 1 : 0, transition: `opacity ${LANDED_FADE_MS}ms ease-out` }}
            >
                <HomeTitle paint={skyWhite} />
            </Box>
        </Box>
    );
};

export default HomeStage;
