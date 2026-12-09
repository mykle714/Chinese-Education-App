/**
 * Imposter object list, step 3b: an AI QUALITY REVIEW of every object and its hint candidates
 * (docs/IMPOSTER_GAME.md § 4a, § 4b).
 *
 * In:  data/nouns.tsv, data/hints.jsonl (pick-hints.mjs)
 * Out: data/review.jsonl — one line per object: { id, word, generic: bool, tooClose: [...] }
 *
 * Two defects pick-hints' prompt alone did not prevent (2026-12-09 build):
 *   - GENERIC targets: a word too vague to play — 东西 "thing", 食物 "food", 物件 "object".
 *     The crew cannot emit a useful clue for it, and it is a category, not an object.
 *   - TOO-CLOSE hints: a hint that all but names the target — 电话 → 手机. Shares no
 *     character, so validHint cannot catch it.
 * The model sees every VALID candidate (lib.mjs → validCandidates), not just the three kept, so
 * striking a too-close hint lets the export refill from the next candidate without a re-pick.
 * export-object-list.mjs drops generic targets and struck hints.
 *
 * Resumable: an id already in review.jsonl is skipped. Delete the file to re-review after
 * changing the prompt.
 *
 * Run from server/: node scripts/analysis/imposterObjects/review-list.mjs
 */
import { readJsonl, appendJsonl, askJson, pool, chunk, costUsd, loadNouns, allowedPool, validCandidates } from './lib.mjs';

const BATCH = 80;
const CONCURRENCY = 6;

const SYSTEM = `You review the word list of a social-deduction word game played by Chinese learners.

Most players see a secret TARGET word (an object) and each says a one-word clue about it. Two "imposters" don't see the target;
they see a HINT word instead and must bluff. You get each target with its English glosses and its candidate hint words.

1. "generic": true when the target is too VAGUE or BROAD to play: a category or catch-all rather than one recognisable kind of thing,
   so no clue could point at it (东西 thing, 食物 food, 物件 object, 用品 supplies, 物品 article, 器材 equipment, 饮料 beverage).
   A specific object is not generic even if common (杯子, 苹果, 汽车 are fine).
2. "tooClose": the candidates that would GIVE THE TARGET AWAY to an imposter who sees them — a synonym or near-synonym, a variant,
   the same thing under another name, a kind of the target, the target's category, its obvious pair partner, or a word that
   practically every player would guess as the target from that hint (电话 → 手机, 被子 → 毯子, 钢笔 → 铅笔, 米饭 → 面条 is fine).
   Loosely related words from the same setting are GOOD hints; do not strike them.

Reply with JSON only: {"<id>": {"generic": false, "tooClose": ["…"]}, ...} — one key per id, tooClose copied exactly from the candidates.`;

const nouns = loadNouns();
const glossOf = new Map(nouns.map(n => [n.id, n.glosses]));
const pools = new Map([1, 2, 3, 4, 5, 6].map(l => [l, allowedPool(nouns, l)]));

// A re-run of pick-hints appends; the last line per id is the current one.
const lines = [...new Map(readJsonl('hints.jsonl').map(h => [h.id, h])).values()];
const reviewed = new Set(readJsonl('review.jsonl').map(r => r.id));
const todo = lines
  .map(h => ({ ...h, valid: validCandidates(h, pools.get(h.level)) }))
  // Nothing to review for an object that cannot reach 2 hints anyway.
  .filter(h => !reviewed.has(h.id) && h.valid.length >= 2);

const batches = chunk(todo, BATCH);
console.log(`${lines.length} objects, ${reviewed.size} already reviewed, ${batches.length} batches to run`);

let finished = 0;
await pool(batches, CONCURRENCY, async items => {
  const list = items.map(o => `${o.id}\t${o.word}\t${glossOf.get(o.id) ?? ''}\t${o.valid.join(' ')}`).join('\n');
  const reply = await askJson(SYSTEM, `id\ttarget\tglosses\tcandidates\n${list}`);
  if (!reply || typeof reply !== 'object') return; // left for a re-run
  let generic = 0, struck = 0;
  for (const o of items) {
    const r = reply[o.id];
    if (!r || typeof r !== 'object') continue; // missing from the reply: a re-run asks again
    // Only strike words that really are candidates; a misspelt echo is ignored.
    const tooClose = Array.isArray(r.tooClose) ? r.tooClose.map(String).filter(w => o.valid.includes(w)) : [];
    appendJsonl('review.jsonl', { id: o.id, word: o.word, generic: r.generic === true, tooClose });
    if (r.generic === true) generic++;
    struck += tooClose.length;
  }
  finished++;
  console.log(`batch ${finished}/${batches.length}: ${generic} generic, ${struck} hints struck  ($${costUsd().toFixed(2)} so far)`);
});
console.log(`done. cost this run ≈ $${costUsd().toFixed(2)}`);
