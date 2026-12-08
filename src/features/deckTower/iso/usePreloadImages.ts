import { useEffect, useRef } from "react";

/**
 * usePreloadImages — fetch these image URLs ahead of drawing them, so an SVG `<image>`
 * mounted later finds them in the browser's cache and paints on its first frame instead of
 * popping in. Each URL is fetched once per mount; the loaders are held until unmount so a
 * fetch is not dropped mid-flight.
 *
 * Users: IsoCardSweep, IsoCardLaunch (the icons of the cards about to fly). Docs:
 * docs/ISO_ART_FRAMEWORK.md § "IsoCardSweep" → "Faces".
 */
export function usePreloadImages(hrefs: readonly (string | null | undefined)[]): void {
    const seen = useRef(new Set<string>());
    const loaders = useRef<HTMLImageElement[]>([]);
    const key = hrefs.filter(Boolean).join("\n");
    useEffect(() => {
        for (const href of key ? key.split("\n") : []) {
            if (seen.current.has(href)) continue;
            seen.current.add(href);
            const img = new Image();
            img.decoding = "async";
            img.src = href;
            loaders.current.push(img);
        }
    }, [key]);
    useEffect(() => () => void (loaders.current = []), []);
}
