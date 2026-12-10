import React, { useState } from "react";
import TesterCycleChip from "./TesterCycleChip";
import { readBankingAlwaysPlay, writeBankingAlwaysPlay } from "../../minutePoints/dailyBanking/bankingAlwaysPlay";

/**
 * BankingAlwaysPlayToggle — the FEATURE-TESTER cycle chip (TesterCycleChip) under the Deck
 * Tower's header that picks how often the daily banking run plays
 * (docs/DAILY_MINUTE_BANKING.md § 8): "Bank: Daily" (the learner's once-per-streak-day rule)
 * ↔ "Bank: Every visit" (plays on every landing on td, ignoring the server's
 * `bankingPending`).
 *
 * The chip never plays anything itself — leave td and come back to see the run as a
 * learner meets it, on page entry. A run still needs yesterday's minutes > 0.
 *
 * Layer: page-private component (feature module `src/features/deckTower`). It owns the
 * chip's state; the per-device flag lives in `bankingAlwaysPlay.ts` and is read by
 * DailyBankingContext → `useDailyBankingRun`. The page mounts it only for
 * `users.isFeatureTester` accounts (the provider re-checks that gate too).
 *
 * Depends on: TesterCycleChip.tsx, src/minutePoints/dailyBanking/bankingAlwaysPlay.ts.
 * Depended on by: DeckTowerPage.tsx.
 */

type BankingCadence = "daily" | "every-visit";

const OPTIONS: readonly { value: BankingCadence; label: string }[] = [
    { value: "daily", label: "Daily" },
    { value: "every-visit", label: "Every visit" },
];

const BankingAlwaysPlayToggle: React.FC = () => {
    const [cadence, setCadence] = useState<BankingCadence>(() => (readBankingAlwaysPlay() ? "every-visit" : "daily"));
    const handleChange = (next: BankingCadence) => {
        writeBankingAlwaysPlay(next === "every-visit");
        setCadence(next);
    };
    return (
        <TesterCycleChip
            classBase="deck-tower-page__banking"
            name="Bank"
            ariaLabel="Daily banking run cadence (feature testing)"
            options={OPTIONS}
            value={cadence}
            onChange={handleChange}
        />
    );
};

export default BankingAlwaysPlayToggle;
