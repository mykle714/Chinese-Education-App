/**
 * Review flags for a word whose DEFAULT sense is a grammatical-function sense —
 * the "grammatical default" check run by the zh clusterer after every clustering.
 *
 * LAYER: data-enrichment (backfill) lib, zh. Deterministic, no API calls, no writes:
 * it only returns review notes, which the clusterer prints as `⚠ CLUSTER REVIEW`
 * lines for the agent driving the pipeline to surface.
 *
 * WHY A FLAG AND NOT A FIX (decided 2026-12-13). 儿 shipped with the dd "retroflex
 * suffix" and 子 with "noun suffix": the suffix sense outscores "child / son" because it
 * genuinely IS the dominant use (the 2026-11-17 bound-form review lowered "child / son"
 * to 3 as compound-only). So the data is right and re-ranking the senses would be
 * wrong. What is wrong is offering a card that reads as grammar jargon in acp. Those
 * words go on `ACP_EXCLUDED_WORDS` (server/utils/sortPackRules.ts), and this check finds
 * the NEXT one as the backfill cron promotes new words, so a human can judge its dd.
 *
 * Two notes, each only for a word not already on the acp exclusion list:
 *   1. grammatical default — the default sense's every `pos` is a grammatical-function
 *      tag (particle, suffix, prefix, bound form, morpheme). Classifiers are excluded:
 *      their "classifier for …" house style (docs/DEFINITION_CLUSTERS.md § Classifier
 *      senses) already reads as a meaning.
 *   2. hidden top sense — a cluster whose lead gloss is entirely parenthetical (so the
 *      picker drops it) outscores the default. That is how 把 showed "classifier for
 *      things with handles" while its 5-scored object-marker sense was invisible. The
 *      fix is a REWRITES entry in chinese/rewrite-parenthetical-glosses.js.
 *
 * Referenced by: chinese/backfill-cluster-definitions.js (after Stage C.6).
 * Documented in: docs/DEFINITION_CLUSTERS.md § "Grammatical defaults".
 */

import { isDisplayable, clusterLeadGloss, defaultClusterIndex } from '../../shared/lib/senseClusters.js';
import { isExcludedFromAcp } from '../../../../utils/sortPackRules.js';

/** `pos` tags that make a sense a grammatical function rather than a meaning. */
export const GRAMMATICAL_FUNCTION_POS = new Set(['particle', 'suffix', 'prefix', 'bound form', 'morpheme']);

/** True when every one of the cluster's `pos` tags is a grammatical-function tag. */
export function isGrammaticalFunctionSense(cluster) {
  const pos = Array.isArray(cluster?.pos) ? cluster.pos : [];
  return pos.length > 0 && pos.every((p) => GRAMMATICAL_FUNCTION_POS.has(p));
}

/**
 * Review notes for one entry's final clusters (empty array = nothing to review).
 * @param {string} word  the headword (det word1)
 * @param {Array} clusters  the clusters about to be written
 */
export function grammaticalDefaultNotes(word, clusters) {
  if (!Array.isArray(clusters) || clusters.length === 0) return [];
  if (isExcludedFromAcp(word, 'zh')) return []; // already judged and listed

  const notes = [];
  const def = clusters[defaultClusterIndex(clusters)];
  if (def && isGrammaticalFunctionSense(def)) {
    notes.push(`grammatical default: the card shows "${clusterLeadGloss(def)}" (sense "${def.sense}", pos ${JSON.stringify(def.pos)}). `
      + 'If that reads as grammar jargon, add the word to ACP_EXCLUDED_WORDS (server/utils/sortPackRules.ts) so acp stops offering it.');
  }

  const defScore = typeof def?.frequencyScore === 'number' ? def.frequencyScore : -1;
  for (const c of clusters) {
    if (!isDisplayable(c) && typeof c?.frequencyScore === 'number' && c.frequencyScore > defScore) {
      notes.push(`hidden top sense: "${c.sense}" (score ${c.frequencyScore}) has an all-parenthetical lead gloss, so the card shows a lower sense instead. `
        + 'Add a REWRITES entry in chinese/rewrite-parenthetical-glosses.js.');
    }
  }
  return notes;
}
