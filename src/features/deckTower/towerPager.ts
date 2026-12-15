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
 * (`settleMsFor`). Momentum never moves a page: a fling stops at the end. The cards cue
 * glides there with `goTo`; the up plate and the footer's Flashcards tab climb with `up`.
 *
 * THE CARDS PAGE ALWAYS OPENS AT ITS TOP: settling on the tower resets the cards scroller's
 * scrollTop to 0 (`settle`), so its scroll position is never carried across a visit to the tower.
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
/** The glide for a tap (the cards cue, the up plate), ms. */
export const PAGE_GLIDE_MS = 520;
/** A release's settle: never shorter or longer than these, ms. */
const SETTLE_MIN_MS = 180;
const SETTLE_MAX_MS = 420;
/** The up plate's glide back to the top of the cards grid, ms. */
const GRID_TOP_GLIDE_MS = 450;
/** Frames the grid glide keeps the scroller's overflow held `hidden`, at 0, after it lands (`up`). */
const GRID_TOP_HOLD_FRAMES = 3;
/** Frames after the hold is released in which a scroller that jumped back off its top is put at 0 again (`up`). */
const GRID_TOP_RECHECK_FRAMES = 3;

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
    /** The cards page's own scroller (the up plate glides it to its top). */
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
    /** The cards page's up plate: to the top of the grid, and from there to the tower. */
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
    /** Whether the grid glide (`up`, down in the grid → the grid's top) is running. */
    const gridGliding = useRef(false);
    /** The page the glide in flight (`animating`) is heading to. */
    const animTarget = useRef<TowerPage>(0);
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
            // Arriving on the tower, the cards page (now off screen) goes back to its top, so
            // the next move down — a swipe, the cards cue or a world's cards dot — always lands
            // on the top of the grid, never where the learner last left it (owner, 2026-12-13).
            // Every way up passes through here, including the world dots' jump from deep in the
            // grid, which skips the grid glide `up` plays.
            if (to === 0) {
                cancelAnimationFrame(gridGlide.current);
                gridGliding.current = false;
                const cards = cardsScrollerRef.current;
                if (cards) {
                    cards.style.overflowY = ""; // release a grid glide's hold, should one be cut short
                    cards.scrollTop = 0;
                }
            }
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
            animTarget.current = to;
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
                // A tap while its own climb is still under way is ignored (owner, 2026-12-13): a
                // second tap mid-glide would otherwise restart the grid glide, or — landing on a
                // grid already near its top — skip straight on up to the tower; mid-way up to the
                // tower it would restart that glide from where it stands.
                if (gridGliding.current || (animating.current && animTarget.current === 0)) return;
                const cards = cardsScrollerRef.current;
                if (!cards || cards.scrollTop <= 1) {
                    animateTo(0, PAGE_GLIDE_MS, easeInOutCubic);
                    return;
                }
                // Down in the grid: glide its own scroll back to the top first.
                //
                // MID-FLING (owner, 2026-12-14: a tap while the grid coasted only stopped it,
                // and never went to the top). The scroller's overflow is held `hidden` for the
                // whole glide, which ends the momentum, but the browser can still apply the
                // momentum's last position a frame or more AFTER the hold, and on releasing the
                // hold it can put the scroller back where the momentum stopped. Either one
                // overwrites the glide. So the glide:
                //   1. waits one frame after the hold, then reads where the scroller actually
                //      stopped (`from`), and glides from there, not from the tap-time offset;
                //   2. writes every frame (a stray momentum write is overwritten next frame);
                //   3. keeps the hold, at 0, for `GRID_TOP_HOLD_FRAMES` frames after the glide;
                //   4. releases the hold, and if the scroller has jumped back off its top, puts
                //      it at 0 again in the frames after (nothing scrolls it once momentum is over).
                // The same path serves the up plate and the footer's Flashcards tab.
                cancelAnimationFrame(gridGlide.current);
                cards.style.overflowY = "hidden";
                gridGliding.current = true;
                const reduced = prefersReducedMotion();
                let from = -1;
                let start = 0;
                let holdLeft = GRID_TOP_HOLD_FRAMES;
                let checksLeft = GRID_TOP_RECHECK_FRAMES;
                const recheck = () => {
                    // The hold is released: a scroller that jumped back off its top goes to 0 again.
                    if (cards.scrollTop > 1) cards.scrollTop = 0;
                    if (--checksLeft > 0) gridGlide.current = requestAnimationFrame(recheck);
                    else gridGliding.current = false;
                };
                const tick = (now: number) => {
                    if (from < 0) {
                        // The first frame after the hold: the momentum has stopped; read where.
                        from = cards.scrollTop;
                        start = now;
                    }
                    const u = reduced ? 1 : Math.min(1, (now - start) / GRID_TOP_GLIDE_MS);
                    cards.scrollTop = from * (1 - easeInOutCubic(u));
                    if (u < 1 || --holdLeft > 0) {
                        gridGlide.current = requestAnimationFrame(tick);
                        return;
                    }
                    cards.style.overflowY = ""; // an inline "" defers to the sx value
                    gridGlide.current = requestAnimationFrame(recheck);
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
