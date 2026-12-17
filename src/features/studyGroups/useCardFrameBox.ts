import { useEffect, useState } from "react";

/** The card frame's resting box inside the host, px, and the host's own width. */
export interface CardFrameBox {
    top: number;
    left: number;
    /** From the card's bottom edge down to the host's. */
    bottom: number;
    width: number;
    hostWidth: number;
}

/**
 * useCardFrameBox — where the flp card rests inside `hostRef`'s positioned ancestor (the host);
 * null until measured (docs/STUDY_GROUPS.md § 2, § 5a).
 *
 * Reads LAYOUT offsets, not getBoundingClientRect: dragging the cards down for the chat slides
 * them with a transform (useCardsPullDown), and neither the circle nor the chat box may follow.
 *
 * Layer: feature hook. Depended on by: StudyGroupArea.tsx, StudyGroupChat.tsx.
 */
export function useCardFrameBox(
    hostRef: React.RefObject<HTMLElement | null>,
    cardFrameRef: React.RefObject<HTMLElement | null>,
): CardFrameBox | null {
    const [box, setBox] = useState<CardFrameBox | null>(null);

    // A passive effect: the card frame can be a LATER sibling, whose ref is not attached yet
    // when this component's layout effects run on first mount.
    useEffect(() => {
        const frame = cardFrameRef.current;
        const host = hostRef.current?.offsetParent;
        if (!frame || !(host instanceof HTMLElement)) return;
        const measure = () => {
            let top = 0;
            let left = 0;
            for (let el: Element | null = frame; el instanceof HTMLElement && el !== host; el = el.offsetParent) {
                top += el.offsetTop;
                left += el.offsetLeft;
            }
            const next: CardFrameBox = {
                top,
                left,
                bottom: host.clientHeight - top - frame.offsetHeight,
                width: frame.offsetWidth,
                hostWidth: host.clientWidth,
            };
            const keys = Object.keys(next) as (keyof CardFrameBox)[];
            setBox((prev) => (prev && keys.every((key) => prev[key] === next[key]) ? prev : next));
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(host);
        observer.observe(frame);
        // The card moves without resizing when its slot's padding changes; that changes the
        // slot's content box, which is what a ResizeObserver watches by default.
        if (frame.parentElement) observer.observe(frame.parentElement);
        return () => observer.disconnect();
    }, [hostRef, cardFrameRef]);

    return box;
}
