/**
 * Imposter object list, step 2: AI-classify every exported noun as an OBJECT or not
 * (docs/IMPOSTER_GAME.md § 4a).
 *
 * In:  data/nouns.tsv   (export-nouns.sql)
 * Out: data/classified.jsonl — one line per batch: { ids: [...all ids sent], objects: [...ids judged objects] }
 *
 * Resumable: a batch whose ids are already in classified.jsonl is skipped, so a crashed or
 * interrupted run is finished by running it again.
 *
 * Run from server/: node scripts/analysis/imposterObjects/classify-objects.mjs
 */
import { readTsv, readJsonl, appendJsonl, askJson, pool, chunk, costUsd } from './lib.mjs';

const BATCH = 200;
const CONCURRENCY = 6;

const SYSTEM = `You classify Chinese dictionary nouns for a word-guessing party game whose secret words must be OBJECTS.

An OBJECT is a concrete, physical, inanimate thing with a fixed form that a person could see and point at, hold, or use:
tools, utensils, containers, furniture, clothing and accessories, vehicles, machines and devices, toys, instruments,
stationery, household items, food dishes and drinks, fruits, vegetables, plants and flowers, natural objects (stone, shell, leaf).

NOT objects: people, roles, professions, animals, body parts, places, buildings, rooms, landscapes, organizations,
abstract ideas, feelings, events, activities, time words, directions, units and measures, shapeless substances and
materials (water, air, sand, iron), weather, sounds, light, diseases, languages, subjects of study, and names.

Judge by the word's PRIMARY sense (the first gloss). A word whose object sense is only a minor or figurative sense is NOT an object.

Reply with JSON only: {"objects": [<ids of the words that are objects>]}`;

const rows = readTsv('nouns.tsv').map(([id, word, level, glosses]) => ({ id: Number(id), word, level: Number(level), glosses }));
const done = new Set(readJsonl('classified.jsonl').flatMap(b => b.ids));
const todo = chunk(rows.filter(r => !done.has(r.id)), BATCH);
console.log(`${rows.length} nouns, ${done.size} already classified, ${todo.length} batches to run`);

let finished = 0;
await pool(todo, CONCURRENCY, async batch => {
  const list = batch.map(r => `${r.id}\t${r.word}\t${r.glosses}`).join('\n');
  const reply = await askJson(SYSTEM, `id\tword\tglosses\n${list}`);
  if (!reply || !Array.isArray(reply.objects)) return; // left for a re-run
  const sent = new Set(batch.map(r => r.id));
  const objects = reply.objects.map(Number).filter(id => sent.has(id)); // drop any id the model invented
  appendJsonl('classified.jsonl', { ids: [...sent], objects });
  finished++;
  console.log(`batch ${finished}/${todo.length}: ${objects.length}/${batch.length} objects  ($${costUsd().toFixed(2)} so far)`);
});
console.log(`done. cost this run ≈ $${costUsd().toFixed(2)}`);
