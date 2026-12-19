import { CARD_DISMISS_THRESHOLD_VW, CORRECT_WASH, INCORRECT_WASH } from "../constants";

/**
 * How the flp's front card looks at a given drag offset: the one definition shared by the
 * two things that draw it, so they cannot drift apart and make the card jump at lift-off.
 *   - useCardDrag paints it straight onto the DOM on every move (no React render);
 *   - FlashCardSection renders it at rest and at the release point.
 *
 * Layer: feature helper (features/flashcards).
 * Docs: docs/FLP_CARD_GESTURES.md § "Painting the drag".
 */

export interface DragOffset { x: number; y: number }

/** Marks the correct / incorrect wash inside a card, so the drag can find and paint it. */
export const DRAG_WASH_CLASS = "mobile-demo-drag-wash";

/** Sideways travel (amplified px) past which the wash takes its colour and a release dismisses. */
export function dismissThresholdPx(card: HTMLElement | null): number {
    return CARD_DISMISS_THRESHOLD_VW * (card?.offsetWidth ?? window.innerWidth);
}

/** The card's slot: follows the finger, tilts with the sideways travel, fades as it leaves. */
export function dragCardTransform({ x, y }: DragOffset): string {
    return `translate(${x}px, ${y}px) rotate(${x * 0.05}deg)`;
}

export function dragCardOpacity({ x }: DragOffset): number {
    return 1 - Math.abs(x) / 400;
}

/** The green / red wash over the card. */
export function dragWash({ x }: DragOffset, threshold: number): { backgroundColor: string; opacity: number } {
    return {
        backgroundColor: x > threshold ? CORRECT_WASH : x < -threshold ? INCORRECT_WASH : "transparent",
        opacity: Math.min(Math.abs(x) / (threshold * 3), 0.3),
    };
}
