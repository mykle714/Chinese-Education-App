import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// @ts-ignore - plain JS outside the server tsconfig `include` (same for the imports below)
import { costOf, priceFor, worstCaseCost } from '../scripts/backfill/shared/lib/pricing.js';
// @ts-ignore
import { CreditLedger, creditConfig, cycleAt } from '../scripts/backfill/shared/lib/creditLedger.js';
// @ts-ignore
import { CREDIT_STOP_EXIT_CODE, CreditGate, createCreditGate } from '../scripts/backfill/shared/lib/creditGate.js';
// @ts-ignore
import { runBackfill } from '../scripts/backfill/shared/lib/runner.js';
// @ts-ignore
import { scriptsForLanguage } from '../scripts/backfill/shared/lib/requiredScripts.js';
import {
  BATCHABLE_STEPS, parsePlan, pickNewWords, pickRefreshWords, readVerdicts, stepArgs,
  // @ts-ignore
} from '../scripts/backfill/credits-round.js';

/**
 * Plan-credit counting and the hard stop (docs/PLAN_CREDITS_BACKFILL.md).
 *
 * What these pin: the count never understates, two processes cannot both take the last
 * of the budget, and a refused call never returns to the script that made it.
 */

const MODEL = 'claude-sonnet-4-6'; // $3 in / $15 out
const MID_CYCLE = new Date('2027-01-20T12:00:00Z'); // renewal day 15
let dir: string;
const config = (over = {}) => ({ renewalDay: 15, budgetUsd: 200, allowOverrun: false, dir, ...over });
const request = (maxTokens = 1000) => ({ model: MODEL, max_tokens: maxTokens, messages: [{ role: 'user', content: 'hi' }] });
const reply = (output: number) => ({ model: MODEL, usage: { input_tokens: 0, output_tokens: output }, content: [] });

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'credits-'));
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('pricing', () => {
  it('prices every token type, and halves a batch', () => {
    const usage = { input_tokens: 1e6, output_tokens: 1e6, cache_creation_input_tokens: 1e6, cache_read_input_tokens: 1e6 };
    expect(costOf(MODEL, usage)).toBeCloseTo(3 + 15 + 3.75 + 0.3);
    expect(costOf(MODEL, usage, { batch: true })).toBeCloseTo((3 + 15 + 3.75 + 0.3) / 2);
  });

  it('prices 1-hour cache writes at twice input', () => {
    const usage = { cache_creation_input_tokens: 1e6, cache_creation: { ephemeral_1h_input_tokens: 1e6 } };
    expect(costOf(MODEL, usage)).toBeCloseTo(6);
  });

  it('a dated model id has its alias price; an unknown model has none, never $0', () => {
    expect(priceFor('claude-haiku-4-5-20251001')).toEqual(priceFor('claude-haiku-4-5'));
    expect(costOf('claude-unknown-9', { output_tokens: 5 })).toBeNull();
    expect(worstCaseCost({ ...request(), model: 'claude-unknown-9' })).toBeNull();
  });

  it('counts both attempts of a refusal fallback', () => {
    const usage = {
      output_tokens: 1e6,
      iterations: [
        { type: 'message', model: 'claude-opus-5-5', output_tokens: 1e6 },
        { type: 'fallback_message', model: 'claude-opus-4-8', output_tokens: 1e6 },
      ],
    };
    expect(costOf('claude-opus-4-8', usage)).toBeCloseTo(20 + 25);
  });

  it('the worst case covers a Chinese prompt, which has more than one byte per token', () => {
    const text = '学'.repeat(10_000); // at most ~2 tokens per character
    const worst = worstCaseCost({ ...request(), messages: [{ role: 'user', content: text }] })!;
    expect(worst).toBeGreaterThan(costOf(MODEL, { cache_creation_input_tokens: 20_000, output_tokens: 1000 })!);
  });

  it('counts an image by its maximum billed size, not its base64 length', () => {
    const image = { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'A'.repeat(3_000_000) } };
    const worst = worstCaseCost({ ...request(), messages: [{ role: 'user', content: [image] }] })!;
    expect(worst).toBeLessThan(0.1);
    expect(worst).toBeGreaterThan(4784 * 3 / 1e6);
  });

  it('refuses to bound what it cannot see: no max_tokens, a linked document, a server tool', () => {
    expect(worstCaseCost({ model: MODEL, messages: [] })).toBeNull();
    const doc = { type: 'document', source: { type: 'url', url: 'https://example.com/a.pdf' } };
    expect(worstCaseCost({ ...request(), messages: [{ role: 'user', content: [doc] }] })).toBeNull();
    expect(worstCaseCost({ ...request(), tools: [{ type: 'web_search_20260318', name: 'web_search' }] })).toBeNull();
  });
});

describe('settings and billing cycle', () => {
  it('is off without a renewal day, $200 by default, and loud about a typo', () => {
    expect(creditConfig({})).toBeNull();
    expect(creditConfig({ BACKFILL_CREDITS_RENEWAL_DAY: '15' })).toMatchObject({ renewalDay: 15, budgetUsd: 200, allowOverrun: false });
    expect(() => creditConfig({ BACKFILL_CREDITS_RENEWAL_DAY: '15th' })).toThrow();
    expect(() => creditConfig({ BACKFILL_CREDITS_RENEWAL_DAY: '15', BACKFILL_CREDITS_BUDGET_USD: '$200' })).toThrow();
  });

  it('is off in oracle mode, which makes no API calls', () => {
    const env = { BACKFILL_CREDITS_RENEWAL_DAY: '15' };
    expect(createCreditGate({ oracleMode: true, env })).toBeNull();
    expect(createCreditGate({ env })).toBeInstanceOf(CreditGate);
  });

  it.each([
    [15, '2027-01-14T23:59:59Z', '2026-12-15', '2027-01-15'],
    [15, '2027-01-15T00:00:00Z', '2027-01-15', '2027-02-15'],
    [31, '2027-02-10T00:00:00Z', '2027-01-31', '2027-02-28'],
    [31, '2027-02-28T00:00:00Z', '2027-02-28', '2027-03-31'],
    [1, '2027-12-31T23:00:00Z', '2027-12-01', '2028-01-01'],
  ])('renewal day %i at %s → %s to %s', (day, now, start, end) => {
    const c = cycleAt(day, new Date(now));
    expect([c.id, c.end.toISOString().slice(0, 10)]).toEqual([start, end]);
  });

  it('starts each cycle at zero and settles a call in the cycle that reserved it', () => {
    let now = new Date('2027-02-14T23:59:00Z');
    const ledger = new CreditLedger(config(), { now: () => now });
    const held = ledger.reserve(50);
    now = new Date('2027-02-20T00:00:00Z');
    ledger.settle(held, 10);
    expect(ledger.status().usedUsd).toBe(0);
    now = new Date('2027-02-14T23:59:00Z');
    expect(ledger.status().usedUsd).toBe(10);
  });
});

describe('ledger', () => {
  const ledger = (over = {}) => new CreditLedger(config(over), { now: () => MID_CYCLE });

  it('swaps a reservation for the real cost', () => {
    const l = ledger();
    const held = l.reserve(5);
    expect(l.status()).toMatchObject({ usedUsd: 5, reservedUsd: 5, settledUsd: 0 });
    l.settle(held, 1.25);
    expect(l.status()).toMatchObject({ usedUsd: 1.25, reservedUsd: 0, settledUsd: 1.25, openReservations: 0 });
  });

  it('allows exactly the budget and not a cent more', () => {
    const l = ledger();
    expect(l.reserve(200)).not.toBeNull();
    expect(l.reserve(0.01)).toBeNull();
    expect(l.status().usedUsd).toBe(200);
  });

  it('keeps the worst case when the cost is unknown or the process died', () => {
    const l = ledger();
    l.settle(l.reserve(5), null);
    l.reserve(7); // never settled: a crash
    expect(ledger().status().usedUsd).toBe(12);
  });

  it('refuses to guess when a line is unreadable', () => {
    const l = ledger();
    l.reserve(5);
    fs.appendFileSync(l.file(), '{"t":"reserve","id":"x","us\n');
    expect(() => ledger().status()).toThrow(/unreadable/);
  });

  it('waits for a line that is still being written', () => {
    const l = ledger();
    l.reserve(5);
    fs.appendFileSync(l.file(), '{"t":"adjust",');
    expect(l.status().usedUsd).toBe(5);
    fs.appendFileSync(l.file(), '"usd":3}\n');
    expect(l.status().usedUsd).toBe(8);
  });

  it('can be set to what the Console shows', () => {
    const l = ledger();
    l.settle(l.reserve(5), 5);
    expect(l.adjustTo(42.5).usedUsd).toBeCloseTo(42.5);
  });

  it('separate processes racing for the last dollars never overspend', async () => {
    const script = path.join(dir, 'racer.mjs');
    const lib = path.resolve(__dirname, '../scripts/backfill/shared/lib/creditLedger.js');
    fs.writeFileSync(script, `
      import { CreditLedger } from ${JSON.stringify(lib)};
      const l = new CreditLedger(${JSON.stringify(config({ budgetUsd: 50 }))}, { now: () => new Date(${MID_CYCLE.getTime()}) });
      let won = 0;
      for (let i = 0; i < 40; i++) if (l.reserve(1)) won++;
      console.log(won);`);
    const wins = await Promise.all(Array.from({ length: 6 }, () => new Promise<number>((resolve, reject) => {
      const p = spawn(process.execPath, [script]);
      let out = '';
      let err = '';
      p.stdout.on('data', (d) => { out += d; });
      p.stderr.on('data', (d) => { err += d; });
      p.on('close', (code) => (code === 0 ? resolve(Number(out)) : reject(new Error(err))));
    })));
    expect(wins.reduce((a, b) => a + b, 0)).toBe(50); // 240 tries for 50 places
    expect(ledger({ budgetUsd: 50 }).status().usedUsd).toBe(50);
  }, 20_000);
});

describe('gate', () => {
  const makeGate = (over = {}, now = MID_CYCLE) => {
    const exit = vi.fn();
    return { exit, gate: new CreditGate(config(over), { script: 't', now: () => now, exit: exit as any, graceMs: 0 }) };
  };
  const settled = async (p: Promise<unknown>) => {
    let done = false;
    p.then(() => { done = true; }, () => { done = true; });
    await new Promise((r) => setTimeout(r, 120));
    return done;
  };

  it('counts a call at its real cost and returns its reply', async () => {
    const { gate } = makeGate();
    await expect(gate.call(request(), async () => reply(1000))).resolves.toMatchObject({ model: MODEL });
    expect(gate.ledger.status().usedUsd).toBeCloseTo(0.015);
  });

  it('runs until the next call no longer fits, then exits without making it', async () => {
    const { gate, exit } = makeGate({ budgetUsd: 1 });
    const send = vi.fn(async () => reply(10_000)); // $0.15 each
    let stoppedAt = -1;
    for (let i = 0; i < 50; i++) {
      if (!(await settled(gate.call(request(10_000), send)))) { stoppedAt = i; break; }
    }
    expect(stoppedAt).toBe(send.mock.calls.length);
    expect(gate.ledger.status().usedUsd).toBeCloseTo(0.9); // a 7th would pass $1
    expect(exit).toHaveBeenCalledWith(CREDIT_STOP_EXIT_CODE);
  });

  it('waits for calls already running before it exits', async () => {
    const { gate, exit } = makeGate({ budgetUsd: 0.2 });
    let finish!: (v: any) => void;
    const running = gate.call(request(10_000), () => new Promise((r) => { finish = r; }));
    expect(await settled(gate.call(request(10_000), async () => reply(1)))).toBe(false);
    expect(exit).not.toHaveBeenCalled();
    finish(reply(100));
    await running;
    await new Promise((r) => setTimeout(r, 120));
    expect(exit).toHaveBeenCalledTimes(1);
  });

  it('a declined request costs nothing; a dropped connection keeps the worst case', async () => {
    const { gate } = makeGate();
    await expect(gate.call(request(), async () => { throw Object.assign(new Error('overloaded'), { status: 529 }); })).rejects.toThrow();
    expect(gate.ledger.status().usedUsd).toBe(0);
    await expect(gate.call(request(), async () => { throw new Error('socket hang up'); })).rejects.toThrow();
    expect(gate.ledger.status().usedUsd).toBeCloseTo(worstCaseCost(request())!);
  });

  it('an unpriced model ends the run as a failure, before the call', async () => {
    const { gate, exit } = makeGate();
    const send = vi.fn();
    expect(await settled(gate.call({ ...request(), model: 'claude-unknown-9' }, send))).toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect(exit).toHaveBeenCalledWith(1);
  });

  it('spends nothing in the two days after a renewal', async () => {
    const { gate, exit } = makeGate({}, new Date('2027-01-16T23:00:00Z'));
    expect(await settled(gate.call(request(), async () => reply(1)))).toBe(false);
    expect(exit).toHaveBeenCalledWith(CREDIT_STOP_EXIT_CODE);
  });

  it('an allowed overrun is still counted', async () => {
    const { gate, exit } = makeGate({ budgetUsd: 0, allowOverrun: true });
    await gate.call(request(), async () => reply(1000));
    expect(gate.ledger.status().usedUsd).toBeCloseTo(0.015);
    expect(exit).not.toHaveBeenCalled();
  });

  it('sends no batch that could finish after the next renewal', () => {
    const { gate } = makeGate({}, new Date('2027-02-14T06:00:00Z'));
    expect(gate.reserveBatch([{ custom_id: 'a', params: request() }])).toMatchObject({ count: 0 });
  });
});

describe('batch runner', () => {
  /** A fake Batches API where every request uses `output` tokens. */
  function fakeClient(output: number, creditGate: unknown) {
    const sent: string[][] = [];
    return {
      sent,
      creditGate,
      messages: {
        batches: {
          create: async ({ requests }: any) => {
            sent.push(requests.map((r: any) => r.custom_id));
            return { id: `b${sent.length}`, processing_status: 'ended', request_counts: {} };
          },
          retrieve: async () => { throw new Error('not expected'); },
          results: async (id: string) => sent[Number(id.slice(1)) - 1]
            .map((custom_id) => ({ custom_id, result: { type: 'succeeded', message: reply(output) } })),
        },
      },
    };
  }
  const entries = Array.from({ length: 10 }, (_, id) => ({ id, word1: `w${id}` }));
  const run = (anthropic: any) => runBackfill({
    anthropic, entries, batch: true, buildRequest: () => request(100_000), handleResponse: async () => true,
  });

  it('without plan credits sends one batch, as before', async () => {
    const client = fakeClient(10, null);
    await expect(run(client)).resolves.toMatchObject({ updated: 10, failed: 0 });
    expect(client.sent.map((b) => b.length)).toEqual([10]);
  });

  it('splits to what fits, sends every row once, and counts half price', async () => {
    // Worst case ~$0.755 a request at half price, so 3 fit in $2.50 at a time.
    const gate = new CreditGate(config({ budgetUsd: 2.5 }), { now: () => MID_CYCLE, exit: vi.fn() as any, graceMs: 0 });
    const client = fakeClient(1000, gate);
    await expect(run(client)).resolves.toMatchObject({ updated: 10 });
    expect(client.sent.length).toBeGreaterThan(1);
    expect(client.sent.flat()).toEqual(entries.map((e) => `row-${e.id}`));
    expect(gate.ledger.status().usedUsd).toBeCloseTo(10 * 0.0075);
  });

  it('stops when not one more request fits', async () => {
    const exit = vi.fn();
    const gate = new CreditGate(config({ budgetUsd: 2.5 }), { now: () => MID_CYCLE, exit: exit as any, graceMs: 0 });
    const client = fakeClient(100_000, gate); // every request really costs its $0.75
    run(client);
    await vi.waitFor(() => expect(exit).toHaveBeenCalledWith(CREDIT_STOP_EXIT_CODE));
    expect(client.sent.flat()).toHaveLength(3);
    expect(gate.ledger.status().usedUsd).toBeLessThanOrEqual(2.5);
  });
});

describe('choosing rows for a credits round', () => {
  const plan = {
    candidates: ['甲', '乙', '丙', '丁'].map((word1, id) => ({ id, word1 })),
    plan: [
      { id: 'backfill-icons', words: ['甲', '乙', '丙', '丁'] },
      { id: 'chinese/backfill-breakdown-senses', words: ['乙'] },
    ],
  };

  it('leaves shipped rows that need a --reconcile step, and held words, to the oracle', () => {
    expect(pickRefreshWords(plan, new Set(['丙']))).toEqual(['甲', '丁']);
    expect(pickRefreshWords(plan, new Set(), 1)).toEqual(['甲']);
  });

  it('takes new words in planner order, minus held ones', () => {
    expect(pickNewWords(plan, new Set(['甲']), 2)).toEqual(['乙', '丙']);
  });

  it('reads the plan past the drift lines printed above it, and an empty plan', () => {
    expect(parsePlan(`  ⚠ drift [x] — 2 row(s)\n${JSON.stringify(plan, null, 2)}\n`).candidates).toHaveLength(4);
    expect(parsePlan('✅ Nothing pending for the requested scope.\n').candidates).toEqual([]);
  });

  it('uses the half-price batch only for large groups of steps that support it', () => {
    const words = Array.from({ length: 60 }, (_, i) => `w${i}`);
    const step = { id: 'chinese/backfill-hsk-level', words };
    expect(stepArgs(step, { batchAllowed: true })).toContain('--batch');
    expect(stepArgs(step, { batchAllowed: false })).not.toContain('--batch');
    expect(stepArgs({ ...step, words: words.slice(0, 25) }, { batchAllowed: true })).not.toContain('--batch');
    expect(stepArgs({ id: 'backfill-icons', words }, { batchAllowed: true })).not.toContain('--batch');
  });

  it('every batchable step is in the manifest and its script really has a batch mode', () => {
    const ids = new Set(scriptsForLanguage('zh').map((s: any) => s.id));
    for (const id of BATCHABLE_STEPS as Set<string>) {
      expect(ids.has(id)).toBe(true);
      expect(fs.readFileSync(path.resolve(__dirname, `../scripts/backfill/${id}.js`), 'utf8')).toMatch(/batch: isBatch/);
    }
  });

  it('holds any word the screen did not clearly pass', () => {
    const r = { results: [{ word: '甲', verdict: 'ok' }, { word: '乙', verdict: 'hold', reason: 'reading' }] };
    expect(readVerdicts(['甲', '乙', '丙'], r)).toEqual({
      ok: ['甲'], held: [{ word: '乙', reason: 'reading' }, { word: '丙', reason: 'no clear answer' }],
    });
    expect(readVerdicts(['甲'], null).ok).toEqual([]);
  });
});
