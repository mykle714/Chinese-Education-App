import { useAuth } from "../../AuthContext";
import { HeaderIconButton } from "../../components/PageHeader";
import { useTestingFeaturesSwitch } from "../../hooks/useTestingFeatures";

/**
 * TesterFeaturesToggle — the "Enable testing features" switch as a td header button
 * (owner, 2026-12-08; it used to be a row in Settings → Testing). Sits in PageHeader's right
 * slot (MobileTabScreen `headerExtraActions`), so it lands directly LEFT of the minute-points
 * flame — the menu toggle beside it is absolutely placed at the screen's centre and takes no
 * room in that row (TowerMenuToggle § PLACEMENT).
 *
 * Shown only for a `users.isFeatureTester` account — this is one of the places that reads the
 * account flag directly (docs/FEATURE_TESTING.md § 1). It flips the raw per-device switch;
 * every tester surface still reads the effective value through `useTestingFeatures()`.
 *
 * SKIN. HeaderIconButton's bare glyph (`science`, the old Settings section's icon) in the
 * header's title ink (`color`, td's `skyInk`) so it reads on the sky and on space. On = the
 * filled glyph, off = the outlined one, so the state does not rely on colour alone.
 *
 * Layer: page-private component (feature module `src/features/deckTower`). localStorage via
 * `useTestingFeaturesSwitch`.
 *
 * Depended on by: DeckTowerPage.tsx. Docs: docs/FEATURE_TESTING.md § 2,
 * docs/DECK_TOWER.md § "Feature-tester rows".
 */
export default function TesterFeaturesToggle({ color }: { color: string }) {
    const { user } = useAuth();
    const [on, setOn] = useTestingFeaturesSwitch();
    if (user?.isFeatureTester !== true) return null;
    return (
        <HeaderIconButton
            className="tester-features-toggle"
            icon="science"
            label={on ? "Disable testing features" : "Enable testing features"}
            pressed={on}
            fill={on ? 1 : 0}
            color={color}
            onClick={() => setOn(!on)}
        />
    );
}
