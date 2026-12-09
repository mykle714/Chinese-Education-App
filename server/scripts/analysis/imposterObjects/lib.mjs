/**
 * Shared helpers for the Imposter object-list build (docs/IMPOSTER_GAME.md § 4).
 *
 * Analysis tooling, not app code: the only artifact that reaches the app is the generated
 * `server/services/imposter/objectList.zh.ts` (export-object-list.mjs).
 *
 * Referenced by: classify-objects.mjs, pick-hints.mjs, review-list.mjs, export-object-list.mjs;
 * server/scripts/analysis/imposterObjects/README.md.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import Anthropic from '@anthropic-ai/sdk';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DATA = path.join(HERE, 'data');

// The key lives in server/.env.docker, the same file the backfill scripts load.
dotenv.config({ path: path.join(HERE, '../../../.env.docker') });

export const MODEL = 'claude-opus-5-5';
// Opus 5.5 list price, $ per token (input, output) — for the running cost line only.
const PRICE_IN = 4 / 1e6;
const PRICE_OUT = 20 / 1e6;

export const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 4 });

/** Running token + cost total across every call in this process. */
export const usage = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 };
export function costUsd() {
  // A cache write bills at 1.25× input, a cache read at 0.1× input.
  return (usage.input + usage.cacheWrite * 1.25 + usage.cacheRead * 0.1) * PRICE_IN + usage.output * PRICE_OUT;
}

/** Read a TSV export (no header) into rows of string cells. */
export function readTsv(file) {
  return fs
    .readFileSync(path.join(DATA, file), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map(line => line.split('\t'));
}

/** Read a JSONL file into objects; a missing file is an empty list (fresh run). */
export function readJsonl(file) {
  const p = path.join(DATA, file);
  if (!fs.existsSync(p)) return [];
  return fs
    .readFileSync(p, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line));
}

export function appendJsonl(file, obj) {
  fs.appendFileSync(path.join(DATA, file), JSON.stringify(obj) + '\n');
}

/**
 * One model call that must answer with a JSON value. The reply is parsed from the first
 * `{`/`[` to the last matching bracket, so a stray sentence around it does not fail the batch.
 * Returns null (and logs) on a refusal or an unparseable reply; the caller skips that batch,
 * and a re-run picks it up because nothing was written for it.
 */
/** `system` is a string or an array of text blocks (pick-hints sends a cached block). */
export async function askJson(system, user, maxTokens = 16000) {
  const res = await anthropic.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    // Opus 5.5 defaults to medium effort; these are simple judgments, so low keeps cost down.
    output_config: { effort: 'low' },
    system,
    messages: [{ role: 'user', content: user }],
  });
  usage.input += res.usage.input_tokens;
  usage.output += res.usage.output_tokens;
  usage.cacheWrite += res.usage.cache_creation_input_tokens ?? 0;
  usage.cacheRead += res.usage.cache_read_input_tokens ?? 0;
  if (res.stop_reason === 'refusal' || res.stop_reason === 'max_tokens') {
    console.error(`  ! stop_reason=${res.stop_reason}`);
    return null;
  }
  const text = res.content.filter(b => b.type === 'text').map(b => b.text).join('');
  const start = text.search(/[[{]/);
  const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
  if (start < 0 || end < start) {
    console.error('  ! no JSON in reply');
    return null;
  }
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch (err) {
    console.error('  ! unparseable JSON:', err.message);
    return null;
  }
}

/** Run `fn` over `items` with at most `limit` in flight. */
export async function pool(items, limit, fn) {
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      await fn(items[i], i);
    }
  });
  await Promise.all(workers);
}

export function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

// ── The § 4b hint rules, shared by pick-hints (which asks), review-list (which judges) and
// export-object-list (which applies). Kept in one place so all three agree. ──────────────────

/** How far a hint word's level may sit from its target's. */
export const LEVEL_WINDOW = 1;

/** data/nouns.tsv as { id, word, level, glosses } — the discoverable zh nouns of ≤ 4 characters. */
export function loadNouns() {
  return readTsv('nouns.tsv').map(([id, word, level, glosses]) => ({ id: Number(id), word, level: Number(level), glosses }));
}

/** The allowed hint pool for one target level: every noun within ±LEVEL_WINDOW, as word → level. */
export function allowedPool(nouns, level) {
  return new Map(nouns.filter(n => Math.abs(n.level - level) <= LEVEL_WINDOW).map(n => [n.word, n.level]));
}

/** The rules enforced in code: in the pool, not the target, and no character shared with it. */
export function validHint(target, word, allowed) {
  if (word === target.word || !allowed.has(word)) return false;
  return ![...word].some(ch => target.word.includes(ch));
}

/** A pick-hints line's raw candidates, deduplicated, in the model's order, that pass validHint. */
export function validCandidates(line, allowed) {
  return [...new Set(line.candidates ?? [])].filter(c => validHint(line, c, allowed));
}
