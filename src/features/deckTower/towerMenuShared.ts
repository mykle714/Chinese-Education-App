import { FLIGHT_STAGGER_MS, TUCK_MS } from "../../theme/tuckFlight";

/**
 * towerMenuShared — what td's menu row (TowerMenuRow) shares with the header's menu toggle
 * (TowerMenuToggle): where the notification badge both wear sits, and when the last key's flight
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

/** How far a key's notification badge overhangs its top-right corner, px. */
const NOTIFY_KEY_OVERHANG_PX = 6;

/**
 * Where a key's notification badge sits (TowerMenuRow § NOTIFICATIONS): overhanging the
 * key's top-right corner. The face is the app's one NotificationBadge
 * (src/components/NotificationBadge.tsx). Not tappable — it belongs to its key.
 */
export const NOTIFY_BADGE_POSITION_SX = {
    position: "absolute",
    top: -NOTIFY_KEY_OVERHANG_PX,
    right: -NOTIFY_KEY_OVERHANG_PX,
} as const;

/**
 * When the LAST key of an `itemCount`-key row lands in the toggle, ms after the tap — the
 * moment TowerMenuToggle gulps them down and raises any dot the keys carried in.
 */
export function towerMenuTuckMs(itemCount: number): number {
    return TUCK_MS + Math.max(0, itemCount - 1) * FLIGHT_STAGGER_MS;
}
