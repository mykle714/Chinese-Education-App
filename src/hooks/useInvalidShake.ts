import { useCallback, useEffect, useRef, useState } from "react";
import { INVALID_SHAKE_ANIMATION, INVALID_SHAKE_KEYFRAMES } from "../theme/invalidShake";

/**
 * Plays the app's invalid-operation shake (theme/invalidShake) on one element, once per
 * `shake()` call — "no, not that" for a tap or drag the element refuses.
 *
 * Why a nonce + a manual restart rather than toggling the animation on and off: a CSS
 * animation only replays when it is RE-APPLIED. Each `shake()` bumps the nonce, and the
 * effect clears the element's inline animation, forces a reflow (`offsetWidth`), then
 * clears it again, so the `sx` animation starts over even on a rapid second refusal.
 * The animation is `"none"` until the first refusal, so nothing shakes on mount.
 *
 * Use: put `ref` on the element and spread `shakeSx` into its `sx`.
 *
 * Callers: features/discover/AddCardsPage.tsx → `DraggableCard` (drag on a sorted card),
 * features/follows/PersonRow.tsx (`refuseTap`: the viewer's own Follow-board row).
 * Docs: docs/SORT_CARDS_REQUIREMENTS.md § 4.5, docs/FOLLOW_FEATURE.md § "Expand in place".
 */
export function useInvalidShake<T extends HTMLElement = HTMLDivElement>() {
    const ref = useRef<T | null>(null);
    const [nonce, setNonce] = useState(0);

    useEffect(() => {
        const el = ref.current;
        if (nonce === 0 || !el) return;
        el.style.animation = "none";
        void el.offsetWidth;
        el.style.animation = "";
    }, [nonce]);

    const shake = useCallback(() => setNonce((n) => n + 1), []);
    const shakeSx = {
        ...INVALID_SHAKE_KEYFRAMES,
        animation: nonce > 0 ? INVALID_SHAKE_ANIMATION : "none",
    };
    return { ref, shake, shakeSx, hasShaken: nonce > 0 };
}
