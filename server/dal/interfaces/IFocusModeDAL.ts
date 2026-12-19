import type { MasteryWorldId, TypedMarkHistory } from '../../contracts/wire.js';

/**
 * Focus mode's persisted state for one (user, language) — docs/FOCUS_MODE.md § 2.
 *
 * `timezone` rides along (from `users.timezone`) because every focus decision is keyed
 * on the learner's 04:00-local streak day, and fetching it separately would be a second
 * round trip on every pool/loop request.
 */
export interface FocusState {
  timezone: string;
  focusWorlds: MasteryWorldId[];
  focusEndedNotices: MasteryWorldId[];
}

/** One world's pinned daily set. */
export interface FocusSnapshot {
  /** YYYY-MM-DD, the 04:00-local streak day the set was taken on. */
  streakDate: string;
  vetIds: number[];
}

/**
 * The fields focus mode reads off a vet row: enough to band it, cool it and queue it
 * (`barCategory`, `barCooldownRemainingMs`, `rankCardQueue`).
 *
 * The two ease keys come from the det (DICT_JOIN) and are only read by
 * `listWorldCards` — the one read that is ranked. `listCardsByIds` leaves them absent.
 */
export interface FocusCardRow {
  id: number;
  typedMarkHistory: TypedMarkHistory | undefined;
  writingMastery: number | null;
  /** det difficulty band — the stale tier's ease key on core/reading. */
  difficulty?: number | null;
  /** det maxCharStrokeCount (migration 179) — the stale tier's ease key on writing. */
  maxCharStrokeCount?: number | null;
}

/** Raw face data for one card (IFocusModeDAL → `listCardFaceRows`). */
export interface FocusCardFaceRow {
  id: number;
  entryKey: string;
  pronunciation: string | null;
  /** det `definitions[0]`. */
  definition: string | null;
  definitionClusters: Array<{ sense?: string | null; glosses?: string[] | null; frequencyScore?: number | null; reading?: string | null }> | null;
  selectedSense: string | null;
  /** The first icon of the card's own layout, else the det default icon; null for none. */
  iconId: string | null;
}

/**
 * Data access for focus mode. LAYER: DAL — all of the feature's SQL, none of its rules
 * (those are in services/FocusModeService.ts).
 */
export interface IFocusModeDAL {
  /** The (user, language)'s focus state. A missing user_languages row reads as all-off. */
  getState(userId: string, language: string): Promise<FocusState>;

  /** Add or remove one world from "focusWorlds" (upserting the user_languages row). */
  setWorldOn(userId: string, language: string, world: MasteryWorldId, on: boolean): Promise<void>;

  /**
   * The server's own switch-off: removes `world` from "focusWorlds" AND queues its popup
   * in "focusEndedNotices", in one statement.
   */
  endWithNotice(userId: string, language: string, world: MasteryWorldId): Promise<void>;

  /** Drop the given worlds from "focusEndedNotices" (the client showed their popups). */
  clearNotices(userId: string, language: string, worlds: MasteryWorldId[]): Promise<void>;

  /** The world's stored snapshot, whatever day it was taken on; null if none. */
  getSnapshot(userId: string, language: string, world: MasteryWorldId): Promise<FocusSnapshot | null>;

  /**
   * Store `vetIds` as the world's set for `streakDate` — UNLESS a set for that same day is
   * already stored, in which case the stored one wins and is returned. That makes two
   * concurrent first-of-the-day requests agree on one set instead of the later one
   * silently replacing the set the earlier one already served.
   */
  claimSnapshot(
    userId: string,
    language: string,
    world: MasteryWorldId,
    streakDate: string,
    vetIds: number[]
  ): Promise<FocusSnapshot>;

  /**
   * Append `addIds` to the world's set for `streakDate` (docs/FOCUS_MODE.md § 3a), but only
   * while the stored set is still exactly `expectedIds`. Returns false, changing nothing,
   * when it is not: a concurrent request already extended it.
   */
  extendSnapshot(
    userId: string,
    language: string,
    world: MasteryWorldId,
    streakDate: string,
    expectedIds: number[],
    addIds: number[]
  ): Promise<boolean>;

  /**
   * Every card the world could deal, with what banding and cooling need: the SORTED cards
   * on core/reading; on writing the writing deck (dal/shared/writingDeck.ts) — single
   * characters of sorted words, which may include VIRTUAL rows (negative ids, no vet row
   * yet). A virtual id must go through `materializeWritingIds` before it is stored.
   */
  listWorldCards(userId: string, language: string, world: MasteryWorldId): Promise<FocusCardRow[]>;

  /**
   * The same fields for exactly these ids, still limited to the world's population (a
   * card removed since is gone).
   */
  listCardsByIds(userId: string, language: string, world: MasteryWorldId, ids: number[]): Promise<FocusCardRow[]>;

  /**
   * What these cards' faces print, unresolved (the service picks the sense): headword,
   * pinyin column, det definitions and sense clusters, the learner's sense pick and the
   * card's main icon id. Same population rule as `listCardsByIds`; order not guaranteed.
   */
  listCardFaceRows(userId: string, language: string, world: MasteryWorldId, ids: number[]): Promise<FocusCardFaceRow[]>;

  /**
   * Replace the virtual writing-deck ids (negative) in `ids` with real hidden character
   * rows, creating them; real ids pass through, order kept (writingDeck.ts →
   * `materializeWritingIds`).
   */
  materializeWritingIds(userId: string, ids: number[]): Promise<number[]>;
}
