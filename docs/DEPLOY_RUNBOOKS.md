# Deploy Runbooks — open index + deploy history

Index of the **temporary** `docs/*_DEPLOY_RUNBOOK.md` files that still need a PPE action
or verification, plus the history of retired runbooks and the lessons their deploys
taught. The rule for *when* to write a runbook and what it must contain lives in
CLAUDE.md § "Nonstandard deploys need a temp runbook"; the deploy procedure itself is the
`/deploy` skill (`.claude/commands/deploy.md`).

**Maintaining this file:**
- Writing a runbook → add a row to the open table below.
- Deploying → update the row's status (and the runbook's own banner).
- Verifying on PPE → delete the runbook file, remove its row, and add a short
  "Deployed and retired" entry to the history, keeping anything worth remembering.

> ⚠️ **A status here is not evidence.** Derive pending migrations from
> `schema_migrations` and `migrate.sh --dry-run`, and treat any disagreement as this
> file (or the runbook banner) being stale.

PPE is current through migration **226** (2026-12-21). Latest code deploy: `faf61b9b` (2026-12-25).

## Open runbooks

| Runbook | What | Status | Still open because |
|---|---|---|---|
| [PLAN_CREDITS_DEPLOY_RUNBOOK.md](./PLAN_CREDITS_DEPLOY_RUNBOOK.md) | Backfills spend the plan's monthly API credits before the oracle. **No migration**; new env `BACKFILL_CREDITS_RENEWAL_DAY` in PPE's repo-root `.env`, and the two zh crontab lines call `backfill-router.sh` | Not deployed | Everything |
| [SENTENCE_TILES_DEPLOY_RUNBOOK.md](./SENTENCE_TILES_DEPLOY_RUNBOOK.md) | Sentence Tiles (flag ON): additive migration **204** (four `sentence_tile_*` tables) applied by hand with the batch before the rebuild; new env `SENTENCE_TILES_AI_API_KEY` in PPE's repo-root `.env` (owner supplies it) | Deployed 2026-11-23 (`7ed49ae`; 204 by hand before the rebuild; V1–V3 passed: 4 tables, `/api/sentenceTiles/games` → 401, key set) | V4–V5 in the app (two friend testers play a judged line). **Batch 2 deployed 2026-12-20** (`5cb55da`; 221 + 222 + 223 before the container swap; V6–V8 passed): V9–V10 in the app |
| [VOICE_ASSISTANT_DEPLOY_RUNBOOK.md](./VOICE_ASSISTANT_DEPLOY_RUNBOOK.md) | Voice Tutor: additive migration **202** (`voice_sessions`, `voice_turns`), two new backend packages (`ws`, `@google-cloud/speech`), new env `VOICE_AI_API_KEY`, the app's first WebSocket through nginx + Cloudflare. Ships with the flag OFF | Deployed 2026-11-23 (`7ed49ae`; 202 by hand before the rebuild; V1–V3 passed: 2 tables, `/api/voice/usage` → 404 flag off, nginx Upgrade headers present) | Flag flip (owner's call) |
| [STORY_COMMONALITY_DEPLOY_RUNBOOK.md](./STORY_COMMONALITY_DEPLOY_RUNBOOK.md) | cyoa stories measured by commonality: expand **200** (`stories.commonality`) BEFORE the rebuild, run `backfill-story-commonality.ts`, contract **205** (drop `stories.difficulty`; renumbered from 201 on 2026-11-23 to be the batch's highest) AFTER it. **Holds the batch step order for 200/202/203/204/205** | Deployed 2026-11-23 (`7ed49ae`; 200/202/203/204 before the rebuild, backfill, 205 after; V1/V3/V4 passed, V2 = 2 — two English-only published stories with no scored words, NULL by design) | V5–V6 in the app |
| [PRIVATE_COMPONENT_DEPLOY_RUNBOOK.md](./PRIVATE_COMPONENT_DEPLOY_RUNBOOK.md) | Private-use component U+E000 (the two-dot ⺼ of 然 祭 炙). **No migration**; after the pull, re-run `backfill-character-components.js --words=然,祭,察,擦,蔡,嚓,镲,炙 --force` on PPE via `run-ppe.sh` | Deployed 2026-11-15 (`75ee4fb`; 8 rows written; V1–V3 passed) | In-app check: the keyboard chip and a Word Search No Pinyin hint for 然 |
| [LOGIN_REWORK_DEPLOY_RUNBOOK.md](./LOGIN_REWORK_DEPLOY_RUNBOOK.md) | Login rework: expand **188** (username, phone, verified-at, `email_codes`) BEFORE the rebuild, contract **189** (drop `users."isPublic"`) AFTER it; new env `RESEND_API_KEY` (+ optional `FIREBASE_PROJECT_ID`, `VITE_FIREBASE_*`) | Deployed 2026-11-14 (`b242d8a`; 187 + 188 before the rebuild, 189 after; V1–V4 + HTTP checks passed) | V5, V7, V8 in the app; V6 waits for `RESEND_API_KEY` (DEFERRED_WORK item 50) |
| [NM_IW_REMOVAL_DEPLOY_RUNBOOK.md](./NM_IW_REMOVAL_DEPLOY_RUNBOOK.md) | Night Market + Immersive World removal: drop migration **185** (8 tables, `users."isTemplateAuthor"`, `nightmarket_unlocks_for_minutes`) AFTER the rebuild; `install-timers.sh` required (maintenance unit loses its prune step) | Deployed 2026-11-09 (`6a227da`; 185 + 186 applied after the rebuild; checks 1–5 passed) | Check 6: the first `cow-maintenance` run on the new unit (00:01 tick) must succeed |
| [CLUSTER_V11_DEPLOY_RUNBOOK.md](./CLUSTER_V11_DEPLOY_RUNBOOK.md) | Clusterer zh v11 / es v5 (translation-test prompt). **No migration**; re-stamp unflagged zh rows on PPE | Deployed 2026-10-30 (28,210 re-stamped, 93 held back; manifest sync ✅; 0 `selectedSense` on flagged words) | Step 3 heals (est `senseDict` re-tags, flagged words' `longDefinition`) await a user decision |
| [EXAMPLE_SENTENCE_TARGET_INDEX_DEPLOY_RUNBOOK.md](./EXAMPLE_SENTENCE_TARGET_INDEX_DEPLOY_RUNBOOK.md) | Example-sentence target index + per-occurrence tags. **No migration**; needs the manual `--locate-targets` heal on PPE | Deployed + healed 2026-10-10 (161 rows tagged, 15 deliberate-repeat residue) | Someone must open 了's est on PPE and see 心中**了**然 underlined |
| [MEMORY_MAP_SLOTS_DEPLOY_RUNBOOK.md](./MEMORY_MAP_SLOTS_DEPLOY_RUNBOOK.md) | Memory Map slot tree (migration **173**, contract) | Deployed 2026-10-06 | Someone must open Memory Map on PPE and see a full, tilted 50-tile map |
| [DROP_SHORT_DEF_OVERRIDE_DEPLOY_RUNBOOK.md](./DROP_SHORT_DEF_OVERRIDE_DEPLOY_RUNBOOK.md) | 164 + 165 before the rebuild, contract drop 166 after it; `searchReadings` backfill | Deployed 2026-09-24 | Someone must run a logged-in dictionary search for 行 and see results |
| [GLOSS_CONFUSABILITY_PHASE2_RUNTIME_RUNBOOK.md](./GLOSS_CONFUSABILITY_PHASE2_RUNTIME_RUNBOOK.md) | Gloss phase-2 half B, the runtime guard (**no migration**) | Deployed 2026-08-24; infrastructure checks passed | Someone must open a real game board and confirm it fills rather than coming back short (the one over-blocking symptom the checks cannot see) |

## Deploy history and lessons

Deployed 2026-12-25 (`faf61b9b`), **no migrations**, no runbook. Ships new-follower notifications (`GET /api/follows/followers/new-count`, docs/FOLLOW_FEATURE.md), Challenges' move from the Follow tab to the Menu popover (flag still OFF), the writing card without its source-word list, Deck Tower menu polish, and the tester-only `/soft-shapes` and `/thick-outlines` pages. Health passed, all three containers are up, the site answers 200, `new-count` → 401 (mounted), all six cron jobs healthy, `install-timers.sh` re-run. No new env vars. **Lesson:** on a loaded dev box the CPU-heavy server tests (`memoryMapSpawn`, `memoryMapLayout`, `arenaWeek`) can hit vitest's 5 s timeout. Re-run the suite with `npx vitest run --maxWorkers=3` from `server/` before treating a timeout as a regression.

Deployed 2026-12-21 (`8d0f044`; the batch commit is `a00f35d`), migrations **224** (`mark_requests`) and **225** (`cron_heartbeats`), applied by hand before the rebuild, plus the held-back contract **226** (drop `validations` + `users."isValidator"`), applied after the new code was verified and the old oracle rounds had finished. Runbooks DATA_VALIDATION_REMOVAL and CRON_HEARTBEATS, both fully verified and deleted: step 1 found 3 validators, all also testers/admins (nobody lost lazy enrichment); the 42-row `validations` table was dumped to `server/backups/validations-pre-226-20261221.dump` on PPE before 226; V1–V6 passed (both oracle shards ran clean rounds on the new scripts after the drop); `install-timers.sh` re-rendered `cow-maintenance` with three `run-sql-job.sh` steps, and all six heartbeat rows read clean. The PPE checker still shows a never-succeeded job's first run as STALE (fixed in `8f620a1`, ships with the next deploy). Ships the Data Validation removal, cron heartbeats + `check-cron-health`, idempotent mark retries, and the property/integration/WebKit test suites. No new env vars. **Lesson:** the first rebuild failed on PPE *after* `down`, so the site was offline until the old images were restarted with `up -d` (no `--build`). The backend image's `tsc` compiled `__tests__/`: `server/.dockerignore`'s unanchored `*.test.ts` matched only at the context root, and the property tests import `fast-check`, which only the root `package.json` has. Fixed in `8d0f044` (`__tests__`, `vitest*.config.ts`, `**/*.test.ts`). `/deploy` now builds both production images in the Step 1 gate, and its server block builds before `down`.

Deployed 2026-12-20 (`5cb55da`), migrations **221–223** (Sentence Tiles strangers, topics and credits, solo), applied by hand under `psql -1` after the images were built and **before** the container swap, recorded in `schema_migrations`. Runbook: SENTENCE_TILES_DEPLOY_RUNBOOK.md § "Batch 2" (V9–V10 still open). PPE had no Sentence Tiles games, so 222 ended none. Also ships Launch (docs/LAUNCH_GAME.md, flag `launchDuel` ON, feature testers only, no migration). Health passed, all three containers are up, the site answers 200, `/api/sentenceTiles/words` → 401 (mounted), the `/api/launchDuel/socket` upgrade → 101 through Cloudflare, no backend errors on boot, `install-timers.sh` re-run. No new env vars.

Deployed 2026-12-19 (`3273ada`, also carrying the PPE-authored `75ca82a`..`7ff7e2f`), **no migrations**, no runbook. Ships focus mode's "Do another N" sets (`POST /api/focus/another`, docs/FOCUS_MODE.md § 3a), the minute bank printed on the Deck Tower floor, the Dictionary on the tower's weather sky, the acp and flp card drag rework, and the game result changes. **Flag `writing-grid` is now OFF**, so the writing flp's breaks are Superposition only and `/api/writingGrid/*` is not mounted (404). Health passed, all three containers are up, the site answers 200, `/api/focus/another` → 401 (mounted), no backend errors on boot, `install-timers.sh` re-run. The images were built before `down`, which keeps the outage to the container restart. No new env vars.

Deployed 2026-12-17 (`a469a74`), **no migrations**, no runbook. Client and docs only. Ships Word Compare as a mode of the eip (docs/WORD_COMPARE_FEATURE.md), the Customize pencil in the flp and card view headers, the card view's gold exit plate, `touchend`-based scroll-safe taps, and the study group circle with fake members for feature testers (docs/STUDY_GROUPS.md). Health passed, all three containers are up, the site answers 200, no backend errors on boot, `install-timers.sh` re-run. No new env vars.

Deployed 2026-12-16 (`7a143de`), migration **220** (`users."claimedAt"` + `chk_users_guest_has_no_credentials` + the rewritten `chk_users_has_channel` + `idx_users_guests`; expand-only, applied by hand before the rebuild and recorded in `schema_migrations`; all 75 existing users backfilled as claimed), no runbook. Ships guest mode (docs/GUEST_MODE.md): Continue as guest, claim-in-place sign-up, the Deck Tower guest banner, and a third `cow-maintenance` step (`delete-dead-guests.sql`). Health passed, all three containers healthy, `install-timers.sh` re-run and the installed unit carries the new step, `POST /api/auth/guest` → 200 (the one probe guest it created was deleted by hand). No new env vars (`GUEST_DICTIONARY_AI_DAILY_LIMIT` optional, default 3).

Deployed 2026-12-14 (`cdc729f`), migration **219** (expand-only `follows` + `user_blocks`, applied by hand before the rebuild and recorded in `schema_migrations`; carried over 3 accepted friendships as 6 mutual follow rows plus 1 pending request as a one-way follow → 6 rows after `ON CONFLICT`), no runbook. Ships the one-way follow graph replacing friends (docs/FOLLOW_FEATURE.md), Settings → Blocked accounts, the ghost hour, the boot sky launch scene and the pawn ouch overlay. Health passed, all three containers healthy, `/api/follows/following` → 401 (mounted), no backend errors on boot, `install-timers.sh` re-run. No new env vars. `friendships` + `users."friendCode"` remain until the deferred contract drop (docs/DEFERRED_WORK.md item 49).

Deployed 2026-12-14 (`4e90c32`, also carrying the PPE-authored `bdc7005` oracle-cron cadence change), **no migrations**, no runbook. Ships the acp sort-bin card-move rework (`useBinCardMove`, new starter-pack endpoints), QuietBootCover + cached-user boot, the arena promotion trophy sticker, and the token-refresh/auth-sync hardening. Health passed, all three containers healthy, no backend errors on boot, `install-timers.sh` re-run. No new env vars.

Deployed 2026-12-13 (`6f07488`), no migrations, no runbook. Makes the zh `backfill-icons` step REQUIRED again in the oracle manifest (planned every round, part of the promotion bar; es stays opt-in). Health passed, containers healthy, `install-timers.sh` re-run, PPE's planner lists `backfill-icons` for shard 0/2. Takes effect on the next oracle-cron tick (scripts read from the checkout). No new env vars (`ICONS8_API_KEY` was already in the root `.env`).

Deployed 2026-12-13 (`122a87d`), migration **218** (additive `owed_stickers` table, applied by hand before the rebuild and recorded in `schema_migrations`), no runbook. Ships the never-lapsing owed-sticker queue (docs/CALENDAR_STICKERS.md § 3b; the queue starts empty, not backfilled), the due-today target/prompt replacing deck-fill notices, the Gravity Lab removal and Deck Tower polish. Health passed, all three containers are healthy, `to_regclass('owed_stickers')` resolves, and `install-timers.sh` was re-run. No new env vars.

Deployed 2026-12-13 (`67245cc`), **no migrations**, no runbook. Ships the flp's cards-seen-today milestone (every 25 unique cards per streak day; new `GET /api/flashcards/cardsSeenToday`, plus the count on flp marks that send `tz`), the home globe's labels/surface data, WorldDots (replaces WorldIndicator) and TowerFogSpill. Health passed, all three containers are healthy, and the new endpoint answers 401 unauthenticated. No new env vars.

Deployed 2026-12-12 (`4dbc029`), migrations **215** (`calendar_stickers`), **216** (`imposter_queue_usage`) and **217** (`sentence_tile_messages`), all additive new tables, no runbook. Applied by hand **before** the rebuild and recorded in `schema_migrations`. Ships the Imposter game (flag `imposter` ON, feature testers only, WebSocket on `/api/imposter/socket` through the existing `/api` nginx Upgrade headers), calendar stickers and the Sentence Tiles chat. Health passed, all three containers are healthy, and the three tables are present. No new env vars (`IMPOSTER_BOT_FILL_AFTER_MS` is a dev-only override with a default).

Deployed 2026-12-10 (`603a356`), migrations **213** (vet `cardColor` remapped onto the ink & paper palette; 3 zh rows, 0 es) and **214** (`vocabentries_*."designedAt"`, additive), both standard, no runbook. Applied by hand under `psql -1` **before** the rebuild and recorded in `schema_migrations`. Ships the ink & paper card fills, the Community "New this week" row and word-scope toggle, the progress-bracket flame and the tower tester toggles. Health passed, all three containers are healthy, and both `designedAt` columns are present. `migrate.sh --dry-run` cannot run over a non-interactive SSH (it prompts for the DB password), so the pending set came from `schema_migrations` (212).

Deployed 2026-12-09 (`8775c29`), migration **212** (`sentence_tile_moves.kind` CHECK widened to allow `'swap'`, the free swap; expand-only), applied by hand **before** the rebuild and recorded in `schema_migrations`. There was no runbook. Ships the Sentence Tiles free swap and popups, the Home globe, the tower menu toggles, and the Imposter design doc and zh word list (flag `imposter` OFF). Health, `/api/sentenceTiles/games` (401) and the widened constraint all passed. PPE's uncommitted oracle-cron hand edits (`.claude/commands/oracle-backfill.md`, `oracle-cron.sh`, `oracle-excluded-words.json`) remain; the pull fast-forwarded around them.

Deployed 2026-12-07 (`17ab210`), migrations **208–211** (sentence-tile verdict `judgeVersion` + the language/line/version unique key; verdict feedback columns + `sentence_tile_moves."verdictId"`; `design_library` + `vocabentries_*."usingDesignOwnerId"`; inlinable bar-category functions), all additive or function replacements, no runbook. Applied by hand under `psql -1` **before** the rebuild and recorded in `schema_migrations`. Health, the site (200), `/api/sentenceTiles/games` (401) and `design_library` all passed. PPE still holds uncommitted hand edits to `.claude/commands/oracle-backfill.md`, `server/scripts/backfill/oracle-cron.sh` and `oracle-excluded-words.json` (oracle cron work); none overlapped the deploy, so the pull fast-forwarded around them.

Deployed 2026-11-23 (`9e87f3d`), migrations **206** (drop `gameassets`/`gameprogress`; deleted 82 `wins` + 1 `game_personal_bests` rows of the archived bubble/bucket games) and **207** (`texts."pronunciationOverrides"`, additive), both standard and applied by hand after the rebuild, recorded in `schema_migrations`. There was no runbook. All three 206 verification counts were 0, and the 207 column is present. Ships Reader reading choices and phrase mode, plus the dead-code sweep that archived Bubble Match, Hydra Bubbles and Bucket Drop. The local-only `archive/bubble-match-hydra-bucket-drop` and `archive/home-screen` branches were pushed to origin. **Lesson:** a test fixture (`readerListOrder.test.ts`) lacked the new required `pronunciationOverrides` field, and only `npm run build` (tsc over tests) caught it, because vitest passed.

Deployed 2026-11-21 (`8323dbb` + `0e9af62`), migrations **195–199** (`sentence_explanation_cache`; `users."isAuthor"` + the `stories` / `story_*` tables), no runbook: Adventures (cyoa) with the shared `src/reading/` engine, Sentence Explain. **Lesson:** 196 failed on PPE with a syntax error that dev never hit — an unescaped apostrophe (`app's`) in a `COMMENT ON` string added after dev had applied the file. Each file ran under `psql -1`, so nothing was half-applied; `0e9af62` escaped it. An edited migration that is already recorded on dev is never re-run there, so re-check its syntax (BEGIN … ROLLBACK) before shipping. Post-deploy data: `users."isAuthor"` set for michael2, and dev's two stories (想交朋友的人, Someone who wants friends: 10 passages / 16 choices each) copied up with michael2 as author and published.

Deployed 2026-11-17 (`a7be7b0`), migration **194** (`texts.kind` + `texts."updatedAt"`, additive; applied by hand after the rebuild and recorded in `schema_migrations`; 8 rows backfilled, all `kind = 'document'`): Reader Documents/Journal collections + list sorting, dictionary search history, `FOCUS_DAILY_CARDS` 25 → 30. PPE's long-standing hand edit to `.claude/commands/oracle-backfill.md` (the `--dry-run` still bills the key warning) was committed on PPE and pushed as `c647928`, so PPE's checkout is clean and matches `origin/main`.

Deployed 2026-11-17 (`9c08855`), migration **193** (`texts."iconId"` → icons8, applied by hand after the rebuild and recorded in `schema_migrations`): Reader rework (read-aloud by clause, cpcd view, English translations, document icons), the shared `GameHintBar`, and the removal of the bound-form rule from the frequency rubric. `patch-bound-form-scores.js` had already been run on PPE before the deploy (109 entries stamped), so there was no post-deploy step. PPE still has an uncommitted, hand-edited `.claude/commands/oracle-backfill.md` (the `--dry-run` still bills the key warning); the pull applied cleanly around it.

Deployed 2026-11-17 (`9173fc2`), no migrations: three-slot flp card stack and the swipe lab's removal (docs/FLP_CARD_GESTURES.md). The gesture logs on PPE were deleted. **Lesson:** the divergence check printed `1 1` (PPE held an unpushed data-snapshot commit, `a0b837e`), but it was chained in one SSH command with `git pull`, so the pull ran anyway. It came out linear, because the snapshot got rebased and pushed at the same moment, but only by luck. Run the divergence check as its own command and read it before pulling.

Deployed 2026-11-17 (`e80737f`), no migrations: the flp fly-out is now armed after the dismiss paints (docs/SWIPE_LAB.md § Fly-out). Committed alone. The run-2 gesture log was moved aside on PPE (`client-gestures-run2-2026-11-17.jsonl.bak`).

Deployed 2026-11-17 (`fbef3bf`), no migrations: the flp swipe fix. This covers ref-based `useCardDrag`, flick velocity, the relaxed fly-out and flip locks, and a flip no longer cancelling narration (docs/SWIPE_LAB.md). Committed alone like the deploy below. The first run's gesture log was moved aside on PPE as `server/logs/client-gestures-run1-2026-11-17.jsonl.bak`.

Deployed 2026-11-17 (`56724c6`), no migrations: the swipe lab only (`/swipe-lab` + the `/api/diagnostics/gestures` sink, docs/SWIPE_LAB.md). It was committed alone, with the dev box's other uncommitted work left out, and build- and test-checked in a clean worktree of the staged tree.

Deployed 2026-11-15 (`75ee4fb`), migrations **190–192** (username shape, passwords for any channel, nonbinary gender — all loosen `users` CHECKs, applied after the pull and BEFORE the rebuild, as their headers ask), plus the U+E000 private component (runbook above, still open for its in-app check). **Lesson:** a runbook that runs a backfill on PPE must call it through `server/scripts/backfill/run-ppe.sh` on the host. The PPE backend image has no `scripts/backfill/` and no tsx, so `docker exec cow-backend npx tsx scripts/…` fails with `ERR_MODULE_NOT_FOUND`; the U+E000 runbook was first written that way.

Deployed 2026-11-15 (`ac4cef6`), **no migration**, no runbook. Ships `chinese/backfill-long-definitions` **v16** with the manifest bumped in `server/scripts/backfill/shared/lib/requiredScripts.js` — a deliberate choice: every v15-stamped discoverable zh row is now version-stale and heals in place (on-first-sort worker / cron) rather than via a one-off re-run. Also adds the `chinese/backfill-character-components` manifest step (`singleChar`), whose rows PPE had already filled by an untargeted run on 2026-11-14. **Lesson:** `database/deploy/migrate.sh --dry-run` run from the PPE host has no DB password (`fe_sendauth`); use `schema_migrations` MAX vs the highest numbered file instead.

Retired 2026-11-09 without a PPE action: `IW_SCENE_NOTES_DEPLOY_RUNBOOK.md` (migrations
160/161). Its last open condition (a half-built scene saving with warnings) became moot
when Immersive World was removed — see [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md).

Deployed 2026-11-04, **181** (`users."memoryMapFrameAspect"`, expand-only) + **182**
(Match Speed review/challenge history delete — 0 rows matched on PPE), no runbook: both
applied by `migrate.sh` before the rebuild (the shipped `MemoryMapDAL` reads and writes 181's
column by name). Data in the same pass, from the host via `run-ppe.sh`, in this order:
`chinese/patch-classifier-senses.js` (21 rows, 21 new classifier senses) then
`shared/patch-long-cluster-glosses.js --lang=zh` (the classifier headlines need the split
senses to exist first). **Lesson:** `run-ppe.sh` takes the script path relative to
`server/` (`scripts/backfill/…`), not relative to `scripts/backfill/`. PPE again held a
cron-written `oracle-excluded-words.json` change; it was committed and pushed from PPE first.

Deployed 2026-10-30, **179** (`dictionaryentries_zh."maxCharStrokeCount"`, no runbook):
applied by hand with `psql -1 -f` BEFORE the rebuild (the shipped `DICT_COLS` select it by
name; `ON COMMIT DROP` needs the single transaction) — 110,868 / 114,701 zh rows filled.
Shipped in the same deploy as the cluster v11 re-stamp. **Lesson:** backfill scripts are
NOT in the PPE `cow-backend` image (`docker exec cow-backend npx tsx scripts/…` →
`ERR_MODULE_NOT_FOUND`), and the host `server/.env.docker` carries the dev password. Run
PPE backfills from the host checkout via `server/scripts/backfill/run-ppe.sh <script>`,
which sources the repo-root `.env` and points `DB_HOST` at `127.0.0.1`.

Deployed 2026-09-05 (second deploy of the day, **no runbook** — and that was correct):
place interactions (**162**, `iw_scenes.interactions`). A single expand-only migration
applied by `migrate.sh` before the container rebuild is the *standard* procedure this
skill already describes, so it needs no temp runbook; write one only when the deploy
cannot be `/deploy` as-is. The usual ordering reason applied — the shipped
`ImmersiveWorldDAL` selects `iw_scenes.interactions` by name, so old schema + new code
would 500 every scene read. Verified after applying: the column landed NOT NULL
defaulting to `'{}'::jsonb` and PPE's single existing scene backfilled in one pass.

Deployed and retired on 2026-09-05 (runbook deleted): Immersive World scene authoring
(**159**). Its one open condition — an author opening the editor and saving a scene — was
closed by the scene "Get Dinner" appearing in PPE's `iw_scenes` before the 160/161 deploy.

Worth keeping from it: a contract migration that was nevertheless a **single-pass** deploy. It
drops `iw_scenes.words` / `.objective`, reshapes `iw_scene_runs."complicationId"` into a
`TEXT[]`, and adds start facings — normally that ordering must land *after* the rebuild (the
2026-08-17 lesson), but **no shipped code read either table** (the feature is unreleased) and
both were empty, so there was no old-code window to split around. The runbook made that
assumption a **pre-check** rather than a claim, which is the part to copy: `scenes = 0`,
`runs = 0` was verified on PPE before `migrate.sh` ran.

Deployed and retired on 2026-09-04 (runbook deleted): the Chinese typeface account setting
(**157**, `users."chineseFont"`) shipped alongside the immersive-world schema (**158**).
Both are expand-only, so a single `migrate.sh` pass before the container rebuild covered
them — 157 had to go first for the usual reason (the shipped `UserDAL.findById` selects
`users."chineseFont"` by name, so old schema + new code 500s *every* authenticated
request), and 158 creates four brand-new `iw_*` tables no shipped code reads yet, which no
ordering can break. Verification matched the runbook exactly: the column landed NOT NULL
defaulting to `975-maru`, and all 71 pre-existing accounts backfilled to `noto-sans-sc` in
a single row. **The 2026-09-02 lesson repeated verbatim** — PPE again held uncommitted
tracked work (the `backfill-icons` v2 LLM acceptability judge, authored on PPE because the
hourly oracle cron runs there), and it was again committed and pushed **from PPE** before
the dev branch, keeping the pull a fast-forward. Treat this as the norm, not the exception:
PPE always has local work, and `git status --short` on PPE is the only thing that shows it.

Deployed and retired on 2026-09-02 (runbook deleted): the Study Challenge shelf-system
redesign (**156**, `study_challenges.taunts`). Applied BEFORE the container rebuild as its
runbook required — the shipped `StudyChallengeDAL` selects `taunts` by name, so old schema
+ new code 500s every challenge read (the same shape as 152's `users."arenaMessage"`). The
deploy also surfaced a second habit worth keeping: **PPE's checkout had four uncommitted
tracked files** (oracle cron `ORACLE_LANGS`, the es backfill `--stale`/`--words=` fixes),
authored on PPE because the hourly oracle cron runs there. They were committed and pushed
from PPE *before* the dev branch was pushed, so the pull was a fast-forward rather than a
conflict. Always run `git status --short` on PPE during the divergence check — the
ancestor/descendant counts alone report `0 0` for a PPE that has real uncommitted work.

> **A rubric/prompt change does NOT need a runbook.** Bumping a backfill's
> `SCRIPT_VERSION` (+ its `requiredScripts.js` entry) makes every already-enriched row a
> candidate again, and rows heal in place — deploy normally and drain with
> `run-lazy-enrichment.js`. See
> [DISCOVER_LAZY_ENRICHMENT.md](./DISCOVER_LAZY_ENRICHMENT.md) § 5a for the two
> limits (partial coverage, and `--stale` vs `--rescore-only` on the clusterer).

Gloss confusability shipped in two halves on 2026-08-24, and the split is worth
remembering as a pattern: **half A** (migration 154 + the dev→PPE `gloss_meaning_groups`
push, 7647 rows / 5076 groups) was inert by construction because no shipped code read the
table, so it could land with zero user-visible risk; **half B** (the runtime guard in
`OnDeckVocabService` → `getGameVocabPool` / `getWordSearchGrid`) then became a pure code
deploy with no data step attached. Half B has **no feature flag** — it went live the moment
the containers rebuilt. Rollback for both is still `TRUNCATE gloss_meaning_groups;` with no
code change, but note it now turns a live feature OFF rather than reverting an inert table.

Deployed and retired on 2026-08-23 (runbook deleted): the arena message column (**152**)
and the card-fill repaint remap (**153**). Split around the rebuild exactly as its runbook
required — 152 first, because the shipped `UserDAL.findById` selects `users."arenaMessage"`
by name and old schema + new code 500s *every* authenticated request, not just the arena;
then the rebuild; then 153, which only remaps stored `vet."cardColor"` hexes and is
order-independent. 153's remap touched 2 rows, and the runbook's stale-fill check returned 0.

Deployed and retired on 2026-08-17, second deploy of the day (runbook deleted): the
Study Challenge week-counter migration (**150**), which renamed
`study_challenges."weekStart"` (timestamptz) to `"weekIndex"` (integer weeks since
Monday 2026-01-05 UTC). A rename has no both-versions-work window, so it was applied
**before** the container rebuild, per its runbook. One wrinkle worth remembering: 150
carries its own `BEGIN`/`COMMIT`, and `migrate.sh` already wraps each file in a
transaction — the run printed `WARNING: there is already a transaction in progress`
and `WARNING: there is no transaction in progress`. It applied and recorded correctly,
but **migration files should not open their own transaction**; the file's `COMMIT`
closes the runner's, so the tracking `INSERT` lands outside it and the all-or-nothing
guarantee is lost.

Deployed and retired on 2026-08-17 (runbook deleted): Study Challenge phase 1 async
(**148**), the dead `compute_utcm_category` drop (**147**) and the lifetime-mark-counter
drop (**149**). This batch could **not** be applied in one `migrate.sh` pass, and the
runbook did not say so: **148 had to land before the rebuild** (the shipped deck read
selects `decks."editMode"`, so old schema + new code 500s `/decks`) while **149 had to
land after it** (it drops `vet."totalMarkCount"`/`"totalCorrectCount"`, which the old code
still wrote on every mark). 147+148 were applied by hand with their tracking rows, then
the containers were rebuilt, then `migrate.sh` picked up 149 alone. **When a batch mixes
expand and contract migrations, split it around the rebuild rather than trusting a single
`migrate.sh` run.** The deploy also re-rendered the systemd units via
`database/cron/install-timers.sh` — a git pull does not roll out a unit-template change,
and until it does the feature's whole time-triggered half stays inert while everything
else works; the `Description=` line is the tell that it took.

Deployed and retired on 2026-08-16 (runbooks deleted): the `user_language_points` →
`user_languages` rename (145) and Arena (146), which also installed the **`cow-arena`**
hourly systemd timer via `database/cron/install-timers.sh` — **renamed** from
`install-maintenance-timer.sh`; it now installs both `cow-maintenance` and `cow-arena`.
Retired in the same pass, having shipped earlier and been verified on PPE after the
fact: per-language minute points (130, 134), provisional cards (140), unit-slot unlocks
(cron SQL only). Earlier, on 2026-08-11: collection Sort by + `masteredAt` (142), three
mastery bars (143), `sortable` drop (144).

> ⚠️ **A runbook's own status line is not evidence.** Four of the runbooks retired above
> still read "not yet on PPE" when their migrations had already been applied — the
> 2026-08-16 deploy nearly acted on that, and the remedy (`--allow-out-of-order`) would
> have suppressed the guard that was correctly reporting the mismatch. **Always derive
> pending work from `schema_migrations` and a `migrate.sh --dry-run`**, and treat any
> disagreement with a runbook as the runbook being stale. Two runbooks still carrying
> false "NOT YET DEPLOYED" banners are tracked in [docs/DEFERRED_WORK.md](./DEFERRED_WORK.md).

The loose end from the 2026-08-11 deploy (the dead `compute_utcm_category`) is tracked in
[DEFERRED_WORK.md](./DEFERRED_WORK.md).
