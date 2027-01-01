/**
 * Shared per-entry execution engine for AI backfill scripts — serial and batch.
 *
 * LAYER: data-enrichment (backfill) utility layer.
 *
 * A script describes its work as two functions and picks a mode:
 *
 *   buildRequest(row)  → the anthropic.messages.create params for one entry
 *                        (model, max_tokens, system, messages, ...)
 *   handleResponse(row, message) → parse the model message and apply the DB
 *                        update; return true if the row was updated, false to
 *                        count it as failed. Throw for hard errors.
 *
 * Modes:
 *   - serial (default): one messages.create per entry with a throttle delay.
 *     Same behavior as the old hand-rolled loops.
 *   - batch (--batch):  submit ALL entries as one Message Batches API batch
 *     (50% of standard token price), poll until it ends, then apply results.
 *     Use for full-table runs where wall-clock latency doesn't matter.
 *     Prompt caching still applies within a batch (best-effort).
 *     With plan credits in use (creditGate.js) the entries go out as one or more
 *     batches, each sized to what still fits the month's budget at worst-case cost.
 *
 * Referenced by: scripts under scripts/backfill/{chinese,spanish}/,
 * README_BACKFILL_SCRIPT.md, docs (backfill sections).
 */

import { costOf } from './pricing.js';

// Batches typically finish within an hour; poll each minute. Overridable for tests.
const BATCH_POLL_MS = Number(process.env.BACKFILL_BATCH_POLL_MS) || 60_000;

function labelFor(row) {
  // Best-effort per-row label for progress lines (zh uses word1, es rows too).
  return row.word1 ?? row.word ?? row.id;
}

/**
 * Serial mode: one request per entry, in order, with a throttle.
 * @returns {{updated: number, failed: number}}
 */
async function runSerial({ anthropic, entries, buildRequest, handleResponse, throttleMs = 200 }) {
  let updated = 0;
  let failed = 0;
  let exported = 0;
  for (const row of entries) {
    let wasExport = false;
    try {
      process.stdout.write(`  ${labelFor(row)} ... `);
      const message = await anthropic.messages.create(buildRequest(row));
      const ok = await handleResponse(row, message);
      if (ok) { updated++; } else { console.log('FAILED: unusable model output'); failed++; continue; }
    } catch (err) {
      // Oracle export phase: the prompt was captured and the row deliberately
      // unwound before handleResponse could write. Not a failure. (See the
      // ORACLE MODE block in run-log.js.)
      if (err?.oracleExport) { console.log('captured'); exported++; wasExport = true; }
      else { console.log(`FAILED: ${err.message}`); failed++; }
    }
    // No point throttling a row that never left the machine.
    if (throttleMs > 0 && !wasExport) await new Promise(r => setTimeout(r, throttleMs));
  }
  return { updated, failed, exported };
}

/**
 * Batch mode: submit every entry as one Batches API request, poll to completion,
 * then hand each succeeded result to handleResponse. Results arrive in ARBITRARY
 * order, so rows are matched by custom_id (`row-<id>`), never by position.
 *
 * @param {function} [accrueUsage] - optional run-log hook (model, usage) so batch
 *   token usage lands in backfill-runs.jsonl (batch results bypass the
 *   instrumented messages.create wrapper).
 * @returns {{updated: number, failed: number}}
 */
async function runBatched({ anthropic, entries, buildRequest, handleResponse, accrueUsage }) {
  const gate = anthropic.creditGate ?? null;
  const byCustomId = new Map();
  let pending = entries.map((row) => {
    const customId = `row-${row.id}`;
    byCustomId.set(customId, row);
    return { custom_id: customId, params: buildRequest(row) };
  });

  let updated = 0;
  let failed = 0;
  // One pass without a gate. With one, each pass sends as many requests as fit, and the
  // next pass has more room, because worst-case reservations shrink to the real cost.
  while (pending.length) {
    const claim = gate?.reserveBatch(pending) ?? { count: pending.length, held: null };
    if (claim.count === 0) {
      console.log(`\n${updated} updated, ${failed} failed, ${pending.length} not sent.`);
      await gate.stop(claim.reason);
    }
    const requests = pending.slice(0, claim.count);
    pending = pending.slice(claim.count);
    const result = await runOneBatch({ anthropic, requests, byCustomId, handleResponse, accrueUsage, gate, held: claim.held });
    updated += result.updated;
    failed += result.failed;
  }
  return { updated, failed };
}

/** Submit one batch, wait for it, apply its results, and settle its credit reservation. */
async function runOneBatch({ anthropic, requests, byCustomId, handleResponse, accrueUsage, gate, held }) {
  console.log(`📦 Submitting batch of ${requests.length} requests (50% batch pricing)...`);
  let batch;
  try {
    batch = await anthropic.messages.batches.create({ requests });
  } catch (err) {
    // Refused with an HTTP status: nothing was queued. A dropped connection may have
    // queued it, so that reservation stays counted.
    if (held && err?.status) gate.ledger.settle(held, 0, { calls: 0, error: err.status });
    throw err;
  }
  console.log(`   batch id: ${batch.id}`);
  // If this process dies while polling, the id in the ledger is how to find the results.
  if (held) gate.ledger.note(held, { batchId: batch.id });

  let status = batch;
  while (status.processing_status !== 'ended') {
    const c = status.request_counts;
    console.log(`   ⏳ ${status.processing_status} — processing=${c.processing} succeeded=${c.succeeded} errored=${c.errored}`);
    await new Promise(r => setTimeout(r, BATCH_POLL_MS));
    status = await anthropic.messages.batches.retrieve(batch.id);
  }
  console.log(`   ✅ batch ended: succeeded=${status.request_counts.succeeded} errored=${status.request_counts.errored} expired=${status.request_counts.expired}`);

  let updated = 0;
  let failed = 0;
  // null once any result has no known price: the reservation then stands as the cost.
  let costUsd = 0;
  for await (const result of await anthropic.messages.batches.results(batch.id)) {
    const row = byCustomId.get(result.custom_id);
    if (result.result.type === 'succeeded') {
      const { model, usage } = result.result.message;
      accrueUsage?.(model, usage, { batch: true });
      const cost = costOf(model, usage, { batch: true });
      costUsd = cost === null || costUsd === null ? null : costUsd + cost;
    }
    if (!row) { console.warn(`   ⚠️ unknown custom_id ${result.custom_id}`); continue; }
    if (result.result.type !== 'succeeded') {
      console.log(`  ${labelFor(row)} FAILED: batch result ${result.result.type}`);
      failed++;
      continue;
    }
    try {
      const ok = await handleResponse(row, result.result.message);
      if (ok) { updated++; } else { console.log(`  ${labelFor(row)} FAILED: unusable model output`); failed++; }
    } catch (err) {
      console.log(`  ${labelFor(row)} FAILED: ${err.message}`);
      failed++;
    }
  }
  if (held) gate.ledger.settle(held, costUsd, { calls: requests.length, batchId: batch.id });
  return { updated, failed };
}

/**
 * Run a backfill over `entries` in the requested mode and print the standard
 * completion summary.
 *
 * @param {object}   opts
 * @param {object}   opts.anthropic      - Anthropic client (run-log instrumented)
 * @param {object[]} opts.entries        - rows to process (each must have .id)
 * @param {boolean}  [opts.batch]        - true → Batches API mode
 * @param {function} opts.buildRequest   - (row) => messages.create params
 * @param {function} opts.handleResponse - async (row, message) => boolean (updated?)
 * @param {number}   [opts.throttleMs]   - serial-mode delay between calls (default 200)
 * @param {function} [opts.accrueUsage]  - run-log usage hook for batch mode
 * @returns {{updated: number, failed: number}}
 */
export async function runBackfill(opts) {
  const { entries, batch = false } = opts;
  const result = batch ? await runBatched(opts) : await runSerial(opts);

  console.log('\n' + '='.repeat(60));
  console.log(result.exported ? '📤 Oracle Export Complete!' : '📊 Backfill Complete!');
  console.log('='.repeat(60));
  console.log(`Total processed : ${entries.length}`);
  console.log(`Updated         : ${result.updated}`);
  if (result.exported) console.log(`Prompts captured: ${result.exported}  (no DB writes)`);
  console.log(`Errors          : ${result.failed}`);
  console.log('='.repeat(60) + '\n');

  return result;
}
