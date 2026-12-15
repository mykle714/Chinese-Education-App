import React from "react";
import TesterCycleChip from "./TesterCycleChip";
import { useGhostHourPin, type GhostHourPin } from "../../timeOfDay/ghostHour";

/**
 * GhostToggle — the FEATURE-TESTER cycle chip (TesterCycleChip) under the Deck Tower's
 * header that pins the ghost hour (src/timeOfDay/ghostHour.ts): "Ghost: Auto" (the device
 * clock, 03:00–05:00) → On (every pawn is a ghost) → Off. Takes effect at once, on the
 * tower's pawns and the flp's hint pawn (docs/ISO_ART_FRAMEWORK.md § "IsoPawn" → "Ghost").
 *
 * Layer: page-private component (feature module `src/features/deckTower`). It draws the chip;
 * the pin lives in ghostHour.ts. The page mounts it only while `useTestingFeatures()` is on.
 *
 * Depends on: TesterCycleChip.tsx, ghostHour.ts. Depended on by: DeckTowerPage.tsx.
 */

const OPTIONS: readonly { value: GhostHourPin; label: string }[] = [
    { value: "auto", label: "Auto" },
    { value: "on", label: "On" },
    { value: "off", label: "Off" },
];

const GhostToggle: React.FC = () => {
    const [pin, setPin] = useGhostHourPin();
    return (
        <TesterCycleChip
            classBase="deck-tower-page__ghost-hour"
            name="Ghost"
            ariaLabel="Ghost pawns (feature testing)"
            options={OPTIONS}
            value={pin}
            onChange={setPin}
        />
    );
};

export default GhostToggle;
