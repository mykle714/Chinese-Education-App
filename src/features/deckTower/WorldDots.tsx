import React, { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { Box, ButtonBase } from "@mui/material";
import { ISO, prefersReducedMotion } from "./iso";
import { ROUND_CORNERS } from "../../theme/corners";
import { TOWER_WORLDS, type TowerWorldId } from "./towerWorlds";

/**
 * WorldDots — ONE small map of where the learner can go in the Deck Tower
 * (docs/DECK_TOWER.md § "Worlds" → "The world dots"):
 *
 *     on the tower (t = 0)                 on the cards page (t = 1)
 *     ○  ▬▬  ○   ← worlds                  ○  ○  ○
 *        ○       ← cards page                 ▬▬
 *
 * The top row is one dot per world on show (reading · main · writing, `shownWorlds`); the
 * dot UNDER the current world's column is that world's card library, below the platform
 * (the tower pager's page 1). "You are here" is the pill. Rendered only when there is
 * more than one world to be on (with one, the CardsCue alone says "down").
 *
 * Layer: page-private component (feature module `src/features/deckTower`).
 *
 * ONE MAP, BOTH PAGES. There is a single map — never one per page, which a slow drag
 * between the pages showed as two sets at once. It lives in the pager's VIEWPORT (screen
 * space, outside the moving track) and is placed every frame between two ANCHORS, empty
 * zero-height boxes the host puts where the map rests on each page:
 *   • `towerAnchor` — in the tower scroller's tower section, the map's top when it sits
 *     WORLD_DOTS_FOOTER_GAP_PX over the footer slab (so it scrolls with the platform, down
 *     out of view as a tall tower is climbed);
 *   • `cardsAnchor` — in the cards scroller beside TowerCardsPage (not in it: that page
 *     slides with a pan and is keyed by world), the map's top when it is centred on the
 *     title row; scrolling the grid carries it away (it does not stick — owner, 2026-12-13).
 * With the pager's progress t = −offset / page height (towerPager → `subscribe`, 0 = the
 * tower, 1 = the cards page), the map's y is the anchors' screen y's blended by t, and the
 * pill MORPHS across by t rather than moving: the current world's pill shrinks back into an
 * ordinary dot while the cards dot grows into the pill, at the same time (owner,
 * 2026-12-13) — so a drag plays both 1:1 with the finger, and a glide plays them through
 * the glide. Each half is ONE element that shrinks/grows and greys/whitens together
 * (`morph`); nothing fades in under it (the current world's idle dot is hidden while the
 * morph runs — see `place`). All of it is written straight
 * to the DOM (`place`), never through state; it re-runs on the pager's frames, on either
 * scroller's scroll, on a resize, and after every render (an anchor may have moved).
 * Horizontally the map is centred on the viewport; a world pan never moves it.
 *
 * THE WORLD SLIDE. The map is fixed-width columns (COL_PX), one per world, so a column's
 * centre is known without measuring. Every world's idle dot is drawn in place; the world
 * row's "here" mark and the cards dot are ONE layer each that
 * TRANSLATES to the current world's column (`translateX(index · COL_PX)`, SLIDE_MS) — so
 * changing worlds slides the pill across, never jumps (sideways it MOVES; only the page
 * change morphs). The slide is a CSS transition on the layer's transform; the morph writes
 * the overlays' width/opacity, so the transition never smooths — and lags — the drag.
 * Instant under reduced motion.
 *
 * LOOK. Round 8px dots; the pill (`ACTIVE_W_PX`) in full cue ink (`skyInk`, white under
 * the time-of-day wash); every other dot — places you are NOT — is that ink at
 * `IDLE_OPACITY`. ⚠️ An opacity tint, not a framework token — the framework has no
 * "white, dimmed" tier for ink on a sky. Every mark spreads `ROUND_CORNERS`: the app-wide
 * `corner-shape: superellipse` (index.css) would otherwise square a circle off into a
 * squircle and give the pill flattened ends. The world row sits inside the platform's
 * cast shadow on a phone (owner's call, 2026-12-13).
 *
 * TAPPABLE. A tap goes to the dot's place: another world's dot pans there (`onSelect` →
 * the page's `goTo`, any distance, from either page — the cards page pans with the scene);
 * the cards dot glides down to the cards page (`onCards`); on the cards page the current
 * world's dot glides back up to the tower (`onTower`). The dot you are on does nothing.
 * With the world arrows gone this is the non-swipe way across (keyboard, accessibility).
 * Hit areas are the whole column × row cell, not the drawn 8px. Boxless, like the other
 * sky cues, so an exception to the app-wide outline rule (CLAUDE.md § Buttons & cards).
 *
 * Depended on by: DeckTowerPage.tsx.
 * Referenced by docs: DECK_TOWER.md § "Worlds".
 */

/** The dot's diameter, px. */
const DOT_PX = 8;
/** "You are here": the pill, px. */
const ACTIVE_W_PX = 20;
/** One world's column, px: the pill plus a little air, so dot centres sit this far apart. */
const COL_PX = 28;
/** Gap (px) between the tower copy's cards-dot row and the top of the footer bar. */
export const WORLD_DOTS_FOOTER_GAP_PX = 2;
/** Each row's height, px — a dot's tap height, and the distance between the two rows' dots. */
const ROW_PX = 18;
/** The map's full height, px (two rows) — for a caller centring it on a line. */
export const WORLD_DOTS_HEIGHT_PX = 2 * ROW_PX;
/** Places you are not (other worlds, the cards page): the ink at this opacity. */
const IDLE_OPACITY = 0.45;
/** The slide of the pill / cards dot to another world's column. */
const SLIDE_MS = 320;
/** The map's fade (`hidden`). */
const FADE_MS = 200;

interface WorldDotsProps {
    /** The pager's per-frame offset (towerPager → `subscribe`): drives the map's move and the pill's morph. */
    subscribe: (listener: (offsetPx: number) => void) => () => void;
    /** The page settled on (towerPager → `page`): what a tap on the current world's / cards dot does. */
    page: 0 | 1;
    /** The pager's viewport — the map's positioned parent, and the page height t is measured against. */
    frameRef: RefObject<HTMLElement | null>;
    /** The empty box marking the map's top on the tower page (in the tower section). */
    towerAnchorRef: RefObject<HTMLElement | null>;
    /** The empty box marking the map's top on the cards page (in the cards scroller). */
    cardsAnchorRef: RefObject<HTMLElement | null>;
    /** The two pages' scrollers: a scroll moves an anchor, so the map is re-placed. */
    towerScrollerRef: RefObject<HTMLElement | null>;
    cardsScrollerRef: RefObject<HTMLElement | null>;
    /** The worlds on show, left to right (`shownWorlds`). */
    worlds: readonly TowerWorldId[];
    /** The world on screen. */
    current: TowerWorldId;
    /** Pan to a world (the page's `goTo`). */
    onSelect: (world: TowerWorldId) => void;
    /** Glide down to the cards page (the page's `goToCards`). */
    onCards: () => void;
    /** Glide up to the tower page (the pager's `goTo(0)`). */
    onTower: () => void;
    /** Taps off (a pan, deck swap, resize or study is running). */
    disabled: boolean;
    /** Faded out (a study or a deck swap — the platform is not where it was). */
    hidden: boolean;
    /** The ink: `ISO.white` under the time-of-day wash. Default unwashed. */
    color?: string;
}

/** One drawn mark: an 8px round dot, or the pill. Centred in its parent cell. */
const Mark: React.FC<{ width: number; opacity: number; color: string; className: string }> = ({ width, opacity, color, className }) => (
    <Box
        component="span"
        className={className}
        sx={{
            display: "block",
            width,
            height: DOT_PX,
            // Half the height, so the 8px dot is a circle and the pill's ends are
            // semicircles; ROUND_CORNERS keeps them truly round.
            borderRadius: `${DOT_PX / 2}px`,
            ...ROUND_CORNERS,
            backgroundColor: color,
            opacity,
        }}
    />
);

/** A cell's box: one column wide, one row tall, its mark centred. */
const CELL_SX = { width: COL_PX, height: ROW_PX, display: "flex", alignItems: "center", justifyContent: "center" } as const;

/**
 * A morphing mark (the world "here" mark, the cards dot): centred in its cell, round-ended
 * like every mark. Width and opacity are `place`'s (the morph) — they start at the pill so
 * the first paint before `place` is the tower's look.
 */
const HERE_MARK_SX = {
    position: "absolute",
    left: "50%",
    top: "50%",
    transform: "translate(-50%, -50%)",
    width: ACTIVE_W_PX,
    height: DOT_PX,
    borderRadius: `${DOT_PX / 2}px`,
    ...ROUND_CORNERS,
    pointerEvents: "none",
} as const;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Write a morphing mark at share `k`: 1 = the pill (20px, full ink), 0 = an ordinary dot
 * (8px, IDLE_OPACITY) — it shrinks into a circle AND turns grey together, one element, so
 * there is no second dot inside it to show an edge.
 */
function morph(el: HTMLElement | null, k: number): void {
    if (!el) return;
    el.style.width = `${(DOT_PX + (ACTIVE_W_PX - DOT_PX) * k).toFixed(2)}px`;
    el.style.opacity = (IDLE_OPACITY + (1 - IDLE_OPACITY) * k).toFixed(3);
}

const WorldDots: React.FC<WorldDotsProps> = ({
    subscribe,
    page,
    frameRef,
    towerAnchorRef,
    cardsAnchorRef,
    towerScrollerRef,
    cardsScrollerRef,
    worlds,
    current,
    onSelect,
    onCards,
    onTower,
    disabled,
    hidden,
    color = ISO.white,
}) => {
    const mapRef = useRef<HTMLDivElement>(null);
    /** The two marks the pager morphs (`place`): the world row's "here" mark, and the cards dot. */
    const worldHereRef = useRef<HTMLSpanElement>(null);
    const cardsHereRef = useRef<HTMLSpanElement>(null);
    /** The world row's idle dots by world — the current one is hidden while its "here" mark morphs. */
    const idleDotRefs = useRef(new Map<TowerWorldId, HTMLSpanElement | null>());
    const currentRef = useRef(current);
    currentRef.current = current;
    const offsetRef = useRef(0);
    const shown = worlds.length >= 2;

    // Place the map between its two anchors and morph the pill across, for the pager's offset now.
    // Reads refs only (stable), so the listeners below never need re-binding.
    const place = useCallback(() => {
        const map = mapRef.current;
        const frame = frameRef.current;
        const towerAnchor = towerAnchorRef.current;
        const cardsAnchor = cardsAnchorRef.current;
        if (!map || !frame || !towerAnchor || !cardsAnchor) return;
        const frameRect = frame.getBoundingClientRect();
        const t = clamp01(-offsetRef.current / (frameRect.height || 1));
        // The anchors' screen y's (relative to the viewport) — each already carries its own
        // page's scroll and the track's offset.
        const towerY = towerAnchor.getBoundingClientRect().top - frameRect.top;
        const cardsY = cardsAnchor.getBoundingClientRect().top - frameRect.top;
        const y = towerY + (cardsY - towerY) * t;
        map.style.transform = `translate3d(-50%, ${y.toFixed(2)}px, 0)`;
        map.style.visibility = "visible";
        // THE MORPH (not a move): the world's pill shrinks into a circle and turns grey as the
        // cards dot grows into the pill and turns white, both by t, simultaneously. Each is ONE
        // element; nothing fades in under it (owner, 2026-12-13 — an idle dot showing through
        // a half-faded pill drew a visible edge). So the current world's own idle dot is
        // hidden for the whole morph (0 < t < 1). At the ends: on the tower the opaque pill
        // covers it; on the cards page the "here" mark (now an idle-looking dot) is hidden and
        // the idle dot shown instead — identical pixels — so the world row stands still when a
        // world change on the cards page slides only the cards row's pill.
        const morphing = t > 0 && t < 1;
        const worldMark = worldHereRef.current;
        morph(worldMark, 1 - t);
        if (worldMark && t >= 1) worldMark.style.opacity = "0";
        morph(cardsHereRef.current, t);
        idleDotRefs.current.forEach((el, id) => {
            if (el) el.style.opacity = morphing && id === currentRef.current ? "0" : "";
        });
    }, [frameRef, towerAnchorRef, cardsAnchorRef]);

    // The pager's frames (a drag, a glide).
    useEffect(
        () =>
            subscribe((offsetPx) => {
                offsetRef.current = offsetPx;
                place();
            }),
        [subscribe, place]
    );
    // Either page's scroll moves its anchor; a resize moves both (coalesced to a frame).
    useEffect(() => {
        if (!shown) return;
        let raf = 0;
        const schedule = () => {
            if (raf) return;
            raf = requestAnimationFrame(() => {
                raf = 0;
                place();
            });
        };
        // A scroll is placed in its own event, not a frame later: scroll events already
        // arrive once per frame, and a frame's lag would let the map trail its page.
        const scrollers = [towerScrollerRef.current, cardsScrollerRef.current].filter((el): el is HTMLElement => !!el);
        scrollers.forEach((el) => el.addEventListener("scroll", place, { passive: true }));
        const frame = frameRef.current;
        const resize = frame && typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
        if (frame && resize) resize.observe(frame);
        return () => {
            if (raf) cancelAnimationFrame(raf);
            scrollers.forEach((el) => el.removeEventListener("scroll", place));
            resize?.disconnect();
        };
    }, [shown, place, frameRef, towerScrollerRef, cardsScrollerRef]);
    // After every render: the scene may have refit (a deck swap, a resize), moving an anchor.
    useLayoutEffect(() => {
        if (shown) place();
    });

    if (!shown) return null;
    const onCardsPage = page === 1;
    const index = Math.max(0, worlds.indexOf(current));
    // The X slide to the current world's column (the pill and the cards dot).
    const slide = {
        transform: `translateX(${index * COL_PX}px)`,
        transition: prefersReducedMotion() ? undefined : `transform ${SLIDE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
    };
    return (
        <Box
            ref={mapRef}
            className="deck-tower-page__world-dots"
            role="group"
            aria-label="Places"
            sx={{
                position: "absolute",
                zIndex: 2,
                // Placed by `place` (transform); hidden until its first placement.
                top: 0,
                left: "50%",
                visibility: "hidden",
                width: worlds.length * COL_PX,
                height: WORLD_DOTS_HEIGHT_PX,
                opacity: hidden ? 0 : 1,
                pointerEvents: hidden ? "none" : undefined,
                transition: `opacity ${FADE_MS}ms ease-out`,
            }}
        >
            {/* THE WORLD ROW — a cell per world: its idle dot and its tap target. */}
            <Box className="deck-tower-page__world-dots-row" sx={{ position: "absolute", left: 0, top: 0, display: "flex" }}>
                {worlds.map((id) => {
                    const active = id === current;
                    const worldHere = active && !onCardsPage;
                    return (
                        <ButtonBase
                            key={id}
                            className={`deck-tower-page__world-dot${worldHere ? " deck-tower-page__world-dot--here" : ""}`}
                            aria-label={active ? `Back up to the ${TOWER_WORLDS[id].name} tower` : `${TOWER_WORLDS[id].name} world`}
                            aria-current={worldHere || undefined}
                            // Another world: pan there. The current one: from the cards page,
                            // back up to its tower; on the tower, nothing (you are here).
                            onClick={() => (!active ? onSelect(id) : !worldHere && onTower())}
                            disabled={disabled}
                            disableRipple
                            sx={CELL_SX}
                        >
                            <Box
                                component="span"
                                ref={(el: HTMLSpanElement | null) => {
                                    idleDotRefs.current.set(id, el);
                                }}
                                sx={{ display: "flex" }}
                            >
                                <Mark className="deck-tower-page__world-dot-mark" width={DOT_PX} opacity={IDLE_OPACITY} color={color} />
                            </Box>
                        </ButtonBase>
                    );
                })}
            </Box>

            {/* THE WORLD "HERE" MARK — the pill over the current world's column, sliding with
                it to another world's column (CSS transition). Its width and opacity are
                written per frame by `place` (the morph). Not a tap target. */}
            <Box className="deck-tower-page__world-dots-here" aria-hidden sx={{ ...CELL_SX, position: "absolute", left: 0, top: 0, pointerEvents: "none" }} style={slide}>
                <Box component="span" ref={worldHereRef} className="deck-tower-page__world-dots-here-mark" sx={HERE_MARK_SX} style={{ backgroundColor: color }} />
            </Box>

            {/* THE CARDS DOT — the current world's cards page, in the row under it, sliding
                with the world. One morphing mark: an ordinary dot on the tower, the pill on
                the cards page (the morph's other half). */}
            <ButtonBase
                className={`deck-tower-page__cards-dot${onCardsPage ? " deck-tower-page__cards-dot--here" : ""}`}
                aria-label="Go down to your cards"
                aria-current={onCardsPage || undefined}
                onClick={() => !onCardsPage && onCards()}
                disabled={disabled}
                disableRipple
                sx={{ ...CELL_SX, position: "absolute", left: 0, top: ROW_PX }}
                style={slide}
            >
                <Box component="span" ref={cardsHereRef} className="deck-tower-page__cards-dot-here-mark" sx={HERE_MARK_SX} style={{ backgroundColor: color }} />
            </ButtonBase>
        </Box>
    );
};

export default WorldDots;
