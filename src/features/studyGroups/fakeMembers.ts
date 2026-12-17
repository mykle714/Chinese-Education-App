import { useSyncExternalStore } from "react";
import type { StudyGroupMember } from "./memberGesture";
import { STUDY_GROUP_MAX_OTHERS } from "./seatLayout";

/**
 * fakeMembers — the feature-tester pin for how many FAKE members sit in the flp's study
 * group, 0–3 (docs/STUDY_GROUPS.md § 10). Until the room server exists this is the only
 * source of members, so learners see no group at all.
 *
 * Layer: feature store. Written by deckTower/StudyGroupMembersToggle.tsx (the td header) and
 * read by StudyGroupArea.tsx (the flp), which are different trees: hence a module store, like
 * gameBreak/forcedBreak.ts. Kept per device in localStorage. The reader mounts only while
 * `useTestingFeatures()` is on, so a stale value never reaches a learner.
 */
const STORAGE_KEY = "deckTower.fakeStudyGroupMembers";

const FAKE_MEMBERS: readonly StudyGroupMember[] = [
    { id: "fake-1", name: "Priya" },
    { id: "fake-2", name: "Wen" },
    { id: "fake-3", name: "Guest" },
];
/** Every roster by size, built once so a given count always returns the same array. */
const ROSTERS = Array.from({ length: STUDY_GROUP_MAX_OTHERS + 1 }, (_, n) => FAKE_MEMBERS.slice(0, n));

/** A bigger number, such as one kept from when rooms were larger, means a full room. */
const toCount = (n: number) => Math.max(0, Math.min(STUDY_GROUP_MAX_OTHERS, Math.trunc(n) || 0));

function readCount(): number {
    try {
        return toCount(Number(localStorage.getItem(STORAGE_KEY)));
    } catch {
        return 0;
    }
}

let count = readCount();
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function setFakeMemberCount(next: number): void {
    count = toCount(next);
    try {
        localStorage.setItem(STORAGE_KEY, String(count));
    } catch {
        // Storage unavailable: the pin lasts only until the page reloads.
    }
    listeners.forEach((listener) => listener());
}

export function useFakeMemberCount(): number {
    return useSyncExternalStore(subscribe, () => count);
}

/** The fake room's other members, in join order. */
export function useFakeMembers(): readonly StudyGroupMember[] {
    return ROSTERS[useFakeMemberCount()];
}
