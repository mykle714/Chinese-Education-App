import { dimetricView, makeCameraProjector } from "../deckTower/iso/camera";
import { VIEW_PITCH, type Projector, type Pt3 } from "../deckTower/iso/geometry";

/**
 * carriedTilt — the 2D → iso turn of acp's carried card, as pure math.
 *
 * A card dragged off the dock turns from flat (tilt 0: facing the viewer, at its dock size)
 * to fully iso (tilt 1: exactly the bins' fixed view, at the decks' card size) as a function
 * of the POINTER'S HEIGHT only, so dragging back down flattens it again. The in-between is a
 * real camera move (iso/camera.ts), not a blend of two matrices: the card spins, tips back
 * and its thickness grows into view.
 *
 * Layer: feature logic, no React. Depended on by CarriedCard.tsx and SortBins.tsx.
 * Docs: docs/SORT_CARDS_REQUIREMENTS.md § 5.3 (the carried card).
 */

/**
 * The shortest pointer travel the whole turn may take, scene px. A card grabbed by its top
 * edge starts close to the platforms; without a floor its turn would be a snap.
 */
export const MIN_TILT_TRAVEL = 40;

/**
 * The tilt (0–1) of a card picked up at `startY` with the pointer now at `y`; it is fully
 * iso at `fullY`, higher up the screen (all scene px, y down). Smoothstep, so the turn
 * starts and lands gently. Rounded, so sub-visible changes do not re-render.
 */
export function carriedTiltAt(y: number, startY: number, fullY: number): number {
    const travel = Math.max(MIN_TILT_TRAVEL, startY - fullY);
    const t = Math.min(1, Math.max(0, (startY - y) / travel));
    return Math.round(t * t * (3 - 2 * t) * 1000) / 1000;
}

/** The gap between the pointer and the bottom edge of the held card, client px: clears a fingertip. */
export const HELD_CLEARANCE_PX = 24;

/**
 * How far above the pointer a held card's centre sits, so the finger never covers it: half
 * the card's drawn height plus `clearance`. The height eases from the flat card's to the
 * iso card's with `tilt`, so the gap holds through the turn (all scene px).
 */
export function carriedRaise(tilt: number, flatHeight: number, isoHeight: number, clearance: number): number {
    return (flatHeight + (isoHeight - flatHeight) * tilt) / 2 + clearance;
}

/**
 * The projector for a card at `tilt`, with world point `target` (its face's centre) landing
 * on (0, 0). `unit` is the bins' projector unit; `flatScale` is px per world unit at tilt 0.
 * The scale blends geometrically, as the Deck Tower's dive does (towerCamera.ts).
 */
export function carriedProjector(tilt: number, unit: number, flatScale: number, target: Pt3): Projector {
    const iso = dimetricView(unit, target);
    return makeCameraProjector({
        ...iso,
        yaw: iso.yaw * tilt,
        pitch: VIEW_PITCH * tilt,
        scale: flatScale * Math.pow(iso.scale / flatScale, tilt),
        screen: { x: 0, y: 0 },
    });
}
