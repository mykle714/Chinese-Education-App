/**
 * Anthropic API prices, and the two cost calculations the backfills need:
 *   costOf()         what a finished call cost, from its `usage` block
 *   worstCaseCost()  the most a call COULD cost, before it is sent
 *
 * LAYER: data-enrichment (backfill) utility layer. Pure: no I/O, no env.
 *
 * USD per 1,000,000 tokens, list price. UPDATE when pricing or the model lineup
 * changes. Cache writes are 1.25x input (2x for the 1-hour TTL); cache-read prices
 * vary by model, so each row states its own. The Message Batches API is half price
 * on every token type.
 *
 * A model missing from this table has no price: costOf() returns null, and the credit
 * gate (creditGate.js) refuses the call rather than counting it as free.
 *
 * Referenced by: run-log.js (run cost estimate), shared/lib/creditGate.js;
 * docs/PLAN_CREDITS_BACKFILL.md § "Counting".
 */
export const PRICING_PER_MTOK = {
  // Opus 4.8 list price is $5/$25 per Mtok (NOT the old $15/$75 Opus-3-era rate).
  'claude-opus-4-8':   { input: 5, output: 25, cacheWrite: 6.25, cacheRead: 0.5 },
  // Opus 5.5: $4/$20, cache reads $0.20 (icon-search-agent.js).
  'claude-opus-5-5':   { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 },
  'claude-sonnet-4-6': { input: 3, output: 15, cacheWrite: 3.75, cacheRead: 0.3 },
  // Sonnet 5 is $2/$10 per MTok as of 2026-09-06 (what was called "intro pricing
  // through 2026-08-31" did not revert to $3/$15 — that guess is why this row read
  // high). No script currently selects Sonnet 5; it is here for estimate coverage.
  'claude-sonnet-5':   { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.2 },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
  'claude-haiku-4-5':  { input: 1, output: 5,  cacheWrite: 1.25, cacheRead: 0.1 },
};

const BATCH_MULTIPLIER = 0.5;

// Ceilings used only by worstCaseCost(). An image is billed by its pixel size, never by
// its base64 length; 4784 is the most any current model charges for one.
const MAX_TOKENS_PER_IMAGE = 4800;
// Tokens the API adds around a request (tool-use preamble, role markers).
const REQUEST_OVERHEAD_TOKENS = 2000;

/** Price row for a model id. A dated id (`…-20251001`) has the same price as its alias. */
export function priceFor(model) {
  if (typeof model !== 'string') return null;
  const key = model.replace(/-\d{8}$/, '');
  return Object.hasOwn(PRICING_PER_MTOK, key) ? PRICING_PER_MTOK[key] : null;
}

/** Cost of one usage block at one model's price; null when the model has no price. */
function costOfUsage(model, usage) {
  const p = priceFor(model);
  if (!p) return null;
  const write = usage.cache_creation_input_tokens || 0;
  const write1h = Math.min(write, usage.cache_creation?.ephemeral_1h_input_tokens || 0);
  return ((usage.input_tokens || 0) * p.input
    + (usage.output_tokens || 0) * p.output
    + (write - write1h) * p.cacheWrite
    + write1h * p.input * 2
    + (usage.cache_read_input_tokens || 0) * p.cacheRead) / 1e6;
}

/**
 * What a finished call cost, in USD.
 *
 * With a server-side refusal fallback (icon-search-agent.js) one call can run on two
 * models. Top-level `usage` then covers only the attempt that answered, and
 * `usage.iterations` lists them all, so the larger of the two totals is used.
 *
 * @param {string} model
 * @param {object} usage   the response's `usage` block
 * @param {{batch?: boolean}} [opts]
 * @returns {number|null}  null = a model with no price row was involved
 */
export function costOf(model, usage, { batch = false } = {}) {
  if (!usage) return null;
  let usd = costOfUsage(model, usage);
  if (usd === null) return null;
  const attempts = (Array.isArray(usage.iterations) ? usage.iterations : []).filter((i) => i?.model);
  if (attempts.length) {
    let sum = 0;
    for (const attempt of attempts) {
      const c = costOfUsage(attempt.model, attempt);
      if (c === null) return null;
      sum += c;
    }
    usd = Math.max(usd, sum);
  }
  return batch ? usd * BATCH_MULTIPLIER : usd;
}

/**
 * The most a request can cost, in USD, computed WITHOUT a network call.
 *
 * Input: a token is never smaller than one byte, so the UTF-8 length of the request's
 * text is a true ceiling on its tokens (and several times too high for English — that
 * is fine, the unused part is given back the moment the real usage arrives). Images are
 * counted at MAX_TOKENS_PER_IMAGE each. Output: `max_tokens`, which also bounds thinking.
 *
 * @returns {number|null} null = the cost cannot be bounded (unpriced model, no
 *   max_tokens, or content whose size is not in the request: a URL/file document or a
 *   server-side tool)
 */
export function worstCaseCost(params, { batch = false } = {}) {
  const p = priceFor(params?.model);
  if (!p || !(params.max_tokens > 0)) return null;

  let images = 0;
  let unbounded = (params.tools || []).some((t) => t?.type && t.type !== 'custom');
  const text = JSON.stringify(
    { system: params.system, messages: params.messages, tools: params.tools, output_config: params.output_config },
    (_key, value) => {
      if (value?.type === 'image' && value.source) { images++; return '[image]'; }
      if (value?.type === 'document' && ['url', 'file'].includes(value.source?.type)) unbounded = true;
      return value;
    },
  );
  if (unbounded) return null;

  const inputTokens = Buffer.byteLength(text, 'utf8') + images * MAX_TOKENS_PER_IMAGE + REQUEST_OVERHEAD_TOKENS;
  // The dearest way this input could be billed: plain, a 5-minute or a 1-hour cache write.
  const inputRate = /"ttl":"1h"/.test(text) || params.cache_control?.ttl === '1h' ? p.input * 2 : Math.max(p.input, p.cacheWrite);
  let usd = (inputTokens * inputRate + params.max_tokens * p.output) / 1e6;

  // A refusal fallback may re-run the whole request on another model, chosen by the API.
  if (params.fallbacks) {
    const rows = Object.values(PRICING_PER_MTOK);
    usd += (inputTokens * Math.max(...rows.map((r) => r.cacheWrite))
      + params.max_tokens * Math.max(...rows.map((r) => r.output))) / 1e6;
  }
  return batch ? usd * BATCH_MULTIPLIER : usd;
}
