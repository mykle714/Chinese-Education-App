// Columns from the per-language dictionaryentries table (det) that we want to
// surface alongside each vocabentries (vet) row. `de.definition` is the first
// element of det's `definitions` JSONB array — the value rendered as the entry's
// English meaning on flashcards / detail / sort UIs.
//
// `iconId` is the optional FK to icons8 (migration 72), present on both det tables.
// The client renders the icon via <img src="/api/icons8/<iconId>/image">.
//
// `definitionClusters` is the orthogonal sense-cluster column — zh since migration 90,
// es since migration 123 (docs/DEFINITION_CLUSTERS.md). NULL for entries not yet
// clustered. Drives the flp sense-picker dropdown (EnglishBlock).
//
// Split in two so a LIST read can leave out the heavy half:
//   - DICT_LIST_COLS: what a card tile, search, sort and the card's own faces read.
//   - DICT_DETAIL_COLS: what only the eip reads. `exampleSentences` alone is about half of
//     a card's stored size, and Postgres does not de-TOAST a column nobody selects.
// Referenced by docs/CARD_LIBRARY.md § "What the library read returns".
export const DICT_LIST_COLS =
  `de.script, de.pronunciation, de.tone, de."difficulty", de."maxCharStrokeCount", de."partsOfSpeech", ` +
  `de."frequencyScore", ` +
  `de."iconId", ` +
  `de."definitionClusters", ` +
  `de.definition`;

const DICT_DETAIL_COLS =
  `de.breakdown, de."breakdownElaboration", de.synonyms, de."exampleSentences", ` +
  `de."longDefinition", de."longDefinitionCitations"`;

export const DICT_COLS = `${DICT_LIST_COLS}, ${DICT_DETAIL_COLS}`;

// The columns selected inside each branch of the lateral join. Kept identical
// (same names + order) across both per-language tables so the UNION ALL below
// type-checks at the SQL level.
//
// The two branches are now the SAME string, differing only in the table they read.
// They used to diverge: Spanish carried pos / hasMultiplePos / alternateGender /
// alternateMeaning columns (the zh branch substituted typed NULL literals), and a
// `match_rank` expression let the es branch prefer the det row whose pos equalled the
// saved vet pos. All of that existed for one reason — a Spanish word1 spanned SEVERAL
// det rows, one per (pos, gender). Migration 121 merged those rows into one and moved
// the POS/gender split into `definitionClusters`, so "which sense did the learner
// mean?" is now answered ONE LAYER UP by their `selectedSense` label, exactly as it
// already was for Chinese heteronyms.
//
// THREE columns diverge again. (The third, migration 133's `breakdownElaboration` — the
// note under the breakdown rows — is zh-only like the others below.) Migration 126's `longDefinitionCitations` (translations for
// the Chinese runs cited inside a long definition) is a zh-only enrichment — Spanish long
// definitions contain no Han runs — and so is migration 179's `maxCharStrokeCount` (the
// writing queue's ease key, cardQueueRanking.rankCardQueue). The es branch substitutes a
// typed NULL for each to keep the two SELECT lists union-compatible. Same pattern `dictionaryColumns()` uses for definitionClusters.
const dictLateralSelect = (language: 'zh' | 'es'): string =>
  `SELECT script, pronunciation, tone, "difficulty", "partsOfSpeech", "frequencyScore",` +
  (language === 'zh'
    ? `       "maxCharStrokeCount",`
    : `       NULL::smallint AS "maxCharStrokeCount",`) +
  `       breakdown,` +
  (language === 'zh'
    ? `       "breakdownElaboration",`
    : `       NULL::text AS "breakdownElaboration",`) +
  `       synonyms,` +
  `       "exampleSentences", "longDefinition",` +
  (language === 'zh'
    ? `       "longDefinitionCitations",`
    : `       NULL::jsonb AS "longDefinitionCitations",`) +
  `       "iconId",` +
  `       "definitionClusters",` +
  `       definitions, definitions->>0 AS definition`;

// Per-language dictionary join. Dictionary data is split into one table per
// language family (dictionaryentries_zh, dictionaryentries_es) because their
// enrichment columns differ (see CLAUDE.md). The vet row's `language` column
// selects which table to read from: the two UNION ALL branches are mutually
// exclusive on `ve.language`, so at most one yields rows and `de` resolves to
// the correct table. Both branches join on word1 = entryKey.
//
// `word1` is UNIQUE per language in BOTH tables now (zh always was; es since migration
// 121's uq_es_word1_language), so each branch matches at most one row and the join no
// longer needs an ORDER BY to make its pick deterministic. The LIMIT 1 is retained as a
// cheap guard so a future data-integrity slip degrades to one row rather than fanning
// the caller's result set out.
//
// The lateral also exposes `definitions` (the full JSONB array) so callers can
// reference `de.definitions` in WHERE clauses (e.g. unnested definition search)
// without it being returned in the SELECT list.
export const DICT_JOIN =
  `LEFT JOIN LATERAL (` +
  `  ${dictLateralSelect('zh')} FROM dictionaryentries_zh` +
  `    WHERE ve.language <> 'es' AND word1 = ve."entryKey" AND language = ve.language` +
  `  UNION ALL` +
  `  ${dictLateralSelect('es')} FROM dictionaryentries_es` +
  `    WHERE ve.language = 'es' AND word1 = ve."entryKey" AND language = ve.language` +
  `  LIMIT 1` +
  `) de ON true`;
