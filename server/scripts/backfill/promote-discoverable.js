/**
 * Promote fully-enriched zh entries to `discoverable = TRUE`.
 *
 * LAYER: data-enrichment (backfill) orchestration — the standalone twin of the
 * promotion that run-lazy-enrichment.js performs inline at the end of a run
 * (run-lazy-enrichment.js ~line 203). See docs/DISCOVER_LAZY_ENRICHMENT.md §4b.
 *
 * WHY THIS EXISTS: before this script there were exactly two ways a row could become
 * discoverable — the on-first-sort worker (which promotes only rows IT enriched, in
 * the same process), and /mark-discoverable §A2, which sets the flag UP FRONT and then
 * enriches. The /oracle-backfill `--new` path does neither: it enriches a curated batch
 * through the whole manifest but leaves `discoverable = FALSE`, so completed work piles
 * up invisible to the dictionary / reader / flashcard surfaces (101 such rows when this
 * script was written, 2026-07-21). This script closes that gap WITHOUT
 * a hand-written UPDATE: per CLAUDE.md the flag may only be set by pipeline code that
 * re-derives the completeness bar, which is exactly what this does.
 *
 * THE BAR = `buildCompletePredicate` (every applicable manifest step stamped at its
 * current version) AND `difficulty BETWEEN 1 AND 6`. The
 * difficulty term is not redundant with the manifest: the manifest checks that the
 * hsk-level STEP ran, this checks that the COLUMN it writes actually landed in range.
 * `backfill-icons` IS part of the bar (required since 2026-12-13): the icon search must
 * have run, but a word icons8 cannot serve is stamped with iconId NULL and still ships.
 * Any manifest step marked `optional: true` is left out of the bar unless
 * `--with-icons` is passed (none is optional in the zh manifest today).
 *
 * THE CONTRACT GATE (on top of the bar): a row that clears the bar is still NOT
 * promoted when `checkDetRowInvariants` (shared/lib/detInvariants.js) finds a violation
 * in the data itself — a NULL `tone` under a current stamp, a long definition keyed to
 * a sense the clusters no longer carry, word score ≠ best cluster score, … It prints
 * `✗ <word> (id N) — ⚠ CONTRACT VIOLATION, not promoted: <code>: <detail>; …` and the
 * row stays `discoverable = FALSE`, so every later run re-checks it. The check is JS-only
 * (it is not folded into readyPredicate), so the `--limit` sweep keeps re-selecting a
 * blocked row until someone fixes it. Already-discoverable rows are only reported
 * (`= … ⚠ CONTRACT VIOLATION: …`), never un-promoted. See docs/DEFINITION_CLUSTERS.md
 * § "Row invariants (the promotion contract)".
 *
 * SAFETY: DRY-RUN by default — prints what it would promote and why each rejected row
 * failed, writes nothing. Pass --apply to write. Rows that fail the bar print their own
 * blocker (the pending step names) so the caller re-runs the right script rather than
 * forcing the flag.
 *
 *   server/scripts/backfill/run-ppe.sh scripts/backfill/promote-discoverable.js --words=未来,摸脉
 *   server/scripts/backfill/run-ppe.sh scripts/backfill/promote-discoverable.js --words=未来,摸脉 --apply
 *   server/scripts/backfill/run-ppe.sh scripts/backfill/promote-discoverable.js --limit=200 --apply  # sweep the backlog
 *
 * Referenced by: .claude/commands/oracle-backfill.md §3b, docs/DISCOVER_LAZY_ENRICHMENT.md §4b.
 */

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env.docker') });

import db from '../../db.js';
import {
  isComplete,
  pendingSteps,
  buildCompletePredicate,
  scriptsForLanguage,
} from './shared/lib/requiredScripts.js';
import { isZhBoundForm, zhBoundFormHosts } from './shared/lib/boundForms.js';
import {
  DET_INVARIANT_COLUMNS,
  checkDetRowInvariants,
  formatViolations,
} from './shared/lib/detInvariants.js';

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
// Opt-in for the manifest's `optional` steps. Since 2026-12-13 the zh backfill-icons
// step is REQUIRED (requiredScripts.js), so it is in the bar with or without this flag;
// a word icons8 has nothing for is still stamped and so still promotes. This script is
// zh-only, which leaves the flag a no-op until zh gains another optional step.
const WITH_ICONS = argv.includes('--with-icons');
const STEPS = scriptsForLanguage('zh', { includeOptional: WITH_ICONS });
const valOf = (name) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};
const WORDS = (valOf('words') || '').split(',').map((s) => s.trim()).filter(Boolean);
const LIMIT = Math.max(1, Number(valOf('limit') || 100));

/** The full bar, as SQL. Manifest completeness AND a real level in the column. */
const readyPredicate = (alias = 'de') =>
  `(${alias}."difficulty" BETWEEN 1 AND 6 AND ${buildCompletePredicate(alias, STEPS)})`;

/** JS twin of readyPredicate for a fetched row. */
function isDiscoverableReady(row) {
  const level = Number(row.difficulty);
  if (!Number.isInteger(level) || level < 1 || level > 6) return false;
  return isComplete(row, STEPS);
}

// The bar's own columns plus every column the row-invariant contract reads
// (shared/lib/detInvariants.js), de-duplicated.
const SELECT_COLS = [...new Set([
  'id', 'word1', 'difficulty', 'definitions', '"partsOfSpeech"', 'discoverable', '"enrichmentLog"',
  ...DET_INVARIANT_COLUMNS,
])].join(', ');

/**
 * Candidate rows. With --words: exactly those words, whatever their state, so the
 * caller sees a per-word verdict (promoted / already discoverable / not ready + why).
 * Without: any not-yet-discoverable row that already CLEARS the bar — i.e. rows some
 * pipeline fully enriched but nobody promoted (the self-heal sweep for the backlog).
 */
async function fetchCandidates(client) {
  if (WORDS.length) {
    const { rows } = await client.query(
      `SELECT ${SELECT_COLS}
         FROM dictionaryentries_zh
        WHERE language = 'zh' AND word1 = ANY($1::text[])
        ORDER BY id ASC`,
      [WORDS]
    );
    return rows;
  }
  const { rows } = await client.query(
    `SELECT ${SELECT_COLS}
       FROM dictionaryentries_zh de
      WHERE de.language = 'zh'
        AND de.discoverable = FALSE
        AND ${readyPredicate('de')}
      ORDER BY de.id ASC
      LIMIT $1`,
    [LIMIT]
  );
  return rows;
}

async function main() {
  const mode = APPLY ? 'APPLY' : 'DRY-RUN';
  console.log(`\n📖 promote-discoverable [${mode}]${WORDS.length ? ` words=${WORDS.join(',')}` : ` limit=${LIMIT}`}`
    + `${WITH_ICONS ? ' (--with-icons: opt-in steps also required)' : ''}\n`);

  const client = await db.getClient();
  try {
    const rows = await fetchCandidates(client);
    if (rows.length === 0) {
      console.log('No rows to consider. ✅');
      return;
    }

    let promoted = 0;
    let already = 0;
    let notReady = 0;
    let bound = 0;
    let contractBlocked = 0;

    for (const row of rows) {
      // Phrase-bound bases (会子, 辈子 …) can never be a card: they do not occur
      // outside their 一/这/那 frame, so a learner who memorizes one produces
      // ungrammatical Mandarin. Checked BEFORE the discoverable/readiness branches
      // so an already-promoted bound form is reported loudly rather than counted
      // as a benign "already discoverable". See shared/lib/boundForms.js.
      if (isZhBoundForm(row.word1)) {
        bound++;
        const hosts = zhBoundFormHosts(row.word1).join(' / ');
        console.log(`  ⛔ ${row.word1} (id ${row.id}) — phrase-bound base, never promotable`
          + `${hosts ? `; use ${hosts} instead` : ''}`
          + `${row.discoverable ? ' ⚠️  ALREADY DISCOVERABLE — remove this row' : ''}`);
        continue;
      }
      // Row-invariant contract (shared/lib/detInvariants.js): the DATA the steps wrote,
      // which the manifest's stamps cannot vouch for. Computed once, used below.
      const violations = checkDetRowInvariants(row);
      if (row.discoverable) {
        already++;
        // Already shipped: report, never un-promote (that is a data-repair decision).
        console.log(`  = ${row.word1} (id ${row.id}) — already discoverable`
          + `${violations.length ? ` ⚠ CONTRACT VIOLATION: ${formatViolations(violations)}` : ''}`);
        continue;
      }
      if (!isDiscoverableReady(row)) {
        notReady++;
        // Name the exact blocker so the caller re-runs the right manifest step
        // rather than guessing (or worse, hand-writing the UPDATE).
        const blockers = [];
        const level = Number(row.difficulty);
        if (!Number.isInteger(level) || level < 1 || level > 6) {
          blockers.push(`difficulty=${row.difficulty ?? 'NULL'}`);
        }
        for (const s of pendingSteps(row, STEPS)) blockers.push(path.basename(s.id));
        console.log(`  ✗ ${row.word1} (id ${row.id}) — not ready: ${blockers.join(', ')}`);
        continue;
      }
      // Stamps say every step ran, but the data breaks the contract: do not promote. The
      // row stays discoverable = FALSE, so the next round's sweep or --words run re-checks
      // it after the offending column is regenerated (re-run the owning step with
      // --words=<word>, plus --force where that step's doneGate would skip a populated
      // column) — never force the flag.
      if (violations.length) {
        contractBlocked++;
        console.log(`  ✗ ${row.word1} (id ${row.id}) — ⚠ CONTRACT VIOLATION, not promoted: ${formatViolations(violations)}`);
        continue;
      }
      if (!APPLY) {
        promoted++;
        console.log(`  → ${row.word1} (id ${row.id}) — would promote (difficulty ${row.difficulty})`);
        continue;
      }
      // Re-assert the bar in the UPDATE itself, so a row that changed underneath us
      // between SELECT and UPDATE cannot slip through (the predicate is the authority,
      // not the snapshot we read).
      const { rowCount } = await client.query(
        `UPDATE dictionaryentries_zh de
            SET discoverable = TRUE
          WHERE de.id = $1 AND de.discoverable = FALSE
            AND ${readyPredicate('de')}`,
        [row.id]
      );
      if (rowCount === 1) {
        promoted++;
        console.log(`  ✅ ${row.word1} (id ${row.id}) — discoverable (difficulty ${row.difficulty})`);
      } else {
        notReady++;
        console.log(`  ✗ ${row.word1} (id ${row.id}) — UPDATE matched 0 rows (row changed under us); not promoted`);
      }
    }

    console.log(`\n${'='.repeat(60)}`);
    console.log(`Considered: ${rows.length}  |  ${APPLY ? 'Promoted' : 'Would promote'}: ${promoted}`
      + `  |  Already discoverable: ${already}  |  Not ready: ${notReady}`
      + `${bound ? `  |  ⛔ Phrase-bound (blocked): ${bound}` : ''}`
      + `${contractBlocked ? `  |  ⚠ Contract violation (blocked): ${contractBlocked}` : ''}  |  Mode: ${mode}`);
    console.log('='.repeat(60) + '\n');
  } finally {
    client.release();
    await db.pool.end();
  }
}

main().catch((err) => {
  console.error('❌ promote-discoverable failed:', err);
  process.exit(1);
});
