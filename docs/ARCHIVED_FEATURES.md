# Archived Features

Features that were built, then deliberately removed from `main` with their code kept on a
frozen git branch so they can be revived quickly. Nothing here is live: no route, no
table, no cron step. Start from the archive branch's `archive/REVIVAL.md`, not from this file.

## Data Validation — Approve/Flag (removed 2026-12-20)

| | |
|---|---|
| **Branch** | `archive/data-validation` (on `origin`) |
| **Base commit** | `9eb6628e`: the last `main` commit that contained the feature (the archive commit also carries one then-uncommitted `validatorName` fallback fix) |
| **Revival guide** | `archive/REVIVAL.md` on that branch: what it was, every file deleted, every wiring point in shared files (server, client, ~30 backfill scripts, skills), the schema, the revival checklist, known debt |
| **Schema** | `archive/schema.sql` on that branch: `pg_dump --schema-only -t validations` from dev (no data kept, by decision) |
| **Docs** | `docs/DATA_VALIDATION_SYSTEM.md` lives only on the branch |
| **Drop migration** | `database/migrations/226-drop-data-validation.sql` — applied on PPE 2026-12-21 after the new code was verified; the table's 42 rows are dumped at `server/backups/validations-pre-226-20261221.dump` on PPE |
| **Deploy** | Deployed to PPE 2026-12-21 (`8d0f044`); the retired runbook's record is the 2026-12-21 entry in [DEPLOY_RUNBOOKS.md](./DEPLOY_RUNBOOKS.md) § "Deploy history and lessons" |

```bash
git fetch origin archive/data-validation
git show origin/archive/data-validation:archive/REVIVAL.md
```

**What it was.** Trusted validator accounts reviewed one field of one discoverable det entry
(an example sentence, the definitions bundle, parts of speech, commonality — per sense on a
clustered word) with inline Approve/Flag icons on the eip. Votes went to the `validations`
table. A still-current approval turned that field's AI-generated styling off for learners,
and every backfill skipped any approved or flagged field (`validatedClause`).

**What changed on `main` because of it:**
- Every AI-written eip surface always takes the AI-generated treatment: every example
  sentence is the AI card, and the Definition tab's facts are always ONE grouped AI block
  (`src/features/flashcards/DefinitionFacts.tsx`).
- Backfills, the oracle planner and the lazy-enrichment worker no longer skip formerly
  reviewed fields, and the det row contract's frequency invariant now applies to every row.
- `/data-ppe-to-dev` no longer pulls `validations`.

**Moved, not removed:** `users."isValidator"` (migration 104) also gated request-time lazy
AI enrichment. That gate now uses feature testers + admins
(`server/services/LazyEnrichmentService.ts` → `canUserTriggerEnrichment`), and migration 226
drops the column along with `validations`.

## Bubble Match, Hydra Bubbles, Bucket Drop (removed 2026-11-23)

| | |
|---|---|
| **Branch** | `archive/bubble-match-hydra-bucket-drop` (local only so far; push with `git push origin archive/bubble-match-hydra-bucket-drop`) |
| **Base commit** | `f4664c6`: the last `main` commit that contained all three games |
| **Revival guide** | `archive/REVIVAL.md` on that branch: what each game was, every file deleted, every wiring point in shared files, the data deleted, the revival checklist |
| **Schema** | None dropped for the games themselves (`wins` / `game_personal_bests` are game-keyed). Their stored rows were deleted by `database/migrations/206-drop-game-framework-and-archived-game-rows.sql` |
| **Docs** | `docs/HYDRA_BUBBLES.md` and `docs/BUCKET_DROP_GAME.md` live only on the branch. Bubble Match's design sections were in `docs/GAMES_FEATURE.md` on that branch |

```bash
git show archive/bubble-match-hydra-bucket-drop:archive/REVIVAL.md
```

**What they were.** Three routed games with no live host. *Bubble Match* was a physics
bubble field where you drag a word onto its meaning. *Hydra Bubbles* was an endless,
clockless drill on the same field, with a two-colour payout ladder that lent cards by tier.
*Bucket Drop* sent the stack's top word into its meaning's bucket. Their pages sat behind the
OFF `standaloneGames` flag, the Games hub that linked them was deleted 2026-11-06, and none
had a live flp break, so no user could reach them.

**Moved, not removed:** the app-wide rule "cooldown is a hard next-markable-at" (formerly
HYDRA_BUBBLES.md § 8) now lives in
[FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md](./FLASHCARD_REVIEW_HISTORY_IMPLEMENTATION.md)
§ "Cooldown is a hard next-markable-at".

**Removed with them, because it had no caller once they were gone:**
- `src/games/bubbles/`, the bubble field the two bubble games shared, and
  `src/games/runtime/GameEndPopup.tsx`.
- Hydra's card-pool options (`strictBuckets`, `lendLevelOffset`, rolling supply).
- The challenge scorer's `survival` bonus kind.
- The dead Games-hub launcher cluster (`GameCard`, `RoundPlayButton`, Word Search's hub
  tile/resume tile/launcher).

**Left on `main` without its caller:** `GET /api/onDeck/gamePool`'s `avoid` parameter
(Bubble Match's "Play Again").

## Night Market + Immersive World (removed 2026-11-09)

| | |
|---|---|
| **Branch** | `archive/night-market-immersive-world` (on `origin`) |
| **Tag** | `archive/night-market-immersive-world-2026-11-09`: points at the branch's first archive commit (`29a568d`). The branch head only adds corrections to `REVIVAL.md`, so read that file from the branch. |
| **Base commit** | `750193f` — the last `main` commit that contained both features |
| **Revival guide** | `archive/REVIVAL.md` on that branch: what each feature was, every file deleted, every wiring point in shared files, the revival checklist, known debt |
| **Schema** | `archive/schema.sql` on that branch — `pg_dump --schema-only` of the eight tables (no data was kept, by decision) |
| **Docs** | All NM/IW design docs live only on the branch: `NIGHT_MARKET_*.md`, `PEDESTRIAN_WALKING_ALGORITHM.md`, `LUMEISH_ASSET_PIPELINE.md`, `IMMERSIVE_WORLD.md` |
| **Drop migration** | `database/migrations/185-drop-night-market-and-immersive-world.sql` |
| **Deploy** | [NM_IW_REMOVAL_DEPLOY_RUNBOOK.md](./NM_IW_REMOVAL_DEPLOY_RUNBOOK.md) (temporary) |

```bash
git fetch origin archive/night-market-immersive-world
git show origin/archive/night-market-immersive-world:archive/REVIVAL.md
```

**What they were.** *Night Market*: an isometric market continent (Pixi) that grew from
authored templates as a learner earned minute points, decayed by the inactivity cron.
*Immersive World*: authored scenes on the same iso engine where AI NPCs held a Chinese
conversation with the learner. Both were behind feature flags that were OFF before removal.

**Dropped from the database (migration 185):** `nightmarketunlocks`,
`nightmarkettemplatelocations`, `nightmarkettemplatedefinitions`,
`nightmarkettemplatesandbox`, `iw_scenes`, `iw_scene_runs`, `iw_scene_ratings`,
`iw_npc_memories`, the column `users."isTemplateAuthor"`, and the cron-installed function
`nightmarket_unlocks_for_minutes(int)`. The old creating migrations (47, 107–118, 158–163,
167) stay in `database/migrations/` as history.

**Left on `main`, now without their original caller.** These were built for Immersive
World but are generic, so they were kept. Each is a candidate for removal or reuse. The
list is tracked in [DEFERRED_WORK.md](./DEFERRED_WORK.md).

| Remnant | Where |
|---|---|
| TTS per-call `voice`, `prepare()` (audio-as-clock duration), `stamp: false` | `src/hooks/useTTS.ts`, `src/services/tts/*`, `server/controllers/TTSController.ts` |
| `english-first` dictionary search ranking (the IW hint tray's) | `server/dal/implementations/DictionaryDAL.ts`, `server/contracts/wire.ts` |
| Public sentence-segmentation helper for NPC lines | `DictionaryDAL` / `IDictionaryDAL` |
| `users.gender` / `users."birthDate"` (migration 164), asked at Register and in Settings | `src/utils/demographics.ts`, `src/pages/settings/AboutYouSections.tsx`, `server/services/UserService.ts` |
| `formatDuration`'s Night-Market-badge option | `src/utils/formatDuration.ts` |

**Moved, not removed:** the Beginner Keyboard recognizer debug dump now rides
`users.isFeatureTester` (it rode `isTemplateAuthor`). See `src/features/beginnerKeyboard/BeginnerKeyboardProvider.tsx`.

## Revived

- **Home Screen** (archived 2026-11-11 on `archive/home-screen`, base `f276eb7`; revived
  2026-12-07). Back on `main` behind the launch screen: [HOME_SCREEN.md](./HOME_SCREEN.md).
  The branch is kept as the record of the original wiring.
