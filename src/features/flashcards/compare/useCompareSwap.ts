import { useEffect, useLayoutEffect, useRef } from "react";
import { EIP_SHELF_RADIUS_PX } from "../FlashcardsLearnPage/EipShelf";

/**
 * useCompareSwap — the motion between the eip's word face and its compare face
 * (docs/WORD_COMPARE_FEATURE.md § The swap).
 *
 *   BAND   the blue band (ground + everything on it) drops behind the white shelf, then the
 *          orange band rises out from behind it. One after the other.
 *   SHELF  over the same time, the word's tabs slide out to the left while the compare body
 *          slides in from the right. The shelf itself never moves.
 *
 * Going back is the SAME animations run backwards (playbackRate −1), so the two directions
 * cannot drift apart, and a tap mid-swap simply turns the motion around where it stands.
 *
 * WAAPI rather than CSS transitions: the band's travel is measured (it depends on the sheet's
 * height), and reversing a set of animations needs one shared clock. They are cancelled once
 * the phase settles; the resting look is plain markup (InfoCardSection hides the face that is
 * away), so nothing depends on a measurement that a later drag would make stale.
 *
 * Layer: feature hook (src/features/flashcards/compare). Depended on by: useEipCompare.
 */
export type ComparePhase = "closed" | "opening" | "open" | "closing";

const BAND_DROP_MS = 280;
const BAND_RISE_MS = 340;
const SWAP_MS = BAND_DROP_MS + BAND_RISE_MS;
const DROP_EASING = "cubic-bezier(0.5, 0, 0.9, 0.5)";
const RISE_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
const SHELF_EASING = "cubic-bezier(0.6, 0, 0.2, 1)";

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

export function useCompareSwap(phase: ComparePhase, onSettled: () => void) {
    const shelfRef = useRef<HTMLDivElement | null>(null);
    // The moving parts. A band is two elements, because its ground spans the whole sheet (it
    // shows in the shelf's rounded corners) while its content sits in the telescope's frame.
    const eipGroundRef = useRef<HTMLDivElement | null>(null);
    const eipBandRef = useRef<HTMLDivElement | null>(null);
    const eipPaneRef = useRef<HTMLDivElement | null>(null);
    const compareGroundRef = useRef<HTMLDivElement | null>(null);
    const compareBandRef = useRef<HTMLDivElement | null>(null);
    const comparePaneRef = useRef<HTMLDivElement | null>(null);

    const animationsRef = useRef<Animation[]>([]);
    const onSettledRef = useRef(onSettled);
    onSettledRef.current = onSettled;

    // LAYOUT effect: the compare face mounts in the same commit that starts the swap, and the
    // settled face is hidden/unmounted in the commit that ends it. Either way the transforms
    // must change before that commit paints.
    useLayoutEffect(() => {
        const running = animationsRef.current;
        const cancelRunning = () => {
            running.forEach((animation) => animation.cancel());
            animationsRef.current = [];
        };
        if (phase === "open" || phase === "closed") {
            cancelRunning();
            return;
        }
        if (prefersReducedMotion()) {
            cancelRunning();
            onSettledRef.current();
            return;
        }

        const opening = phase === "opening";
        // Mid-swap: carry on from where the motion stands, the other way.
        const startAt = running.length > 0
            ? Math.min(SWAP_MS - 1, Math.max(1, Number(running[0].currentTime ?? 0)))
            : opening ? 0 : SWAP_MS;
        cancelRunning();

        // Far enough that the band's top edge clears the shelf's rounded corners as well.
        const travel = (shelfRef.current?.offsetTop ?? 0) + EIP_SHELF_RADIUS_PX;
        const away = `translateY(${travel}px)`;
        const home = "translateY(0)";
        const turn = BAND_DROP_MS / SWAP_MS;
        const drop: Keyframe[] = [
            { transform: home, offset: 0, easing: DROP_EASING },
            { transform: away, offset: turn },
            { transform: away, offset: 1 },
        ];
        const rise: Keyframe[] = [
            { transform: away, offset: 0 },
            { transform: away, offset: turn, easing: RISE_EASING },
            { transform: home, offset: 1 },
        ];
        const slide = (from: string, to: string): Keyframe[] => [
            { transform: `translateX(${from})`, easing: SHELF_EASING },
            { transform: `translateX(${to})` },
        ];
        const parts: [HTMLElement | null, Keyframe[]][] = [
            [eipGroundRef.current, drop],
            [eipBandRef.current, drop],
            [compareGroundRef.current, rise],
            [compareBandRef.current, rise],
            [eipPaneRef.current, slide("0", "-100%")],
            [comparePaneRef.current, slide("100%", "0")],
        ];
        animationsRef.current = parts.flatMap(([element, keyframes]) => {
            if (!element) return [];
            const animation = new Animation(new KeyframeEffect(element, keyframes, { duration: SWAP_MS, fill: "both" }));
            animation.playbackRate = opening ? 1 : -1;
            animation.currentTime = startAt;
            animation.play();
            return [animation];
        });
        const [clock] = animationsRef.current;
        if (clock) clock.onfinish = () => onSettledRef.current();
        else onSettledRef.current();
    }, [phase]);

    // The panel can be dismissed mid-swap.
    useEffect(() => () => {
        animationsRef.current.forEach((animation) => animation.cancel());
        animationsRef.current = [];
    }, []);

    return { shelfRef, eipGroundRef, eipBandRef, eipPaneRef, compareGroundRef, compareBandRef, comparePaneRef };
}
