/**
 * Plan-credit ledger — our own running count of the month's API spending.
 *
 * LAYER: data-enrichment (backfill) utility layer. Files only; no DB, no network.
 *
 * WHY: a Claude plan comes with monthly API credits that expire if unused. Once they
 * run out, requests keep succeeding on purchased credits, and no documented endpoint
 * reports the balance. So the count is kept here, and creditGate.js stops at the budget.
 *
 * ONE APPEND-ONLY FILE PER BILLING CYCLE (`credit-ledger.<cycle start>.jsonl`), which is
 * both the count and the spending log. Events, one JSON object per line:
 *   reserve {id, usd, script, model, …}  before a call/batch: the most it can cost
 *   settle  {id, usd, …}                 after it: what it did cost (replaces the reserve)
 *   adjust  {usd, note}                  a manual correction (credit-ledger.js adjust)
 *   note    {id, …}                      extra facts, no effect on the count (batch id)
 *
 * NO LOCK. Appending is atomic for these short lines, and a reservation is judged
 * against the lines ABOVE it, so when two processes reserve at once the file's order
 * decides and the later one always sees the earlier one. Both can never fit in room
 * that is enough for only one.
 *
 * CRASHES COUNT AS SPENT. A process that dies after reserving never settles, and the
 * call may have been billed, so the reservation stays at its worst-case cost.
 *
 * FAILS CLOSED: a line that does not parse makes every read throw. An understated count
 * costs money; a stopped backfill costs an afternoon.
 *
 * Referenced by: shared/lib/creditGate.js, credit-ledger.js, credits-round.js;
 * docs/PLAN_CREDITS_BACKFILL.md.
 */
import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// server/logs: gitignored, and on the same disk every PPE worker writes to.
const DEFAULT_DIR = path.join(__dirname, '../../../../logs');

const HOUR = 3600_000;
// New credits arrive "shortly after" the plan payment, and the payment's hour is not
// known. Spending in that gap could land on purchased credits, so none happens: two days
// from 00:00 UTC covers the whole renewal day in every US time zone plus the delay.
export const QUIET_HOURS_AFTER_RENEWAL = 48;
// A batch can run for 24 hours, and whether it is charged when sent or when finished is
// not documented. So none is sent that could finish in the next cycle.
export const NO_BATCH_HOURS_BEFORE_RENEWAL = 24;

const EPSILON = 1e-9;

/**
 * Read the settings. Returns null when the feature is off (no renewal day set).
 * Throws on a malformed value: a typo must not quietly turn the limit off.
 */
export function creditConfig(env = process.env) {
  const rawDay = (env.BACKFILL_CREDITS_RENEWAL_DAY ?? '').trim();
  if (!rawDay) return null;
  const renewalDay = Number(rawDay);
  if (!Number.isInteger(renewalDay) || renewalDay < 1 || renewalDay > 31) {
    throw new Error(`BACKFILL_CREDITS_RENEWAL_DAY must be a day of the month (1-31), got "${rawDay}"`);
  }
  const rawBudget = (env.BACKFILL_CREDITS_BUDGET_USD ?? '').trim();
  const budgetUsd = rawBudget ? Number(rawBudget) : 200;
  if (!Number.isFinite(budgetUsd) || budgetUsd < 0) {
    throw new Error(`BACKFILL_CREDITS_BUDGET_USD must be a dollar amount, got "${rawBudget}"`);
  }
  return {
    renewalDay,
    budgetUsd,
    // Count the spending but do not stop: a deliberate one-off run past the budget.
    allowOverrun: env.BACKFILL_CREDITS_ALLOW_OVERRUN === '1',
    dir: env.BACKFILL_CREDITS_DIR || DEFAULT_DIR,
  };
}

/** Renewal in a given month, 00:00 UTC; day 31 means the last day of shorter months. */
function renewalIn(year, month, day) {
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDay)));
}

/** The billing cycle containing `now`: { id: 'YYYY-MM-DD', start, end }. */
export function cycleAt(renewalDay, now = new Date()) {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const thisMonth = renewalIn(y, m, renewalDay);
  const [start, end] = now >= thisMonth
    ? [thisMonth, renewalIn(y, m + 1, renewalDay)]
    : [renewalIn(y, m - 1, renewalDay), thisMonth];
  return { id: start.toISOString().slice(0, 10), start, end };
}

export class CreditLedger {
  /** @param {{dir: string, budgetUsd: number, renewalDay: number}} config */
  constructor(config, { now = () => new Date() } = {}) {
    this.config = config;
    this.now = now;
    this.cycles = new Map(); // cycle id → incremental read state
  }

  cycle() { return cycleAt(this.config.renewalDay, this.now()); }

  file(cycleId = this.cycle().id) {
    return path.join(this.config.dir, `credit-ledger.${cycleId}.jsonl`);
  }

  /** True while new credits may not have arrived yet. */
  inQuietWindow() {
    return this.now() - this.cycle().start < QUIET_HOURS_AFTER_RENEWAL * HOUR;
  }

  /** False when a batch sent now could still be running at the next renewal. */
  batchAllowed() {
    return this.cycle().end - this.now() > NO_BATCH_HOURS_BEFORE_RENEWAL * HOUR;
  }

  /**
   * Read whatever other processes appended since the last read. Only whole lines are
   * consumed, so a line still being written is left for the next read.
   * @param {string} [stopAfterId] also return the count as of this reservation's line
   */
  #sync(cycleId, stopAfterId = null) {
    let s = this.cycles.get(cycleId);
    if (!s) this.cycles.set(cycleId, (s = { offset: 0, settled: 0, open: new Map(), calls: 0 }));
    const file = this.file(cycleId);
    let atStop = null;
    if (!fs.existsSync(file)) return { s, atStop };
    const fd = fs.openSync(file, 'r');
    try {
      const size = fs.fstatSync(fd).size;
      if (size < s.offset) throw new Error(`credit ledger ${file} shrank — it must only ever be appended to`);
      const buf = Buffer.alloc(size - s.offset);
      fs.readSync(fd, buf, 0, buf.length, s.offset);
      const end = buf.lastIndexOf(0x0a) + 1;
      for (const line of buf.subarray(0, end).toString('utf8').split('\n')) {
        if (!line.trim()) continue;
        this.#apply(s, line, file);
        if (stopAfterId && atStop === null && s.open.has(stopAfterId)) atStop = this.#used(s);
      }
      s.offset += end;
    } finally {
      fs.closeSync(fd);
    }
    return { s, atStop };
  }

  #apply(s, line, file) {
    let e;
    try { e = JSON.parse(line); } catch { throw new Error(`credit ledger ${file} has an unreadable line: ${line.slice(0, 120)}`); }
    if (e.t !== 'note' && !Number.isFinite(e.usd)) throw new Error(`credit ledger ${file} has a line with no amount: ${line.slice(0, 120)}`);
    if (e.t === 'reserve') s.open.set(e.id, e.usd);
    else if (e.t === 'settle') { s.open.delete(e.id); s.settled += e.usd; s.calls += e.calls ?? 1; }
    else if (e.t === 'adjust') s.settled += e.usd;
    else if (e.t !== 'note') throw new Error(`credit ledger ${file} has an unknown event "${e.t}"`);
  }

  #used(s) {
    let open = 0;
    for (const usd of s.open.values()) open += usd;
    return s.settled + open;
  }

  #append(cycleId, event) {
    fs.mkdirSync(this.config.dir, { recursive: true });
    fs.appendFileSync(this.file(cycleId), `${JSON.stringify({ ...event, at: this.now().toISOString() })}\n`);
  }

  /** Current count: settled, reserved-but-unsettled, used (both) and what is left. */
  status() {
    const cycle = this.cycle();
    const { s } = this.#sync(cycle.id);
    const usedUsd = this.#used(s);
    return {
      cycle,
      budgetUsd: this.config.budgetUsd,
      settledUsd: s.settled,
      reservedUsd: usedUsd - s.settled,
      openReservations: s.open.size,
      usedUsd,
      remainingUsd: this.config.budgetUsd - usedUsd,
      calls: s.calls,
      quiet: this.inQuietWindow(),
      batchAllowed: this.batchAllowed(),
    };
  }

  /**
   * Claim room for a call costing at most `usd`.
   * @returns {{id: string, cycleId: string, usd: number}|null} null = it does not fit
   *   (nothing is left claimed). `force` claims it regardless (allowOverrun).
   */
  reserve(usd, info = {}, { force = false } = {}) {
    if (!Number.isFinite(usd) || usd < 0) throw new Error(`cannot reserve "${usd}" dollars`);
    const cycleId = this.cycle().id;
    // Cheap early answer, so a run that is out of room does not grow the file.
    const before = this.#used(this.#sync(cycleId).s);
    if (!force && before + usd > this.config.budgetUsd + EPSILON) return null;

    const id = randomUUID();
    this.#append(cycleId, { t: 'reserve', id, usd, pid: process.pid, ...info });
    const { atStop } = this.#sync(cycleId, id);
    if (atStop === null) throw new Error('credit ledger: our own reservation did not read back');
    if (!force && atStop > this.config.budgetUsd + EPSILON) {
      this.#append(cycleId, { t: 'settle', id, usd: 0, calls: 0, reason: 'did not fit' });
      return null;
    }
    return { id, cycleId, usd };
  }

  /** Replace a reservation with the real cost, in the cycle it was made in. */
  settle(reservation, usd, info = {}) {
    // An unknown cost keeps the worst case: never count a real call as free.
    const amount = Number.isFinite(usd) && usd >= 0 ? usd : reservation.usd;
    this.#append(reservation.cycleId, { t: 'settle', id: reservation.id, usd: amount, ...info });
  }

  note(reservation, info) {
    this.#append(reservation.cycleId, { t: 'note', id: reservation.id, ...info });
  }

  /** Manual correction: raise or lower the used total to what the Console shows. */
  adjustTo(usedUsd, note = '') {
    const { usedUsd: current, cycle } = this.status();
    this.#append(cycle.id, { t: 'adjust', usd: usedUsd - current, note });
    return this.status();
  }
}
