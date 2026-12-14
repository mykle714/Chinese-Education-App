/**
 * Backfill Script: split a Chinese entry's flat `definitions` into orthogonal
 * SENSE CLUSTERS → writes the `definitionClusters` jsonb column (migration 90).
 *
 * Motivation: many headwords carry mutually-unrelated meanings (会 = "can" /
 * "will" / "to meet" / "meeting" / the kuai4 "to reckon accounts" sense). A
 * single globally-ranked list forces those orthogonal senses to interleave.
 * Clustering groups each sense, ranks glosses prototypical→vernacular WITHIN the
 * cluster, scores each cluster's conversation frequency independently, and keeps clusters
 * themselves orthogonal. See docs/DEFINITION_CLUSTERS.md.
 *
 * Pipeline (per entry):
 *   Stage A — CLUSTER (Sonnet, Opus on retry): partition the entry's glosses
 *     into orthogonal sense clusters, verbatim (every input gloss → exactly one
 *     cluster; no add/rephrase/drop). Each cluster gets a sense label, a reading
 *     (heteronyms differ, e.g. 会计 kuai4), and pos. Clusters come back ordered
 *     most→least useful.
 *   Stage B — ORDER/PRUNE WITHIN each cluster, reusing the shared Pass-1/2
 *     gloss-ordering pipeline (lib/orderGlosses.js). Standalone-safe: works on
 *     raw cedict glosses too, since Pass-1 prunes broken/archaic glosses. (≤1
 *     gloss clusters skip the API.)
 *   Stage C — SCORE each cluster's conversation frequency 1–5 (lib/frequencyScore.js),
 *     independently — the whole point of clustering (会 "can"=5 vs "accounts"=1).
 *   Stage C.5 — TIEBREAK ORDER (shared/lib/tiebreakOrder.js): the 1–5 scale is
 *     coarse and Stage C scores each cluster without seeing its siblings, so
 *     clusters routinely tie. Every read path sorts by score with a STABLE sort,
 *     which means a tie is decided by this array's order — i.e. by whichever sense
 *     the card stars and shows by default. This pass ranks the tied clusters (and
 *     only those, within the slots they already occupy) by the marginal commonality
 *     difference that was too small to move their band. No API call when nothing ties.
 *   Stage C.6 — SHORT LEAD GLOSS (shared/lib/senseShortGloss.js): on a multi-sense
 *     entry, any cluster whose displayed lead (`ddt`) exceeds 20 chars gets ONE
 *     synthesized ≤20-char gloss for THAT sense placed first; the long source gloss
 *     stays right behind it. The cluster-level twin of step 4's word-level short
 *     gloss, which no longer reaches the card once the dd reads clusters. Skipped on
 *     --rescore-only. Each synthesized gloss prints a "⚠ SHORT GLOSS REVIEW" line.
 *   Grammatical-default check (lib/grammaticalDefault.js): flags, never fixes, a word
 *     whose default sense is a particle/suffix/prefix (dd reads as jargon → candidate
 *     for ACP_EXCLUDED_WORDS) or whose top-scored sense is hidden by an all-parenthetical
 *     lead gloss (→ rewrite-parenthetical-glosses.js). Prints "⚠ CLUSTER REVIEW" lines.
 *
 * HUMAN REVIEW: there is no review file. Anything the clustering model is even
 * slightly unsure about (prompt rule 6 → reviewNotes), plus low-confidence
 * ordering and scoring failures, is printed to stdout as a "⚠ CLUSTER REVIEW"
 * line so the agent driving the mark-discoverable skill can detect and surface
 * it. Err toward over-flagging.
 *
 * OWNERSHIP: this script writes ONLY definitionClusters. The flat `definitions`
 * cache stays owned by backfill-process-definitions-array.js and is NOT touched
 * here (they intentionally diverge — see migration 90 / the docs). Difficulty
 * stays at the WORD level and is not duplicated per cluster.
 *
 * Usage:
 *   npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js               # discoverable, not-yet-clustered
 *   npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --all         # all zh entries (still skips clustered)
 *   npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --force       # re-cluster even if already set
 *   npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --spot-check  # 5 entries, NO writes, verbose
 *   npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --words=会,中  # specific words
 *   npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --ids=1,2,3
 *   npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --no-critic   # skip the Stage B critic
 *   npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --no-tiebreak # skip the Stage C.5 tied-sense ordering
 *   npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --merge-pass  # Stage A.5: consolidate over-fine clusters
 *   npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --rescore-only # Stage C ONLY: re-score existing multi-cluster rows, keep the partition
 *
 * ⚠ AFTER A SCORING-ONLY SCRIPT_VERSION BUMP, USE `--rescore-only`, NOT `--stale`.
 * A version bump marks every row stale, and `--stale` re-runs the WHOLE pipeline
 * (split → critic → merge), which repartitions senses — new `sense` labels break
 * `vet.selectedSense`, `longDefinition`'s per-sense keying and the est sentence tags,
 * all of which address a cluster BY LABEL. When only the frequency rubric changed,
 * `--rescore-only` runs Stage C alone and leaves the partition (and every label)
 * exactly as it was. See docs/DEFINITION_CLUSTERS.md.
 */

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../../.env.docker') });

import Anthropic from '@anthropic-ai/sdk';
import db from '../../../db.js';
import { initRunLog, cachedSystem } from '../run-log.js';
import { reconcileFrequencyScore } from '../shared/lib/senseClusters.js';
import { buildSearchReadings, defaultPrimaryForms } from './lib/searchReadings.js';
import { createGlossOrderer } from './lib/orderGlosses.js';
import { createFrequencyScorer } from './lib/frequencyScore.js';
import { createClusterTiebreaker } from '../shared/lib/tiebreakOrder.js';
import { createSenseShortGlosser, printShortGlossReview } from '../shared/lib/senseShortGloss.js';
import { buildSenseRenameMap, carryForwardSenseRenames } from './lib/senseCarryForward.js';
import { grammaticalDefaultNotes } from './lib/grammaticalDefault.js';

const SCRIPT_VERSION = 11; // bump when this script's logic/prompt changes (v11: OVER-COMPACTION FIX — Stage A's rule 3 and the A.5 merge rule now decide membership by a TRANSLATION TEST (would a sentence using this gloss translate the word with the cluster's label?) instead of "one origin / one underlying image", and the 会 worked example, which TAUGHT the bad merges (can + likely-to, meeting + association), now splits them. A 2026-10-29 audit found 118 discoverable senses (94 zh) hiding a distinct meaning, e.g. 开 "to open" holding turn on / drive / boil / write a prescription. Rows judged fine by that audit were re-stamped at v11 without re-running (server/scripts/backfill/shared/restamp-cluster-version.js); only the flagged rows re-cluster — do NOT --stale the corpus. v10: GRAMMATICAL-FUNCTION senses — Stage C's sense-mode rubric now scores a classifier/particle/complement sense by how often speakers pick THIS word for that job (not how common the job is) and receives the cluster's pos; Stage C.5 gains rule 3, core content meaning before grammatical function (exception: words learned AS the function word — 个/了/的/把) and also receives pos. Fixes 回 starring "classifier for times/occurrences" over "to go back / return". Scores + order only, labels untouched — re-run with --rescore-only, NEVER --stale. v9: Stage C.5 — tied clusters (equal frequencyScore) are now ORDERED by a dedicated ranking pass instead of falling through to whatever order Stage A emitted; array order is what every read-side stable sort uses to break a score tie, so this decides the starred/default sense. Ordering only — no cluster's score, label or glosses change, so --rescore-only picks it up safely. v8: THE FREQUENCY AXIS CHANGED — Stage C now scores how much a sense would STAND OUT in casual conversation rather than how often it occurs; bands 4+5 merged and the old band 1 split. All pre-2026-08-28 cluster scores are on the old axis — re-score with --rescore-only. v7: the shared rubric now credits BOUND FORMS through their compounds — a bound morpheme heard constantly inside common compounds is frequent, not rare — and the cluster write now enforces the word/cluster frequency invariant, det."frequencyScore" == MAX(cluster.frequencyScore), in the same statement; re-score with --rescore-only. v6: Stage C scores the SENSE, not the headword — the per-cluster call now passes `sense` so the scorer switches to sense mode, and its temperature drops 0.1 → 0; this is what made 老 default to "experienced" and 和 to "to mix / blend", and is why 39.4% of clustered entries had tied top scores. Re-run with --rescore-only; v5: Stage C rubric re-pointed from register to everyday-conversation frequency, and the per-cluster key renamed vernacularScore → frequencyScore, migration 122; v4: Stage A.5 merge prompt no longer fuses etymologically-related but context-distinct senses, e.g. 月 moon vs month; v2: cluster single-definition entries too — dropped the `definitions > 1` gate; single-def uses a zero-API fast path, definition verbatim as the sense; cluster `pos` now always a string[] via toPosArray)

const isSpotCheck = process.argv.includes('--spot-check');
const includeAll  = process.argv.includes('--all');
const force       = process.argv.includes('--force');
const stale       = process.argv.includes('--stale'); // also re-cluster rows stamped below SCRIPT_VERSION
const skipCritic  = process.argv.includes('--no-critic');
const mergePass   = process.argv.includes('--merge-pass'); // Stage A.5 consolidation
// --rescore-only: keep every existing cluster's partition, ordering and glosses EXACTLY
// as they are and redo Stage C alone. Added for the v6 sense-mode fix, where the
// partition was never in question — only the scores were — and a full re-cluster would
// have meant ~4x the API calls plus the risk of churning senses that were already right.
const rescoreOnly = process.argv.includes('--rescore-only');
// --no-tiebreak: skip Stage C.5. The tiebreak costs one extra call per entry that
// HAS a tie (none otherwise); this is the escape hatch for a cheap/offline run.
const skipTiebreak = process.argv.includes('--no-tiebreak');

const idsArg = process.argv.find(a => a.startsWith('--ids='));
const targetIds = idsArg ? idsArg.replace('--ids=', '').split(',').map(Number) : null;

const wordsArg = process.argv.find(a => a.startsWith('--words='));
const targetWords = wordsArg ? wordsArg.slice('--words='.length).split(',').map(s => s.trim()).filter(Boolean) : null;

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const { stampEntries, staleClause, validatedClause } = initRunLog({ script: 'chinese/backfill-cluster-definitions', version: SCRIPT_VERSION, anthropic });
// The clusterer writes `definitionClusters`, whose per-cluster `frequencyScore` IS a
// validatable field since migration 139 (the eip/cdp "Commonality" chip on a clustered
// word reviews `senseFrequencyScore` + a sense label). Re-clustering rewrites the column
// wholesale, so it would silently discard a validator's per-sense review — skip any row
// carrying one. See docs/DATA_VALIDATION_SYSTEM.md § Backfill guard.
const validatedFilter = `AND ${validatedClause(['senseFrequencyScore'], 'dictionaryentries_zh')}`;

// Stage-A model is overridable via CLUSTER_MODEL env for A/B testing (e.g. run
// the whole pass on Opus); defaults to Sonnet. Retry escalation stays on Opus.
const CLUSTER_MODEL = process.env.CLUSTER_MODEL || 'claude-sonnet-4-6';
const RETRY_MODEL   = 'claude-opus-4-8';

// Opus 4.8 REJECTS the `temperature` param (400 "temperature is deprecated for this
// model"); Sonnet 4.6 still honors it. We want temperature 0 for a deterministic
// partition/merge (see 月 moon/month), so send it only to models that accept it —
// the Opus retry/escalation path must omit it or it errors.
const tempParams = (model) => /opus-4-8/.test(model) ? {} : { temperature: 0 };

// Stdout marker for anything needing human eyes. Kept greppable + consistent so
// the agent driving the mark-discoverable skill can detect and surface these.
const REVIEW_MARKER = '⚠ CLUSTER REVIEW';
// A re-cluster that renamed labels (carried forward automatically) / split one (pointers
// left for reconcile-sentence-senses.js). Greppable like REVIEW_MARKER.
const RENAME_MARKER = 'SENSE RENAMED';
const SPLIT_MARKER = '⚠ SENSE SPLIT';

// Shared cores (decision 5: one source of truth for ordering + frequency).
const { pass1Sort, pass2Critique } = createGlossOrderer({ anthropic, cachedSystem });
const { scoreFrequency } = createFrequencyScorer({ anthropic });
// Stage C.5 — ranks clusters that TIE on frequencyScore (see shared/lib/tiebreakOrder.js).
const { tiebreakClusterOrder } = createClusterTiebreaker({ anthropic, cachedSystem, model: CLUSTER_MODEL, language: 'Chinese' });
// Stage C.6 — a ≤20-char lead gloss for any sense whose displayed lead is longer, and a
// "classifier for …" lead for every pure classifier sense (shared/lib/senseShortGloss.js
// → needsNewHeadline). Added 2026-11-03 WITHOUT a SCRIPT_VERSION bump, as were the
// classifier rules in CLUSTER_INSTRUCTIONS rule 3/6 and MERGE_INSTRUCTIONS rule 3: they
// touch a small minority of rows, which were repaired in place by
// shared/patch-long-cluster-glosses.js and chinese/patch-classifier-senses.js, so a bump
// would only re-cluster the corpus (and re-mint sense labels) for nothing.
const { shortenLongLeads } = createSenseShortGlosser({ anthropic, cachedSystem, language: 'Chinese' });

// ─── Stage A: clustering prompt ───────────────────────────────────────────────

const CLUSTER_SYSTEM = `You are a Chinese linguistics expert grouping the English definitions of a Chinese word into sense clusters — each cluster ONE meaning a learner would learn as one thing — for a modern (2020s) Mandarin learner's vocabulary card.`;

// Static instructions → cached system block; per-entry word/reading/glosses →
// user message (clusterUser). The entry's primary reading is interpolated into
// the per-entry message, not here, so this prefix stays byte-identical.
const CLUSTER_INSTRUCTIONS = `You are given a Chinese word and its English definitions (glosses). Partition the glosses into CLUSTERS. Each cluster is ONE core sense of the word — a group of glosses that mean the same thing. Aim for clean, precise senses; a separate consolidation pass will merge any clusters that turn out too similar, so do NOT force distinct ideas together here.

Rules:
1. PARTITION, never edit. Every input gloss must appear in exactly one cluster, copied character-for-character (including parentheticals/punctuation). Never add, rephrase, merge the text of, split, or drop a gloss. The union of all clusters' glosses must equal the input set exactly.

2. READING IS A HARD BOUNDARY. Each cluster has exactly one "reading". Every gloss in a cluster must be pronounceable with that reading. A gloss that takes a different reading belongs in a different cluster — ALWAYS, even if the meanings feel related. Never mix readings inside one cluster.

3. ONE CLUSTER = ONE MEANING A LEARNER LEARNS AS ONE THING. The learner sees each cluster as one line, under its "sense" label; a gloss that the label does not describe is HIDDEN from them. Decide membership with the TRANSLATION TEST: take a natural sentence that uses the word in the gloss's meaning — would you translate the word there with the cluster's label? If yes, the gloss belongs; if the translation needs a different English word or idea, it is a different cluster.
   KEEP TOGETHER (these pass the test):
   - near-synonyms and paraphrases of one idea (产生: to produce | to generate | to give rise to | to bring about);
   - the SAME idea in different parts of speech (结: to tie | knot; 旅游: to travel | tourism) — a noun/verb pair of one idea is one cluster;
   - one idea in different domains or with a scope qualifier (回合: round (boxing) | round (of negotiations) | inning).
   SPLIT (these fail the test, even when the meanings are historically related or "extend" one another):
   - a different action or use: 开 "to open" vs "to turn on (a light)" vs "to drive (a car)" vs "to boil" vs "to write out (a prescription)"; 见 "to see" vs "to meet (a person)"; 管 "to manage" vs "to care about" (不管); 接 "to catch" vs "to answer (the phone)" vs "to meet (someone arriving)";
   - ability vs probability: 会/能 "can / know how" vs "likely to / will";
   - space vs time: 中间 "in the middle / between" vs "during";
   - an event vs an organization: "meeting / gathering" vs "association / union";
   - different question words: 怎么 "how?" vs "why?";
   - a positive vs negative evaluation: 意见 "opinion / idea" vs "objection / complaint";
   - a grammatical use vs the content meaning: 一些 "some" vs "(after an adjective) slightly …er";
   - a noun vs its CLASSIFIER use: 间 "room" vs "classifier for rooms", 盘 "plate" vs "classifier for things resembling a plate". EXCEPTION — a unit of measure or currency (米 meter, 千克 kilogram, 元 yuan) is counted directly in Chinese, so it stays ONE cluster with pos ["noun","classifier"].
   A history of "one origin" or "one underlying image" is NOT a reason to merge — the learner meets the uses separately. Err toward FINER clusters; a later consolidation pass merges any that are mere synonyms.
   LABEL CHECK: if the only label that covers a cluster has to join two different ideas with "/" (e.g. "to be able to / will (likely)", "to see / meet"), the cluster is two clusters.

4. REGISTER SPLIT (the one exception that ADDS clusters). Within a single origin, if the glosses straddle a LARGE register/frequency gap — some are everyday modern usage while others are literary, classical, archaic, or narrowly technical — split that origin into register-homogeneous clusters (same reading and sense family, but grouped so each cluster's members share a similar register). This keeps the later per-cluster frequency score honest — an everyday sense and an archaic one must not share a score. Do NOT split for small register differences — only for a clear everyday-vs-literary/archaic gap (e.g. 别 everyday "don't …!" vs. literary "to part from").

5. Order the clusters most- to least-useful for a modern learner: frequent everyday senses first; archaic/literary/technical/dialectal senses last.

6. For each cluster provide:
   - "sense": a short English label (2–5 words) naming the shared meaning.
   - "reading": the numbered-pinyin reading for THIS sense. Use the entry's primary reading unless this sense is a genuine heteronym pronounced differently (e.g. 会 in 会计 "accounting" is kuai4, not hui4) — then give that reading.
   - "pos": the part(s) of speech for this sense — ALWAYS a JSON array of strings, even when only one applies (e.g. ["verb"] or ["verb","noun"]). A measure word is always "classifier" (never "measure word"); a classifier cluster split off its noun is ["classifier"] alone.
   - "glosses": the input glosses belonging to this sense (any order — they are re-ranked later).

7. FLAG YOUR UNCERTAINTY. If you are even slightly unsure about ANY decision, add a short note to "reviewNotes" so a human can double-check. Err heavily toward flagging — a false alarm is cheap, a wrong card is not. Flag things like: an ambiguous origin boundary (could reasonably split or merge), a gloss that plausibly belongs in two clusters, a register split you were unsure whether to make, an uncertain or guessed "reading" (especially heteronyms), a sense whose pos you're unsure of, broken/cryptic source glosses, or anything that just looks off. If you are fully confident, return an empty array.

Worked example (note: "can" and "likely to" are SPLIT — 我会游泳 "I can swim" and 明天会下雨 "it will rain tomorrow" translate 会 differently; "meeting" (an event) and "association" (an organization) are SPLIT; "meeting" and "to meet" stay TOGETHER — one idea, noun and verb):
Word: 会  (primary reading: hui4)
Input: ["can","to know how to","to have the skill","to be likely to","to be sure to","meeting","gathering","to meet","to get together","association","group","(suffix) union","(bound form) a moment (Taiwan pr. [hui3])","(bound form) to reckon accounts"]
Output:
{
  "clusters": [
    {"sense":"can / to know how to","reading":"hui4","pos":["verb"],"glosses":["can","to know how to","to have the skill"]},
    {"sense":"will (likely to)","reading":"hui4","pos":["verb"],"glosses":["to be likely to","to be sure to"]},
    {"sense":"a meeting / to meet","reading":"hui4","pos":["noun","verb"],"glosses":["meeting","gathering","to meet","to get together"]},
    {"sense":"association / union","reading":"hui4","pos":["noun"],"glosses":["association","group","(suffix) union"]},
    {"sense":"a moment","reading":"hui4","pos":["noun"],"glosses":["(bound form) a moment (Taiwan pr. [hui3])"]},
    {"sense":"to reckon accounts","reading":"kuai4","pos":["verb"],"glosses":["(bound form) to reckon accounts"]}
  ],
  "reviewNotes": []
}

Return ONLY a valid JSON object with keys "clusters" and "reviewNotes", no explanation.`;

function clusterUser(word, primaryReading, definitions) {
  return `Word: ${word}  (primary reading: ${primaryReading})

Definitions:
${JSON.stringify(definitions, null, 2)}`;
}

// ─── Stage A.5: cluster consolidation (merge pass) ─────────────────────────────
// Stage A splits into fine, atomic senses; this second model reviews those
// candidate clusters and merges any that are too similar, so granularity is
// decided by a dedicated pass instead of over-tuning the split prompt. It only
// REGROUPS existing glosses — never edits/adds/drops — so the result is still an
// exact partition of the original input (re-checked with validatePartition).
const MERGE_SYSTEM = `You are a Chinese linguistics expert consolidating candidate sense clusters for a modern (2020s) Mandarin learner's vocabulary card.`;

const MERGE_INSTRUCTIONS = `You are given a Chinese word and a list of CANDIDATE sense clusters (each with a reading and a set of English glosses). The candidates may be TOO fine-grained. Your job is to MERGE clusters that say the same thing (synonyms), and leave every distinct meaning apart — a learner sees one line per cluster, so an over-merge HIDES a meaning.

Rules:
1. REGROUP ONLY, never edit text. You may only move whole glosses between clusters and combine clusters. Never add, rephrase, split the text of, or drop a gloss. Every input gloss must appear in exactly one output cluster, copied character-for-character. The union of all output glosses must equal the input set exactly.
2. NEVER merge clusters with different "reading" values. Reading is a hard boundary — a merged cluster's members must all share one reading.
3. Merge two clusters ONLY when they are the same meaning — near-synonyms or paraphrases of one idea, or the same idea in a different part of speech (结 to tie | knot). Use the TRANSLATION TEST: would a sentence using one cluster's meaning translate the word with the other cluster's label? If not, keep them apart. Never merge a noun with its classifier use (间 "room" + "classifier for rooms") — except a unit of measure or currency, which is one cluster. A "thread of relation", a shared origin, or one sense being an extension of the other is NOT enough: 开 "to open" vs "to turn on", 会 "can" vs "will (likely)", 见 "to see" vs "to meet", 中间 "middle" vs "during" all stay SEPARATE. Never produce a label that needs "/" to join two different ideas.
4. For each output cluster provide:
   - "sense": a short English label (2–5 words) for the (possibly merged) meaning.
   - "reading": the shared numbered-pinyin reading.
   - "pos": the part(s) of speech — ALWAYS a JSON array of strings, even for a single POS (e.g. ["noun"]).
   - "glosses": all glosses belonging to this cluster (any order).
5. FLAG uncertainty in "reviewNotes": any merge you were unsure about, or two clusters you left apart but might belong together. Empty array if fully confident.

Return ONLY a valid JSON object with keys "clusters" and "reviewNotes", no explanation.`;

function mergeUser(word, clusters) {
  // Feed only the fields the merge decision needs (sense/reading/glosses).
  const candidates = clusters.map(c => ({ sense: c.sense, reading: c.reading, glosses: c.glosses }));
  return `Word: ${word}

Candidate clusters:
${JSON.stringify(candidates, null, 2)}`;
}

// Numbered-pinyin reading: one or more space-separated syllables (multi-character
// words/idioms are multi-syllable, e.g. "gong1 zuo4" 工作, "dui4 bu qi3" 对不起).
// Each syllable's tone digit (1-4, 5 = neutral) is OPTIONAL — the project's own
// numberedPinyin data drops it entirely for neutral tone ("de" 的, "le" 了, "men"
// 们), so cluster readings follow the same convention.
const READING_RE = /^[A-Za-z]+[1-5]?(?:\s[A-Za-z]+[1-5]?)*$/;

// Single syllable WITH an explicit tone digit — the narrower shape that
// participates in the same-syllable-different-tone heuristic below. A heteronym
// tone mix-up (see docs/DEFINITION_CLUSTERS_EVAL.md, Open issue #1) is a
// single-hanzi-character phenomenon; multi-syllable compound readings and
// digit-less neutral tones don't fit the same check.
const SINGLE_TONED_SYLLABLE_RE = /^[A-Za-z]+[1-5]$/;

// ─── Stage A validation ───────────────────────────────────────────────────────
// Stage A must be an exact PARTITION of the input glosses (pruning is Stage B's
// job). Verifies: well-formed cluster objects, every gloss assigned exactly once,
// verbatim, with no additions, and that each reading is well-formed numbered
// pinyin (catches garbled/missing tones, e.g. "gan" or "gan9").
function validatePartition(inputGlosses, clusters) {
  if (!Array.isArray(clusters) || clusters.length === 0) {
    return { ok: false, error: 'clusters not a non-empty array' };
  }
  const inputSet = new Set(inputGlosses);
  const seen = new Map(); // gloss → times assigned
  for (const c of clusters) {
    if (!c || typeof c.sense !== 'string' || !c.sense.trim()) return { ok: false, error: 'cluster missing sense label' };
    if (typeof c.reading !== 'string' || !c.reading.trim()) return { ok: false, error: `cluster "${c.sense}" missing reading` };
    if (!READING_RE.test(c.reading.trim())) return { ok: false, error: `cluster "${c.sense}" has malformed reading (expected syllable+tone digit): ${JSON.stringify(c.reading)}` };
    if (!Array.isArray(c.glosses) || c.glosses.length === 0) return { ok: false, error: `cluster "${c.sense}" has no glosses` };
    for (const g of c.glosses) {
      if (!inputSet.has(g)) return { ok: false, error: `cluster gloss not in input (added/rephrased): ${JSON.stringify(g)}` };
      seen.set(g, (seen.get(g) || 0) + 1);
    }
  }
  const duped = [...seen.entries()].filter(([, n]) => n > 1).map(([g]) => g);
  if (duped.length) return { ok: false, error: `gloss assigned to multiple clusters: ${JSON.stringify(duped)}` };
  const missing = inputGlosses.filter(g => !seen.has(g));
  if (missing.length) return { ok: false, error: `gloss not assigned to any cluster: ${JSON.stringify(missing)}` };
  return { ok: true };
}

// A wrong Stage-A tone can't be caught by exact-partition validation (the
// reading is well-formed, just factually wrong — e.g. 干 "tree trunk" tagged
// gan1 instead of gan4). It also can't be fixed by the merge pass, since merge
// refuses to cross a reading boundary (see docs/DEFINITION_CLUSTERS_EVAL.md,
// Open issue #1). The one structural signal available without a ground-truth
// reading list: two clusters landing on the SAME syllable but DIFFERENT tones
// is exactly the shape a tone typo takes, so flag it for human review rather
// than trusting the split silently.
function flagSameSyllableToneMismatch(clusters) {
  const notes = [];
  const tonesBySyllable = new Map(); // lowercased syllable → Set(reading strings)
  for (const c of clusters) {
    if (!SINGLE_TONED_SYLLABLE_RE.test(c.reading)) continue;
    const syllable = c.reading.slice(0, -1).toLowerCase();
    if (!tonesBySyllable.has(syllable)) tonesBySyllable.set(syllable, new Set());
    tonesBySyllable.get(syllable).add(c.reading);
  }
  for (const [syllable, readings] of tonesBySyllable) {
    if (readings.size > 1) {
      notes.push(`possible tone mix-up: clusters on ${[...readings].join('/')} share syllable "${syllable}" — verify each cluster's tone is correct`);
    }
  }
  return notes;
}

// Normalize a cluster `pos` to the canonical array shape (`string[] | null`).
// Stage-A model output may be a bare string ("verb") or an array (["verb","noun"]);
// the fast path passes the word-level partsOfSpeech array. We always store an array
// so every consumer sees one shape (single-POS senses → a 1-element array).
function toPosArray(pos) {
  if (pos == null) return null;
  const arr = (Array.isArray(pos) ? pos : [pos]).filter(p => typeof p === 'string' && p.trim());
  return arr.length ? arr : null;
}

async function callCluster(word, primaryReading, definitions, model) {
  const response = await anthropic.messages.create({
    model,
    max_tokens: 2048,
    ...tempParams(model), // temperature 0 (Sonnet); omitted for Opus 4.8 which rejects it
    system: cachedSystem(`${CLUSTER_SYSTEM}\n\n${CLUSTER_INSTRUCTIONS}`),
    messages: [{ role: 'user', content: clusterUser(word, primaryReading, definitions) }],
  });
  const raw = response.content[0].text;
  const objMatch = raw.match(/\{[\s\S]*\}/);
  if (!objMatch) return { error: 'no object in response', raw };
  let parsed;
  try { parsed = JSON.parse(objMatch[0]); }
  catch (e) { return { error: `JSON parse: ${e.message}`, raw }; }
  if (!parsed || !Array.isArray(parsed.clusters)) return { error: 'missing clusters array', parsed };
  const v = validatePartition(definitions, parsed.clusters);
  if (!v.ok) return { error: v.error, parsed };
  // reviewNotes is the model's own "I'm not fully sure" channel (prompt rule 6).
  const reviewNotes = Array.isArray(parsed.reviewNotes)
    ? parsed.reviewNotes.filter(n => typeof n === 'string' && n.trim())
    : [];
  return { clusters: parsed.clusters, reviewNotes };
}

async function clusterEntry(word, primaryReading, definitions) {
  const first = await callCluster(word, primaryReading, definitions, CLUSTER_MODEL);
  if (!first.error) return { ...first, model: CLUSTER_MODEL };
  const retry = await callCluster(word, primaryReading, definitions, RETRY_MODEL);
  if (!retry.error) return { ...retry, model: RETRY_MODEL, retried: true, firstError: first.error };
  return { error: `clustering failed both models (sonnet: ${first.error}, opus: ${retry.error})` };
}

// Stage A.5 — consolidate over-fine clusters. Returns merged clusters (validated
// as an exact partition of `definitions`) plus any merge reviewNotes, or the
// ORIGINAL clusters unchanged if the merge model errors/fails validation (the
// merge pass must never lose a gloss, so on any doubt we keep Stage A's output).
async function mergeClusters(word, definitions, clusters, model) {
  const response = await anthropic.messages.create({
    model,
    max_tokens: 2048,
    ...tempParams(model), // temperature 0 (Sonnet); omitted for Opus 4.8 which rejects it
    system: cachedSystem(`${MERGE_SYSTEM}\n\n${MERGE_INSTRUCTIONS}`),
    messages: [{ role: 'user', content: mergeUser(word, clusters) }],
  });
  const raw = response.content[0].text;
  const objMatch = raw.match(/\{[\s\S]*\}/);
  if (!objMatch) return { error: 'no object in merge response' };
  let parsed;
  try { parsed = JSON.parse(objMatch[0]); }
  catch (e) { return { error: `merge JSON parse: ${e.message}` }; }
  if (!parsed || !Array.isArray(parsed.clusters)) return { error: 'merge missing clusters array' };
  const v = validatePartition(definitions, parsed.clusters);
  if (!v.ok) return { error: `merge broke partition: ${v.error}` };
  const reviewNotes = Array.isArray(parsed.reviewNotes)
    ? parsed.reviewNotes.filter(n => typeof n === 'string' && n.trim())
    : [];
  return { clusters: parsed.clusters, reviewNotes };
}

// ─── Review flagging (stdout) ─────────────────────────────────────────────────
// No file log: anything the clustering model is even slightly unsure about is
// printed to stdout with REVIEW_MARKER so the calling agent (mark-discoverable
// skill) can detect and surface it for human review. Each note is one line.
function printReviewFlags(word, id, notes) {
  for (const note of notes) {
    console.log(`${REVIEW_MARKER} ${word} (id=${id}): ${note}`);
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function run() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('ANTHROPIC_API_KEY not set');
    process.exit(1);
  }

  const modeLabel = isSpotCheck ? 'SPOT CHECK (no writes)'
    : targetWords?.length ? `scoped to: ${targetWords.join(', ')}`
    : includeAll ? 'ALL zh entries' : 'discoverable zh entries';
  const filterLabel = rescoreOnly
    ? ' (STAGE C ONLY — re-scoring existing clusters, partition untouched)'
    : force ? ' (re-clustering, --force)' : ' (not-yet-clustered only)';
  console.log(`Starting definition-clustering backfill — ${modeLabel}${filterLabel}${skipCritic ? ' [no critic]' : ''}\n`);

  const client = await db.getClient();

  try {
    // Every entry with ≥1 definition is clustered (single-gloss words too — they
    // become a trivial one-cluster array, never left NULL, so downstream consumers
    // like backfill-example-sentences that key on "definitionClusters IS NULL" treat
    // them as clustered). --force re-clusters; otherwise skip already-set rows.
    const { rows: entries } = await client.query(
      targetIds
        ? `SELECT id, word1, pronunciation, "numberedPinyin", definitions, "partsOfSpeech", "frequencyScore", "definitionClusters", "searchReadings"
           FROM dictionaryentries_zh WHERE id = ANY($1) ORDER BY id ASC`
        : targetWords?.length
        ? `SELECT id, word1, pronunciation, "numberedPinyin", definitions, "partsOfSpeech", "frequencyScore", "definitionClusters", "searchReadings"
           FROM dictionaryentries_zh
           WHERE language = 'zh' AND word1 = ANY($1)
             ${validatedFilter}
             AND jsonb_array_length(definitions) >= 1
           ORDER BY id ASC`
        : `SELECT id, word1, pronunciation, "numberedPinyin", definitions, "partsOfSpeech", "frequencyScore", "definitionClusters", "searchReadings"
           FROM dictionaryentries_zh
           WHERE language = 'zh'
             ${includeAll ? '' : 'AND discoverable = TRUE'}
             ${validatedFilter}
             AND jsonb_array_length(definitions) >= 1
             ${rescoreOnly
               ? `AND "definitionClusters" IS NOT NULL AND jsonb_array_length("definitionClusters") > 1`
               : force ? '' : stale ? `AND ("definitionClusters" IS NULL OR ${staleClause()})` : 'AND "definitionClusters" IS NULL'}
           ORDER BY id ASC
           ${isSpotCheck ? 'LIMIT 5' : ''}`,
      targetIds ? [targetIds] : targetWords?.length ? [targetWords] : []
    );

    console.log(`Found ${entries.length} entries to cluster\n`);

    let updated = 0, failed = 0, opusRetries = 0;
    let totalClusters = 0, multiClusterWords = 0, flaggedEntries = 0, tiebreakCalls = 0, shortGlosses = 0;

    for (const row of entries) {
      const definitions = Array.isArray(row.definitions)
        ? row.definitions
        : JSON.parse(row.definitions || '[]');
      const primaryReading = row.numberedPinyin || row.pronunciation || '';

      if (definitions.length === 0) { console.log(`  [${row.id}] ${row.word1} — no definitions, skipped`); continue; }

      try {
        process.stdout.write(`  [${row.id}] ${row.word1} (${definitions.length} defs) ... `);

        let finalClusters;
        let reviewNotes;

        if (rescoreOnly) {
          // ── Stage C only ────────────────────────────────────────────────────
          // Keep the partition, ordering, senses, readings, pos and glosses exactly
          // as stored and redo the SCORES alone. The v6 fix changed how a cluster is
          // scored, not how it is formed, so re-running Stage A would spend ~4x the
          // API calls to re-derive senses that were already correct — and risk
          // churning them. Single-cluster rows are excluded by the query: their score
          // comes from the word-level column, which this bug never touched.
          const existing = Array.isArray(row.definitionClusters)
            ? row.definitionClusters
            : JSON.parse(row.definitionClusters || '[]');
          reviewNotes = [];
          finalClusters = [];
          for (const cluster of existing) {
            const glosses = Array.isArray(cluster.glosses) ? cluster.glosses : [];
            let frequencyScore = cluster.frequencyScore ?? null;
            try {
              // `pos` feeds the sense-mode GRAMMATICAL-FUNCTION guideline (v10).
              const s = await scoreFrequency(row.word1, cluster.reading, glosses, { sense: cluster.sense, pos: toPosArray(cluster.pos) });
              frequencyScore = s.score;
            } catch (e) {
              // Same oracle-export rule as Stage C proper: a capture is control flow,
              // not a failure, and must propagate. On a real failure the EXISTING
              // score is kept rather than nulled — a stale score beats no score, and
              // nulls sort last, which would silently bury the sense.
              if (e?.oracleExport) throw e;
              reviewNotes.push(`re-score failed for "${cluster.sense}" cluster (kept ${cluster.frequencyScore ?? 'null'})`);
            }
            finalClusters.push({ ...cluster, frequencyScore });
          }
          // Cross-band re-sorting is NOT done here: `sortedSenseClusters` orders by
          // score on read, so the stored order stays whatever the clusterer chose and
          // the two never become competing opinions. Ties WITHIN a band are the one
          // thing the read-side sort cannot decide — Stage C.5 below settles those.
        } else if (definitions.length === 1) {
          // ── Fast path (zero API calls) ──────────────────────────────────────
          // A single-definition entry is trivially one cluster, so skip EVERY model
          // call — Stage A split, A.5 merge, B ordering, C scoring — and use the lone
          // definition verbatim as BOTH the sense label and the cluster's only gloss.
          // `pos`/`frequencyScore` are pulled straight from the WORD-LEVEL columns
          // (`partsOfSpeech`, `frequencyScore`) instead of re-deriving them per cluster:
          // for a single-sense word the word-level values already describe that one
          // sense, so no API call is needed. Both fall back to null if their column
          // isn't populated yet (e.g. clustering run standalone before those backfills;
          // in the mark-discoverable pipeline both run before clustering). There is
          // nothing for a human to review, so reviewNotes is empty.
          const gloss = String(definitions[0]);
          finalClusters = [{
            sense: gloss,
            reading: primaryReading,
            pos: toPosArray(row.partsOfSpeech),
            frequencyScore: row.frequencyScore != null ? Number(row.frequencyScore) : null,
            glosses: [gloss],
          }];
          reviewNotes = [];
        } else {
          // Stage A — cluster (fine, atomic senses)
          const c = await clusterEntry(row.word1, primaryReading, definitions);
          if (c.error) { console.log(`FAIL cluster (${c.error})`); failed++; continue; }
          if (c.retried) opusRetries++;

          // Collect everything a human should double-check. Seeded by the model's
          // own uncertainty (prompt rule 6), then augmented with low-confidence
          // signals from the per-cluster ordering critic + scoring failures.
          reviewNotes = [...c.reviewNotes, ...flagSameSyllableToneMismatch(c.clusters)];

          // Stage A.5 — consolidate over-fine clusters (opt-in). On any error we
          // keep Stage A's clusters (the merge pass must never lose a gloss).
          let clusters = c.clusters;
          if (mergePass && clusters.length > 1) {
            const m = await mergeClusters(row.word1, definitions, clusters, CLUSTER_MODEL);
            if (m.error) {
              reviewNotes.push(`merge pass skipped (${m.error})`);
            } else {
              clusters = m.clusters;
              reviewNotes.push(...flagSameSyllableToneMismatch(clusters));
              reviewNotes.push(...m.reviewNotes);
            }
          }

          // Stages B + C — order/prune + score each cluster
          finalClusters = [];
          for (const cluster of clusters) {
            let glosses = cluster.glosses;

            // Stage B: reuse the shared Pass-1/2 ordering+pruning. Skip the API
            // for trivial (≤1 gloss) clusters — nothing to reorder.
            if (glosses.length > 1) {
              const p1 = await pass1Sort(row.word1, glosses);
              if (!p1.error) {
                if (p1.retried) opusRetries++;
                glosses = p1.order;
                if (!skipCritic) {
                  const p2 = await pass2Critique(row.word1, cluster.glosses, p1.order);
                  if (!p2.error) {
                    glosses = p2.order;
                    if (p2.retried) opusRetries++;
                    // The ordering critic is itself unsure about this cluster's gloss order.
                    if (p2.action === 'low_confidence') {
                      reviewNotes.push(`uncertain gloss order in "${cluster.sense}" cluster${p2.reason ? `: ${p2.reason}` : ''}`);
                    }
                  }
                }
              }
              // On ordering failure, keep the model's original cluster order.
            }

            // Stage C: per-cluster conversation frequency (1–5), scored independently.
            let frequencyScore = null;
            try {
              // `sense` is REQUIRED here: without it the scorer asks about the bare
              // headword while being shown one cluster's glosses, and every cluster of
              // a word comes back with the same number (see lib/frequencyScore.js §
              // THE BUG).
              // `pos` feeds the sense-mode GRAMMATICAL-FUNCTION guideline (v10).
              const s = await scoreFrequency(row.word1, cluster.reading, glosses, { sense: cluster.sense, pos: toPosArray(cluster.pos) });
              frequencyScore = s.score;
            } catch (e) {
              // An oracle export capture is a control-flow signal, not a scoring
              // failure — it must propagate so the round can author the frequency
              // prompt. Swallowing it (the old bare `catch`) stamped the row as
              // clustered with frequencyScore NULL on EVERY cluster, and the
              // not-yet-clustered doneGate then skipped the row forever. Same bug
              // (and same fix) as backfill-breakdown-senses.js:165 and
              // backfill-example-sentences.js:785. See run-log.js § ORACLE MODE.
              if (e?.oracleExport) throw e;
              reviewNotes.push(`frequency score failed for "${cluster.sense}" cluster (left null)`);
            }

            finalClusters.push({
              sense: cluster.sense,
              reading: cluster.reading,
              pos: toPosArray(cluster.pos),
              frequencyScore,
              glosses,
            });
          }
        }

        // ── Stage C.5: order the clusters that TIED on frequencyScore ──────────
        // Runs for both paths above: a --rescore-only pass produces exactly the same
        // ties a full pass does, and the tiebreak is what turns them into a decision.
        // Ordering only — labels/glosses/scores are untouched, so no `selectedSense`
        // label, per-sense longDefinition key or est sentence tag can break.
        if (!skipTiebreak && finalClusters.length > 1) {
          const t = await tiebreakClusterOrder(row.word1, finalClusters);
          finalClusters = t.clusters;
          reviewNotes.push(...t.notes);
          if (t.called) tiebreakCalls++;
        }

        // ── Stage C.6: short lead gloss per sense ──────────────────────────────
        // Runs AFTER scoring and the tiebreak so neither sees a synthesized gloss as
        // source evidence, and is skipped on --rescore-only, which promises to leave
        // every gloss untouched. Only multi-sense entries are touched (with <2
        // displayable clusters the dd reads `definitions[0]`, which step 4 owns).
        // Glosses only — labels, scores and cluster order are unchanged.
        if (!rescoreOnly) {
          const sg = await shortenLongLeads(row.word1, finalClusters);
          finalClusters = sg.clusters;
          shortGlosses += sg.changes.length;
          printShortGlossReview(row.word1, row.id, sg);
        }

        // ── Grammatical-default check (review flag only) ───────────────────────
        // A default sense that is a particle/suffix/prefix makes the card's dd read as
        // grammar jargon (儿 "retroflex suffix"); a hidden all-parenthetical sense that
        // outscores the default makes the card show the wrong sense (把). Both are
        // judged by a human, never fixed here — see ./lib/grammaticalDefault.js. Added
        // 2026-12-13 WITHOUT a SCRIPT_VERSION bump: it writes nothing.
        reviewNotes.push(...grammaticalDefaultNotes(row.word1, finalClusters));

        totalClusters += finalClusters.length;
        if (finalClusters.length > 1) multiClusterWords++;
        if (reviewNotes.length) flaggedEntries++;

        if (isSpotCheck) {
          console.log(`${finalClusters.length} cluster(s)`);
          for (const fc of finalClusters) {
            console.log(`      • [${fc.reading}] ${fc.sense}  (v=${fc.frequencyScore}, pos=${JSON.stringify(fc.pos)})`);
            console.log(`          ${JSON.stringify(fc.glosses)}`);
          }
          printReviewFlags(row.word1, row.id, reviewNotes);
          continue; // no writes in spot-check
        }

        // Print review flags to stdout for the calling agent to surface.
        printReviewFlags(row.word1, row.id, reviewNotes);

        // Enforce the word/cluster frequency invariant in the SAME statement that
        // writes the clusters, so the two numbers can never drift apart again:
        // det."frequencyScore" == MAX(cluster.frequencyScore). See the header of
        // scripts/backfill/shared/lib/senseClusters.js for the rule and its history.
        // The word column is guarded separately from the clusters — a validator who
        // approved `frequencyScore` outranks the invariant, and the CASE leaves their
        // number alone (the only way this entry can stay inconsistent, by design).
        const reconciled = reconcileFrequencyScore(row.frequencyScore, finalClusters);
        const writtenClusters = reconciled.clusters ?? finalClusters;

        // New clusters can carry a new reading or a new default sense, so re-derive the two
        // reading columns that follow from them in the SAME statement (the drift this prevents
        // is how 行's primary sat on `háng` for months after its top senses were re-read
        // `xing2`). Deterministic post-processing — no model output changes, so this does NOT
        // bump SCRIPT_VERSION; backfill-search-readings.js --repair-primary healed the rows
        // written before this existed. See ./lib/searchReadings.js.
        //   primary        → the default sense's reading (null = already correct)
        //   searchReadings → re-unioned: existing value (holds the CEDICT readings) ∪ the new
        //                    clusters ∪ old AND new primary, so nothing becomes unfindable
        const primary = defaultPrimaryForms({ ...row, definitionClusters: writtenClusters });
        const searchReadings = buildSearchReadings({
          clusters: writtenClusters,
          primaryNumbered: [row.numberedPinyin, primary?.numberedPinyin],
          existing: row.searchReadings,
        });
        // Labels this re-cluster renamed (glosses moved wholesale into one new cluster) are
        // carried forward to every pointer in the SAME transaction as the cluster write, so
        // no sentence tag / long-definition key / learner pick / breakdown tag is left
        // pointing at a label that no longer exists. Split labels can't be carried (no one
        // new label is right for every pointer) and are reported for
        // reconcile-sentence-senses.js. See ./lib/senseCarryForward.js.
        const { renames, splits } = buildSenseRenameMap(row.definitionClusters, writtenClusters);
        await client.query('BEGIN');
        try {
          await client.query(
            `UPDATE dictionaryentries_zh
                SET "definitionClusters" = $1::jsonb,
                    "frequencyScore" = CASE WHEN ${validatedClause(['frequencyScore'], 'dictionaryentries_zh')}
                                            THEN $3::int ELSE "frequencyScore" END,
                    "searchReadings" = $4,
                    pronunciation    = COALESCE($5, pronunciation),
                    "numberedPinyin" = COALESCE($6, "numberedPinyin"),
                    tone             = COALESCE($7, tone)
              WHERE id = $2`,
            [JSON.stringify(writtenClusters), row.id, reconciled.wordScore, searchReadings,
              primary?.pronunciation ?? null, primary?.numberedPinyin ?? null, primary?.tone ?? null]
          );
          const carried = await carryForwardSenseRenames(client, { word: row.word1, rowId: row.id, renames });
          await client.query('COMMIT');
          if (renames.size) {
            console.log(`\n      ↪ ${RENAME_MARKER} ${row.word1}: ${[...renames].map(([a, b]) => `"${a}" → "${b}"`).join('; ')}`
              + ` (sentence tags ${carried.sentenceTags} in ${carried.sentenceRows} rows, long-def keys ${carried.longDefKeys},`
              + ` learner picks ${carried.picks}, breakdown rows ${carried.breakdownRows})`);
          }
          if (splits.length) {
            console.log(`      ${SPLIT_MARKER} ${row.word1} (id=${row.id}): ${splits.map((l) => `"${l}"`).join('; ')}`
              + ` — pointers left orphaned; run reconcile-sentence-senses.js --segments=${row.word1}`);
          }
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        }
        await stampEntries(client, 'dictionaryentries_zh', row.id);
        updated++;
        console.log(`${finalClusters.length} cluster(s) written`);

        if (updated % 100 === 0) {
          console.log(`\n  Progress: ${updated}/${entries.length}\n`);
        }
      } catch (err) {
        console.log(`FAILED: ${err.message}`);
        failed++;
      }

      // Rate-limit delay only matters after a real API call; the single-definition
      // fast path makes none, so don't sleep between those rows.
      if (definitions.length > 1) await new Promise(r => setTimeout(r, 200));
    }

    console.log('\n' + '='.repeat(60));
    console.log('CLUSTERING SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total processed   : ${entries.length}`);
    if (isSpotCheck) {
      console.log(`(Spot check — no writes performed)`);
    } else {
      console.log(`Updated           : ${updated}`);
      console.log(`Failed/invalid    : ${failed}`);
    }
    console.log(`Total clusters    : ${totalClusters}`);
    console.log(`Multi-cluster words: ${multiClusterWords}`);
    console.log(`Flagged for review: ${flaggedEntries} entr${flaggedEntries === 1 ? 'y' : 'ies'} (see "${REVIEW_MARKER}" lines above)`);
    console.log(`Tiebreak calls    : ${tiebreakCalls}${skipTiebreak ? ' (--no-tiebreak)' : ''} — entries with senses tied on score`);
    console.log(`Short lead glosses: ${shortGlosses} (see "⚠ SHORT GLOSS REVIEW" lines above)`);
    console.log(`Opus retries      : ${opusRetries}`);
    console.log('='.repeat(60));
  } finally {
    client.release();
    await db.pool.end();
  }
}

run().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
