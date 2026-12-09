# Imposter object list pipeline

Builds `server/services/imposter/objectList.zh.ts`, the checked-in list of target words and hint
words for Imposter ([docs/IMPOSTER_GAME.md](../../../../docs/IMPOSTER_GAME.md) § 4). Nothing here
is app code. Run every step from `server/`.

| Step | File | Does |
|---|---|---|
| 1 | `export-nouns.sql` | Every **discoverable** zh noun of ≤ 4 characters with a level, proper names dropped → `data/nouns.tsv` |
| 2 | `classify-objects.mjs` | AI judges each noun object / not object → `data/classified.jsonl` |
| 3 | `pick-hints.mjs` | AI picks 10 hint words per object **from an allowed list** (the discoverable nouns within ±1 level, sent as a cached system block per level); the script keeps up to 3 that pass the § 4b rules → `data/hints.jsonl` |
| 3b | `review-list.mjs` | AI review of every object and its valid candidates: flags **generic** targets (东西, 食物) and **too-close** hints (电话 → 手机) → `data/review.jsonl` |
| 4 | `export-object-list.mjs` | Recomputes each object's hints from its candidates (valid, not struck, first 3), drops generic targets, writes every object with ≥ 2 hints to `server/services/imposter/objectList.zh.ts` |
| — | `lib.mjs` | Shared: API client (key from `server/.env.docker`), JSON reply parsing, concurrency pool, cost line, and the hint rules (`allowedPool`, `validHint`, `validCandidates`) |

```bash
cd server/scripts/analysis/imposterObjects
docker exec -i cow-postgres psql -U cow_user -d cow_db -At < export-nouns.sql > data/nouns.tsv
cd ../../..   # server/
node scripts/analysis/imposterObjects/classify-objects.mjs
node scripts/analysis/imposterObjects/pick-hints.mjs
node scripts/analysis/imposterObjects/review-list.mjs
node scripts/analysis/imposterObjects/export-object-list.mjs
```

Steps 2, 3 and 3b are **resumable**: step 2 skips a batch already in its JSONL; step 3 skips an object
that already has ≥ 2 hints and **re-asks one that has fewer** (export keeps the last line per id);
step 3b skips an id already reviewed. The export **drops any object with no review line**, so a
refresh must run 3b before 4.
Running step 3 twice is normal: the second pass recovers roughly half of the first pass's misses.

**Refreshing as the backfill marks more words discoverable:** re-run step 1; steps 2 and 3 then
only call the model for the new ids. Delete a JSONL to rebuild that step from scratch (needed after
changing its prompt).

**Model and cost:** `claude-opus-5-5` at `low` effort; each step prints its running cost. The
2026-12-09 build: 16,219 nouns → 2,038 objects (step 2, $1.66) → 1,824 with ≥ 2 hints (step 3,
two passes, ≈ $6.50; most of it the per-level cache writes of the allowed-word list) → **1,680**
after review (step 3b, $1.08: 78 generic targets dropped, 469 hints struck, 66 more objects left
with < 2 hints).

**Why hints are picked from a list:** only discoverable det rows have a `difficulty`, and the
natural hints for hard targets (键盘, 鼠标, 玫瑰, 蜡烛) are rows the backfill has not reached yet.
Letting the model propose freely kept only ~13% of objects; picking from the allowed pool keeps ~90%.

**Rules enforced in code (not trusted to the model):** a hint word must be in the allowed pool (a
discoverable det noun, ≤ 4 characters, proper names excluded, within ±1 level of the target), must not
be the target, and must share no character with it (`lib.mjs` → `validHint`).

**Rules judged by the model in step 3b** (no code check is possible): a target must be one
recognisable kind of thing, not a category (东西, 食物, 家电, 武器 are dropped); a hint must not give
the target away (synonym, variant, kind-of, category, obvious pair partner, or the word nearly every
player would guess from it). The review only strikes words; it never adds one.

**What counts as an object** (step 2's prompt): a concrete, inanimate thing with a fixed form —
tools, containers, furniture, clothing, vehicles, devices, food and drink, plants, natural objects.
Not: people, animals, body parts, places and buildings, abstract ideas, events, time words, units,
shapeless substances (water, sand), weather, names. Judged by the word's first gloss.
