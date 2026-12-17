/**
 * playReactionFloat — an emoji pops up out of `el`'s place, rises and fades
 * (docs/STUDY_GROUPS.md § 5b). `el` rests at opacity 0, and is centred on its own left edge.
 * A new reaction replaces one still rising.
 *
 * Layer: feature motion helper. Depended on by: StudyGroupStack.tsx (a member's head),
 * StudyGroupReactionButton.tsx (the viewer's own, over the button).
 */
const FLOAT_MS = 1800;
const RISE_PX = 30;

export function playReactionFloat(el: HTMLElement, emoji: string): void {
    el.getAnimations().forEach((animation) => animation.cancel());
    el.textContent = emoji;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const at = (rise: number, scale: number) => `translate(-50%, ${still ? 0 : -rise}px) scale(${still ? 1 : scale})`;
    el.animate(
        [
            { opacity: 0, transform: at(0, 0.3), offset: 0 },
            { opacity: 1, transform: at(8, 1.25), offset: 0.15 },
            { opacity: 1, transform: at(12, 1), offset: 0.3 },
            { opacity: 1, transform: at(22, 1), offset: 0.7 },
            { opacity: 0, transform: at(RISE_PX, 1), offset: 1 },
        ],
        { duration: FLOAT_MS, easing: "ease-out" },
    );
}
