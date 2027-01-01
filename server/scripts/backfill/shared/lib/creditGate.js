/**
 * Credit gate — every paid backfill call passes through here, and the run ends when the
 * month's plan credits are used.
 *
 * LAYER: data-enrichment (backfill) utility layer. Sits between run-log.js's wrapped
 * `messages.create` / runner.js's batch mode and the real API. Inactive (null) unless
 * BACKFILL_CREDITS_RENEWAL_DAY is set, and under BACKFILL_ORACLE, which makes no calls.
 *
 * HOW A RUN STOPS: the process EXITS (CREDIT_STOP_EXIT_CODE); the refused call never
 * returns to the script. Throwing instead would be wrong twice over: the per-row catch
 * would mark the row FAILED and try the next one, all the way down a 40k-row list, and a
 * script that treats a failed check as "use the fallback" would store a worse answer.
 * Exiting mid-row is safe for the same reason oracle mode's unwind is: a row's UPDATE
 * comes after its last model call, so an unfinished row is simply still pending.
 *
 * Referenced by: run-log.js (initRunLog), shared/lib/runner.js (runBatched);
 * docs/PLAN_CREDITS_BACKFILL.md.
 */
import { CreditLedger, creditConfig } from './creditLedger.js';
import { costOf, worstCaseCost } from './pricing.js';

/** "Out of credits", as opposed to a failure. 75 = EX_TEMPFAIL: try again later. */
export const CREDIT_STOP_EXIT_CODE = 75;

// After the last running call returns, its row still has to be written.
const WRITE_GRACE_MS = 3000;

const usd = (n) => `$${n.toFixed(2)}`;

export class CreditGate {
  /**
   * @param {object} config  from creditConfig()
   * @param {{script?: string, now?: () => Date, exit?: (code: number) => void, graceMs?: number}} [opts]
   */
  constructor(config, { script = 'unknown', now, exit = (code) => process.exit(code), graceMs = WRITE_GRACE_MS } = {}) {
    this.config = config;
    this.script = script;
    this.ledger = new CreditLedger(config, { now });
    this.exit = exit;
    this.graceMs = graceMs;
    this.inFlight = 0;
    this.stopping = null;
  }

  /** Why nothing may be spent right now, or null. */
  #blocked() {
    if (this.config.allowOverrun) return null;
    return this.ledger.inQuietWindow()
      ? 'the plan has just renewed and the new credits may not have arrived yet'
      : null;
  }

  /** End the run. Returns a promise that never settles, so the caller goes no further. */
  stop(reason, code = CREDIT_STOP_EXIT_CODE) {
    if (!this.stopping) {
      const s = this.ledger.status();
      console.error(`\n🛑 CREDIT STOP — ${reason}. Used ${usd(s.usedUsd)} of ${usd(s.budgetUsd)} this cycle (renews ${s.cycle.end.toISOString().slice(0, 10)}).`);
      this.stopping = (async () => {
        // Let calls already paid for finish and be written.
        while (this.inFlight > 0) await new Promise((r) => setTimeout(r, 50));
        await new Promise((r) => setTimeout(r, this.graceMs));
        this.exit(code);
      })();
    }
    return new Promise(() => {});
  }

  /**
   * Make one API call inside the budget.
   * @param {object} params       the messages.create params
   * @param {() => Promise<object>} send  performs the real call
   */
  async call(params, send) {
    if (this.stopping) return this.stop();
    const worst = worstCaseCost(params);
    if (worst === null) return this.stop(`cannot put an upper limit on the cost of a ${params?.model} call`, 1);
    const blocked = this.#blocked();
    if (blocked) return this.stop(blocked);
    const held = this.ledger.reserve(worst, { script: this.script, model: params.model }, { force: this.config.allowOverrun });
    if (!held) return this.stop(`the next call could cost up to ${usd(worst)}, which no longer fits`);

    this.inFlight++;
    try {
      const res = await send();
      const model = res?.model ?? params.model;
      this.ledger.settle(held, costOf(model, res?.usage) ?? costOf(params.model, res?.usage), { model });
      return res;
    } catch (err) {
      // An HTTP error status means the API declined the request: not billed. Without a
      // status the connection dropped or timed out and the call may well have run, so
      // the full reservation stands.
      this.ledger.settle(held, err?.status ? 0 : held.usd, { error: err?.status ?? err?.name ?? 'error' });
      throw err;
    } finally {
      this.inFlight--;
    }
  }

  /**
   * Claim room for as many of `requests` as fit, in order, as one batch.
   * @returns {{count: number, held: object|null, reason?: string}} count 0 = none fit
   */
  reserveBatch(requests) {
    const blocked = this.#blocked();
    if (blocked) return { count: 0, held: null, reason: blocked };
    if (!this.config.allowOverrun && !this.ledger.batchAllowed()) {
      return { count: 0, held: null, reason: 'a batch sent now could finish after the plan renews (run without --batch)' };
    }
    const costs = requests.map((r) => worstCaseCost(r.params, { batch: true }));
    if (costs.includes(null)) throw new Error('credit gate: cannot put an upper limit on the cost of this batch');
    // Retry only matters when another process takes the room between the two steps.
    for (let attempt = 0; attempt < 5; attempt++) {
      const room = this.config.allowOverrun ? Infinity : this.ledger.status().remainingUsd;
      let count = 0;
      let total = 0;
      while (count < costs.length && total + costs[count] <= room) total += costs[count++];
      if (count === 0) break;
      const held = this.ledger.reserve(
        total,
        { script: this.script, model: requests[0].params.model, batch: true, requests: count },
        { force: this.config.allowOverrun },
      );
      if (held) return { count, held };
    }
    return { count: 0, held: null, reason: 'the next batch request no longer fits' };
  }
}

/** The gate for this process, or null when plan credits are not in use. */
export function createCreditGate({ script, oracleMode = false, env = process.env } = {}) {
  if (oracleMode) return null;
  const config = creditConfig(env);
  return config ? new CreditGate(config, { script }) : null;
}
