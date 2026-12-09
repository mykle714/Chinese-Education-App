import { COLORS } from "../../theme/colors";
import { ROUND_CORNERS } from "../../theme/corners";
import { FLIGHT_STAGGER_MS, TUCK_MS } from "../../theme/tuckFlight";

/**
 * towerMenuShared — what td's menu row (TowerMenuRow) shares with the header's menu toggle
 * (TowerMenuToggle): the red notification dot both wear, and when the last key's flight
 * into the toggle lands (TowerMenuRow § TUCKING), which the toggle needs to gulp them down
 * and raise a carried-in dot. The flights' own timing and easing are the app-wide tuck
 * motion, src/theme/tuckFlight.ts. Kept out of the component files so
 * each of those exports only its component (Vite fast refresh).
 *
 * Layer: page-private constants (feature module `src/features/deckTower`).
 *
 * Depended on by: TowerMenuRow.tsx, TowerMenuToggle.tsx, DeckTowerPage.tsx.
 * Docs: docs/DECK_TOWER.md § "The menu row".
 */

/** The notification dot's diameter and white ring, px (TowerMenuRow § NOTIFICATIONS). */
const NOTIFY_DOT_PX = 12;
const NOTIFY_RING_PX = 2;
/** How far a key's dot overhangs its top-right corner, px. */
const NOTIFY_KEY_OVERHANG_PX = 4;

/**
 * The notification dot's `sx` (TowerMenuRow § NOTIFICATIONS): the badge red, ringed in white,
 * overhanging the key's top-right corner. Not tappable — it belongs to its key.
 */
export const NOTIFY_DOT_SX = {
    position: "absolute",
    top: -NOTIFY_KEY_OVERHANG_PX,
    right: -NOTIFY_KEY_OVERHANG_PX,
    width: NOTIFY_DOT_PX,
    height: NOTIFY_DOT_PX,
    boxSizing: "border-box",
    borderRadius: "50%", ...ROUND_CORNERS,
    backgroundColor: COLORS.notificationRed,
    border: `${NOTIFY_RING_PX}px solid ${COLORS.white}`,
    pointerEvents: "none",
} as const;

/**
 * When the LAST key of an `itemCount`-key row lands in the toggle, ms after the tap — the
 * moment TowerMenuToggle gulps them down and raises any dot the keys carried in.
 */
export function towerMenuTuckMs(itemCount: number): number {
    return TUCK_MS + Math.max(0, itemCount - 1) * FLIGHT_STAGGER_MS;
}
