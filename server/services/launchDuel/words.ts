import { LAUNCH_TUNING } from '../../contracts/launchDuel.js';
import { ddCollisionKey, resolveDisplayDefinition } from '../../utils/definitions.js';
import type { LaunchWordRow } from '../../dal/interfaces/ILaunchDuelDAL.js';

/**
 * Launch word supply — PURE (docs/LAUNCH_GAME.md § 5).
 *
 * Both players play the same puzzle, so every word uses its DEFAULT sense's dd, never a
 * learner's `selectedSense`. No two words in a duel may read the same: `collisionKeys` holds the
 * exact-dd key, the near-identical meaning group when it has one, and the word itself
 * (docs/GLOSS_CONFUSABILITY.md).
 *
 * Used by: LaunchDuelService (building pools), LaunchDuelRoom (`takeDistinct`).
 */
export interface LaunchWord {
  text: string;
  dd: string;
  collisionKeys: string[];
}

/** The dd key to look up in gloss_meaning_groups. */
export const glossKeyOf = (row: LaunchWordRow): string => ddCollisionKey(row);

/** A dictionary row as a playable word; null when it has no dd or one too long for a block. */
export function toLaunchWord(row: LaunchWordRow, groups: ReadonlyMap<string, number>): LaunchWord | null {
  const dd = resolveDisplayDefinition(row).trim();
  const key = glossKeyOf(row);
  if (!dd || !key || dd.length > LAUNCH_TUNING.maxDdChars) return null;
  const group = groups.get(key);
  return {
    text: row.word1,
    dd,
    collisionKeys: [`word:${row.word1}`, `dd:${key}`, ...(group === undefined ? [] : [`group:${group}`])],
  };
}

/**
 * Take up to `count` words from the FRONT of `pool` that collide with nothing in `used`,
 * recording their keys in `used`. Taken and colliding words both leave the pool.
 */
export function takeDistinct(pool: LaunchWord[], count: number, used: Set<string>): LaunchWord[] {
  const taken: LaunchWord[] = [];
  while (taken.length < count) {
    const word = pool.shift();
    if (!word) break;
    if (word.collisionKeys.some((k) => used.has(k))) continue;
    for (const k of word.collisionKeys) used.add(k);
    taken.push(word);
  }
  return taken;
}

/** Fisher–Yates, returning a new array. */
export function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
