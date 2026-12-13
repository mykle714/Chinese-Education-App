import { createContext, useContext } from "react";

/**
 * towerSkyFlameKeyline — whether the minute-points flame drawn over the Deck Tower's sky
 * should be allowed its faint white glow (src/minutePoints/FireCount.tsx § THE SCENE GLOW;
 * a white keyline ring until 2026-12-13, hence the name) right now.
 * True while the sky is DAYTIME (night's share of the blend under half, the same split
 * as the tower's card view), because that is when the blue flame disappears into the
 * blue sky. At night the navy sky already sets the flame off, so the glow fades out
 * (user, 2026-12-12: "only during the blue flame during the daytime"). Which bracket
 * gets it (blue only) is MinutePointsFireBadge's call, not this flag's.
 *
 * Provided by DeckTowerPage around its study sessions. Read by the two flame hosts that
 * live inside a session, where the tower's light is not otherwise in reach:
 * TowerStudyHeader and GameBreakChrome. The tower's own header takes the same value as
 * a prop (`MobileTabScreen` → `headerFlameKeyline`).
 *
 * A context, not a field on FlpTowerHost: the host object is memoised per session, and
 * this flips twice a day; the context re-renders only the two readers when it does.
 * It lives here (flashcards), not in deckTower, so the flp keeps no import of the tower.
 *
 * Layer: feature context (src/features/flashcards). Documented in
 * docs/MINUTE_POINTS_SYSTEM.md § "Bracketed progress" → "The sky glow".
 */
export const TowerSkyFlameKeylineContext = createContext(false);

export function useTowerSkyFlameKeyline(): boolean {
    return useContext(TowerSkyFlameKeylineContext);
}
