import React from "react";
import TesterCycleChip from "./TesterCycleChip";
import type { TimeOfDayOverride } from "./useTimeOfDay";

/**
 * TimeOfDayToggle — the FEATURE-TESTER cycle chip under the Deck Tower's header that
 * pins the sky to one time of day: "Sky: Auto" → Day → Night (a multi-state toggle,
 * TesterCycleChip)
 * (docs/DECK_TOWER.md § "Time of day" → "Tester toggle").
 *
 * Layer: page-private component (feature module `src/features/deckTower`). It draws and
 * reports taps; useTimeOfDay owns the override and its per-device storage. The page
 * mounts it only for `users.isFeatureTester` accounts (migration 178).
 *
 * Depends on: TesterCycleChip.tsx. Depended on by: DeckTowerPage.tsx.
 */

const OPTIONS: readonly { value: TimeOfDayOverride; label: string }[] = [
    { value: "auto", label: "Auto" },
    { value: "day", label: "Day" },
    { value: "night", label: "Night" },
];

interface TimeOfDayToggleProps {
    value: TimeOfDayOverride;
    onChange: (v: TimeOfDayOverride) => void;
}

const TimeOfDayToggle: React.FC<TimeOfDayToggleProps> = ({ value, onChange }) => (
    <TesterCycleChip
        classBase="deck-tower-page__time-of-day"
        name="Sky"
        ariaLabel="Time of day (feature testing)"
        options={OPTIONS}
        value={value}
        onChange={onChange}
    />
);

export default TimeOfDayToggle;
