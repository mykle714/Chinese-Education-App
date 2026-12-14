# Oracle Backfill — run the enrichment pipeline with a local answerer

Run the `/mark-discoverable` enrichment pipeline **without spending API credit**:
answer every prompt yourself instead of letting `anthropic.messages.create` do it,
and keep going until the Max-plan 5-hour session budget is spent.

Same pipeline, same prompts, same validators, same DB writes — only the *answerer*
changes. This is NOT a shortcut around any of the pipeline's checks.

> ⚠️ **Writes directly to PRODUCTION.** The old dev → PPE data-deploy review gate is
> retired; there is no staging copy. Take the backup (§2) every single run.

---

## 0. How the oracle works

Each AI backfill script is three separable parts:

```
buildRequest(row)  ─→  [ ORACLE ]  ─→  handleResponse(row, message)
builds the prompt      answers it      validates + writes to det
```

Normally the middle box is an HTTP call billed to `ANTHROPIC_API_KEY`. Oracle mode
(`server/scripts/backfill/run-log.js`, "ORACLE MODE" block) swaps **only that box**,
at the single `anthropic.messages.create` wrapper every script already routes
through. `handleResponse` — parsing, schema validation, normalization,
`stampEntries`, the `UPDATE` — runs completely unmodified.

**That is the quality gate: an authored answer must survive the exact validators an
API answer would.** Never hand-write `UPDATE dictionaryentries_* SET …` to "fix" a
row the script rejected — a rejected row means the answer was wrong. Per CLAUDE.md
it is illegal to set `discoverable = TRUE` outside this pipeline.

Two phases, keyed by a content hash of `(model, system, messages)`:

| Phase | Env | Effect |
|---|---|---|
| export | `BACKFILL_ORACLE=export` | Serializes each built prompt to `server/logs/oracle-prompts.jsonl`, then unwinds the row via `OracleExportSignal`. **No DB write, no network.** |
| apply | `BACKFILL_ORACLE=apply` | Reads authored answers from `server/logs/oracle-answers.jsonl`, returns them as a real message with zeroed `usage`. Normal validation + write. |

Incompatible with `--batch` (batch results bypass the wrapper). The models named in
the scripts are ignored — you are the answerer regardless.

---

## 1. Preflight

1. Read `machineEnvironment.md`. This skill is written for the **PPE** box.
2. Check session headroom — it decides how many rounds to run:

```bash
TOKEN=$(python3 -c "import json;print(json.load(open('$HOME/.claude/.credentials.json'))['claudeAiOauth']['accessToken'])")
curl -s https://api.anthropic.com/api/oauth/usage \
  -H "Authorization: Bearer $TOKEN" -H "anthropic-beta: oauth-2025-04-20" \
  | python3 -m json.tool | grep -A4 '"five_hour"'
```

`five_hour.utilization` is a **percentage** (the dollar fields are always null on
this plan). Note `resets_at` — it is the boundary of the *current* window, **not the
end of the run**. A run spans as many windows as it takes; at **~99%** you park and
wait for the reset rather than finishing (§6a). The session window is gated far tighter
than the weekly cap on purpose — overrunning it only gets requests refused until the
window resets, whereas overrunning the weekly cap spends real credits (§1.2), so run the
five-hour window right to the edge and keep the wide margin for weekly. Size the round
you start next against the time left in the window: near the boundary, prefer parking
over starting a batch that will be interrupted mid-manifest.

`resets_at` is `null` when utilization is 0 (no window is open yet); the window opens
on the next request and runs five hours from there.

> 🛑 **The weekly cap is a spend boundary, not a rate limit — and it does not error.**
> Read `limits[]`, not just `five_hour`: it lists every active cap (`session`,
> `weekly_all`, per-model `weekly_scoped`) with a normalized `percent`. **`weekly_all`
> at 100% does not refuse requests.** If `extra_usage.is_enabled` is true, work past the
> cap silently bills pay-as-you-go credits — real dollars — and every request keeps
> succeeding exactly as before. Between 2026-08-22 and 2026-08-23, 26 unattended rounds
> ran at `seven_day` = 100%, each one correctly *reporting* the reading and then
> concluding the endpoint must be wrong because nothing was failing. It was not wrong.
>
> So: **a 100% weekly reading is a hard stop, and the only signal you will get.** Park
> (§6a) and wait for `resets_at`. Do not treat "requests still succeed" as permission to
> continue — that is the failure mode, not the all-clear. `oracle-cron.sh` enforces the
> same rule at launch (its budget gate refuses to start a round at or above
> the **weekly** caps at `ORACLE_MAX_UTILIZATION`, default 85% as of 2026-10-12 (lowered
> from 95% to 75% on 2026-08-28, then raised to 85%), and the **session** window separately at `ORACLE_MAX_UTILIZATION_SESSION`,
> default 99% — the two caps fail in different currencies), but it can only refuse to *start*; a round that
> crosses the cap mid-manifest can only be stopped by you.
>
> **The weekly threshold can be raised (or lowered) for the current week only** with
> `/oracle-weekly-override` (`server/scripts/backfill/oracle-weekly-override.sh`). It
> writes `server/logs/oracle-weekly-override`, which the cron prefers over
> `ORACLE_MAX_UTILIZATION` until that week's `weekly_all` `resets_at`, then deletes.
> An interactive round should honour the same number: run
> `oracle-weekly-override.sh show` and use the override in place of ~85% wherever this
> skill says "weekly cap".
>
> **When a cap parks the cron, it now sleeps to that cap's `resets_at`** rather than
> re-reading usage every tick: the binding cap's reset is stamped into
> `server/logs/oracle-park-until.<slug>` and earlier ticks exit immediately with no
> network call. Both cap groups are fixed windows, so nothing a mid-park read could
> discover changes before the reset. Delete that file to force an early re-read;
> changing `ORACLE_MAX_UTILIZATION`/`_SESSION` discards it automatically on the next tick.
>
> That gate reads `~/.claude/.credentials.json`'s access token, which expires (~8h TTL)
> and is refreshed only by a live session — on a quiet box the gate will otherwise 401
> and fail closed for hours with the plan under-utilized. Three things now hold that
> shut: the token's `expiresAt` is checked **before** the call and refreshed via a
> throwaway `claude -p` probe when it has less than `ORACLE_TOKEN_MIN_TTL` (default
> 600s) left; a **401 *or* 429** response triggers the same probe and one re-read; and
> the gate escalates on stderr after `ORACLE_GATE_FAIL_ESCALATE` (default 3)
> consecutive non-cap failures.
>
> ⚠️ **A 429 from the usage endpoint is a stale credential, not a rate limit.**
> `oracle-cron.sh` is the only caller of `api/oauth/usage` in the repo and calls it at
> most twice an hour, so a volume limit is not plausible; what produces a 429 is
> repeated *auth failure* once the token lapses. On 2026-09-18 both shards took a 401,
> failed the refresh probe, and were then 429-parked for nine consecutive hours — with
> the weekly cap at 75% and the escalation counter climbing to 10 — until an
> interactive session refreshed the credential, after which the endpoint answered 200
> on the first try. Classifying 429 as `ERR` was what suppressed the self-heal; it is
> now classified `RETRY` alongside 401.

3. **Check for a parked run**: if the resume note exists (`$ORACLE_RESUME_FILE` when
   set — a parallel/cron worker owns its own; otherwise `server/logs/oracle-resume.md`),
   a previous
   window parked mid-run (§6a). Read it and continue *that* run — its batch, its
   script in flight, its accumulated report notes — instead of planning a fresh
   round. Delete the file once its batch is promoted and its notes are folded into
   your working notes for §7.
4. **Do not confirm the word batch with the user.** The planner curates and ranks
   every batch (§3/§3b); invoking this skill is standing authorization to enrich
   whatever it selects, for the whole run. Take the first batch and go straight to
   §2 → §4 — no pre-write check-in, no per-round batch approval.
5. **Never ask the user anything, ever, during a round.** This includes
   `AskUserQuestion` and any other interactive check-in. This skill runs unattended;
   there is nobody present to answer. Every situation that might tempt a question —
   including a slur or explicit-sexual-content batch (§3c) — has a scripted
   drop-and-log resolution instead. If you find yourself about to phrase a question,
   that is a sign the situation belongs in §3c or the §6 stop-condition list, not in
   a prompt to the user.

## 2. Back up PPE det — every run, no exceptions

```bash
server/scripts/backfill/backup-det.sh <short-label>
```

Dumps `dictionaryentries_zh`, `dictionaryentries_es`, `validations` to
`server/backups/det-<ts>-<label>.sql.gz`. Record the path — it goes in the report.
**Do not proceed if this fails.**

## 3. Plan the round — which scripts, which rows

**Do not run a fixed script list.** Ask the planner, which reads the authoritative
manifests (`server/scripts/backfill/shared/lib/requiredScripts.js` —
`REQUIRED_SCRIPTS_ZH` / `REQUIRED_SCRIPTS_ES`, selected by `--lang`) — the same source
of truth the on-first-sort lazy-enrichment worker uses:

```bash
# refresh/heal work on already-shipped words. 100 rather than 50 since 2026-12-14:
# the zh icon refresh backlog (~41k rows) drained at ~50 rows/hour while the
# refresher finished each round in 5–16 min and idled the rest of its hour.
server/scripts/backfill/run-ppe.sh scripts/backfill/oracle-plan.js --discoverable --limit=100

# candidates to newly ship
server/scripts/backfill/run-ppe.sh scripts/backfill/oracle-plan.js --new --limit=25
```

It prints, in dependency order, each script that has real work and the exact
`--words=` list to hand it. It is read-only. Run **only** the scripts it names.

The manifest — not this document — decides what "pending" means:

- **Applicability** (`when`): `dictionary-breakdown` only on multi-char words,
  `process-definitions-array` only on multi-definition rows, `classifier` only on
  nouns. A step is never "missing" on a row it doesn't apply to.
- **Version-aware staleness**: a step is pending when it has **no stamp** or is
  stamped **below** its manifest `version`. So a prompt revision re-triggers *only
  that one script*, never "stale everything" — this is what satisfies "don't
  execute prompts for rows that aren't out of date for that script." Use `--stale`
  on the script when the planner reports version-stale rows.
- **Approval protection**: a step whose validation field a validator approved or
  flagged is never pending, mirroring `validatedClause` in the scripts themselves.
  The planner prints these under `🛡 validator-protected`.
- **Cross-row drift** (`driftProbe`): a step whose stored output was invalidated by a
  change to ANOTHER row. The row's own stamp still reads current, so neither
  applicability nor version-staleness can see it — the planner runs each probe as its
  own set query and OR-s the ids into the candidate scope. It prints these under
  `⚠ cross-row drift`, with both an in-batch and a **corpus-wide** count.
  There are two probes, and **both repair with the named script's `--reconcile`**:
  - `breakdownSenseOrphan`: `backfill-breakdown-senses` stores a cluster's `sense`
    LABEL per component character, and a later re-clustering of that character can
    rename the label, orphaning the pointer. Repair is `--reconcile` on that script, NOT
    `--force` — `--force` re-tags all ~9.5k rows and re-spends every prompt to fix the
    ~1k that drifted.
  - `sentenceSenseOrphan`: an example sentence's `senseDict` / per-occurrence tag names
    a segment's cluster label that no longer exists. Repair is
    `backfill-example-sentences.js --reconcile --words=<drifted hosts>` — NEVER a plain
    `--words=` run, which regenerates the sentences. Its prompts are a pair mapper (one per
    stale label) and then the ordinary segment tagger for split labels; a re-run after
    apply can chain one more link (pairs answered null go on to the tagger).
  Since 2026-11-12 the clusterer carries RENAMED labels forward itself
  (`chinese/lib/senseCarryForward.js`, stdout `SENSE RENAMED`), so these probes should now
  only fire for labels it reports as `⚠ SENSE SPLIT`. Surface those lines in the report.
  A corpus-wide count that stays flat across rounds means the reconcile pass is not
  actually running; say so in the report rather than looping on it.
- **`backfill-icons` is a REQUIRED zh step (since 2026-12-13)** — planned by default and
  part of the promotion bar. Its LLM acceptability-judge prompts are oracle-answered like
  any other step, but the icons8 search/getById HTTP calls it also makes (plain `fetch`,
  never through the wrapped Anthropic client) are **live** even in an oracle round:
  `ICONS8_API_KEY` must be set (PPE's root `.env`, which `run-ppe.sh` sources). Its agent
  fallback is off under `BACKFILL_ORACLE`, so oracle rounds run the judge loop only. A word
  icons8 has nothing for is stamped with `iconId` NULL — that completes the step. icons8
  search is not deterministic, so a word whose candidates keep being rejected can surface a
  NEW judge prompt on each apply re-run; if one word keeps re-capturing icon prompts after
  ~3 passes, leave it pending for the next round and say so in the report.
- **Opt-in steps** (`optional: true`): excluded from the plan *and* from the promotion
  bar unless asked for with `--with-icons` on **both** the planner and
  `promote-discoverable.js`. Today only the **es** `backfill-icons` entry is opt-in
  (Spanish is paused); the zh manifest has none.

The manifest's `version` is hand-synced to each script's `SCRIPT_VERSION` (see its
header). If you bump a `SCRIPT_VERSION`, bump the manifest too — in **both** manifests
if the script is language-shared (`backfill-icons`) — or the planner will under-report.
**Verify sync before a long run** (read-only, no DB, exits non-zero on drift):

```bash
server/scripts/backfill/run-ppe.sh scripts/backfill/check-manifest-sync.js
```

Drift where the *script* is ahead of the manifest is the dangerous direction: rows
stamped at the older version read as current, so the planner never re-runs them.
The one sanctioned exception is a step whose manifest entry declares
`heldBackScriptVersion` (`shared/lib/requiredScripts.js`): that exact script version may
sit ahead on purpose — its old rows are healed some cheaper way, explained on the entry —
and the check prints it as `⏸ held back` and passes. Today:
`chinese/backfill-example-sentences` (script v8, manifest v7; v7 rows are healed by
`--locate-targets`). Don't "fix" it by bumping the manifest — that queues a full zh
example-sentence regeneration.

For **new** words, take the planner's candidates directly (no user check-in) and
follow `/mark-discoverable` §A1 → A1.5 (**do not skip the cedict most-popular-reading
check**) → A2 before enriching. For es use §B1–B2.

> **Never bypass a script's own row selection.** Even when the planner names a
> script, that script re-derives its own `doneGate` — pass `--words=` and let it
> decide. Never hand-pick rows around a gate.

### 3b. When the discoverable backlog runs dry → ship new words

`--discoverable` eventually returns "nothing pending". **That is not the end of the
run** — it is a switch of scope, and §6 still applies. ~113k zh rows have never been
enriched at all, so there is always work. Switch to:

```bash
server/scripts/backfill/run-ppe.sh scripts/backfill/oracle-plan.js --new --limit=25
```

**One bar, not two.** A row is either fully enriched and `discoverable`, or it is
invisible — the intermediate `sortable` flag (migration 110) was **dropped by
migration 144**, along with `promote-sortable.js` and the `--unsortable` scope. Do not
look for a cheap two-step path to put a card in front of learners; there isn't one any
more. A `--new` batch goes through the **whole** manifest.

For zh the planner **curates and ranks** the `--new` batch, and this matters more than
it looks: the corpus will never be enriched in full, so the ordering decides which
slice learners actually get. It filters to Han-only 1–4 char headwords with real
definitions (no `%` / `110` / `A片` / `surname X` stubs) and orders by a corpus-derived
character-commonness score (`CHAR_FREQ_CTE` — a character's score is how many headwords
contain it; a word scores as its rarest character). Without it, id order serves up
鳚/鹮/丂; with it, 大人 / 大学 / 市区 / 国. **Do not hand-pick around this filter** —
take the batch the planner gives you. (es gets no such filter — see §4.)

**Then run the two phases of the round, in this order:**

1. **Enrich** — every script the planner named, in its order, export→author→apply per §4.
2. **Promote** — never with hand-written SQL:
   ```bash
   server/scripts/backfill/run-ppe.sh scripts/backfill/promote-discoverable.js --words=<batch>            # dry run
   server/scripts/backfill/run-ppe.sh scripts/backfill/promote-discoverable.js --words=<batch> --apply
   ```
   It re-derives the bar (`buildCompletePredicate`: every applicable manifest step
   stamped at manifest version, **plus** `difficulty BETWEEN 1 AND 6`) and re-asserts it
   inside the `UPDATE`, so a half-finished batch cannot be flagged. Rows it prints as
   `✗ not ready` name their own blocker — re-run that step, never force the flag.

If the session ends mid-batch nothing is inconsistent: incomplete rows simply stay
`discoverable = FALSE`, and a later `promote-discoverable.js --limit=N` (no `--words`)
sweeps up every row that already cleared the bar.

**Promotion is deliberately the LAST act of the round, not the first.** Setting the
flag up front (the `/mark-discoverable` §A2 order) is only safe under that skill's
own end-to-end verification; here, a row flagged before its steps land would ship a raw
cedict gloss to the dictionary, reader and flashcard surfaces.

### Guardrails baked into the SQL

- **Approved fields are never overwritten.** Every writer of a validatable column
  (`partsOfSpeech`/`definitions`/`longDefinition`, and `exampleSentences`) ANDs in
  `validatedClause(...)`, excluding rows a validator approved *or* flagged. Do not
  add a script to this loop without confirming it carries that guard.
- **Version stamps stay truthful.** `SCRIPT_VERSION` records which *prompt* version
  produced the value, and the oracle answers that exact prompt — so the stamp is
  honest. `stampEntries` additionally writes `oracle: true` into `enrichmentLog` to
  record *who* answered, so oracle rows stay distinguishable from API rows.

## 4. Run the pipeline

Run the scripts **the planner named, in the order it printed** — manifest order
encodes the hard dependencies (POS before word-forms/long-defs/examples; clusters
before examples; POS + frequency-score before clusters). Re-run the planner after
a round to pick up steps unblocked by the previous one (e.g. `classifier` becomes
applicable only once `partsOfSpeech` exists).

**Spanish plans the same way** — pass `--lang=es` to the planner and to every script
path below (`scripts/backfill/spanish/…`). `REQUIRED_SCRIPTS_ES` is the es manifest,
so applicability, version-staleness and approval protection all behave exactly as they
do for zh:

```bash
server/scripts/backfill/run-ppe.sh scripts/backfill/oracle-plan.js --lang=es --discoverable --limit=50
server/scripts/backfill/run-ppe.sh scripts/backfill/oracle-plan.js --lang=es --new --limit=25
```

Four es-specific things to know:

- **The zh `--new` curation/ranking is zh-only.** For es the planner applies no
  headword-quality filter and no commonness order (see the fourth bullet below), so an
  es `--new` batch must be eyeballed before you author a single prompt.
- **There is no es `parts-of-speech` step.** `partsOfSpeech` is a by-product of
  `spanish/backfill-cluster-definitions`, which replaced the old row-materializing
  `spanish/backfill-parts-of-speech.js` (deleted, migration 123).
- **Always `--dry-run` the clusterer first** and review the printed clusters
  (`[frequency] sense (pos gender): glosses`) before the export/apply cycle.
- **`--new` does not filter junk headwords for es** — the head of the Wiktionary import
  is punctuation and abbreviations (`&`, `&c.`, `'tamo'`). §B1 requires confirming the
  word list with the user anyway; do that before authoring a single prompt.

**Language restriction for a round:** an invocation may arrive with an instruction like
"Restrict this round to language(s): zh only" (`oracle-cron.sh`'s `ORACLE_LANGS` env var
wires this into the solo worker's prompt — see its header comment). When present, treat
it exactly like the shard instruction: work only the named language's scope in §3/§3b/§4
for the whole round, and do not fall through to another language's backlog even if the
restricted language's own backlog runs dry mid-round — park or end the round instead of
picking up the excluded language.

> As of 2026-09-06 the PPE crontab runs **two sharded zh workers** — `17 * * * *
> SHARD=0/2` and `47 * * * * SHARD=1/2`, both with `ORACLE_LANGS=zh`. es is paused on
> both **temporarily**, at the user's request, until further notice; remove the env var
> from a crontab line to resume es on that shard. (Before 2026-09-06 this was a single
> unsharded `solo` worker — see §6b for why it was doubled and when to halve it again.)
> Since 2026-11-30 the two lines also carry roles: shard 0 has `ORACLE_ROLE=refresh` and
> shard 1 has `ORACLE_ROLE=new`. See §6b "Splitting roles".
> Since 2026-12-03 there are **four** zh workers (`SHARD=0/4` refresh at `:02`; `1/4`,
> `2/4`, `3/4` new at `:17`/`:32`/`:47`). The plan moved from Max 5x to Ultra, so the
> weekly budget stopped binding and PPE's RAM (3 GB) became the limit. See the
> CRONTAB block in `oracle-cron.sh`.
> **The weekly budget does bind with four workers:** the week starting 2026-12-07 01:00Z
> reached the 85% gate in about 3.2 days (roughly 7 points per worker per day).
> Since 2026-12-09 PPE is back to **two** workers: `SHARD=0/2` refresh at `:17` and `SHARD=1/2`
> new at `:47`.

**es target selection (no planner):** the goal is to backfill the *whole* table, so
**any incomplete entry is a suitable target** — there is no curated batch to wait on.
Work in this priority order, falling through as each drains:

1. **Incomplete discoverable rows first** — already-shipped es rows missing any of
   `longDefinition` / `exampleSentences` / `vernacularScore` (or `partsOfSpeech`).
   These are live to learners *now* with holes, so healing them is the highest value:
   ```sql
   SELECT id, word1, pos FROM dictionaryentries_es
   WHERE language='es' AND discoverable
     AND ("partsOfSpeech" IS NULL OR "longDefinition" IS NULL
          OR "exampleSentences" IS NULL OR "vernacularScore" IS NULL)
   ORDER BY word1;
   ```
   Run only the steps whose column is null (each script's `doneGate` also skips the
   rest), in §B3 order.
2. **Then new rows, in any order** — pick non-discoverable rows to enrich and ship.
   Follow §B1 (inspect POS/gender senses, flag junk/vulgar/rare senses to drop) →
   §B2 (set `discoverable` on the canonical id) → §B3 full pipeline. Prefer common,
   clean headwords; drop any word whose only sense is vulgar/explicit or unresolvably
   rare rather than shipping it (note dropped words for the report).

For es a row is either incomplete-discoverable, a new candidate, or done — the same
two-state model zh now uses.

Per script, three steps:

```bash
# (1) capture the real prompts — no DB write, no network
rm -f server/logs/oracle-prompts.jsonl
BACKFILL_ORACLE=export server/scripts/backfill/run-ppe.sh \
  scripts/backfill/chinese/backfill-hsk-level.js --words=未来,摸脉

# (2) read every prompt and author an answer per promptId (see below)

# (3) feed them back through the untouched validators
BACKFILL_ORACLE=apply server/scripts/backfill/run-ppe.sh \
  scripts/backfill/chinese/backfill-hsk-level.js --words=未来,摸脉
```

`run-ppe.sh` runs on the host against `cow-postgres` — the PPE backend image
ships neither the scripts nor `tsx`, so `docker exec cow-backend` cannot work.

### Authoring answers

Read `server/logs/oracle-prompts.jsonl` in full. Each line is
`{promptId, model, maxTokens, system, messages}` — the **actual** prompt, including
the full system block. Obey it exactly: it carries the output contract (bare token,
strict JSON schema, sentence counts, POS coverage rules).

Write `server/logs/oracle-answers.jsonl`, one line per prompt:

```json
{"promptId":"f61aa7bc5f022af7","text":"HSK4"}
```

`text` is the raw assistant text the script would have received — **no markdown
fences** unless the prompt asks for them; `handleResponse` parses it verbatim.
Answer every prompt, or `apply` errors on the missing one.

Then read the apply output. `FAILED: unusable model output` means the answer did
not satisfy the validator — re-author and re-run apply. Surface every
`⚠ CLUSTER REVIEW <word> (id=…)` line in the run report (§7); those are self-flagged
uncertain senses and they feed the downstream example sentences.

### 3c. Content policy — slurs and sexual content

Never author a sense, definition, or example sentence for:

- **A slur or derogatory epithet** (ethnic, racial, national, or otherwise) as a
  word's primary or only sense — e.g. an ethnic slur that has no other meaning.
- **Explicit sexual content** — a sense whose gloss/example would need to describe
  sex acts or genitalia explicitly rather than clinically.

This is a **drop, not a pause**: remove the word from the batch, do not write
anything for it, and continue authoring the rest of the batch normally (this is the
same mechanic §6 already describes for "an explicit or invalid sense" — slurs and
sexual content are the two concrete cases of it). Do not ask the user whether to
proceed (§1.5).

Two cases do **not** count as a drop, and should be authored normally with standard
dictionary treatment (neutral, clinical definition; an explicit "derogatory/offensive"
or "vulgar" register label where the source data supports one; never used approvingly
in an example sentence):

- A word whose primary sense is ordinary and only a secondary/rare sense is a slur or
  vulgar — enrich the primary sense, drop only the offending sense from the cluster.
- Standard clinical/journalistic vocabulary for sex, sexuality, or the sex industry
  (e.g. terms that appear in law or media-rating contexts) — these are ordinary
  dictionary headwords, not "explicit sexual content" in the sense above.

**Log every drop** — append one line per dropped word to
`server/logs/oracle-concerns.md` (gitignored, append-only, never `rm`'d — this file
accumulates across every run) in the form:

```markdown
- [<UTC timestamp>] <word> (<script/promptId if applicable>): dropped — <slur|explicit-sexual>, <one-line reason>
```

This file is the mechanism for surfacing judgment calls without pausing the run — the
user reviews it periodically instead of being asked in the moment. It is separate
from and precedes the §7 run report (which is written once, at the very end of a
run, and may be much later); logging here is what makes the finding visible in the
meantime.

**Also add the word to the exclusion file** —
`server/scripts/backfill/shared/oracle-excluded-words.json` (committed, keyed by
`zh`/`es`) — with `{word1, reason, droppedAt}`. `oracle-plan.js` reads this file and
excludes every listed `word1` from `--new` (and general) scope queries. Without this
step the word simply wins the commonness ranking again next round, gets dropped
again, and burns a batch slot for nothing — this happened for five words
(阿三/小日本/台巴子/老黑/日人民报) across dozens of rounds from 2026-08-24 onward
before the exclusion file existed. `oracle-concerns.md` stays the append-only
*history* of why; this file is the planner's live exclusion *set* — both are
required, not one or the other. Do not remove an entry unless the underlying det
row's `definitions` actually changed such that the drop reason no longer applies.

## 5. Verify

Run `/mark-discoverable` §A4 (zh) / §B4 (es) verification SQL. Every newly
discoverable row must have non-null `partsOfSpeech`, `longDefinition`,
`exampleSentences`, `frequencyScore` (+ zh `breakdown`, `classifier`, `difficulty`).

Confirm no reviewed field moved:

```sql
SELECT val.field, val.action, d.word1
FROM validations val JOIN dictionaryentries_zh d ON d.id = val."entryId"
WHERE val.action IN ('approve','flag') AND d."enrichmentLog" IS NOT NULL
  AND (d."enrichmentLog" #>> '{chinese/backfill-example-sentences,ranAt}')::timestamptz > '<run start>';
```

Any hit means a guard is missing — stop and report it.

After a §3b round, also confirm no row was flagged beyond what it earned — every
`discoverable` row must carry a usable level:

```sql
-- MUST be 0
SELECT count(*) AS discoverable_without_level
FROM dictionaryentries_zh
WHERE language = 'zh' AND discoverable
  AND (difficulty IS NULL OR difficulty NOT BETWEEN 1 AND 6);
```

Non-zero means something set `discoverable` outside `promote-discoverable.js` /
`/mark-discoverable` — a CLAUDE.md violation. Stop and report it.

Finally, confirm the round did not CREATE cross-row drift. Re-running the clusterer on
a character silently orphans every breakdown sense pointing at a label it renamed, so a
round that touched `backfill-cluster-definitions` should end with the drift count no
higher than it started:

```sql
-- compare against the "corpus-wide" number the planner printed at the START of the round
WITH valid AS (
  SELECT c.word1 AS ch, cl->>'sense' AS sense
    FROM dictionaryentries_zh c,
         jsonb_array_elements(COALESCE(c."definitionClusters", '[]'::jsonb)) cl
   WHERE char_length(c.word1) = 1
), tagged AS (
  SELECT d.id, kv.key AS ch, kv.value->>'sense' AS sense
    FROM dictionaryentries_zh d, jsonb_each(d.breakdown) kv
   WHERE d.breakdown IS NOT NULL AND jsonb_typeof(d.breakdown) = 'object'
     AND kv.value->>'sense' IS NOT NULL
)
SELECT count(DISTINCT t.id) AS rows_with_orphaned_sense
  FROM tagged t LEFT JOIN valid v ON v.ch = t.ch AND v.sense = t.sense
 WHERE v.ch IS NULL;
```

A RISE means the round relabelled clusters without reconciling the breakdowns that
point at them. That is not a stop condition — it is repairable in the next round with
`backfill-breakdown-senses.js --reconcile` — but it must go in the report, because
nothing else will surface it.

## 6. Loop — running to exhaustion is MANDATORY

**The purpose of this skill is to consume the session budget. Do not stop early.**
Keep looping §3 → §5 with a fresh batch, **across session windows**, until a §6
guardrail trips or the user stops you. That is the *only* successful end state.

> **A window boundary is not an ending.** `five_hour.utilization` reaching ~99%, or
> `resets_at` passing, means *this five-hour window* is spent — not the run. The
> corpus is ~113k unenriched zh rows deep; no single window can finish it, so
> treating the boundary as a finish line ends the run at an arbitrary point that has
> nothing to do with the work. At the boundary you **park and resume** (§6a), you do
> not write the report and hand back.

Work is drawn in this priority order, falling through when a scope is exhausted:
**(1)** `--discoverable` refresh/heal on shipped rows → **(2)** §3b `--new`: take a
curated batch through the whole manifest and promote it to `discoverable`. There is no
third state where the loop has nothing to do. (Exception: a round whose prompt carries
"Worker role: NEW" skips (1) entirely. See §6b "Splitting roles".)

There is no discretion here. In particular, **none of the following is a reason to
stop or to pause for approval** — note the finding, keep going, and put it in the
final report:

- The backlog is large, or the burn rate implies many more rounds.
- You found a bug, an inefficiency, or work that will need redoing (e.g. unstamped
  rows). Record it; do not stop to fix it, and do not stop to ask whether to fix it.
- You want to check in, summarize progress, or confirm the batch. Batches are never
  confirmed with the user (§1.4); invoking the skill authorizes the whole run.
- Quality self-doubt about authoring and reviewing your own answers. That tension is
  inherent to oracle mode and is disclosed in the report — it is not a stop condition.
- A round finished cleanly and it feels like a natural place to hand back. It isn't.
- **The session window ended, or is about to.** Go to §6a, not to §7.
- **`--discoverable` reports nothing pending.** The refresh backlog draining is a
  *scope change*, not an ending: drop to §3b and start shipping new words (~113k zh
  rows have never been enriched). "Out of work" is only ever true if §3b's `--new`
  plan is *also* empty — which, at oracle pace, it will not be.
- A batch is blocked on content you decline to author (an explicit or invalid sense,
  including a slur or explicit-sexual-content word — §3c). Drop those specific words
  from the batch, log them to `server/logs/oracle-concerns.md` (§3c), and continue
  with the rest — do not let a handful of unanswerable rows end the run, and do not
  ask the user about them.

**Only these stop the loop** (all are guardrails, and each ends the run — report why):

1. The flat-usage check below leaves you actually believing something is wrong.
2. The §2 backup failed, or a fresh one cannot be taken when required.
3. Evidence a validator-approved/flagged field was overwritten (§5).
4. The user interrupts, or the **conversation** actually ends (context exhausted, the
   user closes the session). Note what this does *not* include: the five-hour
   **window** rolling over. That is §6a, and the loop survives it.

Re-check §1 and compare `five_hour.utilization` against the previous round.

> 🛑 **Flat-usage check — flat utilization is a prompt to think, not an automatic halt.**
> In oracle mode *you* are the answerer, so sustained work must consume session budget.
> If utilization does not rise after a round that wrote rows, stop and ask whether
> something is actually wrong. **Halt only if you conclude it is.** You are expected to
> reason about the number rather than react to it.
>
> **The thing this is watching for** is answers coming from outside this session — most
> plausibly a code path that bypassed the `messages.create` wrapper and hit the real API
> on `ANTHROPIC_API_KEY`. That is what a halt is *for*. Before halting, check it directly:
> is `ANTHROPIC_API_KEY` actually absent from the environment, repo-root `.env`, and
> `server/.env.docker`? Did the round's prompts appear in `oracle-prompts.jsonl` and get
> answered from `oracle-answers.jsonl`? If the answer path is provably yours, flat
> utilization is not evidence of the failure this check exists to catch.
>
> **Benign explanations you may accept**, when they fit the run's own history:
> - `five_hour.utilization` is an **integer percentage** (`limit_dollars`/`used_dollars`
>   are null on this plan). At a burn rate of ~1 point per 25–30 words, a whole round can
>   land inside a single point. Compare against the run's established points-per-round
>   before treating a flat reading as an anomaly — one flat round after a steady climb is
>   ordinary; look for a rise across **two** consecutive rounds instead.
> - The round was small, or spent most of its effort on re-runs and convergence passes
>   rather than fresh authoring.
>
> **What should actually worry you:** utilization flat across several rounds of real
> authoring, or flat while the burn rate had been visibly faster, or flat alongside any
> sign that an answer arrived without you writing it. Then halt and report.
>
> Two structural backstops make the bad case unlikely but neither is sufficient alone:
> oracle mode clobbers `ANTHROPIC_API_KEY` with a placeholder so a bypassing call fails
> 401 rather than spending, and `usage` on oracle replies is zeroed so no spend can be
> booked. Weigh those in when judging.
>
> Either way, **record the flat reading and your reasoning in the run report** — whether
> you halted or kept going.

If every active limit in `limits[]` is under **its own** threshold — session < ~99%,
weekly (`weekly_all`/`weekly_scoped`) < ~85% (§1.2) — return to §3 with a fresh batch
**immediately** — do not write the report, do not summarize, do not hand back. When any
one of them reaches its threshold, go to §6a. The run ends only when a guardrail above
trips.

> Note the asymmetry: the flat-usage check is the one stop condition that asks for
> judgment, and the judgment it asks for is *whether to stop*. Everything else in §6
> pushes toward continuing. A flat reading you have explained is a reason to keep
> going, not a reason to pause and check in.

### 6a. Crossing the window boundary — park, wait, resume

At ~99% of the five-hour window (or ~85% of a weekly cap) the budget is effectively
spent. That asymmetry is the whole point: near the **five-hour** boundary requests do
eventually start being refused — costing throughput, nothing more, and the window resets
on its own — but at the **weekly** boundary they do not — with extra usage enabled you can author straight
through it onto credits (§1.2), so nothing external will stop you. Park on either. The
run does not end there — it **pauses**. Three steps:

**1. Park the current batch cleanly.** Do not abandon mid-script. Either finish the
script in flight and stop before starting the next, or stop where you are — both are
safe, because an incomplete row simply stays `discoverable = FALSE` and a later
`promote-discoverable.js --words=<batch>` picks it up once its steps land. What is
*not* safe is leaving `server/logs/oracle-answers.jsonl` ambiguous: it is the run's
memory across the gap, so leave it intact (append-only, last-line-wins) and never
`rm` it at a boundary. Only `oracle-prompts.jsonl` is per-script disposable.

**2. Write the resume note** to `$ORACLE_RESUME_FILE` if that variable is set, else
`server/logs/oracle-resume.md` (gitignored scratch,
overwritten each boundary). This is the *only* prose allowed before §7, and it is for
you, not the user — keep it terse:

```markdown
# Oracle run — parked <UTC timestamp>, resumes <resets_at>
Batch: <the exact --words= list>
Scripts done: tones, numbered-pinyin, …
Script in flight: backfill-example-sentences (apply reported Failed : 4 — the
  per-sentence label link for 点字/高音 still needs authoring)
Scratch files: $SP/zhbatch4.txt, $SP/zhsent4.py, …
Carry to the §7 report: <cluster-review flags, dropped words, findings so far>
```

The report notes accumulated so far live here too. Everything §7 asks for must
survive the gap — a boundary that loses the run's findings has cost more than the
budget it saved.

**3. Wait out the window, then resume.** Compute the seconds to `resets_at` and sleep
them out in a **background** shell command; when it exits you are re-invoked and the
run continues:

```bash
# background this; on exit, resume at §1 → §2 → §3 with a fresh batch
python3 -c "
import json,urllib.request,os,time,datetime
tok=json.load(open(os.path.expanduser('~/.claude/.credentials.json')))['claudeAiOauth']['accessToken']
r=urllib.request.Request('https://api.anthropic.com/api/oauth/usage',
  headers={'Authorization':'Bearer '+tok,'anthropic-beta':'oauth-2025-04-20'})
ra=json.load(urllib.request.urlopen(r))['five_hour']['resets_at']
if not ra: raise SystemExit('no open window')
d=(datetime.datetime.fromisoformat(ra)-datetime.datetime.now(datetime.timezone.utc)).total_seconds()
print('sleeping', int(d)+60); time.sleep(max(0,d)+60)"
```

On resume: **re-check §1** (utilization should read ~0 and `resets_at` may be `null`
until the first request opens the new window), **take a fresh §2 backup** — every
window is a new run for backup purposes, no exceptions — read
the resume note (`$ORACLE_RESUME_FILE` if set), and pick the parked batch back up at the script it
names. Then keep looping §3 → §5 as before.

If the wait cannot be bridged (the conversation ends first, the context runs out),
that *is* stop condition 4 — write the §7 report from the resume note before the
session dies if you have the budget for it, and otherwise leave the resume note as
the handoff. A later invocation of this skill should read
the resume note (`$ORACLE_RESUME_FILE` if set) first and continue that run rather than starting a
fresh one.

## 6b. Unattended and parallel rounds

`server/scripts/backfill/oracle-cron.sh` runs one round with no human present. The
answerer is a Claude session, so this is a `claude -p '/oracle-backfill'` invocation,
not a headless node process — and it must run **on the PPE box**, because
`run-ppe.sh` reaches the DB at `127.0.0.1:5432` (published on loopback only). A
cloud scheduled agent cannot do this.

Every invocation takes a non-blocking `flock`. A round that overruns its tick makes
the next tick exit 0 rather than starting a second session, so over-scheduling is
harmless — the lock, not the cron expression, guarantees one worker per shard. It
also preflights `check-manifest-sync.js` and **aborts on drift**, because a manifest
behind its script makes the planner under-report stale rows and an unattended round
would silently enrich the wrong set.

### Running workers in parallel

Concurrent rounds collide in two places, and both must be handled:

1. **Batch selection.** Every planner scope is a deterministic `ORDER BY … LIMIT N`
   with no claim or lease, so two workers get **byte-identical batches** and race the
   same rows. Fix: `oracle-plan.js --shard=k/N`, which partitions candidates by
   `id % N`. Sharding is used rather than a lease because a round spans many separate
   `npx tsx` processes over ~20 minutes — Postgres advisory locks release between
   scripts and would protect nothing, and a lease column would need a migration. Each
   shard still applies the full commonness `ORDER BY` inside its own slice, so every
   worker stays at the frequency frontier.
2. **Shared scratch files.** `oracle-prompts.jsonl` / `oracle-answers.jsonl` are
   overridable via `BACKFILL_ORACLE_PROMPTS` / `BACKFILL_ORACLE_ANSWERS` (honored in
   `run-log.js`); the parked-run note (§6a) and the run notes are single fixed paths
   by default. `oracle-cron.sh` namespaces all four per shard automatically.
   ⚠️ **Pass these two as ABSOLUTE paths.** `run-ppe.sh` ends with `cd "$REPO_ROOT/server"`
   before `exec npx tsx`, so a relative `server/logs/oracle-prompts.X.jsonl` resolves to
   `server/server/logs/...`. The export pass still prints `captured prompt <id>` and exits
   0, so the misdirect is silent — you just find no prompts where you expect them.

`SHARD=k/N oracle-cron.sh` wires both together. Per-row DB writes are then disjoint,
since every script is `--words=` scoped to its own batch.

The gate's own bookkeeping is namespaced the same way, one file per shard under
`server/logs/`: `oracle-park-until.<slug>` (sleep-to-reset stamp, §6a above),
`oracle-gate-failures.<slug>` (consecutive non-cap failure streak) and
`oracle-last-status.<slug>` (the last Discord-notified park reason, so a multi-hour
park pings once rather than hourly). All three are disposable — deleting any of them
only costs the shard one extra usage read or one duplicate notification.

⚠️ **Parallelism creates capacity only when the budget is the binding constraint —
check which one it is.** All workers draw on the same account budget, so N workers
spend the same weekly pool N times faster. When `seven_day` is pinned near 100%, more
workers buy nothing. When the week **ends with budget unspent**, they buy real
throughput, because the limit is then the schedule, not the plan.

Two numbers decide it, and they must be read together before adding or removing a
worker:

| Reading | What it means | Action |
|---|---|---|
| `seven_day` ends the week at ~100% | budget-bound | do **not** add workers |
| `seven_day` ends the week well under `ORACLE_MAX_UTILIZATION`, **and** duty cycle < ~80% | schedule-bound | adding a shard converts idle hours into rows |

**Duty cycle** = busy hours ÷ elapsed hours, from the round start/finish pairs in
`server/logs/oracle-cron.<slug>.log`. The hourly tick plus a non-blocking `flock`
caps a solo worker at one round per hour, so *any* round that overruns 60 minutes
costs the whole next hour — the tick is dropped, not queued.

> **The binding constraint depends on which work the round is doing.** A refresh/heal
> round (§3, `--discoverable`) is cheap per row and **schedule-bound**. A `--new` round
> (§3b) takes a word through the whole manifest and is far more budget-hungry per word:
> the week of 2026-08-24 shipped **544 new words and ended pinned at `weekly_all` =
> 100%** (which is why 2026-08-30 lost all 24 ticks to the gate), while the following
> refresh-only week did ~3,500 row-refreshes and ended at **50%**. So extra shards buy
> throughput for refresh backlogs and buy **little or nothing** for new-word shipping —
> that mode is already spending the plan. Budget the two phases separately.
>
> **Acted on 2026-09-06:** the PPE crontab went 1 → 2 workers on this reading
> (`SHARD=0/2` at `:17`, `SHARD=1/2` at `:47`, staggered so the planner phases do not
> collide). The `ORACLE_MAX_UTILIZATION=75%` gate (85% since 2026-10-12) caps the gain at **~1.5×**, not 2× —
> two shards spend the same pool faster, the gate trips at 75%, and the rest of the week
> becomes skipped ticks rather than overspend. **Halve it back to one worker when the
> refresh backlog drains and the workers return to `--new` shipping**, where the plan,
> not the clock, is what runs out. While the shards are live, do **not** run an
> unsharded round (a manual `/oracle-backfill`, or `oracle-cron.sh` with no `SHARD`):
> its planner sees the whole candidate set and races both shards for the same rows.
>
> **Measured 2026-08-31 → 2026-09-06 (solo, `ORACLE_LANGS=zh`)**: 117 rounds, all
> `exit 0`; median round 51 min with 40 rounds over 60 min; **94.8 busy hours of 168
> (56% duty cycle)**; 43 ticks dropped on a held lock; the week ended at
> **`seven_day` = 50%**. That is squarely schedule-bound — half the plan expired
> unspent while the worker idled ~73 hours. The crontab comment asserting the
> opposite ("throughput is capped by the weekly account budget, not by concurrency")
> was written when the plan was pinned at 100% and is no longer true; re-measure
> before trusting either claim.

### Splitting roles — one refresher, the rest ship new words

The table above has a blind spot: with every shard following the same §6 priority, a
refresh campaign occupies **all** workers. Being schedule-bound, it leaves the weekly
budget unspent while shipping **zero** new words. Measured 2026-11-06 → 2026-11-27 (two
zh shards, refresh-only): 0 words shipped, and each week ended at `weekly_all` ≈ 50–59%
against an 85% gate.

`oracle-cron.sh`'s `ORACLE_ROLE` env var splits the two modes across workers:

| `ORACLE_ROLE` | §3 `--discoverable` | §3b `--new` |
|---|---|---|
| `refresh` | first, **without** `--shard` (the sole refresher owns the whole discoverable set) | only when the refresh backlog is dry, **with** `--shard` |
| `new` | **never** — another worker owns it | always, with `--shard` |
| unset | first, with `--shard` | fallback, with `--shard` (the historical behavior) |

When a round arrives with "Worker role: REFRESH" or "Worker role: NEW" in its prompt,
obey it as strictly as the shard and language instructions: a NEW worker never runs
`oracle-plan.js --discoverable`, even if it can see a refresh backlog.

- **At most one `refresh` worker.** Its `--discoverable` plan is unsharded, so two of
  them would race the same rows.
- **The refresher cannot collide with the new-word shards.** `--discoverable` reads
  `discoverable = TRUE` rows and `--new` reads `discoverable = FALSE` rows. One edge
  exists: a shipper can promote a row while the refresher's plan is running. Such a row
  passed `promote-discoverable.js`'s completeness bar, so it has no pending refresh work.
- **Trade-off:** a refresh campaign takes about twice as long, because one schedule-bound
  worker does it instead of two. Stale or under-enriched content stays live for those
  extra weeks. In return, the new-word shard fills the gate (~0.58% `weekly_all` per
  25-word round, about 42 words per point), which is roughly **2,800 new words per refresh
  week instead of 0**.
- Outside a refresh campaign, the split changes nothing. The refresher finds no
  discoverable backlog, falls through to `--new` on its own shard, and both workers ship.
- **Ultra (2026-12-03):** the per-round costs above (~0.58% `weekly_all` per 25-word round,
  ~42 words per point) were measured on Max 5x. On Ultra, a full 25-word round read 0.0%
  afterwards. Re-measure over a full week before using any %-per-round figure again.

**What PPE runs (since 2026-12-14): both shards UNSET, 20-minute ticks.** The split
above starved the refresh side once refresh work got cheap: the zh `backfill-icons`
backlog (~41k discoverable rows, required since 2026-12-13) drained at ~50 rows/hour
while the refresher idled ~45 min of every hour. The goal is now (a) spend the whole
weekly plan and (b) put all of it on that backlog until it drains. Both workers
therefore take the **unset** row of the table: each refreshes its own half first, so a
future `SCRIPT_VERSION` bump is picked up the same way, and each falls through to
`--new` (shipping and promoting new words) by itself once its half has nothing pending.
The ticks are 20 minutes apart (shard 0 at :17/:37/:57, shard 1 at :07/:27/:47); the
flock drops a tick while a round is running, so rounds run back-to-back and the weekly
gate is the limit, not the schedule. The refresh `--limit` went 50 → 100 the same day, and the crontab sets
`ORACLE_MAX_UTILIZATION=90` (weekly cap 90% instead of the 85% default).
Return to the role split only if a refresh campaign is expensive enough to starve
new-word shipping for weeks.

### 6c. What ends a round — the convergence gate

`oracle-cron.sh` tells an unattended session to *"stop cleanly at the end of one
round; do not start a second."* That instruction bounds how much work a tick takes.
It does **not** license stopping wherever the work happens to be, and it never
overrides §6's exhaustion rule for an interactive run.

**A round ends only at one of these three points. Nothing else is an ending:**

1. **The batch converged.** The planner, re-run over *the batch's own word list*,
   returns **0 prompts across 0 scripts**. That planner line is the proof. If you also
   want the last script's own `Found N entries needing …` count, run it **only** as
   `BACKFILL_ORACLE=export … --stale --words=<batch>`. ⛔ Never run a bare or
   `--dry-run` writer for this check: `run-ppe.sh` loads the real `ANTHROPIC_API_KEY`
   from `.env`, and `--dry-run` still calls the model. That has billed the real key
   seven times (2026-11-02 → 2026-11-16, 64–129 calls each). "Always" steps such as
   long-definitions v16 find the whole `--words=` batch every time, so only the planner
   line can show they converged.
2. **A budget cap parked you** (§6a). Write the resume note **before** stopping; the
   batch is in flight and the next tick must continue it, not re-plan around it.
3. **A §6 guardrail tripped** (backup failure, overwritten reviewed field, an
   unexplained flat-usage reading).

> 🛑 **"The last apply printed `Updated: N` with no failures" is NOT convergence.**
> This is the single most repeated defect in the run reports: a session sees a clean
> apply, writes "batch closed here", and the next tick opens with *"continuing the
> same in-flight batch after a prior 'closed here' note that turned out to be
> premature."* An apply that writes rows commonly **creates** the next link's work —
> a regenerated sentence needs a fresh audit, a re-audited sentence needs a fresh
> tagger pass. `backfill-example-sentences` has chained **11 links** on one 50-word
> batch (`docs/oracle-runs/oracle-run-20260906T101647Z.md`). Convergence is a number
> the planner prints, never an impression the apply leaves.

Before writing anything that claims a round is over, run and paste the check:

```bash
# converged ⟺ this prints 0 prompts across 0 scripts for the batch just worked
server/scripts/backfill/run-ppe.sh scripts/backfill/oracle-plan.js \
  --words=<the batch's exact word list>
```

If it returns work and budget remains, **the round has not ended** — keep going. If
it returns work and budget does not remain, that is case 2: park and write the resume
note. A report or a hand-back that cannot quote a 0/0 planner line, a resume note, or
a tripped guardrail is premature by definition.

## 7. Write the run report — required, and ONLY at the end

**Do not write the report until a §6 guardrail has ended the run.** The report is the
final act of the whole run, not a per-round — or **per-window** — artifact. Writing
one mid-run burns budget on prose instead of enrichment and tempts you to treat it as
a stopping point, and a window boundary is exactly the moment that temptation looks
most reasonable. At a boundary you write the terse resume note (§6a step 2) and
nothing else. Carry per-round notes there and write this document once, covering
every round of every window the run spanned.

Write `docs/oracle-runs/oracle-run-<UTC-timestamp>.md` covering:

- **Session budget**: one row per window the run spanned — window start/end,
  utilization before/after, rounds completed in it, and how long the §6a park lasted.
  State plainly which guardrail ended the run.
- **Backup**: path from §2, plus the restore command.
- **Words**: every word newly marked discoverable (id + pronunciation), and every
  already-discoverable row refreshed and why (null column vs `--stale`).
- **`--new` rounds (§3b)**: every word promoted to `discoverable` (id + level assigned),
  every word the promoter rejected with its printed blocker, and the corpus counters
  before/after (`discoverable` vs corpus total). Note which words were left
  un-promoted for a later round, and why.
- **Per script**: prompts exported, answers authored, rows updated, rows rejected by
  the validator — with the reason and how the answer was corrected.
- **A1.5 pronunciation decisions**: readings checked, changed, or deliberately left.
- **Cluster review flags**: every `⚠ CLUSTER REVIEW` line verbatim.
- **Guardrail evidence**: rows excluded by `validatedClause`; confirmation that no
  approved/flagged field was written.
- **A sample of the actual content authored** — several long definitions, example
  sentences, and clusters quoted in full, so the user can judge quality rather than
  take a row count on faith.
- **Anything uncertain**: words whose meaning or reading was unclear, answers that
  needed a retry, and anything a human should double-check.
- **Content-policy drops**: how many words this run dropped per §3c (slur /
  explicit-sexual), pointing at `server/logs/oracle-concerns.md` for the detail
  rather than repeating every line.

Be honest about failures and low-confidence answers. A clean-looking report over a
sloppy run is worse than no run at all.

## Notes / references

- Round planner: `server/scripts/backfill/oracle-plan.js` (read-only) over the zh
  manifest `server/scripts/backfill/shared/lib/requiredScripts.js`, shared with the
  on-first-sort worker (`run-lazy-enrichment.js`, docs/DISCOVER_LAZY_ENRICHMENT.md).
- Oracle implementation: `server/scripts/backfill/run-log.js` (ORACLE MODE block,
  `oraclePromptId`, `OracleExportSignal`, `assertOracleCompatible`); export
  accounting in `server/scripts/backfill/shared/lib/runner.js`.
- PPE invocation shim: `server/scripts/backfill/run-ppe.sh` (incl. the
  `server/db-config.ts:15` SSL-sentinel override).
- Backup: `server/scripts/backfill/backup-det.sh`.
- Word selection, pipeline order, verification SQL: `.claude/commands/mark-discoverable.md`.
- Validation guard: `docs/DATA_VALIDATION_SYSTEM.md` § "Backfill guard".
- Staleness model: `staleClause()` in run-log.js + the backfill-staleness skill.
