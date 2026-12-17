import React from "react";
import TesterCycleChip from "./TesterCycleChip";
import { setFakeMemberCount, useFakeMemberCount } from "../studyGroups/fakeMembers";
import { STUDY_GROUP_MAX_OTHERS } from "../studyGroups/seatLayout";

/**
 * StudyGroupMembersToggle — the FEATURE-TESTER cycle chip (TesterCycleChip) under the Deck
 * Tower's header that seats 0–3 fake members in the flp's study group: "Group: 0" → 1 → 2 → 3.
 * Shows in the next study session (docs/STUDY_GROUPS.md § 10).
 *
 * Layer: page-private component (feature module `src/features/deckTower`). It draws the chip;
 * the count lives in studyGroups/fakeMembers.ts. Mounted only while `useTestingFeatures()` is on.
 *
 * Depends on: TesterCycleChip.tsx, fakeMembers.ts. Depended on by: DeckTowerPage.tsx.
 */
const OPTIONS = Array.from({ length: STUDY_GROUP_MAX_OTHERS + 1 }, (_, n) => ({ value: String(n), label: String(n) }));

const StudyGroupMembersToggle: React.FC = () => (
    <TesterCycleChip
        classBase="deck-tower-page__study-group"
        name="Group"
        ariaLabel="Fake study group members (feature testing)"
        options={OPTIONS}
        value={String(useFakeMemberCount())}
        onChange={(next) => setFakeMemberCount(Number(next))}
    />
);

export default StudyGroupMembersToggle;
