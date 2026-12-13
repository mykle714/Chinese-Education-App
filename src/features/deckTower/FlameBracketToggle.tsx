import React from "react";
import TesterCycleChip from "./TesterCycleChip";
import { useFlameBracketPin, type FlameBracketPin } from "../../minutePoints/flameBracketOverride";

/**
 * FlameBracketToggle — the FEATURE-TESTER cycle chip (TesterCycleChip) under the Deck Tower's
 * header that pins the header badge's minute-points flame to one progress bracket:
 * "Flame: Live" (today's real minutes) → Empty (the unlit grey flame, gauge drained) →
 * Orange (3–9m) → Blue (10–19m, two tone) → Purple (20–59m, three tone, sparking) → Gold (60m+, four tone, rayed, glinting). See docs/MINUTE_POINTS_SYSTEM.md § "Bracketed progress" → "Tester override".
 *
 * The pin is a look only: the count, the fill and minute points stay real. It holds on every
 * page's header (the badge is app-wide) until set back to Live, and is per device.
 *
 * Layer: page-private component (feature module `src/features/deckTower`). It draws the chips;
 * the pin lives in src/minutePoints/flameBracketOverride.ts, read by MinutePointsFireBadge.
 * The page mounts it only while `useTestingFeatures()` is on (the store re-checks that gate).
 *
 * Depends on: TesterCycleChip.tsx, flameBracketOverride.ts. Depended on by: DeckTowerPage.tsx.
 */

const OPTIONS: readonly { value: FlameBracketPin; label: string }[] = [
    { value: "live", label: "Live" },
    { value: "empty", label: "Empty" },
    { value: "lit", label: "Orange" },
    { value: "bright", label: "Blue" },
    { value: "blazing", label: "Purple" },
    { value: "radiant", label: "Gold" },
];

const FlameBracketToggle: React.FC = () => {
    const [pin, setPin] = useFlameBracketPin();
    return (
        <TesterCycleChip
            classBase="deck-tower-page__flame-bracket"
            name="Flame"
            ariaLabel="Header flame bracket (feature testing)"
            options={OPTIONS}
            value={pin}
            onChange={setPin}
        />
    );
};

export default FlameBracketToggle;
