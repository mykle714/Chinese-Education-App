import type { SenseCluster } from '../../utils/definitions.js';

/**
 * Data access for the Launch duel (docs/LAUNCH_GAME.md § 5). Reads words; the one write is the
 * hidden `tracked` row a mark needs. Duels themselves are never stored.
 * Implemented by: server/dal/implementations/LaunchDuelDAL.ts. Read by: LaunchDuelService.
 */
export interface LaunchWordRow {
  word1: string;
  /** The first flat definition (the dd of an unclustered entry). */
  definition: string | null;
  definitionClusters: SenseCluster[] | null;
}

export interface ILaunchDuelDAL {
  /** Random discoverable words at one difficulty level. */
  findWordsAtLevel(level: number, maxChars: number, limit: number): Promise<LaunchWordRow[]>;
  /** Words in EVERY given player's sorted cards and Mastered in none of them, shuffled. */
  findSharedLearningWords(userIds: string[], maxChars: number, limit: number): Promise<LaunchWordRow[]>;
  /** The easiest words in NONE of the given players' sorted cards: lowest level, then most common. */
  findEasiestUnknownWords(userIds: string[], maxChars: number, limit: number): Promise<LaunchWordRow[]>;
  /** The player's vet row id for a word, creating a hidden `tracked` row if they have none. */
  ensureWordCard(userId: string, word: string): Promise<number | null>;
}
