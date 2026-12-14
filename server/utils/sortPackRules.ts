/**
 * Authoring rules for sort packs and the acp supply. Two rules live here:
 *   1. MULTI-card packs hold short words only (below).
 *   2. Some words are never offered by acp at all — `ACP_EXCLUDED_WORDS`, at the end.
 *
 * Rule 1 (docs/SORT_PACKS_IMPLEMENTATION.md § "Multi-card packs hold short words only"):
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

// ─── Words acp never offers ────────────────────────────────────────────────────

/**
 * Words the add cards page (acp) never offers for sorting, per language, each with the
 * dd that earned it a place here.
 *
 * WHY. A sort card asks "do you know this word?" by showing its dd (the default sense's
 * lead gloss). For these grammatical words the dd is grammar jargon — 吗 "question
 * particle", 儿 "retroflex suffix" — which a learner cannot meaningfully sort. Their
 * data is deliberately left as it is: the function sense IS the word's dominant use (the
 * 2026-11-17 bound-form review lowered 儿/子 "child / son" to 3 as compound-only), so
 * the fix is to keep them out of the sort supply, not to re-rank their senses
 * (decided 2026-12-13, docs/DEFINITION_CLUSTERS.md § "Grammatical defaults").
 *
 * WHERE IT APPLIES. Every machine-chosen acp supply read, via `acpExcludedWords`:
 * `StarterPacksDAL.findSupplyRows` (fallback singles), `findQuickMarkPage`,
 * `countDiscoverable` (the progress bar total), `findDiscoverableByWords` (the
 * provisional "sort these cards" hand-off) and the provisional lending pick
 * (`ProvisionalCardService`, which must only lend words acp can later offer —
 * docs/DISCOVER_FLOW.md § "Card supply gate"). Hand-authored sort packs are NOT
 * filtered at serve time: an authored pack must simply never hold one of these words,
 * and `server/scripts/validate-sort-packs.ts` reports it as a violation.
 *
 * ADDING A WORD. The zh clusterer prints a `⚠ CLUSTER REVIEW` line when a newly
 * clustered word's default sense is a grammatical-function sense and the word is not
 * listed here (`chinese/lib/grammaticalDefault.js`). Judge the dd; add the word if it
 * reads as jargon.
 *
 * LAYER: pure domain rule (no I/O).
 */
export const ACP_EXCLUDED_WORDS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  zh: {
    了: 'completion particle',
    吗: 'question particle',
    呢: 'sentence particle',
    得: 'degree particle',
    被: 'passive voice marker',
    来着: 'past-event particle',
    则个: 'emphatic particle',
    第: 'ordinal prefix',
    阿: 'familiar name prefix',
    斯: 'foreign name sound',
    洛: 'transliteration use',
    儿: 'retroflex suffix',
    子: 'noun suffix',
    巴: 'noun-forming suffix',
    士: 'honorific',
    姆: 'used in 保姆[bao3 mu3]',
    把: 'marks the object (disposal 把)',
  },
};

/** The words acp never offers in `language` (empty for a language with no list). */
export function acpExcludedWords(language: string): string[] {
  return Object.keys(ACP_EXCLUDED_WORDS[language] ?? {});
}

/** True when acp must never offer `word` in `language`. */
export function isExcludedFromAcp(word: string, language: string): boolean {
  return Object.prototype.hasOwnProperty.call(ACP_EXCLUDED_WORDS[language] ?? {}, word);
}
