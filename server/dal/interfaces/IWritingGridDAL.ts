import type { TypedMarkHistory } from '../../types/index.js';

/** A character found in the learner's vet words, with its own single-char row (if any). */
export interface WritingGridCharacterRow {
  char: string;
  /** Tone-marked pinyin (det `pronunciation`). */
  pinyin: string | null;
  /** det `definitions[0]` — the legacy dd fallback (server/utils/definitions.ts → resolveDisplayDefinition). */
  definition: string | null;
  /** det `definitionClusters` (sense clusters; null when unclustered). */
  definitionClusters: unknown[] | null;
  /** The character vet row's sense pick (by cluster label); null when none / no row. */
  selectedSense: string | null;
  /** The character's single-character vet row; null when the learner has none yet. */
  cardId: number | null;
  /**
   * The character is in the writing deck: at least one of the learner's SORTED words
   * contains it (dal/shared/writingDeck.ts). Independent of its own row's bucket, and
   * true even with no row yet. False only for a character reached through a lent word.
   */
  ownCard: boolean;
  typedMarkHistory: TypedMarkHistory | null;
}

/** A candidate word for a Superposition board (docs/SUPERPOSITION_GAME.md). */
export interface WritingCandidateWordRow {
  /** The word's vet row. */
  id: number;
  entryKey: string;
  pinyin: string | null;
  definition: string | null;
  definitionClusters: unknown[] | null;
  selectedSense: string | null;
  /**
   * The row is lent (`starterPackBucket = 'provisional'`, docs/PROVISIONAL_CARDS.md): it got
   * here through `extraIds`, never the sorted clause. Superposition marks such a word with the
   * lent hourglass; Writing Grid ignores it.
   */
  lent?: boolean;
}

/**
 * Data access for the Writing Grid game (docs/WRITING_PRACTICE_REWORK.md § 2). zh only.
 */
export interface IWritingGridDAL {
  /**
   * Every distinct Han character in the learner's SORTED vet words (plus the rows in
   * `extraIds` — cards just lent to this board), that has a det row, joined to the
   * character's own single-character vet row when one exists.
   */
  findCandidateCharacters(userId: string, extraIds: number[]): Promise<WritingGridCharacterRow[]>;

  /**
   * The learner's SORTED vet words of 1–4 characters, all of them Han, that have a det row
   * (plus the rows in `extraIds`). Superposition's deal keeps words whole, for its hint rows.
   */
  findCandidateWords(userId: string, extraIds: number[]): Promise<WritingCandidateWordRow[]>;

  /**
   * Superposition's stored tile groups (`dictionaryentries_zh."superpositionGroups"`,
   * migration 180) for each of `chars` that has them: char → stroke indices per tile.
   * Read only while `FEATURE_FLAGS.superpositionStoredGroups` is on.
   */
  findSuperpositionGroups(chars: string[]): Promise<Map<string, number[][]>>;

  /** The `entryKey` of each of the learner's vet rows in `ids` (an flp break's seed words). */
  findEntryKeys(userId: string, ids: number[]): Promise<string[]>;

  /**
   * Ensure each character has a single-character vet row, creating a hidden
   * 'tracked' row where missing (migration 203; never lent). Returns char → row id.
   */
  ensureCharacterRows(userId: string, chars: string[]): Promise<Map<string, number>>;
}
