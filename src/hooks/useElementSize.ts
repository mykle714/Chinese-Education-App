import { useLayoutEffect, useState } from "react";

/** Which box to report. */
export type ElementSizeBox =
    /** offsetWidth / offsetHeight: border box (padding + border + scrollbar included). */
    | "border"
    /** clientWidth / clientHeight: padding box (no border, no classic scrollbar). */
    | "client";

export interface ElementSize {
    w: number;
    h: number;
}

/**
 * Layout size, NOT `getBoundingClientRect`: the rect includes ancestor transforms (the
 * card camera's scale, a page's slide-in), and every caller sizes things in the element's
 * OWN px. An element that is not an HTMLElement (an outer `<svg>`) has no offset size and
 * no border, so its client size is its box.
 */
function readSize(el: Element, box: ElementSizeBox): ElementSize {
    if (box === "border" && el instanceof HTMLElement) return { w: el.offsetWidth, h: el.offsetHeight };
    return { w: el.clientWidth, h: el.clientHeight };
}

/**
 * useElementSize — an element's layout size, kept current with a ResizeObserver. Returns a
 * CALLBACK ref to attach and the size, `null` until the element is attached and measured.
 *
 * A callback ref rather than a ref object, so an element that mounts LATER than its owner
 * (a rack shown only once the game is live, a dock shown once the first pack arrives) or is
 * swapped for another is still measured. The first measurement happens before paint (the
 * ref's state update and this layout effect both run synchronously in the commit), so the
 * first painted frame can already use it. No-op resizes keep the previous object, so an
 * observer tick never costs a re-render.
 *
 * To also keep the element (e.g. for hit-testing), wrap the returned ref in your own
 * callback ref that stores the element and then calls this one.
 *
 * Layer: shared hook (src/hooks).
 * Callers: TowerMasteryPanel (`BarOutline`, the mastery bar's G2 outline path),
 * NotebookWordBar, WritingGridBoard, SentenceTilesGamePage (the rack), AddCardsPage (the
 * on-deck dock), useAnimatedHeight. Docs: docs/designGuidelines.md § "G2 corners".
 */
export function useElementSize<T extends Element>(box: ElementSizeBox = "border"): [(el: T | null) => void, ElementSize | null] {
    // The element as STATE (the setter is the callback ref): attaching or swapping it
    // re-runs the effect below, which is what a ref object cannot do.
    const [el, setEl] = useState<T | null>(null);
    const [size, setSize] = useState<ElementSize | null>(null);

    useLayoutEffect(() => {
        if (!el) {
            setSize(null);
            return;
        }
        const read = () => {
            const next = readSize(el, box);
            setSize((prev) => (prev && prev.w === next.w && prev.h === next.h ? prev : next));
        };
        read();
        if (typeof ResizeObserver === "undefined") return;
        const observer = new ResizeObserver(read);
        observer.observe(el);
        return () => observer.disconnect();
    }, [el, box]);

    return [setEl, size];
}
