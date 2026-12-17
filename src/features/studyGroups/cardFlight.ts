import { CARD_FLY_OUT_MS } from "../flashcards/constants";
import type { SwipeDirection } from "./memberGesture";
import { SEAT_CARD_WIDTH_PX } from "./seatLayout";

/**
 * cardFlight — how a member's swiped card leaves the top of their stack, as the flp's own cards do
 * (FlashCardSection.tsx → TOWER_TUCK_KEYFRAMES): a correct one flies off right and fades, an
 * incorrect one goes out left, then slides in behind the deck. Played backwards for an undo.
 *
 * Layer: feature animation (pure keyframes, plus the one function that plays them).
 * Depended on by: StudyGroupStack.tsx. Pinned by: __tests__/cardFlight.test.ts.
 * Docs: docs/STUDY_GROUPS.md § 3 (Cards), § 4.
 */

/** A correct card's travel, in card widths, and its turn. */
const FLY_OUT_WIDTHS = 2.2;
const FLY_OUT_TURN_DEG = 24;
/** How far an incorrect card goes out: past the deck's edge, so it can change depth unseen. */
const TUCK_OUT_WIDTHS = 1.25;
const TUCK_TURN_DEG = 9;
/** Holds the moving card a hair in front of the top card, so their faces never tie. */
const IN_FRONT_PX = 1;

const pose = (z: number, widths: number, turnDeg: number) =>
    `translateZ(${z}px) translate(${widths * SEAT_CARD_WIDTH_PX}px, 0px) rotate(${turnDeg}deg)`;

/** The card's path from `from`, a 2D transform. `pitch` is the depth from one card to the next, px. */
export function flightPath(direction: SwipeDirection, from: string, pitch: number): Keyframe[] {
    const start = `translateZ(${IN_FRONT_PX}px) ${from}`;
    if (direction === "right") return [{ transform: start, easing: "ease-out" }, { transform: pose(IN_FRONT_PX, FLY_OUT_WIDTHS, FLY_OUT_TURN_DEG) }];
    return [
        { transform: start, easing: "ease-in" },
        { transform: pose(IN_FRONT_PX, -TUCK_OUT_WIDTHS, -TUCK_TURN_DEG), offset: 0.4 },
        { transform: pose(-2 * pitch, -TUCK_OUT_WIDTHS, -TUCK_TURN_DEG), offset: 0.48, easing: "ease-out" },
        // In behind both cards, then up into the second one's place, where it can vanish unseen.
        { transform: pose(-2 * pitch, 0, 0), offset: 0.9 },
        { transform: pose(-pitch, 0, 0), offset: 1 },
    ];
}

/**
 * The fade, for ONE of a slab's `layers`. Fading the whole card would flatten it (see
 * StudyGroupStack), so each layer fades; seen through each other they look more solid than any one
 * of them, and this is the opacity at which together they look evenly faded.
 */
export function layerFade(layers: number): Keyframe[] {
    return [1, 0.75, 0.5, 0.25, 0].map((seen) => ({ opacity: 1 - (1 - seen) ** (1 / layers) }));
}

/** Play it on `card` (the moving element) and its `slab`'s layers. Cancel them all to end it early. */
export function playFlight(
    card: HTMLElement,
    slab: HTMLElement,
    { direction, from, pitch, undo = false }: { direction: SwipeDirection; from: string; pitch: number; undo?: boolean },
): Animation[] {
    const timing: KeyframeAnimationOptions = { duration: CARD_FLY_OUT_MS, direction: undo ? "reverse" : "normal" };
    const flight = [card.animate(flightPath(direction, from, pitch), timing)];
    if (direction === "right") {
        const layers = [...slab.children];
        flight.push(...layers.map((layer) => layer.animate(layerFade(layers.length), timing)));
    }
    return flight;
}
