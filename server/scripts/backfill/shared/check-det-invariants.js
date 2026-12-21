/**
 * READ-ONLY report: run the det row-invariant contract over `dictionaryentries_zh`.
 *
 * LAYER: data-enrichment (backfill) — a diagnostic driver around the pure checks in
 * ./lib/detInvariants.js (`checkDetRowInvariants`), the SAME code the promotion gate in
 * scripts/backfill/promote-discoverable.js runs. It never writes: no UPDATE, no stamp,
 * no run-log entry. Rows already discoverable are reported, never un-promoted; fixing
 * one is a re-run of the owning backfill step (`--words=<word>`, plus `--force` where its
 * doneGate would skip a populated column), not this.
 *
 * Prints, per invariant code, the number of violating rows and up to --samples word1s,
 * then a total of rows with ≥1 violation. Default scope is `discoverable = TRUE` — a
 * MOVING subset while the hourly PPE oracle cron keeps promoting rows (CLAUDE.md "Goal:
 * every det entry becomes discoverable"), so quote counts with their date and machine.
 *
 * zh only (Spanish is paused — docs/DEFERRED_WORK.md).
 *
 * Usage (from server/):
 *   # PPE (host, via the shim — it exports the PPE DB credentials)
 *   scripts/backfill/run-ppe.sh scripts/backfill/shared/check-det-invariants.js
 *   # dev box (cow-postgres published on 127.0.0.1:5433)
 *   DB_HOST=127.0.0.1 DB_PORT=5433 npx tsx scripts/backfill/shared/check-det-invariants.js
 *   ... --words=未来,摸脉        # just these words, discoverable or not (§A4 verification)
 *   ... --all                    # every zh row, not only discoverable ones
 *   ... --samples=20             # sample word1s per invariant (default 10)
 *   ... --verbose                # one line per violating row with every detail
 *
 * Exit code: 0 always for a completed report (it is a report, not a gate), 1 on crash.
 *
 * Documented in: docs/DEFINITION_CLUSTERS.md § "Row invariants (the promotion contract)",
 * README_BACKFILL_SCRIPT.md, .claude/commands/mark-discoverable.md §A4.
 */

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../../.env.docker') });

import db from '../../../db.js';
import { parseBackfillArgs } from './lib/cli.js';
import {
  DET_INVARIANTS,
  DET_INVARIANT_COLUMNS,
  checkDetRowInvariants,
  formatViolations,
} from './lib/detInvariants.js';

const { targetWords } = parseBackfillArgs();
const argv = process.argv.slice(2);
const ALL = argv.includes('--all');
const VERBOSE = argv.includes('--verbose');
const samplesArg = argv.find((a) => a.startsWith('--samples='));
const SAMPLES = samplesArg ? Math.max(0, parseInt(samplesArg.split('=')[1], 10) || 0) : 10;
// Keyset page size: exampleSentences/longDefinition make rows large, so the corpus is
// streamed in id order rather than fetched in one result set.
const PAGE = 2000;

async function main() {
  const scope = targetWords?.length
    ? `words=${targetWords.join(',')}`
    : (ALL ? 'all zh rows' : 'discoverable zh rows');
  console.log(`\n🔎 check-det-invariants [READ-ONLY] — ${scope}\n`);

  const cols = DET_INVARIANT_COLUMNS.map((c) => `de.${c}`).join(', ');
  const conds = [`de.language = 'zh'`];
  const params = [];
  if (targetWords?.length) {
    params.push(targetWords);
    conds.push(`de.word1 = ANY($${params.length}::text[])`);
  } else if (!ALL) {
    conds.push('de.discoverable = TRUE');
  }

  const byCode = new Map(DET_INVARIANTS.map(({ code }) => [code, { rows: 0, samples: [] }]));
  let scanned = 0;
  let violating = 0;

  const client = await db.getClient();
  try {
    let lastId = 0;
    for (;;) {
      const { rows } = await client.query(
        `SELECT ${cols}, de.discoverable FROM dictionaryentries_zh de
          WHERE ${conds.join(' AND ')} AND de.id > $${params.length + 1}
          ORDER BY de.id ASC LIMIT ${PAGE}`,
        [...params, lastId]
      );
      if (rows.length === 0) break;
      lastId = rows[rows.length - 1].id;

      for (const row of rows) {
        scanned++;
        const violations = checkDetRowInvariants(row);
        if (violations.length === 0) {
          if (targetWords?.length) console.log(`  ✅ ${row.word1} (id ${row.id})`);
          continue;
        }
        violating++;
        // Count ROWS per code, not violations (one row may break a rule several times).
        for (const code of new Set(violations.map((v) => v.code))) {
          const bucket = byCode.get(code);
          bucket.rows++;
          if (bucket.samples.length < SAMPLES) bucket.samples.push(row.word1);
        }
        if (VERBOSE || targetWords?.length) {
          console.log(`  ✗ ${row.word1} (id ${row.id}${row.discoverable ? ', discoverable' : ''}) — ${formatViolations(violations)}`);
        }
      }
    }
  } finally {
    client.release();
    await db.pool.end();
  }

  console.log(`\n${'='.repeat(72)}`);
  console.log(`Scanned: ${scanned}  |  Rows with ≥1 violation: ${violating}`);
  console.log('='.repeat(72));
  const width = Math.max(...DET_INVARIANTS.map(({ code }) => code.length));
  for (const { code, describe } of DET_INVARIANTS) {
    const { rows, samples } = byCode.get(code);
    const mark = rows ? '✗' : '✓';
    console.log(`${mark} ${code.padEnd(width)}  ${String(rows).padStart(6)}`
      + `${rows && samples.length ? `  e.g. ${samples.join(', ')}` : ''}`);
    if (rows && VERBOSE) console.log(`    ${describe}`);
  }
  if (!targetWords?.length && !ALL) {
    console.log('\nNote: discoverable = TRUE is a moving subset — the PPE oracle cron promotes rows hourly.');
  }
  console.log('');
}

main().catch((err) => {
  console.error('❌ check-det-invariants failed:', err);
  process.exit(1);
});
