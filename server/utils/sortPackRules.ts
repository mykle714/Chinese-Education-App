/**
 * Authoring rules for MULTI-card sort packs (docs/SORT_PACKS_IMPLEMENTATION.md
 * § "Multi-card packs hold short words only").
 *
 * The rule: a pack of 2+ cards may only hold words of at most
 * MULTI_CARD_PACK_MAX_WORD_CHARS characters. acp draws a multi-card pack's mini cards
 * with an enlarged cpcd (smd on the 92px face, sm on the 78px compact face —
 * src/components/miniCardFace.ts → `MINI_CARD_CONTENT_LAYOUT.*Large`), and that size
 * has room for two characters only. A longer word is served on its own, as a
 * single-card pack, where acp shows the big preview card instead.
 *
 * Chinese only. "Characters" are CJK code points; a Spanish headword is almost never
 * under three letters, so applying the rule there would forbid every Spanish pack
 * (Spanish is paused anyway — CLAUDE.md § Multi-Language Support).
 *
 * LAYER: pure domain rule (no I/O). Read by:
 *   - server/scripts/validate-sort-packs.ts → authoring-time violation
 *   - server/services/StarterPacksService.ts → `_hydrateAuthoredPacks` (serve-time guard)
 */

/** The longest word (in characters) a multi-card pack may hold. */
export const MULTI_CARD_PACK_MAX_WORD_CHARS = 2;

/** Languages the rule applies to. */
const SHORT_WORD_RULE_LANGUAGES = new Set(['zh']);

/** Character count by code point, so an astral-plane hanzi counts as one. */
function charCount(word: string): number {
  return [...word].length;
}

/**
 * True when `word` is too long to sit in a multi-card pack of `language`.
 * Always false for a language the rule does not cover.
 */
export function isTooLongForMultiCardPack(word: string, language: string): boolean {
  return SHORT_WORD_RULE_LANGUAGES.has(language) && charCount(word) > MULTI_CARD_PACK_MAX_WORD_CHARS;
}
