# REVIVAL — Data Validation (Approve/Flag)

**Archived 2026-12-20.** This branch (`archive/data-validation`) is `main` at `9eb6628e`, the
last commit that contained the feature, plus this folder. One small fix that was still
uncommitted on `main` when it was archived is included:
`ValidationService.submitEntryValidation` falls back to `user.username` for `validatorName`
(phone/guest accounts have no `name`, and the column is NOT NULL). `main` then deleted the
feature. Index entry on `main`: `docs/ARCHIVED_FEATURES.md`.

The full design doc is on this branch: **`docs/DATA_VALIDATION_SYSTEM.md`**. Read it first.
It describes the field model, the per-sense granularity, the inline buttons, the read-path
approval flags and the backfill guard in detail.

## What it was

Trusted "validator" accounts (`users."isValidator"`) reviewed **one field of one
discoverable det entry** and pressed **Approve** or **Flag**. Inline icon pairs sat on the
eip: one per example sentence (est), one on the long definition, and one on each meta chip
(parts of speech, Usefulness/commonality, per sense on a clustered word). The vote went to
the `validations` table, keyed by the det surrogate id. Approve stored the server-composed
`content` of the field; Flag stored nothing.

The system did three things with those rows:

1. **Read path.** Approvals that still matched the det data byte-for-byte switched the
   learner-facing AI treatment off for that field (`humanApproved` per sentence;
   `definitionsApproved`, `partsOfSpeechApproved`, `difficultyApproved`,
   `frequencyScoreApproved`, `approvedSenseFrequencyLabels` per entry).
2. **Backfill guard.** `validatedClause` (`server/scripts/backfill/run-log.js`) made every AI
   writer skip a row whose field had been approved *or* flagged. The lazy-enrichment and
   oracle planners skipped those steps too (`validationFields` in the manifest).
3. **Invariant exemption.** The det row contract's frequency invariant
   (`frequencyScore == MAX(cluster scores)`) did not apply to a row whose score a validator
   had reviewed.

**Why it was archived.** The owner decided on 2026-12-20 to remove it entirely. At that
point the dev copy (pulled from PPE) held 42 `validations` rows and 4 validator accounts. Backfills may now
touch formerly reviewed fields again. Flagged fields are not re-queued as a group; they
come back through normal staleness.

## Files deleted from `main`

Restore with `git checkout archive/data-validation -- <path>`.

- Server: `server/controllers/ValidationController.ts`, `server/routes/validationRoutes.ts`,
  `server/services/ValidationService.ts`, `server/dal/implementations/ValidationDAL.ts`,
  `server/dal/interfaces/IValidationDAL.ts`, `server/utils/validationBodyFormat.ts`
- Client: `src/components/ValidateFlagButtons.tsx`, `src/components/ValidateFlagButtonsView.tsx`,
  `src/features/flashcards/MetaChipLabel.tsx`
- Data snapshot: `database/validations-data.dump` (Git LFS, the `/data-ppe-to-dev` copy) and
  its `.gitattributes` line
- Docs: `docs/DATA_VALIDATION_SYSTEM.md`

## Wiring removed from shared files on `main` (restore each to revive)

| File | What was removed |
|---|---|
| `server/server.ts` | `import validationRoutes` + `app.use(validationRoutes)` |
| `server/dal/setup.ts` | `ValidationDAL` / `ValidationService` / `ValidationController` imports, construction and exports |
| `server/contracts/wire.ts` | `ValidationField`, `PER_SENSE_VALIDATION_FIELDS`, `isPerSenseValidationField`, `ENTRY_LEVEL_VALIDATION_FIELDS`, `EntryApprovalFlags`, `NO_APPROVALS`; the approval fields on `ExampleSentence` (`humanApproved`), `DictionaryEntryBase` and `VocabEntryBase` (`definitionsApproved`, `partsOfSpeechApproved`, `difficultyApproved`, `frequencyScoreApproved`, `approvedSenseFrequencyLabels`). `User.isValidator` was KEPT (comment rewritten) |
| `server/types/index.ts` | `ValidationRecord`, and the re-exports of the wire names above |
| `src/types.ts` | Re-exports of `EntryApprovalFlags`, `ValidationField`, `ENTRY_LEVEL_VALIDATION_FIELDS`, `NO_APPROVALS` |
| `server/dal/implementations/DictionaryDAL.ts` | `fetchApprovedSentenceContents`, `isSentenceHumanApproved` (and the `humanApproved` stamp in both the zh and es example-sentence enrichers), `enrichFieldApprovalsBatch`, `fetchApprovedEntryFieldContents`, `APPROVAL_FIELDS`, `EntryApprovalRawColumns`, the `sanitizeContent` / `validationBodyFormat` imports |
| `server/dal/interfaces/IDictionaryDAL.ts`, `server/services/DictionaryService.ts` | `enrichFieldApprovalsBatch` |
| `server/controllers/DictionaryController.ts` → `lookupTerm`; `server/services/OnDeckVocabService.ts` → `enrichEntriesPipeline`; `server/services/VocabEntryService.ts` (entry detail) | The `enrichFieldApprovalsBatch` step in each enrichment chain |
| `server/utils/sanitizeContent.ts`, `server/utils/definitions.ts` (`longDefToDisplayString`), `server/contracts/featureFlags.ts`, `server/services/LazyEnrichmentService.ts` | Comments only |
| `src/features/flashcards/DefinitionFacts.tsx` | The provenance RULE: per-field AI boxes when any value was approved, one grouped AI block when none was. `main` always renders the grouped block. `paragraph` went from a render function `({ grouped }) => node` to a plain node; `paragraphApproved` was removed; the `MetaChipLabel` mounts became a plain `EipSectionLabel` caption ("Usefulness") and nothing on the POS row |
| `src/features/flashcards/FlashcardsLearnPage/InfoCardTabContent.tsx` | The paragraph renderer's `aiGenerated={!grouped && !definitionsApproved}`, `aiCard`, `word1`, `language`; `paragraphApproved` |
| `src/components/LongDefinitionDisplay.tsx` | The `aiCard` (est-style AI card) branch, the `word1` / `language` props and the inline `ValidateFlagButtons` overlay. `aiGenerated` stays (Compare) |
| `src/features/flashcards/ExampleSentenceList.tsx` | `EXAMPLE_SENTENCE_FIELDS`, the per-sentence `ValidateFlagButtons`, the approved-sentence look (1.5px `line` ring, no tag). Every sentence is now the AI card |
| `src/utils/definitionUtils.ts` → `resolveCommonality` | The `approved` result field (it now returns `{ score, senseLabel }`); `src/__tests__/resolveCommonality.test.ts` lost its approval cases |
| `src/utils/dictEntryAdapter.ts` | The five approval fields carried onto the adapted entry |
| `database/init/01-init-schema.sql`, `database/deploy/01-schema.sql` | The `validations` table block |
| **Backfills** — `server/scripts/backfill/run-log.js` | `validatedClause` |
| `server/scripts/backfill/shared/lib/requiredScripts.js` | Per-step `validationFields`, `VALIDATION_FIELDS`, `isProtected`, `notApprovedSql`; `pendingSteps` / `isComplete` lost their `approvedFields` argument; `buildIncompletePredicate` lost the approval term |
| `shared/lib/detInvariants.js`, `shared/check-det-invariants.js` | The frequency invariant's validator exemption (`FREQUENCY_EXEMPT_FIELDS`, `{ approvedFields }`, `loadApprovedFields`) |
| `promote-discoverable.js`, `run-lazy-enrichment.js`, `oracle-plan.js` | The `validations` lookups and the "validator-protected" report section |
| `backup-det.sh`, `oracle-cron.sh` | `-t validations` in the backup; comments |
| `chinese/lib/senseCarryForward.js` (`DEFINITIONS_NOT_REVIEWED`), `chinese/lib/reconcileLongDefs.js`, `chinese/lib/reconcileSenses.js`, `shared/lib/senseClusters.js` | The guard and its comments |
| zh scripts: `backfill-cluster-definitions`, `backfill-example-sentences`, `backfill-expand-abbreviations`, `backfill-split-semicolon-definitions`, `backfill-frequency-score`, `backfill-hsk-level`, `backfill-longdef-citations`, `backfill-parts-of-speech`, `backfill-process-definitions-array`, `patch-classifier-senses`, `rewrite-parenthetical-glosses` | Each lost its `validatedFilter` / inline clause. The cluster writers' `CASE WHEN <validatedClause> THEN … ELSE "frequencyScore" END` became a plain assignment |
| shared scripts: `patch-long-cluster-glosses`, `patch-bound-form-scores`, `repair-frequency-score-drift` | Same |
| es scripts (minimal edit): `backfill-cluster-definitions`, `backfill-example-sentences`, `backfill-expand-abbreviations`, `backfill-split-semicolon-definitions`, `backfill-frequency-score`, `backfill-long-definitions`, `backfill-process-definitions-array` | Same |
| Tests: `server/__tests__/detInvariants.test.ts`, `server/__tests__/driftProbes.test.ts` | Exemption case; the old `pendingSteps` / `isComplete` signature |
| `.claude/commands/data-ppe-to-dev.md` | `validations` as table 5 of the pull, and the migration-120 prerequisite |
| `.claude/commands/oracle-backfill.md` | The backup's `validations`, "Approval protection", the §5 "no reviewed field moved" SQL, the overwritten-reviewed-field stop condition, the report's guardrail evidence |

## Schema

`archive/schema.sql` (schema only; no data kept, by decision):

- **`validations`** — created by migration 104, reshaped by 106 (content nullable), 120
  (validator FK dropped), 132 (partsOfSpeech split out) and 139 (`senseLabel` in the unique
  key). **Dropped on `main` by migration 226** (`226-drop-data-validation.sql`), held back
  until the new code is live on PPE. Those old migrations stay in `database/migrations/` as
  history.
- **`users."isValidator"`** — **NOT dropped.** It still gates request-time lazy AI
  enrichment (`LazyEnrichmentService.triggerForWord`), which predates and is separate from
  Approve/Flag. A revival can reuse it as-is.

## Revival checklist

1. Recreate the table: run `archive/schema.sql` part 2 *without* the
   `validations_validatorUserId_fkey` ALTER (see its drift note), as a NEW migration.
   Do not renumber or edit 104–139.
2. `git checkout archive/data-validation --` every file under "Files deleted".
3. Restore each wiring row above. The fastest route is
   `git diff main archive/data-validation -- <file>` per file. Expect conflicts: `main` has
   moved on (the client eip in particular).
4. Re-add `validatedClause` to every AI writer, and `validationFields` to the manifest
   steps. Rows reviewed before revival do not exist (no data was kept), so there is nothing
   to protect on day one.
5. Re-add the frequency-invariant exemption only if reviewed scores should again be allowed
   to break `frequencyScore == MAX(cluster scores)`.
6. Restore `DefinitionFacts`' provenance rule (grouped vs per-field), or the approved state
   has no visual.
7. Re-add `validations` to `/data-ppe-to-dev` (and its LFS line in `.gitattributes`).
8. Restore `docs/DATA_VALIDATION_SYSTEM.md` and relink it from CLAUDE.md § Features and the
   docs that cited it (grep `main` for "removed 2026-12-20").
9. Gate: `npm run build`, `(cd server && npx tsc --noEmit -p .)`, `npm run test:all`,
   `npm run test:integration`.

## Known debt (as of archiving)

- **The FK drift** above: dev's `validations` still had the `validatorUserId` FK that
  migration 120 dropped. PPE was not checked.
- **A per-sense approval froze the whole word's clustering**: `definitionClusters` is
  rewritten as a unit, so the guard worked at row granularity. A revival that wants finer
  protection needs a merge-on-write clusterer, not a weaker guard.
- **`patch-long-cluster-glosses.js` guarded on a `breakdown` field** that no manifest step
  listed and no UI could record. It was dead or a gap.
- **Difficulty had no UI** after 2026-11-21 (the meter was removed), so `difficulty`
  approvals could no longer be made in-app.
- **Approval freshness was byte-for-byte** against the composed body: any regeneration,
  even an identical-meaning one, silently voided an approval.
