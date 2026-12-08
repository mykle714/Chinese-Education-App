import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { prefersReducedMotion } from "./iso";
import type { EdgeFollow } from "../../hooks/useScrollEdgeBand";

/**
 * towerPager — td's two PAGES, the tower and the cards page, and the move between them
 * (docs/DECK_TOWER.md § "Scrolling: two pages").
 *
 *   ┌ VIEWPORT (clips) ──────────────────────┐
 *   │ ┌ TRACK (translateY = the pager offset)│
 *   │ │  page 0  TOWER SCROLLER  — its own scroll; its bottom IS the platform
 *   │ │  page 1  CARDS SCROLLER  — its own scroll; its top IS the cards page's top
 *   │ └                                      │
 *   └────────────────────────────────────────┘
 *
 * WHY PAGES, NOT ONE SCROLL (owner, 2026-12-07). The tower and the cards page used to share
 * one native scroller, so the line between them was not a real scroll end, and everything
 * that made it feel like one — a stop pinning flings to the line, a snap zone gliding a
 * resting scroll to one of two lines, overflow-hidden frames to kill momentum — fought the
 * browser's own momentum from JavaScript, a frame late, differently per browser. As two
 * scrollers each page's ends are REAL ends: a fling stops at them natively, and a fresh
 * scroll right after is never locked.
 *
 * THE MOVE BETWEEN THEM is a PULL past the boundary end (useScrollEdgeBand's "follow" mode):
 * the tower scroller's BOTTOM (`towerBottom`) and the cards scroller's TOP (`cardsTop`). The
 * pull moves the track 1:1 under the finger — a drag that reaches the platform and keeps
 * going carries straight on into the cards page, as the one scroll did — and its release
 * commits or springs back (`pageCommits`), the glide carrying on at the release's speed
 * (`settleMsFor`). Momentum never moves a page: a fling stops at the end. The cards cue and
 * the up arrow glide there with `goTo`.
 *
 * THE HEADER moves with the tower page: the track offset is written to td's header layer
 * (title, flame, avatar, tester chips, menu row) as the same `translateY`, so it leaves with
 * the tower and the cards page's own sticky title row stands in its place.
 *
 * Everything per frame is written straight to the DOM (the track's and the header's
 * `transform`), never through state; `page` (state) changes only when a move settles.
 *
 * Layer: feature page logic (src/features/deckTower). Read by: DeckTowerPage (the pager, the
 * header, the edges), CardsCue (`subscribe`, its fade). Docs: docs/DECK_TOWER.md
 * § "Scrolling: two pages" and § "The cards page".
 */

/** Which page is on screen: 0 = the tower, 1 = the cards page. */
export type TowerPage = 0 | 1;

/** A pull this far past the boundary, as a share of the screen, commits the page on release. */
const PAGE_COMMIT_SHARE = 0.25;
/** …or a flick: at least this far … px */
const FLICK_MIN_PX = 24;
/** … still moving on at least this speed at release, px/ms. */
const FLICK_SPEED = 0.45;
/** The glide for a tap (the cards cue, the up arrow), ms. */
export const PAGE_GLIDE_MS = 520;
/** A release's settle: never shorter or longer than these, ms. */
const SETTLE_MIN_MS = 180;
const SETTLE_MAX_MS = 420;
/** The up arrow's glide back to the top of the cards grid, ms. */
const GRID_TOP_GLIDE_MS = 450;

/**
 * Whether a pull released `px` (≥ 0) past the boundary at `speed` px/ms (> 0 = still moving
 * on) commits the page change on a screen `pageH` px tall. Pure, for the tests.
 */
export const pageCommits = (px: number, speed: number, pageH: number): boolean =>
    (px >= pageH * PAGE_COMMIT_SHARE && speed > -FLICK_SPEED) || (px >= FLICK_MIN_PX && speed >= FLICK_SPEED);

/**
 * A release's settle duration, ms: the ease-out cubic starts at 3·distance/duration px/ms, so
 * matching the release `speed` makes the glide carry on at the finger's speed rather than
 * restarting from rest. Clamped; a release at rest takes the longest.
 */
export const settleMsFor = (distance: number, speed: number): number => {
    const v = Math.abs(speed);
    const ms = v > 0.05 ? (3 * distance) / v : SETTLE_MAX_MS;
    return Math.max(SETTLE_MIN_MS, Math.min(SETTLE_MAX_MS, ms));
};

const easeOutCubic = (u: number) => 1 - Math.pow(1 - u, 3);
// (The pull's release passes `moved` — the track's distance from the page it leaves — to
// `pageCommits`, not the raw pull: a pull that grabbed a glide mid-flight starts part-way.)
const easeInOutCubic = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

interface TowerPagerArgs {
    /** The track: both pages, moved together by the pager offset. */
    trackRef: RefObject<HTMLElement | null>;
    /** The cards page's own scroller (the up arrow glides it to its top). */
    cardsScrollerRef: RefObject<HTMLElement | null>;
    /** td's header layer, which rides with the tower page. */
    headerLayerRef: RefObject<HTMLElement | null>;
    /** Whether a pull may move the pages now (not mid-pan, mid-study, under the card view …). */
    enabled: boolean;
}

export interface TowerPager {
    /** The page on screen (state: changes when a move settles). */
    page: TowerPage;
    /** The tower scroller's bottom end (useScrollEdgeBand `bottom`). */
    towerBottom: EdgeFollow;
    /** The cards scroller's top end (useScrollEdgeBand `top`). */
    cardsTop: EdgeFollow;
    /** Glide to a page (the cards cue → 1). */
    goTo: (page: TowerPage) => void;
    /** The cards page's up arrow: to the top of the grid, and from there to the tower. */
    up: () => void;
    /** Re-write the header's offset (after the header layer remounts). */
    syncHeader: () => void;
    /** Be told the offset every frame, px (0 = the tower, −screen = the cards page). */
    subscribe: (listener: (offsetPx: number) => void) => () => void;
}

export function useTowerPager({ trackRef, cardsScrollerRef, headerLayerRef, enabled }: TowerPagerArgs): TowerPager {
    const [page, setPage] = useState<TowerPage>(0);
    const pageRef = useRef<TowerPage>(0);
    const enabledRef = useRef(enabled);
    enabledRef.current = enabled;
    /** The offset on screen, px. */
    const offset = useRef(0);
    const animRaf = useRef(0);
    const animating = useRef(false);
    const gridGlide = useRef(0);
    const listeners = useRef(new Set<(offsetPx: number) => void>());

    // Everything below reads refs only, so the returned object is built once.
    const pager = useMemo(() => {
        const pageH = () => trackRef.current?.clientHeight || window.innerHeight || 1;
        const write = (px: number) => {
            offset.current = px;
            const t = Math.abs(px) < 0.5 ? "" : `translate3d(0, ${px.toFixed(2)}px, 0)`;
            const track = trackRef.current;
            if (track) track.style.transform = t;
            const header = headerLayerRef.current;
            if (header) header.style.transform = t;
            listeners.current.forEach((fn) => fn(px));
        };
        const settle = (to: TowerPage) => {
            animating.current = false;
            pageRef.current = to;
            setPage(to);
        };
        /** Glide the offset to a page over `ms`. */
        const animateTo = (to: TowerPage, ms: number, ease: (u: number) => number) => {
            cancelAnimationFrame(animRaf.current);
            // A glide ends any pull (a tap's glide arriving mid-pull wins; the next move re-grabs).
            pullFrom = null;
            const from = offset.current;
            const target = -to * pageH();
            if (prefersReducedMotion() || Math.abs(target - from) < 1 || ms <= 0) {
                write(target);
                settle(to);
                return;
            }
            animating.current = true;
            const start = performance.now();
            const tick = (now: number) => {
                const u = Math.min(1, (now - start) / ms);
                write(from + (target - from) * ease(u));
                if (u < 1) animRaf.current = requestAnimationFrame(tick);
                else settle(to);
            };
            animRaf.current = requestAnimationFrame(tick);
        };
        /**
         * THE PULL IN PROGRESS: which boundary it is on (the page it leaves), and the offset it
         * started from. A pull may GRAB a glide in flight (owner, 2026-12-07: rapid swipes back
         * and forth were dropped while the last one's glide ran): it stops the glide where it
         * is and carries on from that offset, so `pullBase` is not always a page's rest.
         * It may likewise grab the OTHER boundary's pull while that one has not been released
         * yet (a wheel pull ends `WHEEL_RELEASE_MS` after its last event, or when its momentum
         * is read): the reverse swipe wins, and the pull it took over is `stolen` — its later
         * moves are ignored, and its release only clears the mark. Without that, the old pull
         * would take the track straight back on its next event.
         */
        let pullFrom: TowerPage | null = null;
        let pullBase = 0;
        const stolen: [boolean, boolean] = [false, false];
        /** Mark the other boundary's pull (if one is live) as taken over by `from`'s. */
        const stealFrom = (from: TowerPage) => {
            if (pullFrom !== null && pullFrom !== from) stolen[pullFrom] = true;
        };
        /** A boundary end leaving page `from` for the other one. */
        const boundary = (from: TowerPage): EdgeFollow => {
            const to: TowerPage = from === 0 ? 1 : 0;
            // Page 0's boundary pulls the track UP (negative), page 1's pulls it down.
            const dir = from === 0 ? -1 : 1;
            return {
                // At rest only from the page on screen; mid-glide, or mid-pull on the other
                // boundary, either boundary may grab it.
                ready: () =>
                    enabledRef.current &&
                    (animating.current || pageRef.current === from || (pullFrom !== null && pullFrom !== from)),
                move: (px) => {
                    if (stolen[from]) return;
                    if (pullFrom !== from) {
                        // The pull's first move: take the track over from any glide or other pull.
                        stealFrom(from);
                        cancelAnimationFrame(animRaf.current);
                        animating.current = false;
                        pullFrom = from;
                        pageRef.current = from;
                        pullBase = offset.current;
                    }
                    const h = pageH();
                    write(Math.max(-h, Math.min(0, pullBase + dir * px)));
                },
                release: (_px, speed) => {
                    if (stolen[from]) {
                        stolen[from] = false;
                        return;
                    }
                    if (pullFrom !== from) return;
                    pullFrom = null;
                    const h = pageH();
                    // How far the track now stands from page `from`'s rest — the pull's own travel
                    // plus wherever a grabbed glide had already got to.
                    const moved = Math.abs(offset.current + from * h);
                    const commit = pageCommits(moved, speed, h);
                    const target = commit ? to : from;
                    const distance = Math.abs(-target * h - offset.current);
                    // Committing, the glide carries the release's speed on; springing back it
                    // starts from rest.
                    animateTo(target, settleMsFor(distance, commit ? speed : 0), easeOutCubic);
                },
                commit: () => {
                    if (!animating.current && pageRef.current !== from) return;
                    stealFrom(from);
                    pullFrom = null;
                    animateTo(to, PAGE_GLIDE_MS, easeInOutCubic);
                },
            };
        };
        return {
            towerBottom: boundary(0),
            cardsTop: boundary(1),
            goTo: (to: TowerPage) => {
                if (to === pageRef.current && !animating.current) return;
                animateTo(to, PAGE_GLIDE_MS, easeInOutCubic);
            },
            up: () => {
                const cards = cardsScrollerRef.current;
                if (!cards || cards.scrollTop <= 1) {
                    animateTo(0, PAGE_GLIDE_MS, easeInOutCubic);
                    return;
                }
                // Down in the grid: glide its own scroll back to the top first. The arrow is
                // often tapped mid-fling, so the scroller's overflow is held `hidden` for the
                // glide — momentum would otherwise overwrite its frames.
                cancelAnimationFrame(gridGlide.current);
                const from = cards.scrollTop;
                if (prefersReducedMotion()) {
                    cards.scrollTop = 0;
                    return;
                }
                cards.style.overflowY = "hidden";
                const start = performance.now();
                const tick = (now: number) => {
                    const u = Math.min(1, (now - start) / GRID_TOP_GLIDE_MS);
                    cards.scrollTop = from * (1 - easeInOutCubic(u));
                    if (u < 1) gridGlide.current = requestAnimationFrame(tick);
                    else cards.style.overflowY = ""; // an inline "" defers to the sx value
                };
                gridGlide.current = requestAnimationFrame(tick);
            },
            syncHeader: () => write(offset.current),
            subscribe: (listener: (offsetPx: number) => void) => {
                listeners.current.add(listener);
                listener(offset.current);
                return () => {
                    listeners.current.delete(listener);
                };
            },
            /** Keep the offset on its page through a resize (the page height changed). */
            refit: () => {
                if (!animating.current) write(-pageRef.current * pageH());
            },
            stop: () => {
                cancelAnimationFrame(animRaf.current);
                cancelAnimationFrame(gridGlide.current);
            },
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- refs only
    }, []);

    useEffect(() => {
        window.addEventListener("resize", pager.refit);
        return () => {
            window.removeEventListener("resize", pager.refit);
            pager.stop();
        };
    }, [pager]);

    return useMemo(
        () => ({
            page,
            towerBottom: pager.towerBottom,
            cardsTop: pager.cardsTop,
            goTo: pager.goTo,
            up: pager.up,
            syncHeader: pager.syncHeader,
            subscribe: pager.subscribe,
        }),
        [page, pager]
    );
}
