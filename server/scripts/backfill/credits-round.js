/**
 * One backfill round paid for with plan API credits — the API-side twin of the
 * /oracle-backfill round.
 *
 * LAYER: data-enrichment (backfill) orchestration. Started by backfill-router.sh, which
 * holds the shard's lock for the whole round. Do not run it by hand while the cron is
 * live: without that lock it can pick the rows an oracle round is working on.
 *
 * WHAT IT DOES
 *   1. refresh: shipped rows with out-of-date steps (oracle-plan.js --discoverable).
 *   2. If there are none, new words (oracle-plan.js --new): screen, enrich, promote.
 *   Both use the same planner, step scripts, validators and promoter as an oracle round.
 *   Only the answerer differs: the real API, through the credit gate.
 *
 * WHAT IT LEAVES TO THE ORACLE
 *   - Shipped rows needing a step that has a drift probe (breakdown senses, example
 *     sentences): a drifted row needs that script's --reconcile, and a plain re-run
 *     would regenerate good content.
 *   - New words the screen holds back: possible slurs or explicit content
 *     (oracle-backfill.md §3c) and doubtful readings (mark-discoverable.md §A1.5). Both
 *     call for a judgement this script does not make.
 *   - Words still incomplete after MAX_PASSES. Retrying them every tick would pay for
 *     the same failure again and again.
 *   Held words go in server/logs/credit-skip.<cycle>.json, which only this script reads;
 *   the oracle's planner still offers them.
 *
 * EXIT CODES (read by backfill-router.sh)
 *   0   a round was done          10  nothing for credits to do → run the oracle
 *   75  the budget ran out        1   failure → credits pause for PAUSE_HOURS
 *
 * USAGE  run-ppe.sh scripts/backfill/credits-round.js [--shard=k/N] [--role=refresh|new] [--dry-run]
 *
 * Referenced by: backfill-router.sh; docs/PLAN_CREDITS_BACKFILL.md.
 */
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env.docker') });

import Anthropic from '@anthropic-ai/sdk';
import { CreditLedger, creditConfig } from './shared/lib/creditLedger.js';
import { CREDIT_STOP_EXIT_CODE } from './shared/lib/creditGate.js';
import { parseModelJson } from './shared/lib/json.js';
import { scriptsForLanguage } from './shared/lib/requiredScripts.js';
import { cachedSystem, initRunLog } from './run-log.js';

const SCRIPT_VERSION = 1;
const SERVER_DIR = path.join(__dirname, '../..');

export const NOTHING_TO_DO = 10;
// Below this a round would start, take a backup and stop at its first call.
export const MIN_START_USD = 2;
const REFRESH_ROWS = 100;
const NEW_WORDS = 25;
// Rows that need an oracle-only step are passed over, so look past the first 100.
const REFRESH_SCAN = 1000;
// A step can unlock another (classifier applies once the part of speech is known).
const MAX_PASSES = 3;
const PAUSE_HOURS = 6;
// Steps whose script has a --batch mode (half price, but up to 24h). Worth the wait only
// for a large group.
export const BATCHABLE_STEPS = new Set([
  'chinese/backfill-word-forms',
  'chinese/backfill-hsk-level',
  'chinese/backfill-classifier',
  'chinese/backfill-superposition-groups',
]);
const BATCH_MIN_ROWS = 50;

const STEPS = scriptsForLanguage('zh');
const ORACLE_ONLY_ON_REFRESH = new Set(STEPS.filter((s) => s.driftProbe).map((s) => s.id));

/** A failed or stopped child step; `status` is its exit code. */
class StepExit extends Error {
  constructor(what, status) { super(`${what} exited ${status}`); this.status = status; }
}

// ── choosing rows (pure) ─────────────────────────────────────────────────────

/** Pull the JSON object out of oracle-plan.js --json output (drift lines print first). */
export function parsePlan(stdout) {
  const at = stdout.search(/^\{/m);
  return at === -1 ? { candidates: [], plan: [] } : JSON.parse(stdout.slice(at));
}

/** Words in a refresh plan that credits may take: none of their steps is oracle-only. */
export function pickRefreshWords(plan, skip, limit = REFRESH_ROWS) {
  const oracleOnly = new Set(plan.plan.filter((s) => ORACLE_ONLY_ON_REFRESH.has(s.id)).flatMap((s) => s.words));
  const words = plan.candidates.map((c) => c.word1).filter((w) => !oracleOnly.has(w) && !skip.has(w));
  return [...new Set(words)].slice(0, limit);
}

/** Words in a new-word plan that credits may take, in the planner's own order. */
export function pickNewWords(plan, skip, limit = NEW_WORDS) {
  return [...new Set(plan.candidates.map((c) => c.word1))].filter((w) => !skip.has(w)).slice(0, limit);
}

/** Arguments for one step's script. */
export function stepArgs(step, { batchAllowed }) {
  const batch = batchAllowed && BATCHABLE_STEPS.has(step.id) && step.words.length >= BATCH_MIN_ROWS;
  return [`--words=${step.words.join(',')}`, '--stale', ...(batch ? ['--batch'] : [])];
}

// ── child processes ──────────────────────────────────────────────────────────

function tsx(script, args, { capture = false } = {}) {
  const res = spawnSync('npx', ['tsx', path.join(__dirname, script), ...args], {
    cwd: SERVER_DIR,
    env: process.env,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['ignore', capture ? 'pipe' : 'inherit', 'inherit'],
  });
  if (res.error) throw res.error;
  if (res.status !== 0) throw new StepExit(script, res.status);
  return res.stdout;
}

const plan = (args) => parsePlan(tsx('oracle-plan.js', [...args, '--json'], { capture: true }));
const planWords = (words) => plan([`--words=${words.join(',')}`, `--limit=${words.length * 4}`]).plan;

/** The same pre-write dump an oracle round takes, plus its longer-lived per-round copy. */
function backup(slug) {
  const script = path.join(__dirname, 'backup-det.sh');
  const res = spawnSync('bash', [script, `${slug}-credits`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  if (res.error || res.status !== 0) throw new StepExit('backup-det.sh', res.status ?? 1);
  const file = res.stdout.trim().split('\n').pop();
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  fs.copyFileSync(file, path.join(path.dirname(file), `round-${stamp}.${slug}-credits.sql.gz`));
  console.log(`📦 Backup: ${file}`);
}

/** Run every pending step for `words`, in manifest order. Returns words still pending. */
function runSteps(words, ledger, { isRefresh }) {
  let before = Infinity;
  for (let pass = 1; ; pass++) {
    const steps = planWords(words).filter((s) => !(isRefresh && ORACLE_ONLY_ON_REFRESH.has(s.id)));
    const left = steps.reduce((n, s) => n + s.words.length, 0);
    // Done, out of passes, or the last pass changed nothing.
    if (!left || pass > MAX_PASSES || left >= before) return [...new Set(steps.flatMap((s) => s.words))];
    before = left;
    for (const step of steps) {
      console.log(`\n▶ pass ${pass}: ${step.id} (${step.words.length} words)`);
      tsx(`${step.id}.js`, stepArgs(step, { batchAllowed: ledger.batchAllowed() }));
    }
  }
}

// ── the new-word screen ──────────────────────────────────────────────────────

const SCREEN_MODEL = 'claude-opus-4-8';
const SCREEN_SYSTEM = `You screen Chinese words before they are written up, unattended, for a learner's dictionary. Each word comes with the reading and definitions stored for it, and every reading listed in CC-CEDICT.

Answer "hold" for a word when ANY of these is true, otherwise "ok":
- slur: its primary or only sense is a slur or derogatory epithet for a group of people.
- explicit: defining it or writing an example sentence would mean describing sex acts or genitalia explicitly. Ordinary clinical, legal or journalistic vocabulary about sex is fine.
- reading: another CC-CEDICT reading is clearly the more common one in modern Mandarin than the stored reading. Ignore alternatives that are archaic, literary or rare.

A word whose primary sense is ordinary is "ok" even if a rare secondary sense is vulgar. When unsure, answer "hold"; a person looks at held words later.

Reply with JSON only: {"results":[{"word":"…","verdict":"ok"|"hold","reason":"slur"|"explicit"|"reading"|""}]}, one entry per word.`;

/** Every CC-CEDICT line for these simplified words: word → ["[xing2] /to walk/…", …]. */
export function cedictReadings(words, file = path.join(SERVER_DIR, 'cedict_ts.u8')) {
  const wanted = new Map(words.map((w) => [w, []]));
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = /^\S+ (\S+) (\[[^\]]+\] .*)$/.exec(line.trimEnd());
    if (m) wanted.get(m[1])?.push(m[2]);
  }
  return wanted;
}

/** Split words by the screen's reply. A word the reply does not clearly pass is held. */
export function readVerdicts(words, reply) {
  const byWord = new Map((reply?.results ?? []).map((r) => [r?.word, r]));
  const ok = [];
  const held = [];
  for (const word of words) {
    const r = byWord.get(word);
    if (r?.verdict === 'ok') ok.push(word);
    else held.push({ word, reason: r?.reason || 'no clear answer' });
  }
  return { ok, held };
}

async function screen(words, rows) {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  initRunLog({ script: 'credits-round/screen', version: SCRIPT_VERSION, anthropic });
  const readings = cedictReadings(words);
  const message = await anthropic.messages.create({
    model: SCREEN_MODEL,
    max_tokens: 4000,
    system: cachedSystem(SCREEN_SYSTEM),
    messages: [{
      role: 'user',
      content: JSON.stringify(words.map((word) => ({
        word,
        stored: rows.filter((r) => r.word1 === word).map((r) => ({ reading: r.numberedPinyin ?? r.pronunciation, definitions: r.definitions })),
        cedict: readings.get(word),
      }))),
    }],
  });
  let reply = null;
  try { reply = parseModelJson(message.content.find((b) => b.type === 'text')?.text ?? ''); } catch { /* every word is held */ }
  return readVerdicts(words, reply);
}

async function storedEntries(words) {
  const { default: db } = await import('../../db.js');
  try {
    const { rows } = await db.pool.query(
      `SELECT word1, pronunciation, "numberedPinyin", definitions FROM dictionaryentries_zh
        WHERE language = 'zh' AND word1 = ANY($1::text[])`,
      [words],
    );
    return rows;
  } finally {
    await db.pool.end();
  }
}

// ── the round ────────────────────────────────────────────────────────────────

async function main() {
  const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
  const dryRun = process.argv.includes('--dry-run');
  const shard = arg('shard');
  const role = arg('role');
  const slug = shard ? `shard-${shard.replace('/', '-')}` : 'solo';
  const nothing = (why) => { console.log(`Credits: ${why} — oracle's turn.`); return NOTHING_TO_DO; };

  if (process.env.BACKFILL_ORACLE) throw new Error('BACKFILL_ORACLE is set: a credits round needs the real API');
  const config = creditConfig();
  if (!config) return nothing('off');
  if (!process.env.ANTHROPIC_API_KEY) return nothing('no ANTHROPIC_API_KEY');
  const ledger = new CreditLedger(config);
  const status = ledger.status();
  if (status.quiet) return nothing('the plan has just renewed, waiting for the new credits');
  if (status.remainingUsd < MIN_START_USD) return nothing(`$${status.usedUsd.toFixed(2)} of $${status.budgetUsd} used`);

  const pauseFile = path.join(config.dir, 'credit-pause');
  const pausedUntil = fs.existsSync(pauseFile) ? Number(fs.readFileSync(pauseFile, 'utf8')) : 0;
  if (Date.now() < pausedUntil) return nothing(`paused after a failure until ${new Date(pausedUntil).toISOString()}`);

  const skipFile = path.join(config.dir, `credit-skip.${status.cycle.id}.json`);
  const skipped = fs.existsSync(skipFile) ? JSON.parse(fs.readFileSync(skipFile, 'utf8')) : {};
  const hold = (items) => {
    if (!items.length) return;
    for (const { word, reason } of items) {
      skipped[word] = reason;
      console.log(`  ⏭  ${word} left to the oracle: ${reason}`);
    }
    fs.mkdirSync(config.dir, { recursive: true });
    fs.writeFileSync(skipFile, `${JSON.stringify(skipped, null, 1)}\n`);
  };

  try {
    const skip = new Set(Object.keys(skipped));
    // The sole refresher covers every shipped row, as in an oracle round (ORACLE_ROLE).
    const refreshShard = shard && role !== 'refresh' ? [`--shard=${shard}`] : [];
    let isRefresh = role !== 'new';
    let words = isRefresh
      ? pickRefreshWords(plan(['--discoverable', `--limit=${REFRESH_SCAN}`, ...refreshShard]), skip)
      : [];
    if (!words.length) {
      isRefresh = false;
      words = pickNewWords(plan(['--new', `--limit=${NEW_WORDS + skip.size}`, ...(shard ? [`--shard=${shard}`] : [])]), skip);
    }
    if (!words.length) return nothing('no suitable rows');
    console.log(`\n💳 Credits round (${slug}): ${words.length} ${isRefresh ? 'shipped rows to refresh' : 'new words'}, $${status.remainingUsd.toFixed(2)} left`);
    console.log(`   ${words.join(',')}`);
    if (dryRun) return 0;

    tsx('check-manifest-sync.js', []);
    if (!isRefresh) {
      const { ok, held } = await screen(words, await storedEntries(words));
      hold(held);
      words = ok;
      if (!words.length) return 0; // the next tick looks past the held words
    }
    backup(slug);
    const spentBefore = ledger.status().settledUsd;
    const unfinished = runSteps(words, ledger, { isRefresh });
    if (unfinished.length === words.length && ledger.status().settledUsd === spentBefore) {
      throw new Error('no word was finished and no call was billed — check the API key and the log above');
    }
    hold(unfinished.map((word) => ({ word, reason: `still incomplete after ${MAX_PASSES} passes` })));
    const finished = words.filter((w) => !unfinished.includes(w));
    if (!isRefresh && finished.length) tsx('promote-discoverable.js', [`--words=${finished.join(',')}`, '--apply']);

    const after = ledger.status();
    console.log(`\n✅ Credits round done: ${finished.length}/${words.length} finished, $${after.usedUsd.toFixed(2)} of $${after.budgetUsd} used this cycle`);
    return 0;
  } catch (err) {
    if (err.status === CREDIT_STOP_EXIT_CODE) return CREDIT_STOP_EXIT_CODE;
    fs.mkdirSync(config.dir, { recursive: true });
    fs.writeFileSync(pauseFile, String(Date.now() + PAUSE_HOURS * 3600_000));
    console.error(`❌ Credits round failed, pausing credits for ${PAUSE_HOURS}h (delete ${pauseFile} to retry now)`);
    throw err;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main()
    .then((code) => process.exit(code))
    .catch((err) => { console.error(err); process.exit(1); });
}
