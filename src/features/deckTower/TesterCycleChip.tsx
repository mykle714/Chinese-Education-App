import { Box, ButtonBase } from "@mui/material";
import { TESTER_GROUP_SX, TESTER_ROW_SX, testerChipSx } from "./testerChipStyle";
import { useTesterInline } from "./TesterSharedRow";
import type { TesterChipOption } from "./TesterChipRow";

/**
 * TesterCycleChip — a MULTI-STATE TOGGLE: one feature-tester chip that reads "Name: State"
 * and steps to the next state on each tap, wrapping round to the first. It replaced the
 * one-chip-per-state rows of TimeOfDayToggle, AuroraToggle, BankingAlwaysPlayToggle,
 * ForcedBreakPicker and FlameBracketToggle (user, 2026-12-10), so each tester setting costs one
 * chip rather than a row (docs/DECK_TOWER.md § "Feature-tester rows"). WeatherToggle is the
 * deliberate exception: it has ~20 looks, too many to step through one tap at a time (user,
 * 2026-12-10), so it keeps its one-chip-per-state rows (TesterChipRow).
 *
 * THE FIRST OPTION IS THE DEFAULT (Auto / Live / daily). The chip is the plain frosted chip
 * there, and solid ink on any other state (CLAUDE.md § Buttons & cards — the solid-ink
 * exception), so a pinned override is visible at a glance across the stack.
 *
 * Disabled options are skipped by the cycle (ForcedBreakPicker's games with no break adapter
 * yet). A `value` not among the options reads as the first one.
 *
 * Layer: page-private component (feature module `src/features/deckTower`). It draws and
 * reports taps; the caller owns the value. Inside a TesterSharedRow it renders as an inline
 * group, like TesterChipRow.
 *
 * Depends on: testerChipStyle.ts, TesterSharedRow.tsx, TesterChipRow.tsx (`TesterChipOption`).
 * Depended on by: TimeOfDayToggle.tsx, AuroraToggle.tsx, BankingAlwaysPlayToggle.tsx,
 * ForcedBreakPicker.tsx, FlameBracketToggle.tsx.
 */

interface TesterCycleChipProps<V extends string> {
    /** BEM block: the group is `${classBase}-toggle`, the chip `${classBase}-chip`. */
    classBase: string;
    /** The setting's name, printed before the state ("Sky" → "Sky: Night"). */
    name: string;
    ariaLabel: string;
    /** The states in cycle order; the first is the default. */
    options: readonly TesterChipOption<V>[];
    value: V;
    onChange: (value: V) => void;
}

function TesterCycleChip<V extends string>({ classBase, name, ariaLabel, options, value, onChange }: TesterCycleChipProps<V>) {
    const inline = useTesterInline();
    const foundIndex = options.findIndex((o) => o.value === value);
    const index = foundIndex < 0 ? 0 : foundIndex;
    const current = options[index];
    const overridden = index !== 0;

    // The next ENABLED option after the current one, wrapping; null when it is the only one.
    const nextOption = (() => {
        for (let step = 1; step < options.length; step++) {
            const candidate = options[(index + step) % options.length];
            if (!candidate.disabled) return candidate;
        }
        return null;
    })();

    return (
        <Box className={`${classBase}-toggle`} sx={inline ? TESTER_GROUP_SX : TESTER_ROW_SX}>
            <ButtonBase
                className={`${classBase}-chip${overridden ? ` ${classBase}-chip--overridden` : ""}`}
                aria-label={`${ariaLabel}: ${current?.label ?? ""}. Tap for ${nextOption?.label ?? "no other state"}.`}
                disabled={nextOption === null}
                onClick={() => nextOption && onChange(nextOption.value)}
                sx={testerChipSx(overridden, nextOption === null)}
            >
                {name}: {current?.label}
            </ButtonBase>
        </Box>
    );
}

export default TesterCycleChip;
