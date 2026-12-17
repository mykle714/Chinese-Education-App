import { IDictionaryDAL } from '../interfaces/IDictionaryDAL.js';
import { dbManager as defaultDbManager, DatabaseManager } from '../base/DatabaseManager.js';
import type { Language, DictionarySearchRanking, DictionaryMatchKind } from '../../types/index.js';
import { DictionaryEntry, DictionaryEntryCreateData, ParticleClassifierEntry, DefinitionCluster } from '../../types/index.js';
import { ValidationError } from '../../types/dal.js';
import { generateShortDefinition, resolveLongDefinition, type LongDefinitionValue, type LongDefinitionSense } from '../../utils/definitions.js';
import { ExampleSentenceDefinitionPronunciationOverride } from '../../types/index.js';
import { getAllSubstrings, buildDictMap, buildExcludeSet, segmentWithDict, buildSegmentMetadata, buildOccurrenceSegmentMetadata, splitHanRuns, SEGMENTATION_MAX_TOKEN_CHARS, RenderedSegmentMeta } from '../shared/segmentString.js';
import { LongDefinitionPart, LongDefinitionCitation } from '../../types/index.js';
import { segmentPinyin } from '../../utils/pinyinSegment.js';
import { parsePinyinQuery, pinyinQueryTokens } from '../../utils/searchSenseMatch.js';
import { dictTableForLanguage, discoverSupplyGate } from '../shared/dictTable.js';
// The required-scripts manifest is the ONE source of truth for "fully enriched"
// (docs/DISCOVER_LAZY_ENRICHMENT.md §5). It lives in the backfill utility layer;
// importing it keeps the request-time candidacy check byte-for-byte identical to the
// worker's. It is plain ESM JS with no types, hence the ts-ignore.
// @ts-ignore — untyped JS module (scripts/backfill utility layer)
import { buildIncompletePredicate } from '../../scripts/backfill/shared/lib/requiredScripts.js';
import { AiDictionaryCacheRow, WordComparisonRow } from '../../types/index.js';
import { sanitizeDocumentContent } from '../../utils/sanitizeContent.js';
import {
  composeDefinitionsBody,
  composeDifficultyBody,
  composeExampleSentenceBody,
  composeFrequencyScoreBody,
  composePartsOfSpeechBody,
  composeSenseFrequencyScoreBody,
} from '../../utils/validationBodyFormat.js';
import {
  ENTRY_LEVEL_VALIDATION_FIELDS,
  NO_APPROVALS,
  PER_SENSE_VALIDATION_FIELDS,
  type EntryApprovalFlags,
  type ValidationField,
} from '../../types/index.js';

/**
 * Every field `enrichFieldApprovalsBatch` resolves in its single pass: the four
 * entry-level ones plus the per-sense ones (migration 139). One list so the fetch
 * and the per-field comparisons below can never fall out of step.
 */
const APPROVAL_FIELDS: readonly ValidationField[] = [
  ...ENTRY_LEVEL_VALIDATION_FIELDS,
  ...PER_SENSE_VALIDATION_FIELDS,
];

/**
 * The raw det columns enrichFieldApprovalsBatch must read fresh to rebuild each
 * entry-level field's approval body. Kept next to the enricher's SELECT so the two
 * stay in step.
 */
interface EntryApprovalRawColumns {
  word1: string;
  partsOfSpeech: string[] | null;
  definitions: string[] | null;
  longDefinition: string | null;
  difficulty: number | null;
  frequencyScore: number | null;
  // Per-sense commonality lives here, not in a column — one approval per cluster
  // (migration 139). Read raw so the freshness rebuild sees today's scores.
  definitionClusters: DefinitionCluster[] | null;
}

// Standard column list for all dictionary SELECT queries
const DICTIONARY_COLUMNS = `
  id, language, script, discoverable, "createdAt",
  word1, word2, pronunciation, "numberedPinyin", tone,
  "partsOfSpeech", "difficulty",
  definitions, "longDefinition", "longDefinitionCitations",
  "definitionClusters",
  breakdown, "breakdownElaboration", synonyms,
  "exampleSentences",
  "matchException",
  "exampleSentenceDefinitionPronunciationOverride",
  "frequencyScore",
  "wordForms"
`.trim();

// Per-language variant of the SELECT list: for columns that exist only on
// `dictionaryentries_zh` we select a typed NULL placeholder so the column list, row shape,
// and mapRowToEntity stay uniform across languages without adding meaningless columns to
// the es table. Same pattern as dictJoin.ts's `dictLateralSelect`.
//
// `definitionClusters` is NOT one of them: it started zh-only (migration 90) but migration
// 123 converged es on the same clustered-sense model (a word's POS/gender homographs became
// clusters inside one row instead of separate rows), so es must read the real column —
// NULLing it here silently hid every Spanish sense cluster on the det-direct read path.
function dictionaryColumns(language: string | null | undefined): string {
  if (language === 'es') {
    // `longDefinitionCitations` (migration 126) is zh-only: es long definitions carry no
    // Han runs, so the parts splitter never produces a `foreign` part to attach one to.
    // `breakdownElaboration` (migration 133) is zh-only too: the breakdown note.
    return DICTIONARY_COLUMNS
      .replace('"longDefinitionCitations",', 'NULL::jsonb AS "longDefinitionCitations",')
      .replace('"breakdownElaboration",', 'NULL::text AS "breakdownElaboration",');
  }
  return DICTIONARY_COLUMNS;
}

/**
 * Index a citation list (dictionaryentries_zh."longDefinitionCitations", migration 126, or
 * word_comparison_cache.citations, migration 127) by its Chinese run text, for O(1) lookup
 * while assembling `longDefinitionParts`.
 *
 * Defensive about the column's contents: it is model-authored JSONB, so non-array values,
 * non-object elements, and blank/missing `zh`/`en` are skipped rather than trusted. A
 * duplicated `zh` keeps the FIRST translation (the generator is told to emit each run once).
 * Returns null for an empty/absent list so callers can skip the per-run lookup entirely.
 */
function buildCitationMap(citations: LongDefinitionCitation[] | null | undefined): Map<string, string> | null {
  if (!Array.isArray(citations) || citations.length === 0) return null;
  const map = new Map<string, string>();
  for (const citation of citations) {
    if (!citation || typeof citation !== 'object') continue;
    const { zh, en } = citation;
    if (typeof zh !== 'string' || typeof en !== 'string') continue;
    if (!zh.trim() || !en.trim() || map.has(zh)) continue;
    map.set(zh, en.trim());
  }
  return map.size > 0 ? map : null;
}

// Shared relevance tiebreak for every "list of det rows" query: shortest word1 first, then
// highest commonality ("frequencyScore", 1–5), then lowest difficulty (1–6, HSK level for zh —
// an HSK 1 word outranks an equally common HSK 4 one), then alphabetical. NULLS LAST on both
// scores so unenriched (not-yet-discoverable) rows sink below enriched ones. Kept as one constant
// so the query sites below (findByWord1, findMultipleByWord1, searchByWord1 and its
// `english-first` window) can't drift apart.
// Referenced by: docs/DICTIONARY_NUMBERED_PINYIN_SEARCH.md § "The shared bucket ladder" (Ties within a bucket).
const RELEVANCE_ORDER_BY = `LENGTH(word1), "frequencyScore" DESC NULLS LAST, difficulty ASC NULLS LAST, word1`;

/**
 * EVERY sense of an entry as one searchable blob, parentheticals stripped.
 *
 * ⚠️ THIS USED TO BE `definitions->>0` — THE FIRST SENSE ONLY — AND THAT WAS A BUG (fixed
 * 2026-09-09). The justification on record was that the search should only match text the
 * result card actually displays. That stopped being true: `src/components/DictionaryEntryRow.tsx`
 * renders every sense (`resolveSearchRowView` → `definitions`, through
 * `src/utils/definitionUtils.ts` → `joinDefinitionList`), i.e. ALL senses. So the card
 * showed 我 as "I; me; my" while a search for "me" could not find it — `definitions[0]` is "I".
 * Worse, the search DID return 咱 "I or me" and 麿 "I, me", whose first gloss happens to carry
 * the word: it found the obscure pronouns and missed the one every learner wants.
 *
 * The scale of the gap: 3,225 of the 4,224 discoverable zh rows (76%) carry more than one
 * sense, averaging 2.67 — roughly 63% of the corpus's meanings were unreachable.
 *
 * Cast through `::text` rather than unnesting because this runs in the WHERE, against every
 * row in the table: measured on dev over 114,768 zh rows, `::text` finds the identical row set
 * as an `EXISTS`/`jsonb_array_elements_text` lateral at about a third of the cost (533ms vs
 * 1549ms for five terms, against 320ms for the old first-gloss-only clause). The JSON
 * punctuation it leaves behind (`["`, `", "`) is harmless: matching is `\y`-anchored, so a
 * multi-word term cannot bridge two array elements — `["I", "me"]` does not contain `I me`.
 */
const STRIPPED_ALL_GLOSSES = `regexp_replace(definitions::text, '\\s*\\([^)]*\\)', '', 'g')`;

/**
 * Predicate: does ANY single sense of the entry, normalized, equal the (already normalized)
 * term bound to `param`? This is the `english-first` ladder's bucket-0 test.
 *
 * It must unnest rather than reuse `STRIPPED_ALL_GLOSSES`, because "complete" is an EQUALITY
 * on one sense — 我 is a complete match for "me" precisely because one of its senses IS "me",
 * which no test against the concatenated blob could express. The cost is acceptable here and
 * not in the WHERE: an ORDER BY expression is evaluated only over rows that already matched,
 * typically hundreds rather than the whole table.
 *
 * Each element is also split on `'; '` before comparison, mirroring `generateShortDefinition`
 * (server/utils/definitions.ts) so that "complete" agrees with how the dd is built. Only 18 zh
 * rows have a `'; '` inside a single element (从来's "never; always"), but the split is free and
 * without it those senses would be invisible to the equality.
 */
function completeGlossMatch(param: string): string {
  return anyNormalizedSense(`= ${param}`);
}

/**
 * Predicate: does ANY single sense of the entry, normalized as in `completeGlossMatch`, START
 * with the term as a whole word — "long life", "long-term" for "long", but not "longevity"
 * (`param` is `^<escaped term>\y`). The ladder's "English starts with" bucket (3), added
 * 2026-10-29: it splits the old partial-English bucket into a sense that LEADS with the term
 * (ranked above partial pinyin) and one that merely contains it (the "other" tail).
 */
function prefixGlossMatch(param: string): string {
  return anyNormalizedSense(`~ ${param}`);
}

/**
 * SQL for one sense normalized for an EQUALITY test against an English term: parentheticals
 * stripped, lowercased, trimmed, trailing punctuation removed (`GLOSS_TRAILING_PUNCT_SQL`),
 * and a leading grammatical marker ("to ", "the ", …) removed. The term side gets the same
 * treatment in JS (`normalizeEnglishTerm`).
 * Shared by the search ladder (`anyNormalizedSense`) and the Reader's batch English lookup
 * (`findCompleteEnglishMatches`) so "this sense IS the term" means the same thing in both.
 */
function normalizedSenseSql(senseExpr: string): string {
  return `regexp_replace(
                      regexp_replace(
                        btrim(lower(regexp_replace(${senseExpr}, '\\s*\\([^)]*\\)', '', 'g'))),
                        '${GLOSS_TRAILING_PUNCT_SQL}', ''
                      ),
                      '${GLOSS_LEADING_MARKER_SQL}', ''
                    )`;
}

/** EXISTS over the entry's senses (split on `'; '`, parentheses and a leading marker stripped, lowercased). */
function anyNormalizedSense(test: string): string {
  return `EXISTS (
              SELECT 1
              FROM jsonb_array_elements_text(definitions) AS d,
                   LATERAL regexp_split_to_table(d, '; ') AS sense
              WHERE ${normalizedSenseSql('sense')} ${test}
            )`;
}

/**
 * Leading grammatical markers ignored when testing a gloss for a COMPLETE English match.
 *
 * A CC-CEDICT gloss carries the English marker a headword does not: 吃 is *"to eat"*, not
 * *"eat"*, and 说 is *"to say"*. 648 of the 4,224 discoverable zh rows have a `to `-prefixed
 * first gloss and another 123 lead with an article. Testing raw equality would therefore drop
 * the single best answer for every verb into the "incomplete" bucket, behind partial matches
 * like 饱 "to eat till full" — the opposite of what the ranking is for.
 *
 * Stripped from BOTH sides, so a learner who types "to eat" and one who types "eat" get the
 * same bucket. Longest alternatives first: Postgres ARE alternation is leftmost-longest for
 * the whole match, but spelling it out costs nothing and does not depend on that.
 */
const GLOSS_LEADING_MARKERS = ['to', 'the', 'an', 'a'] as const;
const GLOSS_LEADING_MARKER_SQL = `^(${GLOSS_LEADING_MARKERS.join('|')})\\s+`;
const GLOSS_LEADING_MARKER_JS = new RegExp(`^(?:${GLOSS_LEADING_MARKERS.join('|')})\\s+`);

/**
 * Trailing punctuation ignored when testing a gloss for a COMPLETE English match.
 *
 * CC-CEDICT marks interrogatives with a question mark: 哪里 / 哪儿 are *"where?"*, 什么 is
 * *"what?"*, 为什么 *"why?"*. Testing raw equality dropped every one of them, so the Reader's
 * keycap fell through to whatever unenriched row happened to carry the bare word — "where" →
 * 焉 yān, "what" → 神马, "why" → 为毛 (found 2026-11-21). A trailing ellipsis goes too
 * ("how could ...?" → "how could"). Stripped from BOTH sides, like the leading markers.
 */
const GLOSS_TRAILING_PUNCT_SQL = `\\s*[?!.…]+$`;
const GLOSS_TRAILING_PUNCT_JS = /\s*[?!.…]+$/;

/**
 * The term side of the complete-English test: trimmed, trailing punctuation and a leading
 * grammatical marker removed — the JS mirror of `normalizedSenseSql`. Case is left to the
 * caller (both callers already lowercase).
 */
function normalizeEnglishTerm(term: string): string {
  return term.trim().replace(GLOSS_TRAILING_PUNCT_JS, '').replace(GLOSS_LEADING_MARKER_JS, '');
}

/**
 * How many rows `english-first` takes from EACH bucket before falling back to plain bucket
 * order — the "interleaved head".
 *
 * Straight bucket order has a failure mode at the top of a small strip: a term with dozens of
 * complete-English matches fills every visible slot with bucket 0, and the learner never learns
 * that a complete PINYIN reading of what they typed exists at all. Taking a couple from each
 * bucket first guarantees that every reading of the term is represented in the first handful of
 * results; after the head, the ladder resumes exactly as before and no row is lost or
 * duplicated — the head is a re-ORDERING of the same rows, not a separate query.
 *
 * ⚠️ Applies to `english-first` ONLY — built for Immersive World's hint tray (removed 2026-11-09, archived — docs/ARCHIVED_FEATURES.md); no caller today.
 * `relevance` — the dictionary page and the Community search bar — does not take the windowed
 * query path at all.
 */
const HINT_HEAD_PER_BUCKET = 2;

/**
 * Parse a numbered-pinyin search query (e.g. "jian4 shen1") into a Postgres regex matched
 * against the numberedPinyin column (space-separated syllables; neutral-tone syllables carry
 * no digit at all — see server/scripts/backfill/chinese/backfill-numbered-pinyin.js). Per
 * syllable: "0"/"5" means neutral tone (matched as the bare base), no digit means "any tone"
 * (base with an optional 1–4 digit), and 1–4 means that exact tone. Each token ends in a `\y`
 * word-boundary so a syllable match can't bleed into a longer one sharing the same prefix (e.g.
 * "shen" any-tone must not match "sheng1", and neutral "shen0" must not match "shen1" — digits
 * count as word characters, so without the boundary an optional/absent digit would just let the
 * regex consume whatever digit followed). Anchored at the start only (a "starts with" match,
 * consistent with the other search paths' prefix semantics), so a query can name a leading
 * subset of a multi-syllable word's syllables.
 *
 * Returns null — falling back to the existing word1/pronunciation/definitions search — if any
 * token isn't syllable-shaped, or if no token carries an explicit digit (otherwise a plain
 * multi-word phrase like "to work out" would be misread as an all-any-tone pinyin query).
 */
function buildNumberedPinyinPattern(searchTerm: string): string | null {
  return buildTokenPinyinPattern(searchTerm.trim().split(/\s+/).filter(Boolean), true);
}

/**
 * Build the numberedPinyin regex from an array of already-separated syllable tokens (each a base
 * optionally suffixed with a tone digit 0–5). Shared by the direct numbered-pinyin path (via
 * buildNumberedPinyinPattern, `requireDigit = true`) and the spaceless-pinyin clause
 * (docs/DICTIONARY_AI_FALLBACK_SEARCH.md), which passes tilings from `segmentPinyin` with
 * `requireDigit = false` — those tokens are already confirmed valid pinyin, so an all-any-tone
 * (digit-free) query is legitimate rather than an ambiguous English phrase.
 *
 * Returns null if any token isn't syllable-shaped, or if `requireDigit` is set and no token
 * carries an explicit tone digit.
 */
function buildTokenPinyinPattern(tokens: string[], requireDigit: boolean): string | null {
  if (tokens.length === 0) return null;

  let hasExplicitDigit = false;
  const tokenPatterns: string[] = [];
  for (const token of tokens) {
    const match = /^([a-zü]+)([0-5])?$/.exec(token);
    if (!match) return null;
    const [, base, digit] = match;
    const escapedBase = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (digit === undefined) {
      tokenPatterns.push(`${escapedBase}[1-4]?\\y`); // any tone
    } else if (digit === '0' || digit === '5') {
      hasExplicitDigit = true;
      tokenPatterns.push(`${escapedBase}\\y`); // neutral tone: no digit in the column
    } else {
      hasExplicitDigit = true;
      tokenPatterns.push(`${escapedBase}${digit}\\y`); // exact tone
    }
  }

  if (requireDigit && !hasExplicitDigit) return null;
  return `^${tokenPatterns.join('\\s+')}`;
}

// Cap on the syllable tilings `buildSpacelessPinyinPattern` folds into one regex. Mirrors
// `segmentPinyin`'s own MAX_TILINGS; real queries produce one to a handful.
const MAX_SPACELESS_TILINGS = 50;

/**
 * The spaceless-pinyin clause (docs/DICTIONARY_AI_FALLBACK_SEARCH.md § "Spaceless pinyin"):
 * tile each whitespace-separated token of the term into pinyin syllables (`segmentPinyin` —
 * every valid tiling, tone digits and tone marks accepted) and return ONE `^`-anchored
 * numberedPinyin regex that alternates over every tiling, e.g. "qingtian" →
 * `^(?:qing[1-4]?\y\s+tian[1-4]?\y)`, "xian" → `^(?:xian[1-4]?\y|xi[1-4]?\y\s+an[1-4]?\y)`.
 *
 * Tiling is per token so a space the learner typed stays a syllable boundary: "xi an" tiles
 * only as xi|an, never as the single syllable xian. The token tilings are crossed (capped).
 *
 * Folded into the primary WHERE, not run as a zero-result fallback (that is what it used to be,
 * and it was a bug): "qingtian" matched three CC-CEDICT glosses mentioning "Qingtian county",
 * so the primary search was non-empty, the fallback never ran, and 晴天 qíng tiān was missing.
 *
 * No tone digit is required (unlike `buildNumberedPinyinPattern`): the tokens are already
 * confirmed pinyin, and the English gloss search still runs alongside, so an English word that
 * happens to tile ("change" → chang|e) adds pinyin rows without hiding English ones.
 *
 * Returns null when any token fails to tile (the term is not pinyin).
 */
function buildSpacelessPinyinPattern(searchTerm: string): string | null {
  const tokens = searchTerm.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;

  let tilings: string[][] = [[]];
  for (const token of tokens) {
    const tokenTilings = segmentPinyin(token);
    if (tokenTilings.length === 0) return null;
    tilings = tilings
      .flatMap(prefix => tokenTilings.map(tiling => [...prefix, ...tiling]))
      .slice(0, MAX_SPACELESS_TILINGS);
  }

  // Each tiling's pattern is `^`-anchored; strip that so one anchor heads the alternation.
  const bodies = [...new Set(
    tilings
      .map(tiling => buildTokenPinyinPattern(tiling, false))
      .filter((p): p is string => p !== null)
      .map(p => p.replace(/^\^/, ''))
  )];
  return bodies.length > 0 ? `^(?:${bodies.join('|')})` : null;
}

/**
 * SQL expression: the reading a zh row DISPLAYS by default, in `numberedPinyin` column form
 * (lowercase, neutral syllables digit-less) — the ranking's notion of a row's MAIN reading.
 *
 * Mirrors `resolveDefaultPronunciation` (server/utils/definitions.ts) so the ranking agrees with
 * what the result row shows: the default-sense cluster (highest `frequencyScore`, earliest on a
 * tie — `defaultSenseCluster`) supplies its `reading`, unless that reading is missing or its
 * syllable count disagrees with `pronunciation` (`clusterReadingOrColumn`'s shape guard), in
 * which case — and for every unclustered row — the `numberedPinyin` column does. Cluster
 * readings write neutral as `5` (or no digit) and ü as `v`/`u:`; they are normalized to the
 * column spelling here so one numbered-pinyin regex serves both.
 *
 * Why not just the `numberedPinyin` column: it can still hold a heteronym's RARE reading. 么's
 * column says má while every one of its senses reads `me5`, so for "ma2" the column would rank
 * 么 alongside 麻 as a primary match while the row itself shows "me".
 * See docs/DICTIONARY_NUMBERED_PINYIN_SEARCH.md § "Primary vs alternate readings".
 */
const DEFAULT_READING_SQL = `COALESCE((
            SELECT CASE
              WHEN NULLIF(btrim(t.c->>'reading'), '') IS NOT NULL
               AND (pronunciation IS NULL
                    OR array_length(regexp_split_to_array(btrim(t.c->>'reading'), '\\s+'), 1)
                     = array_length(regexp_split_to_array(btrim(pronunciation), '\\s+'), 1))
              THEN regexp_replace(
                     replace(lower(btrim(t.c->>'reading')), 'u:', 'v'),
                     '([a-z])[05](?=\\s|$)', '\\1', 'g')
            END
            FROM jsonb_array_elements(
                   CASE WHEN jsonb_typeof("definitionClusters") = 'array' THEN "definitionClusters" ELSE '[]'::jsonb END
                 ) WITH ORDINALITY AS t(c, i)
            WHERE jsonb_typeof(t.c) = 'object'
            ORDER BY CASE WHEN jsonb_typeof(t.c->'frequencyScore') = 'number'
                          THEN (t.c->>'frequencyScore')::numeric ELSE -1 END DESC, t.i
            LIMIT 1
          ), lower("numberedPinyin"))`;

/**
 * The ranking ladder's buckets (searchByWord1 → RANKING), by number, as the wire names them.
 * Keep in step with the ladder's CASE: a reordered bucket must be reordered here too.
 */
const LADDER_MATCH_KINDS: readonly DictionaryMatchKind[] = [
  'meaning-exact',
  'word-exact',
  'reading-alternate',
  'meaning-prefix',
  'word-prefix',
  'meaning-partial',
];

/**
 * Re-anchor a `^`-anchored pinyin regex so it matches ANY one reading inside
 * `dictionaryentries_zh."searchReadings"` (migration 165) — a pipe-separated list such as
 * 'xíng|háng|héng|xing2|hang2|heng2' — instead of only the start of the string. A reading
 * starts at the string's start or right after a `|`. Callers append their own tail
 * (`($|\|)` for a complete-reading match). See scripts/backfill/chinese/lib/searchReadings.js
 * and docs/DICTIONARY_NUMBERED_PINYIN_SEARCH.md.
 */
function anyReadingPattern(anchoredPattern: string): string {
  return `(^|\\|)${anchoredPattern.replace(/^\^/, '')}`;
}

/**
 * Dictionary Data Access Layer implementation
 * Handles all database operations for CC-CEDICT dictionary entries
 */
export class DictionaryDAL implements IDictionaryDAL {
  /**
   * The connection manager. Held directly rather than inherited.
   *
   * This class used to `extends BaseDAL<...>` and call
   * `super(dbManager, 'dictionaryentries_zh', 'id')`, which bound every INHERITED
   * method to the Chinese table. Dictionary data is split per language
   * (`dictionaryentries_zh` / `dictionaryentries_es` — see CLAUDE.md), and every
   * real query in this file resolves its table through `dictTableForLanguage()`, so
   * none of those inherited methods was ever correct here. None was ever called
   * either, which is why nothing broke — but `dictionaryDAL.findById(id)` for a
   * Spanish entry would have read the wrong table with no type error and no runtime
   * error. Detaching from BaseDAL removes the trap.
   *
   * See docs/ARCHITECTURE_REVIEW.md finding 1.
   */
  protected readonly dbManager: DatabaseManager;

  /**
   * Injected so the DAL can be substituted in a test; defaults to the process-wide
   * singleton so `new DictionaryDAL()` at the composition root is unchanged.
   * See docs/CORRECTNESS_AND_PERFORMANCE_REVIEW.md finding 2.
   */
  constructor(dbManager: DatabaseManager = defaultDbManager) {
    this.dbManager = dbManager;
  }

  /**
   * Map database row to DictionaryEntry with parsed definitions
   */
  protected mapRowToEntity(row: any): DictionaryEntry {
    // PostgreSQL's pg library automatically parses JSONB to JavaScript objects
    // So row.definitions is already an array, no need to parse
    const definitions = Array.isArray(row.definitions) ? row.definitions : (typeof row.definitions === 'string' ? JSON.parse(row.definitions) : [row.definitions]);

    return {
      id: row.id,
      language: row.language,
      script: row.script ?? null,
      discoverable: row.discoverable ?? false,
      createdAt: row.createdAt,
      word1: row.word1,
      word2: row.word2,
      // The raw column. Surfaces render resolveDisplayPronunciation (sense-aware), never this
      // directly — the entry-level manual override that used to replace it here was dropped
      // (migration 166) because it outranked the reviewed per-sense cluster readings.
      pronunciation: row.pronunciation,
      numberedPinyin: row.numberedPinyin ?? null,
      tone: row.tone ?? null,
      partsOfSpeech: row.partsOfSpeech ?? null,
      difficulty: row.difficulty ?? null,
      definitions,
      shortDefinition: generateShortDefinition(definitions),
      exampleSentenceDefinitionPronunciationOverride: (row.exampleSentenceDefinitionPronunciationOverride as ExampleSentenceDefinitionPronunciationOverride | null) ?? null,
      // Stored as JSONB (migration 70): a per-SENSE array for zh, a per-POS object for
      // es/legacy rows. Hydrated to the single string the API/renderer expect, narrowed
      // to the sense this row is on — a bare det read has no per-user `selectedSense`, so
      // it resolves to the default/starred sense; user-context reads re-resolve it in
      // enrichLongDefinitionMetadataBatch below. See resolveLongDefinition.
      longDefinition: resolveLongDefinition(row.longDefinition, {
        definitionClusters: row.definitionClusters ?? null,
        selectedSense: row.selectedSense ?? null,
      }),
      // Un-narrowed column value, so a later-attached per-user sense pick can still
      // re-resolve it (see the field's doc on DictionaryEntry).
      longDefinitionRaw: row.longDefinition ?? null,
      // Translations for the Chinese runs cited in the long definition (migration 126).
      // Carried raw here; enrichLongDefinitionMetadataBatch folds them onto the matching
      // `foreign` parts and drops the field before the payload ships.
      longDefinitionCitations: row.longDefinitionCitations ?? null,
      definitionClusters: row.definitionClusters ?? null,
      breakdown: row.breakdown ?? null,
      // The breakdown note (zh, migration 133) — NULL is a decided "no note".
      breakdownElaboration: row.breakdownElaboration ?? null,
      synonyms: row.synonyms ?? null,
      exampleSentences: row.exampleSentences ?? null, // Enriched on-the-fly via enrichExampleSentencesMetadataBatch
      matchException: row.matchException ?? [],
      frequencyScore: row.frequencyScore ?? null,
      wordForms: row.wordForms ?? null,
    };
  }

  /**
   * Find dictionary entry by word1 (primary word form)
   * @param word1 The primary word to search for
   * @param language Optional language filter
   */
  async findByWord1(word1: string, language?: string): Promise<DictionaryEntry | null> {
    const table = dictTableForLanguage(language);
    const columns = dictionaryColumns(language);
    // Homographs (e.g. es entries distinguished by pos/gender) can share word1, so an
    // ORDER BY is needed even with LIMIT 1 — otherwise the "winning" row is whatever
    // Postgres happens to scan first, which can change between queries. Tiebreak on the
    // same relevance order as the list queries so the pick is deterministic.
    const result = await this.dbManager.executeQuery<any>(async (client) => {
      if (language) {
        return await client.query(`
          SELECT ${columns}
          FROM ${table}
          WHERE word1 = $1 AND language = $2
          ORDER BY ${RELEVANCE_ORDER_BY}
          LIMIT 1
        `, [word1, language]);
      } else {
        return await client.query(`
          SELECT ${columns}
          FROM ${table}
          WHERE word1 = $1
          ORDER BY ${RELEVANCE_ORDER_BY}
          LIMIT 1
        `, [word1]);
      }
    });

    if (result.recordset.length === 0) {
      return null;
    }

    return this.mapRowToEntity(result.recordset[0]);
  }

  /**
   * Find dictionary entry by simplified Chinese characters (backward compatibility)
   */
  async findBySimplified(simplified: string): Promise<DictionaryEntry | null> {
    return this.findByWord1(simplified, 'zh');
  }

  /**
   * Find multiple dictionary entries by word1 (primary word form)
   * Optimized for batch lookups in reader feature
   * @param words Array of words to search for
   * @param language Optional language filter
   */
  async findMultipleByWord1(words: string[], language?: string): Promise<DictionaryEntry[]> {
    if (words.length === 0) {
      return [];
    }

    console.log(`[DICTIONARY-DAL] 🔍 Looking up ${words.length} terms${language ? ` (${language})` : ''}`);
    const startTime = performance.now();

    const table = dictTableForLanguage(language);
    const columns = dictionaryColumns(language);
    const result = await this.dbManager.executeQuery<any>(async (client) => {
      if (language) {
        return await client.query(`
          SELECT ${columns}
          FROM ${table}
          WHERE word1 = ANY($1) AND language = $2
          ORDER BY ${RELEVANCE_ORDER_BY}
        `, [words, language]);
      } else {
        return await client.query(`
          SELECT ${columns}
          FROM ${table}
          WHERE word1 = ANY($1)
          ORDER BY ${RELEVANCE_ORDER_BY}
        `, [words]);
      }
    });

    const queryTime = performance.now() - startTime;

    console.log(`[DICTIONARY-DAL] ✅ Found ${result.recordset.length} matches in ${queryTime.toFixed(2)}ms`);

    return result.recordset.map(row => this.mapRowToEntity(row));
  }

  /**
   * The Reader's English → Chinese lookup (docs/USER_DOCUMENT_FEATURE_SUMMARY.md § "English
   * words"): for each English term, the ONE det row that has a sense which IS that term — the
   * search ladder's "complete English" test (`normalizedSenseSql`, both sides stripped of a
   * leading "to"/"the"/"a"/"an" and of trailing punctuation, so 哪里 "where?" IS "where") —
   * or no row at all. Partial matches ("to eat till full" for
   * "eat") never count: the keycap shows a translation, not a search result.
   *
   * Best row per term, in order: most common ("frequencyScore" DESC, unenriched rows last),
   * then the EARLIEST sense that matched (a word whose first meaning is the term beats one
   * whose fifth is — 跑 over 开 for "run"), then easiest (difficulty), then shortest headword.
   * Each result carries the matched sense's 1-based position so the client can compare
   * matches across the several keys it looks up for one word (its stripped endings).
   *
   * Cost: one pass over every sense of every row of the language's table (~1 s on dev's
   * 115k zh rows, independent of how many terms are asked for) — the terms are hash-joined
   * against the normalized senses instead of regex-testing each row once per term, which
   * would grow with the term count. Run once per document open, not per selection.
   *
   * Terms must already be normalized by the caller (lowercased, trimmed); a leading marker
   * is stripped here too, so the client's "to run" and "run" agree.
   */
  async findCompleteEnglishMatches(
    terms: string[],
    language: string
  ): Promise<Array<{ term: string; senseOrdinal: number; entry: DictionaryEntry }>> {
    const normalizedTerms = Array.from(new Set(
      terms
        .map(term => normalizeEnglishTerm(term.toLowerCase()))
        .filter(term => term.length > 0)
    ));
    if (normalizedTerms.length === 0) return [];

    const table = dictTableForLanguage(language);
    const columns = dictionaryColumns(language);
    const result = await this.dbManager.executeQuery<any>(async (client) => {
      // `best` keeps distinct, prefixed column names so the final `${columns}` (unqualified
      // det columns such as `id`, `word1`) cannot collide with it.
      return await client.query(`
        WITH terms AS (
          SELECT unnest($1::text[]) AS match_term
        ),
        senses AS (
          SELECT e.id AS match_entry_id,
                 d.ord AS match_sense_ord,
                 ${normalizedSenseSql('sense')} AS match_sense
          FROM ${table} e,
               jsonb_array_elements_text(e.definitions) WITH ORDINALITY AS d(txt, ord),
               LATERAL regexp_split_to_table(d.txt, '; ') AS sense
          WHERE e.language = $2
        ),
        best AS (
          SELECT DISTINCT ON (t.match_term) t.match_term, s.match_entry_id, s.match_sense_ord
          FROM terms t
          JOIN senses s ON s.match_sense = t.match_term
          JOIN ${table} r ON r.id = s.match_entry_id
          ORDER BY t.match_term,
                   r."frequencyScore" DESC NULLS LAST,
                   s.match_sense_ord,
                   r.difficulty ASC NULLS LAST,
                   LENGTH(r.word1),
                   r.word1
        )
        SELECT best.match_term, best.match_sense_ord, ${columns}
        FROM best
        JOIN ${table} ON ${table}.id = best.match_entry_id
      `, [normalizedTerms, language]);
    });

    return result.recordset.map(row => ({
      term: row.match_term as string,
      senseOrdinal: Number(row.match_sense_ord),
      entry: this.mapRowToEntity(row),
    }));
  }

  /**
   * Find multiple dictionary entries by simplified Chinese characters (backward compatibility)
   */
  async findMultipleBySimplified(simplifiedTerms: string[]): Promise<DictionaryEntry[]> {
    return this.findMultipleByWord1(simplifiedTerms, 'zh');
  }

  /**
   * Search dictionary entries by word1 with pagination
   * @param searchTerm The search term (supports partial matching)
   * @param language Language filter
   * @param limit Number of results per page
   * @param offset Offset for pagination
   * @returns Object containing entries array and total count
   */
  async searchByWord1(
    searchTerm: string,
    language: string,
    limit: number = 50,
    offset: number = 0,
    rankBy: DictionarySearchRanking = 'relevance'
  ): Promise<{ entries: DictionaryEntry[], total: number }> {
    console.log(`[DICTIONARY-DAL] 🔍 Searching for "${searchTerm}" in ${language} (limit: ${limit}, offset: ${offset}, rankBy: ${rankBy})`);
    const startTime = performance.now();

    // Pinyin is stored lowercase in the pronunciation/numberedPinyin columns, and
    // pronunciation is matched with the case-sensitive regex operator (~). Lowercase the
    // query so uppercased pinyin (e.g. "Ni3 Hao3") still matches; harmless for the
    // case-insensitive ILIKE paths and leaves Chinese characters in word1 untouched.
    searchTerm = searchTerm.toLowerCase();

    // Route to the per-language det table (Chinese → dictionaryentries_zh, Spanish →
    // dictionaryentries_es). Everything pinyin/pronunciation-related below is Chinese-only: the
    // Spanish rows have NULL pronunciation / numberedPinyin, so those clauses are skipped for es.
    const isZh = language === 'zh';
    const table = dictTableForLanguage(language);

    // Expand plain vowels to include all tone variations for accent-agnostic matching
    const expandVowels = (term: string): string => {
      return term
        .replace(/a/g, '[aāáǎà]')
        .replace(/e/g, '[eēéěè]')
        .replace(/i/g, '[iīíǐì]')
        .replace(/o/g, '[oōóǒò]')
        .replace(/u/g, '[uūúǔù]')
        .replace(/v/g, '[üǖǘǚǜ]')  // v can represent ü in pinyin
        .replace(/ü/g, '[üǖǘǚǜ]');
    };

    // Handle multi-word searches by splitting on spaces and applying vowel expansion to each word
    const words = searchTerm.trim().split(/\s+/);
    const expandedWords = words.map(word => expandVowels(word));

    // Create regex pattern that matches only at the start of the pronunciation field
    // Words are joined with flexible space matching (\s+)
    const regexPattern = `^${expandedWords.join('\\s+')}`;

    // For LIKE pattern (simple prefix match for word1, definitions, and numberedPinyin)
    const searchPattern = `${searchTerm}%`;

    // Create a pattern to exclude results where 'g' immediately follows the search term (without space)
    // This regex matches: start of string + search pattern + 'g' (no space between)
    const excludePattern = `^${expandedWords.join('\\s+')}g`;

    // Numbered-pinyin syllable query (e.g. "jian4 shen1"), built against the numberedPinyin
    // column (space-separated syllables; neutral-tone syllables carry no digit at all —
    // never "0"/"5" — see server/scripts/backfill/chinese/backfill-numbered-pinyin.js). Per
    // syllable: an explicit "0"/"5" means neutral (matched as the bare base, no digit); no
    // digit at all means "any tone" (base with an optional 1–4 digit); 1–4 means that exact
    // tone. Requires at least one explicit digit somewhere in the query so a plain multi-word
    // English/pinyin-shaped phrase without any tone digit (ambiguous with a definitions search)
    // isn't misread as an all-any-tone pinyin query. Returns null (falls back to the existing
    // word1/pronunciation/definitions search) if any token isn't syllable-shaped.
    const numberedPinyinPattern = isZh ? buildNumberedPinyinPattern(searchTerm) : null;

    // The same numberedPinyin match for a term typed WITHOUT syllable spaces ("qingtian",
    // "jian4shen1", "nǐhǎo"), which neither regex above can see — see buildSpacelessPinyinPattern.
    const spacelessPinyinPattern = isZh ? buildSpacelessPinyinPattern(searchTerm) : null;

    // $1 language and $2 word1-prefix pattern are used for every language. The pronunciation params
    // ($3 accent-agnostic prefix regex, $4 the 'g'-exclusion) and the numbered-pinyin clause are
    // Chinese-only — the es det has NULL pronunciation/numberedPinyin, and `NOT (NULL ~ x)` would
    // drop every Spanish row — so es matches on word1 + first-definition only.
    const params: any[] = [language, searchPattern];
    let paramIdx = params.length;

    let pronunciationClause = '';
    let pronunciationExclusion = '';
    let numberedPinyinClause = '';
    if (isZh) {
      params.push(regexPattern, excludePattern); // $3, $4
      paramIdx = params.length;
      pronunciationClause = `\n          OR pronunciation ~ $3`;
      pronunciationExclusion = `\n        AND NOT (pronunciation ~ $4)`;
      // A heteronym's OTHER readings (了 liǎo, 行 háng) live in "searchReadings", so a word is
      // findable under every reading, not only its primary column (migration 165). Same
      // accent-agnostic regex, re-anchored per reading; the column-level 'g' exclusion above
      // cannot see inside the list, so it is folded in as a lookahead ("han" must not find
      // háng, exactly as it must not find a primary "háng").
      paramIdx += 1;
      pronunciationClause += `\n          OR "searchReadings" ~ $${paramIdx}`;
      params.push(`${anyReadingPattern(regexPattern)}(?!g)`);
      if (numberedPinyinPattern) {
        paramIdx += 1;
        numberedPinyinClause = `\n          OR "numberedPinyin" ~* $${paramIdx}`;
        params.push(numberedPinyinPattern);
        paramIdx += 1;
        numberedPinyinClause += `\n          OR "searchReadings" ~* $${paramIdx}`;
        params.push(anyReadingPattern(numberedPinyinPattern));
      }
      if (spacelessPinyinPattern) {
        paramIdx += 1;
        numberedPinyinClause += `\n          OR "numberedPinyin" ~* $${paramIdx}`;
        params.push(spacelessPinyinPattern);
        paramIdx += 1;
        numberedPinyinClause += `\n          OR "searchReadings" ~* $${paramIdx}`;
        params.push(anyReadingPattern(spacelessPinyinPattern));
      }
    }

    // Word/pinyin match (everything except the English-definition contains search).
    // Reused both as the WHERE word-match group and as the ORDER BY priority test so
    // that the ranking mirrors exactly how a row qualified. For es this is the word1 prefix
    // alone (the pinyin/pronunciation pieces are empty).
    const wordMatchExpr = `word1 ILIKE $2${pronunciationClause}${numberedPinyinClause}`;

    // English-definition search, across ALL of an entry's senses (see STRIPPED_ALL_GLOSSES for
    // why it is no longer the first sense alone — the card displays every sense, so refusing to
    // match them made 我 "I; me; my" unfindable by "me"). Parenthetical substrings are stripped
    // first. Matching is whole-word only, via the Postgres word-boundary anchor \y, so "art"
    // matches "art"/"fine art" but not "start".
    // Case-insensitive (~*) since the query term is lowercased but card text may be capitalised.
    // Runs for EVERY non-empty term, single letters included: "I" (我, 本人) and Spanish "a"/"o"/"y"
    // are real one-letter words, and a floor of 2 made them unfindable by meaning. It costs no index
    // (this regex is a sequential scan at any length); what grows is the ranking's per-row sense
    // unnest over a large match set — measured on dev 2026-09-24, the worst case (es "a", ~19k
    // matches) took ~260 ms vs ~80 ms for a typical term. The empty-term guard stays because
    // `\y\y` would match every row; callers already reject an empty term upstream.
    //
    // Skipped entirely when the term parsed as numbered pinyin ("ma5", "jian4 shen1"): such a
    // term is never English, and the gloss search would otherwise hit the pinyin inside CC-CEDICT
    // cross-references — 达赖's "abbr. of 達賴喇嘛|达赖喇嘛[Da2 lai4 La3 ma5]" surfaced for
    // "ma5", since the `(...)` stripping in STRIPPED_ALL_GLOSSES leaves `[...]` intact. With no
    // gloss predicate the ranking degrades to the two-bucket word-first order (see below).
    // See docs/DICTIONARY_NUMBERED_PINYIN_SEARCH.md § "No English search for numbered pinyin".
    const definitionsSearchEnabled = searchTerm.trim().length >= 1 && numberedPinyinPattern === null;
    // Escape regex metacharacters in the user term, then anchor it to word boundaries.
    const escapedTerm = searchTerm.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wholeWordDefinitionPattern = `\\y${escapedTerm}\\y`;
    // Held as a bare predicate (no leading OR) because it is needed TWICE: once in the WHERE
    // group below, and again in the `english-first` ORDER BY, which ranks on whether this
    // exact test passed. Empty string ⇒ no English search ran for this term.
    let definitionsMatchExpr = '';
    let definitionsClause = '';
    if (definitionsSearchEnabled) {
      paramIdx += 1;
      definitionsMatchExpr = `${STRIPPED_ALL_GLOSSES} ~* $${paramIdx}`;
      definitionsClause = `\n          OR ${definitionsMatchExpr}`;
      params.push(wholeWordDefinitionPattern);
    }

    /*
      ── RANKING ────────────────────────────────────────────────────────────────────────────
      Which reading of the term leads the result set. Only the ORDER BY changes — the WHERE
      above is identical for every ranking, so the same rows qualify and the same `total` comes
      back; what moves is which of them survives a small LIMIT.

      EVERY SURFACE NOW USES THE SAME BUCKETS. A match is COMPLETE when the term IS the whole
      field (a sense that equals it, a pronunciation it spells in full) and PARTIAL when the
      term is only a piece of one. Crossed with the two readings:

        0  complete English   a sense IS the term              ("long" → 长; "me" → 我)
        1  complete word      the headword or the row's MAIN reading IS the term
                              ("long" → 龙 lóng; es "casa" → casa)
        2  complete alternate another reading of the row IS the term, but not the one it
                              displays ("ma2" → 吗, whose default sense reads "ma"). zh only.
        3  English prefix     a sense STARTS with the term as a whole word
                              ("long" → 寿 "long life"; not "longevity")
        4  partial word       the term is a leading prefix     ("long" → 龙头; es → casarse)
        5  partial English    the term sits inside a sense without leading it
                              ("art" → 美术 "fine arts") — the "Other" tail

      "Word" is `word1` in both languages, plus the pronunciation/numberedPinyin regexes for zh.
      Buckets 1–2 and 4 differ by a single trailing `$`: an anchored match versus a prefix.

      Every complete match outranks every partial one, and English leads at each level:
      complete English, complete word, English starts-with, word starts-with, then the rest
      (owner's order, 2026-10-29 — it replaced "pinyin leads the partial pair", which put
      龙头-style prefixes above 寿 "long life"). A sense merely CONTAINING the term ranks last.

      WHY THIS REPLACED THE OLD TWO-BUCKET ORDER EVERYWHERE. Before the split, the whole word
      side was ordered by headword length, so a term with many prefix matches buried the exact
      answers: on dev, "long" put 长 "long" at roughly position 214, behind 190 partial-pinyin
      rows like 龙头 lóng tóu. It now leads the list.

      ⚠️ `rankBy` NO LONGER CHANGES THE BUCKETS — IT CHANGES ONLY THE HEAD (2026-09-09).
      `english-first` additionally leads with an INTERLEAVED HEAD (see HINT_HEAD_PER_BUCKET and
      the windowed query below); `relevance` gets the same ladder without it. That is now the
      whole of the difference between `english-first` and `relevance`. The two
      value names predate this convergence and are worth revisiting — see
      `DictionarySearchRanking` in contracts/wire.ts.

      SPANISH USES THE SAME BUCKETS (never 2), with the HEADWORD in pinyin's slot (decided
      2026-09-09; this reverses an earlier two-buckets-for-es call). es has no pronunciation
      column, so "complete pinyin" there means `word1` equals the term and "partial pinyin"
      means it is a prefix — the same complete/partial distinction, read off the only
      target-language field es has.

      ⚠️ THE TWO-BUCKET VERSION WAS ACTIVELY BROKEN FOR es, and the reason generalizes. Spanish
      glosses come from Wiktionary and constantly QUOTE the headword — casón is "augmentative of
      \"casa\"", casita is "diminutive of \"casa\"". With only a gloss bucket and a headword
      bucket, English leading put every one of those ahead of `casa` itself: searching "casa"
      ranked the word at position 11, "perro" at 8, "libro" at 5. A complete-match tier is what
      rescues it — an exact headword outranks anything that merely mentions it.

      Both rankings fall back to the historical two-bucket word-first expression when no English
      search ran (only an empty term, now that 1-character terms search glosses): with no gloss predicate there is nothing to test
      completeness or Englishness against.
    */

    // Ranking params are kept OUT of `params` because only the entries query has an ORDER BY.
    // Postgres rejects a bind that supplies more parameters than the statement references, so
    // handing these to the COUNT query as well would make it fail outright.
    const rankParams: any[] = [];
    let rankIdx = paramIdx;
    const nextRankParam = (value: any): string => {
      rankIdx += 1;
      rankParams.push(value);
      return `$${rankIdx}`;
    };

    // The historical word-first order, and the fallback when there is no gloss predicate.
    const twoBucketRankExpr = `CASE WHEN (${wordMatchExpr}) THEN 0 ELSE 1 END`;
    let rankExpr = twoBucketRankExpr;
    /*
      Whether to take the windowed "interleaved head" query path below. It tracks whether a real
      ladder was built as well as the ranking, NOT `rankBy` alone: when the ladder degrades to
      the two-bucket expression (an empty term — a defensive path only), sampling a head off those buckets
      would re-order results by a rule the caller did not ask for. Degrading should mean
      degrading all the way to the flat query.
    */
    let interleaveHead = false;

    if (definitionsMatchExpr) {
      interleaveHead = rankBy === 'english-first';

      // Complete English: ANY one of the entry's senses, trimmed, lowercased and stripped of a
      // leading grammatical marker, EQUALS the term given the same treatment. Testing every
      // sense rather than just the first is what makes 我 ["I","me","my"] a complete match for
      // "me" instead of merely a partial one — it IS the word, in its second sense.
      // A term that is nothing but punctuation ("?") would normalize to "" and equal every
      // punctuation-only sense; keep it literal instead.
      const normalizedTerm = normalizeEnglishTerm(searchTerm) || searchTerm.trim();
      const completeEnglishExpr = completeGlossMatch(nextRankParam(normalizedTerm));
      // English starts-with: a sense that LEADS with the term as a whole word ("long life").
      const escapedNormalizedTerm = normalizedTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const prefixEnglishExpr = prefixGlossMatch(nextRankParam(`^${escapedNormalizedTerm}\\y`));

      // Complete word side: the same fields as `wordMatchExpr`, matched WHOLE instead of as a
      // prefix. Equality rather than ILIKE, so a term containing `%` or `_` cannot turn the
      // exact test into a wildcard one (`searchTerm` is already lowercased above, and lower()
      // is a no-op on hanzi). The pinyin halves are zh-only: es has NULL pronunciation and
      // numberedPinyin, so its complete-word test is the headword alone.
      //
      // It is split in two (2026-10-03): a complete match on the row's MAIN reading — the one the
      // row displays by default, `DEFAULT_READING_SQL` — outranks a complete match found only
      // through another reading (the primary columns when they disagree with the default sense,
      // or `searchReadings`). Without the split, "ma2" tied 麻 má with 吗/嘛/么, which qualify only
      // through rare readings and then render as the particles "ma"/"me"; within a tie the
      // particles' higher frequency put them first. The headword itself counts as primary.
      const primaryWordParts = [`lower(word1) = ${nextRankParam(searchTerm.trim())}`];
      const completeWordParts: string[] = [];
      if (isZh) {
        // Any pinyin-shaped term (numbered, tone-marked or toneless) as a numbered regex. Tones
        // are optional here — unlike the WHERE's `numberedPinyinPattern` — because this only
        // orders rows that already qualified, so it cannot hijack an English search.
        const querySyllables = parsePinyinQuery(searchTerm);
        const defaultReadingPattern = querySyllables
          ? buildTokenPinyinPattern(pinyinQueryTokens(querySyllables), false)
          : null;
        if (defaultReadingPattern) {
          primaryWordParts.push(`${DEFAULT_READING_SQL} ~ ${nextRankParam(`${defaultReadingPattern}$`)}`);
        }
        // A spaceless term ("qingtian") is ONE syllable to parsePinyinQuery, so it needs its
        // tilings to count as a complete main reading (晴天 qing2 tian1) too.
        if (spacelessPinyinPattern) {
          primaryWordParts.push(`${DEFAULT_READING_SQL} ~ ${nextRankParam(`${spacelessPinyinPattern}$`)}`);
        }
        completeWordParts.push(`pronunciation ~ ${nextRankParam(`${regexPattern}$`)}`);
        // Any of the heteronym's other readings, matched whole ("hang" IS 行's háng).
        completeWordParts.push(`"searchReadings" ~ ${nextRankParam(`${anyReadingPattern(regexPattern)}($|\\|)`)}`);
        if (numberedPinyinPattern) {
          completeWordParts.push(`"numberedPinyin" ~* ${nextRankParam(`${numberedPinyinPattern}$`)}`);
          completeWordParts.push(`"searchReadings" ~* ${nextRankParam(`${anyReadingPattern(numberedPinyinPattern)}($|\\|)`)}`);
        }
        if (spacelessPinyinPattern) {
          completeWordParts.push(`"numberedPinyin" ~* ${nextRankParam(`${spacelessPinyinPattern}$`)}`);
          completeWordParts.push(`"searchReadings" ~* ${nextRankParam(`${anyReadingPattern(spacelessPinyinPattern)}($|\\|)`)}`);
        }
      }

      // A CASE ladder, so precedence needs no extra predicates: a row that is both a complete
      // English and a complete word match takes 0, and bucket 5 is the ELSE by elimination —
      // the WHERE guarantees every row matched something, so anything reaching it matched a
      // gloss (not leading any sense) without matching the word side.
      // Buckets: 0 complete English, 1 complete MAIN reading/headword, 2 complete ALTERNATE
      // reading (zh only — es has no readings, so it never lands here), 3 English starts-with,
      // 4 partial word, 5 partial English (the rest: the term inside a sense, not leading it).
      rankExpr = `CASE
          WHEN (${completeEnglishExpr}) THEN 0
          WHEN (${primaryWordParts.join(' OR ')}) THEN 1${completeWordParts.length > 0 ? `
          WHEN (${completeWordParts.join(' OR ')}) THEN 2` : ''}
          WHEN (${prefixEnglishExpr}) THEN 3
          WHEN (${wordMatchExpr}) THEN 4
          ELSE 5
        END`;
    }

    // Placeholder indices for LIMIT/OFFSET shift with however many optional params preceded them.
    const limitPlaceholder = `$${rankIdx + 1}`;
    const offsetPlaceholder = `$${rankIdx + 2}`;

    // Build the parameter lists so their count exactly matches the referenced placeholders.
    // The count query sees only the WHERE params; the entries query adds the ranking ones.
    const countParams: any[] = params;
    const entriesParams = [...params, ...rankParams, limit, offset];

    // Get total count for pagination
    // Search with regex for pronunciation (accent-agnostic + word boundaries), LIKE for word1/definitions
    // Exclude results where pronunciation ends in 'g' immediately after the search term
    const countResult = await this.dbManager.executeQuery<any>(async (client) => {
      return await client.query(`
        SELECT COUNT(*) as count
        FROM ${table}
        WHERE language = $1 AND (
          ${wordMatchExpr}${definitionsClause}
        )${pronunciationExclusion}
      `, countParams);
    });

    /*
      Get paginated results. Two shapes, and which one runs is decided ENTIRELY by `rankBy`:

      • `relevance` — the flat query this has always been: WHERE, then ORDER BY the two-bucket
        CASE. Untouched, and it is what the dictionary page and the Community search bar run,
        so nothing below can change their behaviour or their query plan.

      • `english-first` — the same WHERE wrapped in a subquery that also numbers each row
        WITHIN its bucket, so the outer ORDER BY can put the first `HINT_HEAD_PER_BUCKET` rows
        of every bucket ahead of everything else (the "interleaved head"), then resume plain
        bucket order. The window is computed after WHERE and before LIMIT, so paging through it
        is coherent: the head occupies the first slots of page 1 and the tail continues across
        pages with no row repeated or skipped.

      The bucket is computed one subquery level down (`bucketed`) because Postgres cannot
      reference a SELECT alias from the same level's window clause, and the window partitions
      on a function of it (the head group — see the query).
    */
    const entriesResult = await this.dbManager.executeQuery<any>(async (client) => {
      const whereSql = `
        WHERE language = $1 AND (
          ${wordMatchExpr}${definitionsClause}
        )${pronunciationExclusion}`;

      if (interleaveHead) {
        // The outer list is the plain column NAMES: for es, `dictionaryColumns` aliases its
        // NULL placeholder to the right name inside the subquery, so the names resolve for
        // both languages.
        //
        // The head samples per HEAD GROUP rather than per bucket: buckets 1 and 2 (main vs
        // alternate complete reading) share one group, so the head is 0,0,1,1,3,3,4,4,5,5 by
        // bucket (five groups, two each) — the split only decides which complete-word rows fill that
        // group's two slots. `bucketPos` orders by bucket first, so main readings fill them first.
        return await client.query(`
          SELECT ${DICTIONARY_COLUMNS}, "rankBucket"
          FROM (
            SELECT bucketed.*,
              ROW_NUMBER() OVER (
                PARTITION BY CASE WHEN "rankBucket" >= 2 THEN "rankBucket" - 1 ELSE "rankBucket" END
                ORDER BY "rankBucket", ${RELEVANCE_ORDER_BY}
              ) AS "bucketPos"
            FROM (
              SELECT ${dictionaryColumns(language)},
                (${rankExpr}) AS "rankBucket"
              FROM ${table}${whereSql}
            ) bucketed
          ) ranked
          ORDER BY
            CASE WHEN "bucketPos" <= ${HINT_HEAD_PER_BUCKET} THEN 0 ELSE 1 END,
            "rankBucket",
            "bucketPos"
          LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}
        `, entriesParams);
      }

      // Search with regex for pronunciation (accent-agnostic + word boundaries), LIKE for word1/definitions
      // Exclude results where pronunciation ends in 'g' immediately after the search term
      // The bucket is SELECTED (not only sorted on) so each row can say how it matched
      // (`matchKind`, below); ORDER BY then sorts on the output column.
      return await client.query(`
        SELECT ${dictionaryColumns(language)}, (${rankExpr}) AS "rankBucket"
        FROM ${table}${whereSql}
        ORDER BY
          "rankBucket",
          ${RELEVANCE_ORDER_BY}
        LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}
      `, entriesParams);
    });

    const queryTime = performance.now() - startTime;
    const total = parseInt(countResult.recordset[0].count, 10);

    console.log(`[DICTIONARY-DAL] ✅ Found ${entriesResult.recordset.length}/${total} matches in ${queryTime.toFixed(2)}ms`);

    // Name each row's bucket. The ladder's numbers mean the five kinds; the two-bucket
    // fallback's 0 is "a word match" whose completeness was never tested (see DictionaryMatchKind).
    const matchKindOf = (bucket: unknown): DictionaryMatchKind => {
      if (rankExpr === twoBucketRankExpr) return 'word';
      return LADDER_MATCH_KINDS[Number(bucket)] ?? 'word';
    };

    return {
      entries: entriesResult.recordset.map(row => ({
        ...this.mapRowToEntity(row),
        matchKind: matchKindOf(row.rankBucket),
      })),
      total: total
    };
  }

  /**
   * Read a cached AI-synthesized dictionary entry by its exact query key (see
   * docs/DICTIONARY_AI_FALLBACK_SEARCH.md). Returns the row (word1 NULL ⇒ cached empty result) or
   * null on a miss.
   */
  async getAiCacheEntry(queryKey: string, language: string): Promise<AiDictionaryCacheRow | null> {
    const result = await this.dbManager.executeQuery<AiDictionaryCacheRow>(async (client) => {
      return await client.query(`
        SELECT id, "queryKey", language, word1, pinyin, definition, "queriedAt"
        FROM ai_dictionary_cache
        WHERE "queryKey" = $1 AND language = $2
      `, [queryKey, language]);
    });
    return result.recordset[0] || null;
  }

  /**
   * Insert or refresh a cached AI result for (queryKey, language). A null `word1` records an empty
   * result (AI found no likely meaning); `queriedAt` is reset to now() so the 3-month empty-row
   * staleness clock restarts on every (re-)prompt.
   */
  async upsertAiCacheEntry(
    queryKey: string,
    language: string,
    entry: { word1: string; pinyin: string; definition: string } | null
  ): Promise<void> {
    await this.dbManager.executeQuery(async (client) => {
      return await client.query(`
        INSERT INTO ai_dictionary_cache ("queryKey", language, word1, pinyin, definition, "queriedAt")
        VALUES ($1, $2, $3, $4, $5, now())
        ON CONFLICT ("queryKey", language) DO UPDATE
          SET word1 = EXCLUDED.word1,
              pinyin = EXCLUDED.pinyin,
              definition = EXCLUDED.definition,
              "queriedAt" = now()
      `, [queryKey, language, entry?.word1 ?? null, entry?.pinyin ?? null, entry?.definition ?? null]);
    });
  }

  /**
   * Read a user's completed AI-fallback model-call count for a local streak-day (migration 99).
   * Returns 0 when no row exists. Read before each model call to enforce the daily abuse limit.
   */
  async getAiAllowance(userId: string, usageDate: string): Promise<{ usedToday: number; isGuest: boolean }> {
    // One round trip for both halves of the limit: the day's count and whether the account is a
    // guest (migration 220), whose allowance is smaller (services/aiAllowance.ts).
    const result = await this.dbManager.executeQuery<{ usedToday: number | null; isGuest: boolean | null }>(async (client) => {
      return await client.query(`
        SELECT (SELECT count FROM dictionary_ai_usage
                 WHERE "userId" = $1 AND "usageDate" = $2) AS "usedToday",
               (SELECT "claimedAt" IS NULL FROM users WHERE id = $1) AS "isGuest"
      `, [userId, usageDate]);
    });
    const row = result.recordset[0];
    return { usedToday: row?.usedToday ?? 0, isGuest: row?.isGuest === true };
  }

  /**
   * Atomically upsert-increment a user's completed AI-fallback call count for a local streak-day
   * and return the new value. Called once per COMPLETED model call (never on a cache hit).
   */
  async incrementAiUsage(userId: string, usageDate: string): Promise<number> {
    const result = await this.dbManager.executeQuery<{ count: number }>(async (client) => {
      return await client.query(`
        INSERT INTO dictionary_ai_usage ("userId", "usageDate", count)
        VALUES ($1, $2, 1)
        ON CONFLICT ("userId", "usageDate") DO UPDATE
          SET count = dictionary_ai_usage.count + 1
        RETURNING count
      `, [userId, usageDate]);
    });
    return result.recordset[0].count;
  }

  /**
   * Read a cached word-comparison paragraph for a canonically-ordered pair (migration 105).
   * Caller (DictionaryService.compareWords) sorts wordA/wordB before calling — this method
   * does not sort. See docs/WORD_COMPARE_FEATURE.md.
   */
  async getComparison(wordA: string, wordB: string, language: string): Promise<WordComparisonRow | null> {
    const result = await this.dbManager.executeQuery<WordComparisonRow>(async (client) => {
      return await client.query(`
        SELECT id, "wordA", "wordB", language, comparison, citations, model, "queriedAt"
        FROM word_comparison_cache
        WHERE "wordA" = $1 AND "wordB" = $2 AND language = $3
      `, [wordA, wordB, language]);
    });
    return result.recordset[0] || null;
  }

  /**
   * Insert or refresh a cached comparison for a canonically-ordered pair. `queriedAt` is reset
   * to now() so it reflects the most recent (re-)generation.
   *
   * `citations` (migration 127) are the translations of the Chinese runs cited in the
   * paragraph, produced by the same model call. NULL when the model returned none (or when a
   * legacy prose-only response was parsed) — those runs then render with per-segment popups.
   */
  async upsertComparison(
    wordA: string,
    wordB: string,
    language: string,
    comparison: string,
    model: string,
    citations: LongDefinitionCitation[] | null = null
  ): Promise<void> {
    await this.dbManager.executeQuery(async (client) => {
      return await client.query(`
        INSERT INTO word_comparison_cache ("wordA", "wordB", language, comparison, citations, model, "queriedAt")
        VALUES ($1, $2, $3, $4, $5, $6, now())
        ON CONFLICT ("wordA", "wordB", language) DO UPDATE
          SET comparison = EXCLUDED.comparison,
              citations = EXCLUDED.citations,
              model = EXCLUDED.model,
              "queriedAt" = now()
      `, [wordA, wordB, language, comparison, citations?.length ? JSON.stringify(citations) : null, model]);
    });
  }

  /**
   * Total number of entries in ONE language's dictionary table.
   *
   * Takes the language explicitly. It previously counted `this.tableName`, which
   * BaseDAL pinned to `dictionaryentries_zh`, so `GET /api/dictionary/count`
   * reported the Chinese total to Spanish users too.
   */
  async getTotalCount(language: Language): Promise<number> {
    const table = dictTableForLanguage(language);
    const result = await this.dbManager.executeQuery<{ count: string }>(async (client) => {
      return await client.query(`SELECT COUNT(*) as count FROM ${table}`);
    });

    return parseInt(result.recordset[0].count, 10);
  }

  /**
   * Enrich each example sentence in a batch of entries with greedy segmentation data.
   *
   * Each sentence object gains:
   *   - `_segments: string[]`  — greedy-matched word tokens (parallel to the characters)
   *   - `segmentMetadata: Record<segment, { pronunciation?, definition? }>` — dictionary metadata by segment
   *
   * All substring lookups across all entries and sentences are merged into one DB query.
   *
   * @param entries - Objects with optional `exampleSentences` array
   * @param language - Language filter for dictionary lookups (default: 'zh')
   */
  async enrichExampleSentencesMetadataBatch<T extends {
    word1?: string;
    entryKey?: string;
    exampleSentences?: Array<{ foreignText: string; english: string; partOfSpeechDict?: Record<string, string>; [key: string]: any }> | null;
  }>(entries: T[], language: string = 'zh'): Promise<T[]> {
    const withSentences = entries.filter(e => e.exampleSentences?.length);
    if (withSentences.length === 0) return entries;

    // Spanish (and other space-segmented Latin-script languages) don't use the
    // Chinese greedy character segmentation or pinyin/particle lookups. Split on
    // whitespace and attach a per-word definition from dictionaryentries_es.
    if (language === 'es') {
      return this.enrichSpanishExampleSentencesMetadataBatch(entries, withSentences, language);
    }

    // 1. Collect all candidate substrings across all sentences — one combined set
    const allCandidates = new Set<string>();
    for (const entry of withSentences) {
      for (const sentence of entry.exampleSentences!) {
        for (const candidate of getAllSubstrings(sentence.foreignText)) {
          allCandidates.add(candidate);
        }
      }
    }

    // 2. Single batch DB query for all dictionary candidates
    const dictEntries = await this.findMultipleByWord1([...allCandidates], language);
    const dictMap = buildDictMap(dictEntries);
    // Collect all matchException tokens across loaded entries into one exclusion set
    const excludeTokens = buildExcludeSet(dictEntries);

    // 3. Single batch query for particle/classifier annotations.
    //    Only single characters can be particles or classifiers, so filter down to length-1 candidates.
    const singleCharCandidates = new Set<string>(
      [...allCandidates].filter(s => [...s].length === 1)
    );
    const pacMap = await this.fetchParticlesAndClassifiers(singleCharCandidates, language);

    // 3b. Batch-fetch human approvals (validations table) so each sentence can carry
    //     `humanApproved` — sentences without a valid approval render with the
    //     AI-generated styling on the client (docs/DATA_VALIDATION_SYSTEM.md).
    const approvedByWord = await this.fetchApprovedSentenceContents(withSentences, language);

    // 4. Enrich each sentence object with _segments, segmentMetadata, and humanApproved
    return entries.map(entry => {
      if (!entry.exampleSentences?.length) return entry;
      const approvedContents = approvedByWord.get(entry.word1 ?? entry.entryKey ?? '');

      return {
        ...entry,
        exampleSentences: entry.exampleSentences.map(sentence => {
          // Segmentation is authored by the example-sentence tagging pass
          // (backfill-example-sentences.js) and persisted on `segments`, so
          // partOfSpeechDict/senseDict/numberDict keys align exactly with the segments
          // rendered here. Trust the stored segmentation when present; fall back to a
          // live GSA only for rows written before the pass existed (no `segments`).
          const prioritySegments = entry.word1 ? [entry.word1] : undefined;
          // Per-sentence segmentation exceptions authored by the backfill's audit pass:
          // multi-char tokens that are real words but are NOT one word in THIS sentence
          // (真是 in "他真是个行家"). Unioned with the entry-wide matchException set rather
          // than replacing it. Already baked into a stored `segments`, so this only
          // changes the fallback below — but it still gates drill rungs on every row.
          const sentenceExcludeTokens = sentence.segmentExceptions?.length
            ? new Set([...excludeTokens, ...sentence.segmentExceptions])
            : excludeTokens;
          const hasStoredSegments = Array.isArray(sentence.segments) && sentence.segments.length > 0;
          const segments = hasStoredSegments
            ? sentence.segments
            : segmentWithDict(sentence.foreignText, dictMap, sentenceExcludeTokens, prioritySegments);
          // Build per-segment metadata via the shared helper. Example sentences use the
          // full feature set: particle/classifier annotation (gated by the segment POS dict),
          // per-segment sense → cluster dd (senseDict), context-matched fallback definitions
          // (against the English translation), and wordForms.
          const metadataOpts = {
            pacMap,
            translatedContext: sentence.english,
            includeWordForms: true,
            // matchException tokens — and this sentence's own segmentExceptions — must not
            // come back as drill rungs either; see buildDrillRungs (docs/SEGMENT_DRILL_DOWN.md).
            excludeTokens: sentenceExcludeTokens,
          };
          const segmentMetadata = buildSegmentMetadata(segments, dictMap, {
            ...metadataOpts,
            partOfSpeechDict: sentence.partOfSpeechDict,
            senseDict: sentence.senseDict,
          });
          // A segment string that repeats with different jobs (了 … 了然) gets its own
          // popup + pinyin per occurrence. Indexes address the STORED segmentation only,
          // so a legacy row re-segmented live above never gets overrides.
          const segmentMetadataByIndex = hasStoredSegments
            ? buildOccurrenceSegmentMetadata(segments, sentence.segmentOccurrenceTags, dictMap, metadataOpts)
            : {};

          return {
            ...sentence,
            _segments: segments,
            segmentMetadata,
            ...(Object.keys(segmentMetadataByIndex).length > 0 ? { segmentMetadataByIndex } : {}),
            humanApproved: this.isSentenceHumanApproved(approvedContents, sentence),
          };
        }),
      };
    });
  }

  /**
   * Batch-fetch the human-APPROVED example-sentence bodies for a set of entries,
   * keyed by headword (`word1`). One query regardless of batch size.
   *
   * A validation row counts here only with the approval stamp (`action = 'approve'`);
   * flags are suggestions, not endorsements. The rows are joined back to the det
   * table by `entryId` (validations are keyed by the det surrogate id, which is
   * stable across data deploys — docs/DATA_VALIDATION_SYSTEM.md) so we can key the
   * result by word1, the identity the enrichment batch actually carries (vet-joined
   * entries expose `entryKey` = det `word1`, not the det id).
   *
   * Whether the approved content still matches the CURRENT det data is decided
   * per-sentence in isSentenceHumanApproved — an approval of since-regenerated text
   * must not keep blessing the new text.
   */
  private async fetchApprovedSentenceContents(
    entries: Array<{ word1?: string; entryKey?: string }>,
    language: string
  ): Promise<Map<string, Set<string>>> {
    const words = [...new Set(
      entries.map(e => e.word1 ?? e.entryKey).filter((w): w is string => !!w)
    )];
    const approvedByWord = new Map<string, Set<string>>();
    if (words.length === 0) return approvedByWord;

    const table = dictTableForLanguage(language);
    const result = await this.dbManager.executeQuery<{ word1: string; content: string | null }>(
      async (client) =>
        client.query(
          `SELECT d.word1, val.content
             FROM validations val
             JOIN ${table} d ON d.id = val."entryId" AND d.language = val.language
            WHERE val.language = $1
              AND val.action = 'approve'
              AND val.field IN ('exampleSentence0', 'exampleSentence1', 'exampleSentence2')
              AND d.word1 = ANY($2)`,
          [language, words]
        )
    );

    for (const row of result.recordset) {
      if (row.content == null) continue; // flags carry no content
      let contents = approvedByWord.get(row.word1);
      if (!contents) {
        contents = new Set<string>();
        approvedByWord.set(row.word1, contents);
      }
      // No label/index in the pretty body (composeExampleSentenceBody), so the
      // per-sentence match is naturally index-agnostic — a reorder of
      // exampleSentences doesn't orphan an exact approval.
      contents.add(row.content);
    }
    return approvedByWord;
  }

  /**
   * An approval is valid for THIS sentence only if the approved content matches the
   * current det data — an approval recorded before the sentence was regenerated,
   * re-tagged, or edited must not carry over to data no human reviewed.
   *
   * The comparison rebuilds `composeExampleSentenceBody` (the same formatter
   * ValidationService uses to compose the doc a validator reads) from the
   * sentence's CURRENT `foreignText`/`english` — the only two fields the validator
   * ever sees or approves. The sentence passed in must be the UN-enriched object
   * (before `_segments`/`segmentMetadata`/`humanApproved` are spread on), exactly
   * as stored in the det column.
   */
  private isSentenceHumanApproved(
    approvedContents: Set<string> | undefined,
    sentence: Record<string, unknown>
  ): boolean {
    if (!approvedContents || approvedContents.size === 0) return false;
    const body = composeExampleSentenceBody({
      foreignText: sentence?.foreignText,
      english: sentence?.english,
    });
    return approvedContents.has(sanitizeDocumentContent(body));
  }

  /**
   * Attach the four ENTRY-LEVEL approval flags to each entry — `definitionsApproved`,
   * `partsOfSpeechApproved`, `difficultyApproved`, `frequencyScoreApproved` — each TRUE
   * iff a validator approved that `validations` field (docs/DATA_VALIDATION_SYSTEM.md)
   * AND the approval still matches the entry's CURRENT raw det data. Falsy ⇒ the client
   * renders that surface with the AI-generated treatment.
   *
   * "Entry-level" distinguishes these from the per-sentence `humanApproved` flag: they
   * describe the entry as a whole, so they can all be resolved from one raw-column read
   * plus one `validations` read, regardless of batch size.
   *
   * `definitions` stays a BUNDLE of two columns (`definitions` + `longDefinition`,
   * mirroring ValidationService.composeBody) — regenerating either invalidates the whole
   * approval. `partsOfSpeech` used to be a third column in that bundle; migration 132
   * split it into its own field so POS churn no longer invalidates a definitions review
   * (and vice versa).
   *
   * `approvedSenseFrequencyLabels` rides along in the same pass but is NOT entry-level:
   * it lists the `definitionClusters[].sense` labels whose per-sense commonality still
   * carries a valid approval (migration 139). One extra bucket in the same query — no
   * extra round trip — because the eip/cdp Commonality chip shows the SELECTED SENSE's
   * score on a clustered word, so that chip needs a per-sense answer.
   *
   * Independent of enrichExampleSentencesMetadataBatch (no exampleSentences
   * precondition) — callers chain it alongside enrichLongDefinitionMetadataBatch.
   * Reads the RAW det columns fresh (not the caller's already-transformed
   * `longDefinition` display string) so the comparison matches composeBody exactly.
   */
  async enrichFieldApprovalsBatch<T extends {
    word1?: string;
    entryKey?: string;
  }>(entries: T[], language: string = 'zh'): Promise<Array<T & EntryApprovalFlags>> {
    const words = [...new Set(
      entries.map(e => e.word1 ?? e.entryKey).filter((w): w is string => !!w)
    )];
    if (words.length === 0) return entries.map(e => ({ ...e, ...NO_APPROVALS }));

    const table = dictTableForLanguage(language);
    const rawResult = await this.dbManager.executeQuery<EntryApprovalRawColumns>(
      async (client) =>
        client.query(
          `SELECT word1, "partsOfSpeech", definitions, "longDefinition", difficulty,
                  "frequencyScore", "definitionClusters"
             FROM ${table} WHERE word1 = ANY($1) AND language = $2`,
          [words, language]
        )
    );
    const rawByWord = new Map(rawResult.recordset.map(r => [r.word1, r]));
    const approvedByWord = await this.fetchApprovedEntryFieldContents(words, language);

    return entries.map(entry => {
      const word = entry.word1 ?? entry.entryKey;
      const raw = word ? rawByWord.get(word) : undefined;
      if (!raw) return { ...entry, ...NO_APPROVALS };
      const approved = approvedByWord.get(word!);
      // One rebuild-and-compare per field: the stored approval is only still valid if
      // the formatter run over TODAY's column value reproduces it byte-for-byte.
      const matches = (field: ValidationField, body: string) =>
        !!approved?.get(field)?.has(sanitizeDocumentContent(body));
      return {
        ...entry,
        definitionsApproved: matches('definitions', composeDefinitionsBody(raw)),
        partsOfSpeechApproved: matches('partsOfSpeech', composePartsOfSpeechBody(raw.partsOfSpeech)),
        difficultyApproved: matches('difficulty', composeDifficultyBody(raw.difficulty)),
        frequencyScoreApproved: matches('frequencyScore', composeFrequencyScoreBody(raw.frequencyScore)),
        // Per-SENSE commonality: same rebuild-and-compare, once per cluster. The sense
        // label is inside the body, so a cluster whose label survived but whose score
        // was re-scored drops out, and so does one that was renamed away entirely.
        approvedSenseFrequencyLabels: (raw.definitionClusters ?? [])
          .filter((cluster) =>
            !!cluster?.sense &&
            matches('senseFrequencyScore', composeSenseFrequencyScoreBody(cluster.sense, cluster.frequencyScore ?? null))
          )
          .map((cluster) => cluster.sense),
      };
    });
  }

  /**
   * Batch-fetch human-APPROVED bodies for every field in `APPROVAL_FIELDS`, keyed by
   * headword then by field. Mirrors fetchApprovedSentenceContents but covers all of them
   * in ONE query (they share a join and a batch), and keeps them bucketed per field so a
   * `definitions` approval can never satisfy a `partsOfSpeech` comparison. The per-sense
   * field shares ONE bucket across an entry's senses — its `senseLabel` is inside the
   * body text, so the byte-for-byte compare already distinguishes them. A field's bucket is a Set because different validators may have
   * approved different revisions of the same field — any one matching today's data
   * counts as approved.
   */
  private async fetchApprovedEntryFieldContents(
    words: string[],
    language: string
  ): Promise<Map<string, Map<ValidationField, Set<string>>>> {
    const approvedByWord = new Map<string, Map<ValidationField, Set<string>>>();
    if (words.length === 0) return approvedByWord;

    const table = dictTableForLanguage(language);
    const result = await this.dbManager.executeQuery<{
      word1: string;
      field: ValidationField;
      content: string | null;
    }>(
      async (client) =>
        client.query(
          `SELECT d.word1, val.field, val.content
             FROM validations val
             JOIN ${table} d ON d.id = val."entryId" AND d.language = val.language
            WHERE val.language = $1
              AND val.action = 'approve'
              AND val.field = ANY($2)
              AND d.word1 = ANY($3)`,
          [language, APPROVAL_FIELDS, words]
        )
    );

    for (const row of result.recordset) {
      if (row.content == null) continue; // flags carry no content
      let byField = approvedByWord.get(row.word1);
      if (!byField) {
        byField = new Map<ValidationField, Set<string>>();
        approvedByWord.set(row.word1, byField);
      }
      let contents = byField.get(row.field);
      if (!contents) {
        contents = new Set<string>();
        byField.set(row.field, contents);
      }
      contents.add(row.content);
    }
    return approvedByWord;
  }

  /**
   * Spanish counterpart of enrichExampleSentencesMetadataBatch. Spanish is written
   * in Latin script with word boundaries, so there is no greedy character
   * segmentation, no pinyin, and no particle/classifier model. Instead:
   *   - `_segments` = the sentence split on whitespace (the rendered word tokens).
   *   - `segmentMetadata[token]` = { definition } looked up from dictionaryentries_es
   *     by the token's punctuation-stripped, lowercased form.
   *
   * One batched query covers every word across every sentence. `word1` is matched
   * case-insensitively; the first row's first definition wins for homographs.
   */
  private async enrichSpanishExampleSentencesMetadataBatch<T extends {
    word1?: string;
    entryKey?: string;
    exampleSentences?: Array<{ foreignText: string; english: string; partOfSpeechDict?: Record<string, string>; [key: string]: any }> | null;
  }>(entries: T[], withSentences: T[], language: string = 'es'): Promise<T[]> {
    // Strip leading/trailing punctuation (incl. Spanish ¿ ¡ « » and ASCII) from a
    // token, leaving letters/numbers/inner hyphens/apostrophes for dictionary lookup.
    const cleanToken = (token: string): string =>
      token.replace(/^[^\p{L}\p{N}]+/u, '').replace(/[^\p{L}\p{N}]+$/u, '');

    // 1. Collect every distinct lowercased word form across all sentences.
    const lookupForms = new Set<string>();
    for (const entry of withSentences) {
      for (const sentence of entry.exampleSentences!) {
        for (const rawToken of sentence.foreignText.split(/\s+/)) {
          const cleaned = cleanToken(rawToken).toLowerCase();
          if (cleaned) lookupForms.add(cleaned);
        }
      }
    }

    // 2. One batch query against the Spanish dictionary table. (BaseDAL.tableName is
    //    dictionaryentries_zh, so query dictionaryentries_es explicitly here.)
    const defByForm = new Map<string, string>();
    if (lookupForms.size > 0) {
      const result = await this.dbManager.executeQuery<any>(async (client) => {
        return await client.query(
          `SELECT lower(word1) AS form, definitions
           FROM dictionaryentries_es
           WHERE lower(word1) = ANY($1)`,
          [[...lookupForms]]
        );
      });
      for (const row of result.recordset) {
        if (defByForm.has(row.form)) continue; // first row wins for homographs
        const defs = Array.isArray(row.definitions) ? row.definitions : [];
        const first = defs.find((d: unknown) => typeof d === 'string' && d.trim().length > 0);
        if (first) defByForm.set(row.form, first);
      }
    }

    // 2b. Batch-fetch human approvals so each sentence carries `humanApproved`,
    //     mirroring the Chinese path (docs/DATA_VALIDATION_SYSTEM.md).
    const approvedByWord = await this.fetchApprovedSentenceContents(withSentences, language);

    // 3. Attach _segments (whitespace tokens) + per-token definitions + humanApproved.
    return entries.map(entry => {
      if (!entry.exampleSentences?.length) return entry;
      const approvedContents = approvedByWord.get(entry.word1 ?? entry.entryKey ?? '');
      return {
        ...entry,
        exampleSentences: entry.exampleSentences.map(sentence => {
          const segments = sentence.foreignText.split(/\s+/).filter(Boolean);
          const segmentMetadata: Record<string, { definition?: string }> = {};
          for (const token of segments) {
            const def = defByForm.get(cleanToken(token).toLowerCase());
            if (def) segmentMetadata[token] = { definition: def };
          }
          return {
            ...sentence,
            _segments: segments,
            segmentMetadata,
            humanApproved: this.isSentenceHumanApproved(approvedContents, sentence),
          };
        }),
      };
    });
  }

  /**
   * Batch-fetch particle/classifier annotations for a set of single characters.
   * Issues one DB query regardless of the set size.
   * Returns a Map keyed by character; each value is an array of entries since a single
   * character can be both a particle and a classifier (separate rows in the table).
   *
   * @param characters - Set of single-character strings to look up
   * @param language   - Language filter (default: 'zh')
   */
  private async fetchParticlesAndClassifiers(
    characters: Set<string>,
    language: string = 'zh'
  ): Promise<Map<string, ParticleClassifierEntry[]>> {
    if (characters.size === 0) return new Map();

    const result = await this.dbManager.executeQuery<any>(async (client) => {
      return await client.query(
        `SELECT id, character, language, type, definition, "createdAt"
         FROM particlesandclassifiers
         WHERE character = ANY($1) AND language = $2`,
        [[...characters], language]
      );
    });

    const map = new Map<string, ParticleClassifierEntry[]>();
    for (const row of result.recordset) {
      const existing = map.get(row.character) ?? [];
      existing.push({
        id: row.id,
        character: row.character,
        language: row.language,
        type: row.type as 'particle' | 'classifier',
        definition: row.definition,
        createdAt: row.createdAt,
      });
      map.set(row.character, existing);
    }
    return map;
  }

  /**
   * Enrich each entry's `longDefinition` into `longDefinitionParts` — an ordered list of
   * English-prose parts and embedded-Chinese parts. The Chinese parts carry the same
   * `{ foreignText, _segments, segmentMetadata }` shape as an example sentence, so the
   * client renders them as cpcd with the identical hover/tap definition popup.
   *
   * Chinese-only: `longDefinition` for non-`zh` languages (e.g. Spanish) has no Han runs,
   * so it returns a single text part with no DB work. Mirrors enrichExampleSentencesMetadataBatch:
   * one batched dictionary query + one batched particle/classifier query across all entries.
   * Computed on-the-fly; not stored in the DB.
   *
   * ALSO where the per-SENSE shape (zh, docs/DEFINITION_CLUSTERS.md) is unpacked. The
   * column holds one definition per sense, and the learner sees only the sense their card
   * is on — but that pick changes CLIENT-SIDE (the flp/cdp sense picker is optimistic and
   * triggers no refetch), so narrowing here alone would leave the panel showing the
   * previous sense's text. Every sense is therefore shipped, each with its OWN parts, as
   * `longDefinitionSenses`; the client resolves which one to render (resolveLongDefinition
   * in src/utils/definitionUtils.ts), exactly as it already resolves dd. `longDefinition` /
   * `longDefinitionParts` stay populated with the currently-resolved sense so every
   * existing consumer (and any payload that never carries the senses) keeps working.
   *
   * @param entries - Objects with optional `longDefinition` field (raw JSONB or hydrated
   *                  string), optionally `longDefinitionRaw` / `definitionClusters` /
   *                  `selectedSense` to resolve the current sense
   * @param language - Language filter for dictionary lookups (default: 'zh')
   */
  async enrichLongDefinitionMetadataBatch<T extends {
    longDefinition?: string | null;
    longDefinitionRaw?: LongDefinitionValue | null;
    longDefinitionCitations?: LongDefinitionCitation[] | null;
    definitionClusters?: DefinitionCluster[] | null;
    selectedSense?: string | null;
  }>(entries: T[], language: string = 'zh'): Promise<T[]> {
    // `longDefinition` is stored as JSONB (migration 70) — a per-sense array for zh, a
    // per-POS object for es/legacy rows. Some callers reach here with that raw value
    // (dictJoin-based queries bypass the row→entity map) and others with the string
    // mapRowToEntity already hydrated (plus `longDefinitionRaw` alongside it). Keep the
    // raw value for the per-sense unpacking below, then resolve the display string from
    // it — `selectedSense` may have been attached after mapRowToEntity ran — so the API
    // never leaks the raw JSONB.
    const rawByEntry = entries.map(entry =>
      (entry.longDefinitionRaw ?? entry.longDefinition) as LongDefinitionValue | null
    );
    entries.forEach((entry, i) => {
      entry.longDefinition = resolveLongDefinition(rawByEntry[i], entry);
      delete entry.longDefinitionRaw;
    });

    // Per-sense definitions (zh) — empty for the legacy per-POS object / plain strings,
    // which have no sense dimension and are served by `longDefinition` alone.
    const sensesByEntry: LongDefinitionSense[][] = rawByEntry.map(raw =>
      Array.isArray(raw)
        ? raw.filter(s => s && typeof s.definition === 'string' && s.definition.trim().length > 0)
        : []
    );

    // One flat segmentation pass over every string we need parts for — the entry's
    // resolved text plus each of its senses — so the batched dictionary query below still
    // happens exactly once for the whole call.
    const texts: string[] = [];
    const resolvedIdx: number[] = [];       // index into `texts` for entry i's resolved string
    const senseIdx: number[][] = [];        // indices into `texts` for entry i's senses
    // Per-text run→translation lookup (migration 126). An entry's citations cover the runs
    // cited by ANY of its senses, so the SAME map rides along with every text that entry
    // contributes — the attach step below matches on the run's exact text.
    const citationsByText: (Map<string, string> | null)[] = [];
    entries.forEach((entry, i) => {
      const citationMap = buildCitationMap(entry.longDefinitionCitations);
      const push = (text: string): number => {
        citationsByText.push(citationMap);
        return texts.push(text) - 1;
      };
      resolvedIdx[i] = push(typeof entry.longDefinition === 'string' ? entry.longDefinition : '');
      senseIdx[i] = sensesByEntry[i].map(s => push(s.definition));
    });

    const partsByText = await this.segmentTextsWithMetadata(texts, language, citationsByText);

    return entries.map((entry, i) => {
      // The raw citation list is a server-side join key only — the translations are already
      // folded into the parts, so drop it rather than shipping a duplicate payload.
      const { longDefinitionCitations: _citations, ...rest } = entry;
      return {
        ...(rest as T),
        longDefinitionParts: partsByText[resolvedIdx[i]],
        longDefinitionSenses: sensesByEntry[i].length
          ? sensesByEntry[i].map((s, j) => ({ ...s, parts: partsByText[senseIdx[i][j]] }))
          : null,
      };
    });
  }

  /**
   * Split each text into `LongDefinitionPart[]` (English prose runs + embedded-Chinese runs
   * carrying cpcd segmentation metadata), sharing ONE batched dictionary query across every
   * text. Extracted from enrichLongDefinitionMetadataBatch so an entry's resolved definition
   * and each of its per-sense definitions can be segmented in the same pass.
   *
   * Returns one entry per input text, positionally; null for an empty text.
   *
   * `citationsByText` (optional, positional) supplies each text's run→English-translation
   * lookup — det's `longDefinitionCitations` (migration 126) or the comparison cache's
   * `citations` (migration 127). A matched run gets `translation` on its `foreign` part,
   * which flips the client to whole-run highlight + translation; an unmatched run keeps
   * the per-segment popup.
   *
   * A citation is applied ONLY to a run that is not itself a det headword — see the
   * `detWords` check below.
   */
  /**
   * GSA-segment arbitrary target-language text and attach the per-segment popup metadata
   * (pronunciation + dd) the est's `SegmentedSentenceDisplay` renders.
   *
   * Public because a second surface needed it: Immersive World (removed 2026-11-09, archived — docs/ARCHIVED_FEATURES.md) handed NPC
   * dialogue through here so a spoken line was tappable in exactly the way an example
   * sentence is. That is also why the method below is no longer named
   * for long definitions — it never was about them, it was about "text with embedded
   * target-language runs", which a bubble is too.
   *
   * Batched: one dictionary query covers every text in the array, so a whole scene's
   * authored lines cost the same round trip as one.
   */
  async segmentTexts(
    texts: string[],
    language: string
  ): Promise<(LongDefinitionPart[] | null)[]> {
    return this.segmentTextsWithMetadata(texts, language);
  }

  private async segmentTextsWithMetadata(
    texts: string[],
    language: string,
    citationsByText?: (Map<string, string> | null)[]
  ): Promise<(LongDefinitionPart[] | null)[]> {
    // Split each text into runs once; reused for both candidate collection and the final
    // part assembly below.
    const runsByText = texts.map(text => (text ? splitHanRuns(text) : []));

    // Only Chinese runs need dictionary segmentation. For non-zh (no Han) this stays empty
    // and we short-circuit without touching the DB.
    const allCandidates = new Set<string>();
    // Runs LONGER than the segmentation window (getAllSubstrings caps candidates at 4 chars)
    // that we still need a det-membership answer for — see `detWords` below. Shorter runs are
    // already covered by their own substring set.
    const longRunCandidates = new Set<string>();
    if (language === 'zh') {
      for (const runs of runsByText) {
        for (const run of runs) {
          if (run.type !== 'han') continue;
          for (const candidate of getAllSubstrings(run.value)) {
            allCandidates.add(candidate);
          }
          if ([...run.value].length > SEGMENTATION_MAX_TOKEN_CHARS) longRunCandidates.add(run.value);
        }
      }
    }

    if (allCandidates.size === 0) {
      // No embedded Chinese anywhere: every long definition is a single text part.
      return runsByText.map(runs =>
        runs.length ? runs.map(run => ({ type: 'text' as const, value: run.value })) : null
      );
    }

    // Single batch dictionary query for all Chinese runs across all texts, plus the
    // over-length whole runs (membership only, see below).
    const dictEntries = await this.findMultipleByWord1(
      [...allCandidates, ...longRunCandidates],
      language
    );

    // Every headword the batch found — the authority for "does this run have a det entry?".
    // Built from the RAW result so 5+ char headwords (5.7k of them in zh: idioms, set
    // phrases) are answerable, which `dictMap` alone cannot do.
    const detWords = new Set(dictEntries.map(entry => entry.word1));

    // Segmentation inputs are built from the ≤4-char subset ONLY, i.e. exactly the rows the
    // candidate set used to return before the over-length runs were added. Feeding the long
    // rows in would be inert for GSA matching (it never tries tokens longer than 4) but NOT
    // for buildExcludeSet, which would absorb their `matchException` tokens and could change
    // how unrelated runs segment.
    const segmentationEntries = dictEntries.filter(
      entry => [...entry.word1].length <= SEGMENTATION_MAX_TOKEN_CHARS
    );
    const dictMap = buildDictMap(segmentationEntries);
    const excludeTokens = buildExcludeSet(segmentationEntries);

    return runsByText.map((runs, textIndex) => {
      if (runs.length === 0) return null;
      const citations = citationsByText?.[textIndex] ?? null;
      return runs.map((run): LongDefinitionPart => {
        if (run.type === 'text') {
          return { type: 'text', value: run.value };
        }
        // Each Chinese run is a mini-sentence: GSA-segment it, then build segment metadata.
        // No partOfSpeechDict/translation context exists for an inline definition word, so
        // particle/classifier annotation is skipped and definitions fall back to the
        // dictionary's best/first sense.
        const segments = segmentWithDict(run.value, dictMap, excludeTokens);
        const segmentMetadata: Record<string, RenderedSegmentMeta> =
          buildSegmentMetadata(segments, dictMap, { excludeTokens });
        // Whole-run translation when this run was translated (see citationsByText). Keyed on
        // the run's exact text, which is what the generator was handed, so the key matches.
        //
        // A run that is ITSELF a det headword is never translated, even when a citation
        // exists for it: the dictionary already glosses it per segment and the popup can
        // drill into the eip, both of which whole-run mode takes away. Translation is for
        // runs det has no answer for — clauses and sentences. Enforced here rather than at
        // write time because the Compare generator (migration 127) cannot know det's
        // contents, and because this way a citation stops rendering by itself once its
        // phrase is later added to det.
        const translation = detWords.has(run.value) ? null : (citations?.get(run.value) ?? null);
        return {
          type: 'foreign',
          foreignText: run.value,
          _segments: segments,
          segmentMetadata,
          ...(translation ? { translation } : {}),
        };
      });
    });
  }

  /**
   * Record that `word1` has cached TTS audio in `voice` (the resolved provider voice name)
   * on its det row — `"ttsVoice"`, the "which det rows have audio" hint. Routed to the
   * per-language det table and matched by (word1, language), because the TTS callers
   * know the headword but not det's primary key.
   *
   * Policy (which voices may be stamped at all, when to call this) lives in
   * `CardAudioService.recordAudioVoice` — this method only writes.
   * Referenced by: docs/AUDIO_PLAYBACK.md § 6.
   */
  async stampTtsVoice(word1: string, language: string, voice: string): Promise<void> {
    const table = dictTableForLanguage(language);
    await this.dbManager.executeQuery<any>(async (client) => {
      return await client.query(
        `UPDATE ${table} SET "ttsVoice" = $1 WHERE word1 = $2 AND language = $3`,
        [voice, word1, language]
      );
    });
  }

  /**
   * True when the zh headword is discoverable but NOT yet fully enriched per the backfill
   * manifest — the lazy-enrichment worker's own candidacy rule (`buildIncompletePredicate`),
   * so "the runtime would trigger it" and "the worker would process it" can never disagree.
   * zh only: the manifest is zh's (Spanish is paused).
   *
   * Referenced by: LazyEnrichmentService.run (gate 3), docs/DISCOVER_LAZY_ENRICHMENT.md § 5.
   */
  async isLazyEnrichmentCandidate(word1: string): Promise<boolean> {
    const predicate = buildIncompletePredicate('de');
    const result = await this.dbManager.executeQuery<{ one: number }>(async (client) =>
      client.query(
        `SELECT 1 AS one
           FROM dictionaryentries_zh de
          WHERE de.word1 = $1 AND de.language = 'zh'
            AND ${discoverSupplyGate()}
            AND ${predicate}
          LIMIT 1`,
        [word1]
      )
    );
    return result.recordset.length > 0;
  }

  /**
   * Insert a dictionary entry into ITS LANGUAGE's table. Used only by the import
   * scripts; `definitions` arrives already JSON-stringified.
   *
   * The target table comes from `data.language`, not from a constructor argument —
   * this used to write to `this.tableName` (always `dictionaryentries_zh`), so an
   * `es` create would have silently landed in the Chinese table.
   */
  async create(data: DictionaryEntryCreateData): Promise<DictionaryEntry> {
    const table = dictTableForLanguage(data.language);
    const result = await this.dbManager.executeQuery<any>(async (client) => {
      return await client.query(`
        INSERT INTO ${table} (language, word1, word2, pronunciation, definitions)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING ${DICTIONARY_COLUMNS}
      `, [
        data.language,
        data.word1,
        data.word2 || null,
        data.pronunciation || null,
        data.definitions // Already a JSON string from import script
      ]);
    });

    return this.mapRowToEntity(result.recordset[0]);
  }
}
