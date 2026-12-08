/**
 * towerScroll — the TOWER page's scroller and its PLATFORM LINE (docs/DECK_TOWER.md
 * § "Scrolling: two pages").
 *
 * The tower scroller is page 0 of td's pager (towerPager.ts). It holds one block:
 *
 *   ┌ TOWER SECTION (`TOWER_SECTION_CLASS`) ┐  the scene svg + the spacer under the slab
 *   │   …sky, a tall tower climbing up…     │  footer. At least one screen tall, the scene
 *   │   platform                            │  pinned to its bottom (`marginTop: auto`).
 *   │   footer spacer                       │
 *   └───────────────────────────────────────┘
 *
 * The PLATFORM LINE is the scrollTop at which the tower section's bottom meets the screen's
 * bottom — the platform resting on the slab footer. Since the cards page moved to its own
 * scroller (2026-12-07) it is simply the scroll's end; the helpers keep the name because
 * every altitude in the page (`climb`, the sky, the resize camera) is measured from it.
 *
 * Layer: feature page logic (src/features/deckTower). Pure DOM reads.
 * Read by: DeckTowerPage (climb, refits, plate tap, resize camera, stack tap, swipe paint),
 * SpaceBackdrop (sky altitude + star parallax).
 */

/** The scene svg's class — IsoScene puts it on the `<svg>`. */
export const TOWER_SCENE_CLASS = "deck-tower-page__scene";
/** The tower section: scene + footer spacer, the tower scroller's one block. */
export const TOWER_SECTION_CLASS = "deck-tower-page__tower-section";

/**
 * The scene svg inside the scroller. Found by class rather than position: the svg is no
 * longer the scroller's direct child (it sits in the tower section), and the scroller
 * also holds a `<style>` whose empty rect would read as "not laid out yet".
 */
export const towerSceneOf = (scroller: Element | null): SVGSVGElement | null =>
    scroller?.querySelector<SVGSVGElement>(`svg.${TOWER_SCENE_CLASS}`) ?? null;

/** The scrollTop that rests the platform on the footer (see the file header). */
export const platformScrollTop = (scroller: HTMLElement): number => {
    const section = scroller.querySelector<HTMLElement>(`.${TOWER_SECTION_CLASS}`);
    // No section yet (first paint): the scroll's end, which is what the line is.
    const sectionH = section ? section.offsetHeight : scroller.scrollHeight;
    return Math.max(0, sectionH - scroller.clientHeight);
};

/**
 * How far above the platform line the view is, px: positive = up the tower, 0 = on the
 * platform. Never negative now — the cards page is its own page (towerPager.ts) — except
 * for a native bounce's sub-pixel overshoot.
 */
export const heightAbovePlatform = (scroller: HTMLElement): number => platformScrollTop(scroller) - scroller.scrollTop;
