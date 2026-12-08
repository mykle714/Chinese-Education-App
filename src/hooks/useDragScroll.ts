import { useEffect, type RefObject } from "react";

export interface DragScrollOptions {
  /**
   * The container is a PAGER (`scroll-snap-type: x mandatory`, one page per
   * `clientWidth`) rather than a free-running strip.
   *
   * Two things have to change for a mouse drag on such a container:
   *   1. mandatory snap fights an imperative `scrollLeft` — the browser re-snaps
   *      mid-gesture and the page never follows the cursor — so snap is switched off
   *      for the duration of the drag and restored once it has settled;
   *   2. with snap off, nothing settles the release, so the drag commits itself:
   *      past `PAGE_COMMIT_RATIO` of a page it advances, otherwise it springs back.
   *
   * A paged drag never moves more than ONE page: the pan is clamped to ±1 page while
   * the button is down, and the release commits at most one step — no momentum, however
   * far the cursor travels (the touch counterpart is `scroll-snap-stop: always`).
   */
  paged?: boolean;
  /**
   * The width of one page for a `paged` drag. Defaults to the container's `clientWidth`
   * (a full-width pager); pass the snap step for a card carousel whose snap points sit
   * one card apart (`ReadingGamesCarousel`: card width + gap).
   */
  pageWidth?: number;
  /**
   * Which way a mouse drag pans. `"x"` (default) is a horizontal strip; `"both"` is a 2-D
   * field that scrolls on both axes (the Sentence Tiles board, docs/SENTENCE_TILES_GAME.md).
   * Ignored by a `paged` drag, which is always horizontal.
   */
  axis?: "x" | "both";
}

/** Fraction of a page a paged drag must cover to turn the page instead of springing back. */
const PAGE_COMMIT_RATIO = 0.25;

/**
 * How long the post-release smooth scroll is given before mandatory snap is put back.
 * Re-arming snap while that scroll is still in flight teleports it to the target.
 */
const SNAP_RESTORE_MS = 400;

/**
 * Adds desktop click-and-drag panning (horizontal, or both axes with `axis: "both"`) to a
 * scrollable container. Touch/trackpad
 * input already scrolls natively (the container sets touchAction: 'pan-x'); this only wires up
 * mouse drag, which browsers don't provide for free. A capture-phase click listener swallows
 * the click that would otherwise fire on mouseup after a drag, so dragging over a card doesn't
 * also trigger its onClick.
 *
 * Pass `{ paged: true }` for a scroll-snap pager (see `DragScrollOptions`). A descendant
 * marked `data-drag-scroll="off"` never starts a pan (it owns its own drag).
 */
export function useDragScroll(ref: RefObject<HTMLElement | null>, options: DragScrollOptions = {}): void {
  const { paged = false, pageWidth, axis = "x" } = options;
  // A pager only ever pans horizontally.
  const panY = axis === "both" && !paged;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let isDown = false;
    let dragged = false;
    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let startScrollTop = 0;
    // The container's authored snap rule, parked while a paged drag is in flight.
    let parkedSnapType = "";
    let snapRestoreTimer: ReturnType<typeof setTimeout> | undefined;

    /** Put the authored `scroll-snap-type` back once the release scroll has settled. */
    const restoreSnap = () => {
      el.style.scrollSnapType = parkedSnapType;
    };

    const onMouseDown = (e: MouseEvent) => {
      // Primary button only — a right/middle press must not start a pan.
      if (e.button !== 0) return;
      // A child that runs its own drag gesture opts out with `data-drag-scroll="off"` (the
      // Sentence Tiles board's unsent tiles, which are dragged between squares, not panned).
      if (e.target instanceof Element && e.target.closest('[data-drag-scroll="off"]')) return;
      isDown = true;
      dragged = false;
      startX = e.pageX;
      startY = e.pageY;
      startScrollLeft = el.scrollLeft;
      startScrollTop = el.scrollTop;
      if (paged) {
        // A restore still pending from the previous drag would fire mid-gesture.
        if (snapRestoreTimer) clearTimeout(snapRestoreTimer);
        // Only park the real rule — a second mousedown inside the same drag must not
        // record the "none" we just wrote as if it were the authored value.
        if (el.style.scrollSnapType !== "none") parkedSnapType = el.style.scrollSnapType;
        el.style.scrollSnapType = "none";
      }
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!isDown) return;
      const delta = e.pageX - startX;
      const deltaY = panY ? e.pageY - startY : 0;
      // 4 px of travel (on either panned axis) turns a press into a drag; below that it is a click.
      if (Math.abs(delta) > 4 || Math.abs(deltaY) > 4) {
        dragged = true;
        el.style.cursor = "grabbing";
      }
      if (dragged) {
        // A paged drag is held to one page either side of where it started.
        const width = pageWidth ?? el.clientWidth;
        const pan = paged && width > 0 ? Math.max(-width, Math.min(width, delta)) : delta;
        el.scrollLeft = startScrollLeft - pan;
        if (panY) el.scrollTop = startScrollTop - deltaY;
        e.preventDefault();
      }
    };
    const stopDrag = () => {
      const wasDragging = isDown && dragged;
      isDown = false;
      el.style.cursor = "grab";
      if (!paged) return;
      if (!wasDragging) {
        // A click that never moved: nothing to commit, just un-park the snap rule.
        restoreSnap();
        return;
      }
      const width = pageWidth ?? el.clientWidth;
      if (width > 0) {
        const lastPage = Math.max(0, Math.round(el.scrollWidth / width) - 1);
        const fromPage = Math.round(startScrollLeft / width);
        const travel = el.scrollLeft - startScrollLeft;
        // Commit on travel, not on which half the page ended in: a short deliberate
        // flick should turn the page, and a long drag that stalls should not. Never more
        // than one page — the move handler already clamps the pan to ±1 page.
        const step = Math.abs(travel) > width * PAGE_COMMIT_RATIO ? Math.sign(travel) : 0;
        const target = Math.min(lastPage, Math.max(0, fromPage + step));
        el.scrollTo({ left: target * width, behavior: "smooth" });
      }
      snapRestoreTimer = setTimeout(restoreSnap, SNAP_RESTORE_MS);
    };
    // Capture phase so this runs before the card's own onClick (registered on bubble at React's
    // root) and can swallow the click a drag would otherwise also fire on mouseup.
    const onClickCapture = (e: MouseEvent) => {
      if (dragged) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
      }
    };
    // The sub-cards are anchors (RouterLink), and browsers natively drag an <a>'s URL (and any
    // text/image inside it) on mouse-drag. That native drag-and-drop hijacks the pointer — our
    // mousemove/mouseup panning never regains control (the cursor gets "stuck" dragging a link
    // to drop elsewhere). Cancel dragstart so only our pan logic runs.
    const onDragStart = (e: DragEvent) => e.preventDefault();

    el.style.cursor = "grab";
    el.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", stopDrag);
    el.addEventListener("click", onClickCapture, true);
    el.addEventListener("dragstart", onDragStart);

    return () => {
      if (snapRestoreTimer) clearTimeout(snapRestoreTimer);
      el.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", stopDrag);
      el.removeEventListener("click", onClickCapture, true);
      el.removeEventListener("dragstart", onDragStart);
    };
  }, [ref, paged, pageWidth, panY]);
}
