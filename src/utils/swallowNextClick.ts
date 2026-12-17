/**
 * swallowNextClick — eat the `click` the browser fires right after a mouse release. A click
 * follows mouseup however far the pointer moved, so a drag that already acted on release would
 * act a second time as a tap.
 *
 * Layer: shared util (DOM). Depended on by: the flp's useWritingFlashcard.tsx (swipe attempts)
 * and useCardsPullDown.ts.
 */
export function swallowNextClick(): void {
    const block = (ev: MouseEvent) => {
        ev.stopPropagation();
        ev.preventDefault();
    };
    window.addEventListener("click", block, { capture: true, once: true });
    // No click followed (the pointer was released elsewhere): drop the blocker.
    window.setTimeout(() => window.removeEventListener("click", block, { capture: true }), 0);
}
