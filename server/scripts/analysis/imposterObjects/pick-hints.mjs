/**
 * Imposter object list, step 3: AI-choose the HINT WORDS for every object (docs/IMPOSTER_GAME.md § 4b).
 *
 * In:  data/nouns.tsv, data/classified.jsonl (classify-objects.mjs)
 * Out: data/hints.jsonl — one line per object: { id, word, level, candidates: [...], hints: [...] }
 *
 * ── Why the model picks FROM A LIST ─────────────────────────────────────────────────────
 * A hint word must be a det word at a similar level, and only DISCOVERABLE det rows have a
 * level (`difficulty` is filled by the same backfill that marks a row discoverable). A first run
 * that let the model propose words freely lost most hard targets: the natural hints (键盘, 鼠标,
 * 玫瑰, 蜡烛) are det rows the backfill has not reached yet. So each prompt now carries the
 * exact allowed pool — the discoverable nouns within ±1 level of the batch's level — as a cached
 * system block, one per level, and the model chooses from it.
 *
 * The § 4b rules are still enforced here (lib.mjs → validHint), not trusted to the model:
 *   - in the pool (discoverable det noun, ≤ 4 characters, level within ±1 of the target)
 *   - shares NO character with the target (杯子 → 茶杯 would hand over 杯)
 *   - not the target itself
 * `hints` records the first MAX_HINTS valid ones for the progress line; the export recomputes
 * the final hints from `candidates` after review-list.mjs has struck the too-close ones.
 *
 * Resumable: an object that already has ≥ 2 hints is skipped. One with fewer is asked again
 * on the next run (the pool grows as the backfill marks more words discoverable); the
 * export keeps the LAST line per id.
 *
 * Run from server/: node scripts/analysis/imposterObjects/pick-hints.mjs
 *   LIMIT=60 MIN_LEVEL=6 … for a sample run.
 */
import { readJsonl, appendJsonl, askJson, pool, chunk, costUsd, loadNouns, allowedPool, validHint, LEVEL_WINDOW } from './lib.mjs';

const BATCH = 60;
const CONCURRENCY = 6;
const MAX_HINTS = 3;

const RULES = `You pick HINT WORDS for a social-deduction word game played by Chinese learners.

Most players see a secret TARGET word (an object). Two "imposters" instead see a HINT word, so they can bluff.
A good hint word:
- is LOOSELY related to the target in concept: same broad domain or setting, so an imposter can bluff plausibly;
- is FAR enough from the target that it does NOT give the target away: never a synonym, a variant, a kind of / type of
  the target, the target's category name, its obvious pair partner, or something that names or describes it;
- shares NO Chinese character with the target;
- MUST be copied exactly from the ALLOWED WORDS list below. Never use a word that is not on it.

Example: target 牙刷 (toothbrush) → good: 毛巾, 镜子, 肥皂; bad: 牙膏 (shares 牙, obvious partner), 刷子 (shares 刷), 牙齿.

For each target give 10 candidates from the list, best first. Check each one: it must appear in the list exactly, and must not share a character with the target.
Reply with JSON only: {"<target id>": ["候选1", "候选2", ...], ...}`;

const nouns = loadNouns();
const byId = new Map(nouns.map(n => [n.id, n]));

/** The cached system prompt for one target level: rules + that level's allowed words with a short gloss. */
function systemFor(level) {
  const words = nouns
    .filter(n => Math.abs(n.level - level) <= LEVEL_WINDOW)
    .map(n => `${n.word} ${n.glosses.split(' | ')[0]}`)
    .join('\n');
  return [
    { type: 'text', text: `${RULES}\n\nALLOWED WORDS (word, first gloss):\n${words}`, cache_control: { type: 'ephemeral' } },
  ];
}

const objectIds = readJsonl('classified.jsonl').flatMap(b => b.objects);
const lastLine = new Map(readJsonl('hints.jsonl').map(h => [h.id, h]));
const MIN_TARGET_LEVEL = Number(process.env.MIN_LEVEL ?? 1); // a sample run at one level: MIN_LEVEL=6
const LIMIT = Number(process.env.LIMIT ?? Infinity); // a sample run: LIMIT=60
const todo = objectIds
  .map(id => byId.get(id))
  .filter(o => o && o.level >= MIN_TARGET_LEVEL && (lastLine.get(o.id)?.hints.length ?? 0) < 2)
  .slice(0, LIMIT);

// Batch per level so every call in a level shares one cached system block.
const batches = [];
for (let level = 1; level <= 6; level++) {
  for (const b of chunk(todo.filter(o => o.level === level), BATCH)) batches.push({ level, items: b });
}
console.log(`${objectIds.length} objects, ${objectIds.length - todo.length} already have ≥2 hints, ${batches.length} batches to run`);

const pools = new Map([1, 2, 3, 4, 5, 6].map(l => [l, allowedPool(nouns, l)]));
const systems = new Map([1, 2, 3, 4, 5, 6].map(l => [l, systemFor(l)]));

let finished = 0;
// Run one batch of each level first, so each level's cache is written once before the rest reuse it.
const firsts = batches.filter((b, i) => batches.findIndex(x => x.level === b.level) === i);
const rest = batches.filter(b => !firsts.includes(b));
for (const phase of [firsts, rest]) {
  await pool(phase, CONCURRENCY, async ({ level, items }) => {
    const list = items.map(o => `${o.id}\t${o.word}\t${o.glosses}`).join('\n');
    const reply = await askJson(systems.get(level), `id\ttarget\tglosses\n${list}`);
    if (!reply || typeof reply !== 'object') return; // left for a re-run
    const allowed = pools.get(level);
    let kept = 0;
    for (const o of items) {
      const candidates = Array.isArray(reply[o.id]) ? reply[o.id].map(c => String(c).trim()) : [];
      const hints = [...new Set(candidates)].filter(c => validHint(o, c, allowed)).slice(0, MAX_HINTS);
      // `candidates` is kept so the rules can be re-applied later without paying for the model again.
      appendJsonl('hints.jsonl', { id: o.id, word: o.word, level: o.level, candidates, hints });
      if (hints.length >= 2) kept++;
    }
    finished++;
    console.log(`batch ${finished}/${batches.length} (L${level}): ${kept}/${items.length} with ≥2 valid hints  ($${costUsd().toFixed(2)} so far)`);
  });
}
console.log(`done. cost this run ≈ $${costUsd().toFixed(2)}`);
