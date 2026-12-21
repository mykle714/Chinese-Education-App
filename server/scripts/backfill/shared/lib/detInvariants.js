/**
 * Data-invariant ("contract") checks for ONE `dictionaryentries_zh` row.
 *
 * LAYER: data-enrichment (backfill) utility layer — pure, no DB, no network, so the
 * promotion gate, the read-only report and the unit tests all run the same code.
 *
 * WHAT IT IS FOR: the manifest (./requiredScripts.js) proves every enrichment STEP ran
 * at its current version. It cannot prove the COLUMNS those steps wrote are usable: a
 * step can be stamped while its column was later nulled by a hand repair (the
 * /mark-discoverable §A1.5 pronunciation fix nulls `tone` but leaves its stamp), carry
 * a legacy shape, or point at a sense label that a re-cluster removed. These checks look
 * at the data itself. A row that fails any of them is NOT promoted to discoverable by
 * scripts/backfill/promote-discoverable.js (the hourly PPE oracle cron's only promotion
 * path) or by scripts/backfill/run-lazy-enrichment.js; each violation is printed to
 * stdout for the agent/human running the round.
 *
 * zh ONLY. Spanish is paused (CLAUDE.md); the es row shape differs (no tone/breakdown/
 * classifier, legacy per-POS longDefinition) — see docs/DEFERRED_WORK.md.
 *
 * Every rule here is one the docs state as a hard rule; soft outcomes the pipeline
 * deliberately writes and flags for review (long-definition length overruns, headword
 * citations, open-vocabulary cluster POS such as "proper noun", NULL
 * breakdownElaboration / iconId / maxCharStrokeCount) are NOT violations. The rule
 * list, with its doc source and the rules considered and dropped, is in
 * docs/DEFINITION_CLUSTERS.md § "Row invariants (the promotion contract)".
 *
 * Referenced by:
 *   - scripts/backfill/promote-discoverable.js        (promotion gate)
 *   - scripts/backfill/run-lazy-enrichment.js         (promotion gate, runtime trigger)
 *   - scripts/backfill/shared/check-det-invariants.js (read-only corpus report)
 *   - server/__tests__/detInvariants.test.ts
 * Documented in: docs/DEFINITION_CLUSTERS.md § "Row invariants (the promotion contract)",
 * README_BACKFILL_SCRIPT.md, .claude/commands/mark-discoverable.md §A4.
 */

import { maxClusterScore } from './senseClusters.js';
import { ALLOWED_POS_TAG_SET } from './posTags.js';
import { isZhBoundForm } from './boundForms.js';

/**
 * The det columns the checks read — the SELECT list a caller must fetch (quoted for
 * Postgres). Kept here so the gate and the report cannot drift from the checks.
 */
export const DET_INVARIANT_COLUMNS = [
  'id', 'word1', 'tone', '"numberedPinyin"', 'difficulty', '"frequencyScore"',
  'definitions', '"partsOfSpeech"', '"longDefinition"', '"longDefinitionCitations"',
  '"exampleSentences"', '"wordForms"', '"definitionClusters"', 'breakdown',
  'classifier', 'components',
];

/**
 * Every violation code, with a one-line description. The report script prints counts
 * in this order; codes are stable (greppable in stdout), so rename with care.
 */
export const DET_INVARIANTS = [
  // ── completeness: the columns /mark-discoverable §A requires, with their shapes ──
  ['boundForm', 'word1 is a phrase-bound base (shared/lib/boundForms.js) — never a card'],
  ['tone.missing', 'tone is NULL/empty or not a digit string 0–5 (one digit per syllable)'],
  ['numberedPinyin.missing', 'numberedPinyin is NULL/empty'],
  ['difficulty.range', 'difficulty is not an integer 1–6'],
  ['frequencyScore.range', 'frequencyScore is not an integer 1–5'],
  ['definitions.shape', 'definitions is not a non-empty array of non-empty strings'],
  ['partsOfSpeech.shape', 'partsOfSpeech is not a non-empty, duplicate-free array of ALLOWED_POS_TAGS'],
  ['longDefinition.missing', 'longDefinition is NULL or empty'],
  ['longDefinition.legacyShape', 'longDefinition is the pre-v14 per-POS object, not the per-(sense, POS) array'],
  ['longDefinition.elementShape', 'a longDefinition element lacks a non-empty sense / pos / definition string'],
  ['longDefinitionCitations.shape', 'longDefinitionCitations is NULL or not an array of {zh, en} strings ([] is valid)'],
  ['exampleSentences.missing', 'exampleSentences is NULL or empty'],
  ['exampleSentences.elementShape', 'a sentence lacks foreignText / english / a non-empty segments array of strings'],
  ['exampleSentences.segmentsJoin', "a sentence's segments do not concatenate to its foreignText"],
  ['wordForms.shape', 'wordForms is NULL, not an object, or has a non-string value ({} is valid)'],
  ['breakdown.shape', 'multi-char word: breakdown is NULL/empty, not an object, a key is not a character of word1, or a value lacks a definition'],
  ['classifier.shape', 'noun: classifier is NULL or not an array of strings ([] is valid)'],
  ['components.shape', 'single-char word: components is NULL or not an array ([] = atomic, valid)'],
  // ── definitionClusters well-formedness ──
  ['definitionClusters.missing', 'definitionClusters is NULL or empty'],
  ['definitionClusters.sense', 'a cluster lacks a non-empty sense label'],
  ['definitionClusters.duplicateSense', 'two clusters share a sense label (labels must be unique within the entry)'],
  ['definitionClusters.glosses', 'a cluster lacks a non-empty glosses array of non-empty strings'],
  ['definitionClusters.frequencyScore', 'a cluster frequencyScore is not an integer 1–5 (null = scoring failed)'],
  ['definitionClusters.reading', 'a cluster lacks a non-empty reading (zh: numbered pinyin of that sense)'],
  ['definitionClusters.pos', 'a cluster pos is neither null nor an array of non-empty strings'],
  // ── cross-column joins on the row itself ──
  ['frequencyInvariant', 'frequencyScore != MAX(definitionClusters[*].frequencyScore)'],
  ['longDefinition.orphanSense', 'a longDefinition element names a sense no cluster carries'],
  ['longDefinition.uncoveredSense', 'a cluster has no longDefinition element (one per (sense, POS) pair)'],
  ['exampleSentences.sense', "a sentence's sense is missing or is not one of the entry's cluster labels"],
].map(([code, describe]) => ({ code, describe }));

// ── small predicates ─────────────────────────────────────────────────────────

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;
const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isIntIn = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const isNonEmptyStringArray = (v) => Array.isArray(v) && v.length > 0 && v.every(isNonEmptyString);

/**
 * jsonb normally arrives parsed from `pg`, but a row built by hand (or read through a
 * text cast) may carry the raw JSON string. Parse it; an unparseable string is returned
 * as-is so the shape checks below report it rather than this helper throwing.
 */
function json(v) {
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return v; }
}

/** smallint columns arrive as numbers from `pg`; tolerate numeric strings. */
function int(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && /^-?\d+$/.test(v.trim())) return Number(v);
  return v;
}

/** Characters of word1, code-point aware (a surrogate-pair hanzi is ONE character). */
const chars = (word) => [...String(word ?? '')];

// ── the checks ───────────────────────────────────────────────────────────────

/**
 * Check one `dictionaryentries_zh` row against every invariant.
 *
 * @param {object} row  a det row with at least DET_INVARIANT_COLUMNS (jsonb parsed or raw)
 * @returns {{ code: string, message: string }[]}  empty when the row is clean
 */
export function checkDetRowInvariants(row) {
  const out = [];
  const add = (code, message) => out.push({ code, message });
  const word = String(row?.word1 ?? '');
  const wordChars = chars(word);

  // ── completeness / shapes ──
  if (isZhBoundForm(word)) add('boundForm', `${word} is phrase-bound`);

  // tone: one digit per syllable, 0 = neutral (chinese/backfill-tones.js → extractTones).
  if (!(typeof row.tone === 'string' && /^[0-5]+$/.test(row.tone))) {
    add('tone.missing', `tone=${JSON.stringify(row.tone ?? null)}`);
  }
  if (!isNonEmptyString(row.numberedPinyin)) add('numberedPinyin.missing', 'numberedPinyin is empty');

  const difficulty = int(row.difficulty);
  if (!isIntIn(difficulty, 1, 6)) add('difficulty.range', `difficulty=${JSON.stringify(row.difficulty ?? null)}`);
  const wordScore = int(row.frequencyScore);
  if (!isIntIn(wordScore, 1, 5)) add('frequencyScore.range', `frequencyScore=${JSON.stringify(row.frequencyScore ?? null)}`);

  const definitions = json(row.definitions);
  if (!isNonEmptyStringArray(definitions)) add('definitions.shape', 'definitions is not a non-empty string array');

  const pos = json(row.partsOfSpeech);
  if (!isNonEmptyStringArray(pos) || new Set(pos).size !== pos.length
      || pos.some((p) => !ALLOWED_POS_TAG_SET.has(p))) {
    add('partsOfSpeech.shape', `partsOfSpeech=${JSON.stringify(pos ?? null)}`);
  }

  // definitionClusters first: several cross-column checks below join against its labels.
  const clusters = json(row.definitionClusters);
  const clusterList = Array.isArray(clusters) ? clusters : [];
  const senseLabels = new Set();
  if (clusterList.length === 0) {
    add('definitionClusters.missing', 'definitionClusters is NULL or empty');
  } else {
    clusterList.forEach((c, i) => {
      const at = `cluster[${i}]`;
      if (!isPlainObject(c) || !isNonEmptyString(c.sense)) {
        add('definitionClusters.sense', `${at} has no sense label`);
      } else if (senseLabels.has(c.sense)) {
        add('definitionClusters.duplicateSense', `${at} repeats sense "${c.sense}"`);
      } else {
        senseLabels.add(c.sense);
      }
      if (!isNonEmptyStringArray(c?.glosses)) add('definitionClusters.glosses', `${at} glosses=${JSON.stringify(c?.glosses ?? null)}`);
      if (!isIntIn(c?.frequencyScore, 1, 5)) add('definitionClusters.frequencyScore', `${at} frequencyScore=${JSON.stringify(c?.frequencyScore ?? null)}`);
      if (!isNonEmptyString(c?.reading)) add('definitionClusters.reading', `${at} has no reading`);
      if (!(c?.pos === null || c?.pos === undefined || (Array.isArray(c.pos) && c.pos.every(isNonEmptyString)))) {
        add('definitionClusters.pos', `${at} pos=${JSON.stringify(c.pos)}`);
      }
    });
  }

  // longDefinition: per-(sense, POS) array (backfill-long-definitions.js v15+).
  const longDef = json(row.longDefinition);
  if (longDef === null || longDef === undefined || (Array.isArray(longDef) && longDef.length === 0)) {
    add('longDefinition.missing', 'longDefinition is NULL or empty');
  } else if (isPlainObject(longDef)) {
    add('longDefinition.legacyShape', `per-POS object keyed ${Object.keys(longDef).join(',')}`);
  } else if (!Array.isArray(longDef)) {
    add('longDefinition.elementShape', `longDefinition is a ${typeof longDef}`);
  } else {
    const covered = new Set();
    longDef.forEach((e, i) => {
      if (!isPlainObject(e) || !isNonEmptyString(e.sense) || !isNonEmptyString(e.pos) || !isNonEmptyString(e.definition)) {
        add('longDefinition.elementShape', `longDefinition[${i}] is malformed`);
        return;
      }
      covered.add(e.sense);
      if (senseLabels.size && !senseLabels.has(e.sense)) {
        add('longDefinition.orphanSense', `longDefinition[${i}] sense "${e.sense}" matches no cluster`);
      }
    });
    for (const s of senseLabels) {
      if (!covered.has(s)) add('longDefinition.uncoveredSense', `cluster "${s}" has no long definition`);
    }
  }

  const citations = json(row.longDefinitionCitations);
  if (!Array.isArray(citations)
      || !citations.every((c) => isPlainObject(c) && isNonEmptyString(c.zh) && isNonEmptyString(c.en))) {
    add('longDefinitionCitations.shape', citations == null ? 'longDefinitionCitations is NULL' : 'malformed citation list');
  }

  const sentences = json(row.exampleSentences);
  if (!Array.isArray(sentences) || sentences.length === 0) {
    add('exampleSentences.missing', 'exampleSentences is NULL or empty');
  } else {
    sentences.forEach((s, i) => {
      const at = `exampleSentences[${i}]`;
      if (!isPlainObject(s) || !isNonEmptyString(s.foreignText) || !isNonEmptyString(s.english)
          || !Array.isArray(s.segments) || s.segments.length === 0
          || !s.segments.every((seg) => typeof seg === 'string')) {
        add('exampleSentences.elementShape', `${at} is malformed`);
        return;
      }
      // The reader renders segments, the TTS and validators read foreignText — they must agree.
      if (s.segments.join('') !== s.foreignText) {
        add('exampleSentences.segmentsJoin', `${at} segments "${s.segments.join('')}" ≠ "${s.foreignText}"`);
      }
      // docs/EXAMPLE_SENTENCES.md § `sense`: verbatim one of the entry's cluster labels.
      if (!isNonEmptyString(s.sense) || (senseLabels.size && !senseLabels.has(s.sense))) {
        add('exampleSentences.sense', `${at} sense ${JSON.stringify(s.sense ?? null)} matches no cluster`);
      }
    });
  }

  const wordForms = json(row.wordForms);
  if (!isPlainObject(wordForms) || !Object.values(wordForms).every((v) => typeof v === 'string')) {
    add('wordForms.shape', `wordForms=${JSON.stringify(wordForms ?? null)}`);
  }

  // Applicability mirrors the manifest's `when` (requiredScripts.js → appliesTo).
  if (wordChars.length > 1) {
    const breakdown = json(row.breakdown);
    const ok = isPlainObject(breakdown) && Object.keys(breakdown).length > 0
      && Object.entries(breakdown).every(([k, v]) =>
        wordChars.includes(k) && isPlainObject(v) && isNonEmptyString(v.definition));
    if (!ok) add('breakdown.shape', breakdown == null ? 'breakdown is NULL' : 'breakdown is malformed');
  }
  if (Array.isArray(pos) && pos.includes('noun')) {
    const classifier = json(row.classifier);
    if (!Array.isArray(classifier) || !classifier.every(isNonEmptyString)) {
      add('classifier.shape', `classifier=${JSON.stringify(classifier ?? null)}`);
    }
  }
  if (wordChars.length === 1 && !Array.isArray(json(row.components))) {
    add('components.shape', `components=${JSON.stringify(row.components ?? null)}`);
  }

  // ── the word/cluster frequency invariant (docs/DEFINITION_CLUSTERS.md) ──
  const maxCluster = maxClusterScore(clusterList);
  if (Number.isInteger(wordScore) && maxCluster !== null && wordScore !== maxCluster) {
    add('frequencyInvariant', `frequencyScore ${wordScore} ≠ max cluster score ${maxCluster}`);
  }

  return out;
}

/** One-line stdout rendering of a row's violations (the gate and the report share it). */
export function formatViolations(violations) {
  return violations.map((v) => `${v.code}: ${v.message}`).join('; ');
}
