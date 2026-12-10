import React, { useMemo } from "react";
import TesterCycleChip from "./TesterCycleChip";
import type { TesterChipOption } from "./TesterChipRow";
import { flpBreakSuiteFor } from "../../games/flpBreak";
import { setForcedBreak, useForcedBreak } from "../flashcards/FlashcardsLearnPage/gameBreak/forcedBreak";
import type { FlpWorld } from "../../../server/contracts/studyMode";
import type { Language } from "../../types";

/**
 * ForcedBreakPicker — the FEATURE-TESTER cycle chip (TesterCycleChip) that pins this
 * world's breaks to one game, opening each visit on one: "Game: Auto" → each game of the
 * world's suite in turn
 * (docs/DECK_TOWER.md § "Forced game breaks", docs/FLP_GAME_BREAKS.md § 10).
 *
 * Layer: page-private component (feature module `src/features/deckTower`). The pin lives in
 * forcedBreak.ts, one per world; this row shows the pin of the world on screen. A game in
 * the world's suite with no break adapter yet is skipped by the cycle, and joins it by
 * itself when its adapter lands.
 *
 * Depends on: TesterCycleChip.tsx, src/games/flpBreak (`flpBreakSuiteFor`), forcedBreak.ts.
 * Depended on by: DeckTowerPage.tsx, which mounts it only for `users.isFeatureTester`.
 */

/** The chip for no pin. A candidate key always holds a ":", so it cannot collide. */
const AUTO = "auto";

interface ForcedBreakPickerProps {
    world: FlpWorld;
    language: Language;
}

const ForcedBreakPicker: React.FC<ForcedBreakPickerProps> = ({ world, language }) => {
    const pin = useForcedBreak(world, true);
    const options = useMemo<TesterChipOption<string>[]>(
        () => [
            { value: AUTO, label: "Auto" },
            ...flpBreakSuiteFor(world, language).map(({ candidate, playable }) => ({
                value: candidate.key,
                label: candidate.game.title,
                disabled: !playable,
            })),
        ],
        [world, language]
    );
    // A pin this suite cannot play (it was set in another language) reads as Auto, which
    // is also how useGameBreak treats it.
    const value = options.some((o) => o.value === pin && !o.disabled) ? (pin as string) : AUTO;

    return (
        <TesterCycleChip
            classBase="deck-tower-page__forced-break"
            name="Game"
            ariaLabel="Force the next card's game (feature testing)"
            options={options}
            value={value}
            onChange={(next) => setForcedBreak(world, next === AUTO ? null : next)}
        />
    );
};

export default ForcedBreakPicker;
