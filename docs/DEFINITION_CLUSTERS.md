# Definition Clusters

> Child of [DEFINITION_MAPPING.md](./DEFINITION_MAPPING.md) — the index of all
> definition forms across the app and the operations between them. This doc
> covers one form: `definitionClusters`.
>
> **Deploying the Spanish convergence (migration 123)?** See
> [ES_CLUSTERED_SENSES_DEPLOYMENT.md](./ES_CLUSTERED_SENSES_DEPLOYMENT.md) — the
> operational runbook: migration ordering, pre-flight checks, locking/runtime,
> verification, rollback, and the post-deploy clusterer run.

Splits a dictionary entry's flat `definitions` array into **sense clusters**
stored in the `definitionClusters` jsonb column. Many headwords carry
mutually-unrelated meanings (会 = "can" / "will" / "to meet" / "meeting" / the
kuài "to reckon accounts" sense); a single globally-ranked list forces those
senses to interleave. Clustering groups each sense, ranks glosses
prototypical→vernacular **within** the cluster, and scores each cluster's
frequency **independently**.

**Both languages use this model** — Chinese since migration 90, Spanish since
migration 123. They differ only in what makes a hard sense boundary:

| | Chinese (zh) | Spanish (es) |
|---|---|---|
| Boundary field | `reading` — heteronyms never share a cluster (会 hui4/kuai4) | `pos` + `gender` — gender carries distinct meaning (`cura`/f "cure" vs `cura`/m "priest") |
| The other field | `gender` is NULL | `reading` is NULL (Spanish pronunciation is not per-sense) |
| Migration | 90 | 123 |
| Clusterer | `chinese/backfill-cluster-definitions.js` | `spanish/backfill-cluster-definitions.js` |

Spanish arrived here from the opposite direction. Its senses used to be
**materialized as ROWS** — one det row per (word1, pos, gender) — with a whole
parallel code path (`vocabentries_es.pos` in the card's identity, a `match_rank`
preference in the dict join, `hasMultiplePos`/`alternateGender`/`alternateMeaning`
columns, a POS badge) existing solely to answer "which row did the learner mean?".
Migration 123 merged those rows and deleted that path: the question is now answered
one layer up by the learner's `selectedSense`, exactly as it always was for Chinese.

## Goal & design rationale

**What we're trying to do:** turn a flat, single-ranked gloss list into a small
set of *learnable senses*, each with its own reading and its own register score,
so a flashcard can show "this word's distinct meanings" instead of one
interleaved blob. Three properties matter:

1. **One reading per cluster.** Heteronyms (会 hui4/kuai4, 得 de2/de5/dei3, 和
   he2/huo2/he4/hu2) never share a cluster — reading is a hard boundary. This
   also lets a future per-reading row split be a pure data migration.
2. **Frequency is per-cluster, not per-word.** A word-level `frequencyScore` is a
   lie for polysemes: 干 "to do" comes up constantly (5) while 干 "shield" is
   effectively never spoken (1). Each cluster is scored independently.
3. **Granularity by shared *core idea*, decided by a dedicated pass.** A cluster
   groups glosses that mean the same thing; distinct ideas stay apart. Getting
   this granularity right in a single split prompt proved unstable (it either
   over-split or produced incoherent mega-clusters), so granularity is now the
   job of a **separate consolidation pass** (Stage A.5), decoupled from the
   initial split.

**Why two stages (split → merge).** Stage A splits *finely and accurately* —
clean, atomic senses on the correct reading, without fighting over how coarse to
be. Stage A.5 then merges any clusters that are too similar. This split-then-
consolidate shape is far more controllable than one prompt trying to nail
granularity: the split can be precise, and "how coarse" becomes a single tunable
knob (the merge prompt's aggressiveness) that cannot, by construction, cross a
reading boundary. See the evaluation in
[DEFINITION_CLUSTERS_EVAL.md](./DEFINITION_CLUSTERS_EVAL.md).

**Known limits (from evaluation):** the merge pass cannot fix a *wrong* Stage-A
reading (e.g. 干 "trunk" mis-read as gan1 blocks it from rejoining the gan4
"cadre" cluster) — that needs upstream reading validation; and at higher merge
strength it occasionally over-reaches into a small grab-bag (白 "funeral / cold
stare / wrong character"), which surfaces as a review flag.

## Data model

`dictionaryentries_zh."definitionClusters"` and
`dictionaryentries_es."definitionClusters"` — `jsonb`, nullable (NULL = not yet
clustered). Array of cluster objects; ONE shape for both languages:

```jsonc
// zh — separated by reading
[
  { "sense": "to be able to / know how", "reading": "hui4", "pos": ["verb"], "gender": null,
    "frequencyScore": 5, "glosses": ["can", "to know how to", "to have the skill"] },
  { "sense": "to reckon accounts", "reading": "kuai4", "pos": ["verb"], "gender": null,
    "frequencyScore": 1, "glosses": ["(bound form) to reckon accounts"] }
]

// es — separated by pos + gender
[
  { "sense": "cure / remedy", "reading": null, "pos": ["n"], "gender": "f",
    "frequencyScore": 4, "glosses": ["cure (something that restores good health)", "healing"] },
  { "sense": "priest", "reading": null, "pos": ["n"], "gender": "m",
    "frequencyScore": 3, "glosses": ["priest", "curate"] }
]
```

| Field | Meaning |
|---|---|
| `sense` | short English label for the shared meaning. **Unique within the entry** — `vet.selectedSense` addresses a cluster by this label |
| `reading` | zh: numbered pinyin for **this** sense — heteronyms differ (会计 → `kuai4`), so a future per-reading row split is a pure data migration, not a schema change. **NULL for es**. Read by the flp sense-picker's section headings and by the est read path, where it becomes the *rendered* pinyin of a tagged segment (see the est consumer row below) — so a wrong reading here is now user-visible in two places, not just the picker |
| `pos` | part(s) of speech for this sense — **always `string[] \| null`** (single-POS senses are a 1-element array). Normalized at write time by `toPosArray`; existing rows were migrated string→array. es reuses the raw Wiktionary abbreviations (`n`, `v`, `adj`, …) |
| `gender` | es: grammatical gender of **this** sense (`m`, `f`, `mf`, `m-p`, …). This is what a Spanish gender-homograph's second det ROW became in migration 123. **NULL for zh** |
| `frequencyScore` | 1–5 conversational commonality — how much this sense would stand out if a friend used it casually (axis re-pointed 2026-08-28; see [DEFINITION_MAPPING.md](./DEFINITION_MAPPING.md)) — scored **independently per cluster** (`null` = scoring failed). Same rubric/scale as the word-level `frequencyScore`. Also the **sort key**: `sortedSenseClusters` orders by it, so the highest-scoring cluster is the entry's default/starred sense. **This is the number the eip "Usefulness" chip shows** — see below |
| `glosses` | verbatim source glosses, ordered prototypical→vernacular within the cluster |

**Difficulty stays at the word level** (the `difficulty` column) and is *not*
duplicated per cluster.

### Where the per-cluster `frequencyScore` surfaces

The eip definition tab (`InfoCardTabContent.tsx` → `src/features/flashcards/DefinitionFacts.tsx`) renders a **"Usefulness"** chip (captioned "Commonality" until 2026-11-22) — the five-circle `CommonalityMeter`, icons only
(the `N/5` readout was dropped 2026-11-07). It shows the **selected sense's** cluster score, not the entry's
`frequencyScore` column: on a polyseme the word-level number contradicts the gloss
printed directly above it (干 "to do" = 5, 干 "shield" = 1).

`resolveCommonality` (`src/utils/definitionUtils.ts`) is the single resolver, and it
mirrors `resolveDisplayDefinition` step for step so the two can never disagree about
which sense is showing:

1. a clustered entry (≥2 displayable clusters) whose chosen cluster has a non-null
   `frequencyScore` → that score, tagged with the cluster's `sense` label;
2. otherwise — unclustered, single-cluster, or a cluster whose scoring pass failed →
   the entry-level `frequencyScore`, with a null label.

The chip follows the same sense the card is on: the eip passes its
host page's live `selectedSenseIndex` as the override (td's card view, which replaced the
routed cdp on 2026-11-23, has no chip of its own outside the eip), so the meter changes on the tap
rather than waiting for the persisted `selectedSense` to round-trip back (in the eip's
case via `useEipTabs.syncEntry`).

**The eip "Used In" rows — same rule, resolved on the server.** The used-in list
(single-char zh, `UsedInPaginatedList` → `FlashcardsLearnPage/InfoCardListRow`) draws a
compact meter per row. Its rows carry no clusters, so the score is resolved server-side by
`resolveDisplayFrequencyScore` (`server/utils/definitions.ts`, the server twin of
`resolveCommonality`) in `VocabEntryDAL` → `toUsedInItem`, using the same sense pick as the
row's gloss and pinyin (a saved word's `selectedSense`, else the default sense). The list's
ORDER BY still sorts on the word-level column, so a saved word on a minor sense can show
fewer circles than its position suggests.

**td's card view — same rule as the flp.** (It replaced the routed saved-card cdp on
2026-11-23; DECK_TOWER.md § "The card view".) The sense is picked on the hero card face
(`EnglishBlock` → `features/deckTower/cardView/TowerCardView` → `handleSelectSense`, which sets the view's
`selectedSenseIndex` and persists the label). The eip (`EipSheet`, with its own `useEipTabs`
trail) is display-only: `openInfo` seeds the trail's root from the override-merged entry, and
an effect calls `useEipTabs.syncEntry` so an open panel follows a pick made on the card
underneath. Words drilled into on the trail keep their own per-crumb index, as on the flp/acp.

The returned `senseLabel` (non-null = a per-sense score, null = the entry-level one) has
no client reader since the Approve/Flag chip that used it as its validation target was
removed 2026-12-20; the clusterers no longer skip any row on a human review either.

Referenced code: `src/utils/definitionUtils.ts` (`resolveCommonality`,
`sortedSenseClusters`, `resolveSelectedSenseIndex`),
`src/features/flashcards/FlashcardsLearnPage/InfoCardTabContent.tsx`,
`src/features/flashcards/DefinitionFacts.tsx`,
`src/components/ScoreMeters.tsx` → `CommonalityMeter` (the shared five-circle meter),
`src/__tests__/resolveCommonality.test.ts`.

### The word/cluster frequency invariant

```
det."frequencyScore"  ==  MAX(definitionClusters[*].frequencyScore)
```

**Why it must hold.** The word-level score is *defined* as "score its most
frequently-heard everyday meaning" (the `word` polysemy guideline in
`scripts/backfill/chinese/lib/frequencyScore.js`), and the clusters **are** that
word's meanings. The word-level number is therefore not independent evidence — it is
the max of the per-sense numbers.

**Why it drifted.** The two numbers are written by two independent AI passes that
never see each other — `backfill-frequency-score.js` writes the column,
`backfill-cluster-definitions.js` Stage C writes the per-cluster scores — with no
reconciliation between them. A 2026-08-28 audit found the invariant violated on
**430 / 4276** comparable zh rows (10%) and **562 / 885** comparable discoverable es
rows (63%).

**Why it is user-visible.** The two numbers feed *different* surfaces, so a learner
can see both at once and they contradict: the eip **Commonality** chip shows the
selected *cluster's* score, while the *word* column drives starter-pack and
provisional-card ordering, search relevance and the gsa tie-break. 讨论 shipped as
word = 3 with its only sense scored 5.

**Repair rule — ratchet up.** Neither pass dominates, so the repair takes
`max(word, maxCluster)` on both sides rather than trusting one:

| direction | example | why the higher number wins |
|---|---|---|
| word < max cluster (354 zh, 561 es) | 讨论 word 3, sense "to discuss" 5 | the sense pass deflates common words — its guideline pushes back against headword familiarity |
| word > max cluster (76 zh, 1 es) | 老公 word 5, senses "husband" 3 / "eunuch" 1 | the sense pass under-scored the *core* sense; the word pass had it right |

When the clusters need lifting, only the **default** cluster is raised — the one the
learner is already on — so the repair never changes which sense a card shows. A rare
sense is never raised (老公 "eunuch" stays at 1), and nothing is ever lowered.

**Bound forms — the compound-credit rule was REMOVED (2026-11-17).** From 2026-08-28 the
rubric (`scripts/backfill/chinese/lib/frequencyScore.js` → `SCALE_AND_GUIDELINES`) told the
scorer that a bound morpheme's senses count through their compounds (自 via 自己/自由).
That inflated senses that live only inside one compound — 的 "taxi" (的士) and
"bull's-eye" (目的) scored 4 and were starred. The guideline was deleted **without a
SCRIPT_VERSION bump**. Every cluster score written 2026-08-28 → 2026-11-17 was produced
under the rule; the damage was repaired by hand instead of a corpus-wide re-score:
every starred non-default sense of a discoverable single-char zh entry (526 senses / 328
entries) was reviewed, and the compound-only ones lowered — **133 senses on 109 entries**,
to 3 (only met inside compounds) or 2 (confined to one or two lexicalized compounds:
的 "taxi", "bull's-eye"). Default senses were never touched, so dd and det."frequencyScore"
did not move. List: `scripts/backfill/shared/bound-form-rescore-2026-11-17.json`; applied
on PPE 2026-11-17 by `scripts/backfill/shared/patch-bound-form-scores.js` (stamps
`enrichmentLog."shared/patch-bound-form-scores"`). Multi-char words and senses scored 3 or
below were out of scope.

**How it is now enforced.** `reconcileFrequencyScore`
(`scripts/backfill/shared/lib/senseClusters.js`) is the single implementation, called
from three places:

| where | when |
|---|---|
| `scripts/backfill/shared/repair-frequency-score-drift.js` | one-off repair of existing rows; language-generic, no API calls, `--dry-run` supported |
| both `backfill-cluster-definitions.js` (zh + es) | every cluster write reconciles the word column in the **same statement** |
| both `backfill-frequency-score.js` (zh + es) | the word write is floored at the entry's best cluster score, in SQL |

The invariant has no exceptions: every path applies it to every row (the validator-review
exemption went with the Approve/Flag system, removed 2026-12-20).

Referenced code: `server/scripts/backfill/shared/lib/senseClusters.js`
(`reconcileFrequencyScore`, `defaultClusterIndex`, `maxClusterScore`,
`clusterLeadGloss`, `isDisplayable`),
`server/scripts/backfill/shared/repair-frequency-score-drift.js`,
`server/scripts/backfill/{chinese,spanish}/backfill-cluster-definitions.js`,
`server/scripts/backfill/{chinese,spanish}/backfill-frequency-score.js`,
`server/__tests__/frequencyInvariant.test.ts`.

### Row invariants (the promotion contract)

The manifest (`shared/lib/requiredScripts.js`) proves every enrichment **step** ran at its
current version. It cannot prove the **columns** are usable. A step's stamp can stay
after its column was nulled by hand (the `/mark-discoverable` §A1.5 pronunciation fix
nulls `tone` and leaves the stamp). A column can keep a legacy shape. A pointer can name a
sense label that a later re-cluster removed. So a second gate reads the data itself:
`checkDetRowInvariants(row)` in
`server/scripts/backfill/shared/lib/detInvariants.js`, a pure function that returns
`{ code, message }[]`. zh only (Spanish is paused; see DEFERRED_WORK.md item 73).

**Where it gates.** Both places that set `discoverable = TRUE` on a zh row run it after
the manifest bar passes:

| Promoter | On a violation |
|---|---|
| `scripts/backfill/promote-discoverable.js` (`main`): the hourly PPE oracle cron's promotion step (`/oracle-backfill` §3b) and the `--limit` backlog sweep | Not promoted. Prints `✗ <word> (id N) — ⚠ CONTRACT VIOLATION, not promoted: <code>: <detail>; …` and counts it in the summary's `⚠ Contract violation (blocked)` total. The row stays `discoverable = FALSE`. Every later `--words` run or sweep re-checks it, so fixing the column is enough and nothing needs resetting. The check runs in JS and is not part of `readyPredicate`, so the sweep keeps re-selecting a blocked row (it uses up one of the `--limit` slots) until the row is fixed. |
| `scripts/backfill/run-lazy-enrichment.js` (`main`, the post-run re-read) | Same, for a `--words` run on a non-discoverable row. The runtime trigger (`LazyEnrichmentService`) only reaches rows that are already discoverable. |

An **already-discoverable** row is never un-promoted. Both scripts print
`⚠ CONTRACT VIOLATION` beside it, and repairing it is a separate data decision.

**The invariants** (codes are stable and greppable; every one is a rule stated elsewhere
in the docs):

| Code | Rule | Source |
|---|---|---|
| `boundForm` | word1 is not a phrase-bound base | `shared/lib/boundForms.js`, BOUND_FORM_WORDS.md |
| `tone.missing` | `tone` is a digit string `0–5` (`backfill-tones.js` → `extractTones`) | mark-discoverable §A3 |
| `numberedPinyin.missing` | non-empty | mark-discoverable §A3 |
| `difficulty.range` | integer 1–6 (also in promote's SQL bar) | `promote-discoverable.js` |
| `frequencyScore.range` | integer 1–5 | the scale above |
| `definitions.shape` | non-empty array of non-empty strings | DEFINITION_MAPPING.md #1 |
| `partsOfSpeech.shape` | non-empty, duplicate-free, every tag in `ALLOWED_POS_TAGS` (`shared/lib/posTags.js`) | mark-discoverable §A3 |
| `longDefinition.missing` / `.legacyShape` / `.elementShape` | a non-empty per-(sense, POS) array of `{sense, pos, definition}`. The pre-v14 per-POS object is still readable but is a legacy shape on a zh row | DEFINITION_MAPPING.md #5 |
| `longDefinitionCitations.shape` | an array of `{zh, en}`; `[]` is a decided answer | DEFINITION_MAPPING.md #5b |
| `exampleSentences.missing` / `.elementShape` | non-empty; each sentence has `foreignText`, `english` and a non-empty string `segments` array (pre-v4 `segmentGloss` sentences fail this) | EXAMPLE_SENTENCES.md |
| `exampleSentences.segmentsJoin` | `segments.join('') === foreignText` | EXAMPLE_SENTENCES.md |
| `wordForms.shape` | an object of strings; `{}` is a decided answer | mark-discoverable §A3 |
| `breakdown.shape` | multi-char only: a non-empty object, every key a character of word1, every value carrying a `definition` | BREAKDOWN_FEATURE_IMPLEMENTATION.md |
| `classifier.shape` | when `partsOfSpeech` has `noun` (the manifest's `nounPos`): an array of strings; `[]` is valid | manifest `when` |
| `components.shape` | single-char only: an array; `[]` means atomic | mark-discoverable §A3 |
| `definitionClusters.missing` / `.sense` / `.duplicateSense` / `.glosses` / `.frequencyScore` / `.reading` / `.pos` | the Data model above: non-empty; each `sense` non-empty and **unique**; `glosses` a non-empty string array; `frequencyScore` an integer 1–5 (null, "scoring failed", is a violation on a row about to ship); `reading` non-empty; `pos` null or a string array | § Data model |
| `frequencyInvariant` | word score == max cluster score, on every row (no exemption) | § The word/cluster frequency invariant |
| `longDefinition.orphanSense` | every element's `sense` is a cluster label (the join key) | DEFINITION_MAPPING.md #5 |
| `longDefinition.uncoveredSense` | every cluster has at least one element (`buildSlots` yields at least one slot per cluster) | `backfill-long-definitions.js` header |
| `exampleSentences.sense` | every sentence's generation-level `sense` is present and is, verbatim, one of the row's cluster labels | EXAMPLE_SENTENCES.md § `sense` |

**Considered and dropped.** These are not hard rules, so they are not checked:
- **Long-definition length (25–200).** `enforceMaxLen` writes its best attempt and flags it when it is still over.
- **Headword citations.** They are a `⚠ LONGDEF REVIEW` nit.
- **Cluster `pos` tags.** These are an open vocabulary: `proper noun`, `idiom`, `phrase` and `prefix` all appear, about 700 on dev.
- **Cluster `pos` ⊆ the row's `partsOfSpeech`.** About 1,900 dev clusters break this, and no doc requires it.
- **A cluster `reading` equal to `numberedPinyin`.** Neutral tones are written `zi` in one and `zi5` in the other, and heteronyms legitimately differ.
- **An exact partition of `definitions`.** Pruning and synthesized short glosses break it on purpose (§ Short lead gloss per sense).
- **At least 3 sentences.** That is a generation budget, not a rule.
- **NULL `breakdownElaboration`, `iconId`, `maxCharStrokeCount` or `superpositionGroups`.** All are documented as valid.

Cross-ROW drift (a component character's or segment's re-cluster) is the manifest's
`DRIFT_PROBES`' job. It is not covered here: this contract reads one row.

**Report.** `server/scripts/backfill/shared/check-det-invariants.js` is read-only. It runs
the same function over discoverable zh rows (or `--words=` / `--all`) and prints the
violating-row count for each code, with sample word1s. It also runs as the
`/mark-discoverable` §A4 verification. A dev run on 2026-12-20 scanned 28,759
discoverable rows (a moving subset) and found 1,330 with a violation:
`exampleSentences.sense` 1,249, `longDefinition.uncoveredSense` 68, `tone.missing` 15,
`longDefinitionCitations.shape` 11, `exampleSentences.elementShape` 9,
`longDefinition.legacyShape` 6. Every other code was 0.

Referenced code: `server/scripts/backfill/shared/lib/detInvariants.js`
(`checkDetRowInvariants`, `DET_INVARIANTS`, `DET_INVARIANT_COLUMNS`, `formatViolations`),
`server/scripts/backfill/promote-discoverable.js`,
`server/scripts/backfill/run-lazy-enrichment.js`,
`server/scripts/backfill/shared/check-det-invariants.js`,
`server/__tests__/detInvariants.test.ts`.

### Where the per-cluster `reading` surfaces — the display pinyin

Every surface that shows a **sense-resolved definition must show that sense's own
pinyin**. A heteronym's reading belongs to the sense, not the word: 过去 is `guò qù`
for "the past" and `guò qu` for the verb-directional suffix; 会 is `huì` for "can" and
`kuài` for "to reckon accounts". The entry-level `pronunciation` column can hold only
one of them, so a surface that resolves the gloss per sense but reads the column for
pinyin prints one sense's English over another sense's tones — wrong, and silent.

`resolveDisplayPronunciation` (`src/utils/definitionUtils.ts`) is the single resolver. Its
sense pick comes from `readingCluster`, which agrees with `resolveDisplayDefinition` about
which sense is showing whenever a picker exists:

1. **A picker exists** (`sortedSenseClusters`, ≥2 displayable clusters) → the chosen
   cluster's `reading`, converted from the stored NUMBERED form to the tone-MARKED form the
   app renders (`numberedToTonedPinyin`, `src/utils/textUtils.ts`). The client resolver's
   `senseIndexOverride` is an index into that same list, so the two sides cannot desync.
2. **No picker** (single cluster, or several clusters of which fewer than two are
   displayable) → the entry's PRIMARY reading: the highest-frequency cluster, preferring one
   that carries displayable English so a gloss-less particle sense cannot donate its reading
   to a real gloss's card.
3. **No cluster reading at all** — unclustered (the ~110k non-discoverable det rows), or
   Spanish (whose clusters carry `reading: null`) — or a reading whose **syllable count
   disagrees with the column** → the entry-level `pronunciation` column.

#### Why pinyin does NOT share the dd's `< 2` gate

`resolveDisplayDefinition` bails to `definitions[0]` when there is no real sense choice; the
pinyin resolver does not. The two fields have different fallbacks:

| | Fallback when there is no sense choice | Is the fallback trustworthy? |
|---|---|---|
| **dd** | `definitions[0]` | Yes — a curated, hand-ordered lead gloss. A genuinely different artifact, often the better string. Gate stays. |
| **pinyin** | `pronunciation` / `numberedPinyin` | No — the same fact stored twice, and this is the UNREVIEWED copy. Gate dropped. |

`backfill-cluster-definitions.js` seeds the model with the column as `primaryReading`,
instructs it to override that for genuine heteronyms, and writes back **only**
`definitionClusters` — it never writes the column. The column is therefore
upstream-of-review by construction and drift is permanent and one-directional: 重点 kept
`chóng diǎn` in its column long after its clusters were corrected to `zhòng diǎn`. Roughly
**74% of discoverable zh entries are single-cluster**, so gating pinyin on `< 2` would pin
most of the corpus to the unreviewed copy.

Measured on the 4,224 discoverable zh entries when this landed (2026-08-19): 97 readings
changed — 48 multi-cluster (真 heteronym corrections: 重点, 重重, 老子, 用人) and 49
single-cluster (tone digits the column had lost: 安定门 `an` → `ān`, 二林 `er` → `èr`). A
further 174 changed only in capitalization, the clusters capitalizing proper nouns
(`xī fāng` → `Xī fāng`) where the column is uniformly lowercase. Spanish is a no-op:
`reading` is always null there and the column is empty.

> ⚠️ The `pronunciation` column is not merely stale, it is partly **corrupt**: 2,414 zh rows
> (45 discoverable) hold a misplaced tone mark — `hoù`, `roù`, `yoù` — because the column was
> generated by `numberedToTonedSyllable` while that function omitted `o` from its
> mark-placement group (fixed 2026-08-19; see the note under Consumers). The clusters route
> around it for discoverable words, so no backfill was run.

**The narrated audio uses the same resolver** (fixed 2026-08-18). `useTTS.speak` passes
its pronunciation hint through to `CloudTTSProvider`, which sends it to Google TTS as an
SSML `<phoneme>` tag — so the hint genuinely decides **which reading is spoken**, and a
disagreement with the displayed pinyin is audible rather than cosmetic.

`speak` used to send the raw `entry.pronunciation` column while every card face rendered
`resolveDisplayPronunciation`. For a polyphone the two differ by construction: 和 shows
**huó** on its "to mix / blend" sense and was narrated **hé** from the headword column.
Reported from live play in a game, but it affected every surface with audio — the
games, the cdp (now td's card view), discover, and the flp. A learner hearing one syllable while reading
another has no way to know which is wrong, which is worse for a beginner than no audio.

`speak(entry, senseIndexOverride?)` now mirrors the resolver's own signature. The
override exists for a caller holding a **live** sense pick that has not yet round-tripped
to `entry.selectedSense` — the flp's picker moves `selectedSenseIndex` on tap, so
`FlashCardSection` narrates through a `speakWithSense` wrapper. Every surface without a
picker omits it and gets the persisted sense, which is what its face is showing anyway.
`prefetch` uses the resolver too, or it would warm a cache key nothing ever asks for (the
buffer is keyed on text + pinyin + voice). Pinned by
`src/__tests__/resolveDisplayPronunciation.test.ts`.

That syllable-count guard exists because cpcd zips syllables to characters positionally
(see [CPCD_PINYIN_SHIFT.md](./CPCD_PINYIN_SHIFT.md)): a mis-shaped cluster reading would
shift every character's pinyin one column over rather than fail loudly.

**Where it is applied.** The rule is: **if the clusters travel to the client, the client
resolves; if they stay server-side, the server resolves.** No surface reads the raw column.

Client — the flashcard face's `ChineseBlock` (which takes the live `selectedSenseIndex` so a
pick made this session shows immediately, exactly like the gloss), td's card view hero
(`TowerCardView`; the routed cdp's separate header block went with it on 2026-11-23), the eip header,
the game prompts (match speed, speed reading — whose word-round **spoken** hint
`speechPinyin` now uses the same resolved value as the printed one, `roundPrompt.ts`), the
breakdown tab's per-character pinyin (`src/utils/breakdownUtils.ts` → `getBreakdownItems`,
taking the host's `selectedSenseIndex`), and every surface rendering a raw dictionary search
result — `DictionaryEntryRow`, `IWLookupResults`, `CommunitySearchBar` (`EntryDesignsSection`),
Compare's slots (`features/flashcards/compare/CompareSlots.tsx`) and `VocabDisplayCard` (Reader).
`DictionaryDAL.mapRowToEntity` deliberately still ships the column in `pronunciation` (plus the
clusters), so a search result is resolved at the render site, not in the DAL.
Search hits found through a NON-default sense are the one exception to "default sense": the
search response carries `matchedSense`, and `DictionaryEntryRow`, `IWLookupResults` and
`CommunitySearchBar` resolve through `resolveSearchRowView` (`src/utils/definitionUtils.ts`),
which shows that sense's reading and leads with its dd — see
[DICTIONARY_NUMBERED_PINYIN_SEARCH.md](./DICTIONARY_NUMBERED_PINYIN_SEARCH.md) § "Sense matching".

Segments — a sentence segment with no sense tag (every Reader
document, an est segment the tagging pass did not label) falls back to the entry's **default**
sense reading through this same resolver, not to the column: `resolveSenseView` in
`server/dal/shared/segmentString.ts`, row 4 of the priority table in
[SEGMENT_DRILL_DOWN.md](./SEGMENT_DRILL_DOWN.md) § 3a. This is what makes 行行 in an untagged line
read `xíng xíng` (the top-scored "OK" sense) rather than the column's `háng`.

Server — the payloads that materialize a sense-resolved dd where the clusters do NOT travel,
via the twin `resolveDisplayPronunciation` in `server/utils/definitions.ts` (numbered→toned
via `server/utils/pinyinTones.ts`). In each, the clusters are selected purely to feed the
resolvers and are stripped before the row leaves the method, so no wire DTO carries them:

| Payload | Site | Sense pick |
|---|---|---|
| discover / sort cards (acp, QuickMark, Skipped) | `StarterPacksService._rowsToDiscoverCards` | default — no vet row exists yet |
| Study Challenge word cards | `StudyChallengeDAL` (`findCandidates` + stored-word display) | default |
| community feed designs | `CommunityLayoutDAL` (`feedSelect` → `normalize`) | the **design owner's** `selectedSense` |
| used-in list, pass 1 (saved words) | `VocabEntryDAL.findUsedInForCharacter` | the learner's `selectedSense` |
| used-in list, pass 2 (dictionary words) | same | default — no pick to honor, but the default branch still applies |
| Word Search word list | `OnDeckVocabService` | default |
| Word Search bonus words | `OnDeckVocabService` (`bonusWordsResult`) | default |
| synonyms metadata (st) | `DictionaryService.buildSynonymMetadata` | default |
| related-words list | `VocabEntryDAL.findRelatedBySharedCharacters` | learner's pick where saved |

**Audio.** Card TTS is sense-resolved on both halves of the cache key: `src/hooks/useTTS.ts`
(`speak`/`autoSpeak`/`prefetch`) passes `resolveDisplayPronunciation(entry[, senseIndex])`, and
the server-side prewarm `CardAudioService.prewarm` resolves through the server twin, so
the pre-warmed MP3 is the one the client asks for. (Example-sentence *segment* narration is
sense-correct via `segmentMetadata[seg].pronunciation`; see the est consumer row below.)


Referenced code: `src/utils/definitionUtils.ts` (`resolveDisplayPronunciation`,
`readingCluster`), `server/utils/definitions.ts` (server twins),
`server/services/StarterPacksService.ts` (`_rowsToDiscoverCards`),
`server/dal/implementations/StudyChallengeDAL.ts`,
`server/dal/implementations/CommunityLayoutDAL.ts` (`feedSelect`, `normalize`),
`src/features/deckTower/cardView/TowerCardView.tsx` (td's card view hero),
`src/__tests__/numberedToTonedPinyin.test.ts` (tone-mark placement),
`server/utils/pinyinTones.ts`
(numbered→toned + the `readingSyllableCount` shape guard; client twin
`src/utils/textUtils.ts`),
`src/features/flashcards/card/CardFace.tsx` (`ChineseBlock`, `selectedSenseIndex` prop),
`src/features/flashcards/FlashcardsLearnPage/InfoCardPanelBody.tsx`,
`src/components/MiniVocabCard.tsx`, `src/games/match-speed/MatchSpeedCard.tsx`,
`src/games/speed-reading/SpeedReadingPrompt.tsx`,
`server/dal/implementations/VocabEntryDAL.ts` (`findRelatedBySharedCharacters`,
words-containing-char), `server/services/OnDeckVocabService.ts` (Word Search inputs),
`src/__tests__/resolveDisplayPronunciation.test.ts`.

- Migrations: `database/migrations/90-add-definition-clusters-to-zh.sql` (zh),
  `database/migrations/123-es-word1-unique-clustered-senses.sql` (es — adds the
  column, merges the per-(pos,gender) rows into one row per `word1`, and seeds a
  mechanical cluster per merged row)
- Types: `DefinitionCluster` in `server/types/index.ts` and `src/types.ts`
  (added to the `DictionaryEntry` shape as `definitionClusters`).
- Display helper: `senseGrammarTag` in `src/utils/definitionUtils.ts` renders a
  cluster's `pos`/`gender` as a short tag ("n · m") for the picker's flat (es) path.

## Ownership: clusters vs. the flat `definitions`

`definitionClusters` is **additive metadata**. The flat `definitions` array
stays the contract for the ~40 downstream consumers (flashcards, dd,
segmentation) and remains **owned solely by**
`backfill-process-definitions-array.js`. The clusterer **never writes
`definitions`**.

The two intentionally diverge — `definitions` is **not** a strict flatten of
`definitionClusters`:
- `definitions` may carry a **synthetic short headline gloss** (e.g. 一下 →
  `"a bit; give it a try"`) that exists in no source cluster.
- a cluster may **prune** a low-value gloss (broken English / archaic) that
  `definitions` still lists.
- a cluster may carry a **synthesized short lead gloss for that sense** that is in no
  `definitions` element (see "Short lead gloss per sense").


## Pipeline

`server/scripts/backfill/chinese/backfill-cluster-definitions.js`, per entry:

| Stage | What | Code |
|---|---|---|
| **A — Split** | Sonnet (Opus on retry) partitions the entry's glosses into clusters **verbatim** — every input gloss lands in exactly one cluster; no add/rephrase/drop. Rules: **reading is a hard boundary** (never mix readings in a cluster); **one cluster = one meaning a learner learns as one thing**, decided by the **translation test** (v11 — see "Over-compaction" below); err toward *finer, precise* atomic senses (the merge pass consolidates). Validated by `validatePartition` (exact partition). | `backfill-cluster-definitions.js` (`CLUSTER_INSTRUCTIONS`, `callCluster`, `clusterEntry`, `validatePartition`) |
| **A.5 — Merge (opt-in `--merge-pass`)** | A second Sonnet call reviews Stage-A's candidate clusters and **consolidates over-similar ones**, leaning toward merging but never crossing a reading boundary and never fusing an incoherent grab-bag. It only **regroups** existing glosses, so the result is re-checked as an exact partition; on any error or validation failure it **keeps Stage A's clusters** (the merge must never lose a gloss). | `backfill-cluster-definitions.js` (`MERGE_INSTRUCTIONS`, `mergeClusters`, `mergeUser`) |
| **B — Order/prune within cluster** | Reuses the shared Pass-1/2 gloss-ordering pipeline per cluster (skips the API for ≤1-gloss clusters). Standalone-safe: Pass-1 also prunes broken/archaic glosses, so the clusterer runs on raw cedict glosses too. | `lib/orderGlosses.js` (`createGlossOrderer` → `pass1Sort`, `pass2Critique`) |
| **C — Score frequency** | Scores each cluster's conversation frequency 1–5 **independently** (会 "can"=5 vs "accounts"=1), identical rubric to the word-level scorer, plus the sense-mode-only polysemy lines. Since v10 the call also receives the cluster's `pos`, and a **grammatical-function sense** (classifier / measure word, particle, complement) is scored by how often speakers pick *this word* for that job, not by how common the job is — 回 "times/occurrences" yields to the default 次 (4); 个 is the default general classifier (5). | `lib/frequencyScore.js` (`createFrequencyScorer` → `scoreFrequency`, `POLYSEMY_GUIDELINE.sense`) |
| **C.5 — Tiebreak order** | Ranks the clusters that came back with the **same** `frequencyScore`, because array order is what every read-side sort uses to break a score tie (see "Ties" below). One call per entry that *has* a tie, none otherwise. The model is shown each tied cluster's `sense`, `glosses` and `pos` (pos since v10). Permutes tied clusters **within the slots they already occupy** — cross-band order is left to the read-side sort, and no `sense`, `glosses`, `pos` or score is edited. On any failure the original order is kept and a review note is printed. Skippable with `--no-tiebreak`. | `shared/lib/tiebreakOrder.js` (`createClusterTiebreaker` → `tiebreakClusterOrder`, `tieGroups`) |
| **C.6 — Short lead gloss** | On a multi-sense entry (≥2 displayable clusters), any cluster whose **displayed** lead (`ddt`, i.e. `stripParentheses(glosses[0])`) exceeds 20 chars gets ONE synthesized ≤20-char gloss **for that sense** placed first; the long source gloss stays right behind it. Runs after C/C.5 so neither scoring nor the tiebreak sees a synthesized gloss; skipped on `--rescore-only`. See "Short lead gloss per sense" below. | `shared/lib/senseShortGloss.js` (`createSenseShortGlosser` → `shortenLongLeads`) |
| **Grammatical-default check** | Review flag only — writes nothing, no API call. Prints a `⚠ CLUSTER REVIEW` line when the default sense is a grammatical-function sense (every `pos` ∈ particle/suffix/prefix/bound form/morpheme) or a hidden all-parenthetical sense outscores the default, unless the word is already on `ACP_EXCLUDED_WORDS`. See "Grammatical defaults" below. | `chinese/lib/grammaticalDefault.js` (`grammaticalDefaultNotes`, `isGrammaticalFunctionSense`) |

The clusterer then writes, in one transaction, `definitionClusters` plus the columns that
follow from them (the word-level `frequencyScore` invariant, `searchReadings`, and the
primary `pronunciation`/`numberedPinyin`/`tone`), carries renamed sense labels forward
(below), and stamps the run log.

### Renaming a sense: labels are carried forward

A cluster's `sense` label is an identity other data points at, and re-clustering can
rename it. Four stored values hold a label and resolve it by exact match:

| Pointer | Column | Breaks as |
|---|---|---|
| Example-sentence tags | `exampleSentences[*].senseDict[word]`, `.segmentOccurrenceTags[i].sense`, the host's own `.sense` | default pinyin + translation-matched gloss in the est (docs/EXAMPLE_SENTENCES.md § Stale sense labels) |
| Long-definition keys | the word's `longDefinition[*].sense` (one entry per sense × POS) | that sense's paragraph vanishes from the eip sense list |
| Learner sense picks | `vocabentries_zh."selectedSense"` | the learner's chosen sense silently resets to the default |
| Breakdown tags | `breakdown[char].sense` on compounds | a stale gloss in the bt |

Before the write, `buildSenseRenameMap` compares old and new clusters by **glosses** (which
partition the definitions): an old cluster whose glosses all landed in ONE new cluster was
renamed or merged, and `carryForwardSenseRenames` rewrites all four pointers to the new
label in the same transaction (stdout: `SENSE RENAMED <word>: "old" → "new" (counts)`). If
the glosses scattered across several new clusters, the old sense was **split** and no
single label is right for every pointer, so nothing is rewritten. The run prints
`⚠ SENSE SPLIT <word> (id=…)` and the drift probe `sentenceSenseOrphan` (requiredScripts.js)
re-plans the affected sentences for `backfill-example-sentences.js --reconcile`. When an old
cluster's glosses were all rewritten, the label-text rule `deterministicRemap` decides.
Every row's `longDefinition` keys are carried forward (there is no human-review exemption
since 2026-12-20). `--rescore-only` never renames, so it never triggers this.

Code: `server/scripts/backfill/chinese/lib/senseCarryForward.js`,
`server/scripts/backfill/chinese/lib/sentenceSenseOrphans.js`; tests in
`server/scripts/backfill/chinese/lib/senseLabels.test.mjs`.

### Short lead gloss per sense

**Why.** Step 4 (`backfill-process-definitions-array.js`) keeps `definitions[0]` ≤20
chars (`MAX_FIRST_GLOSS_LEN`) by prepending a synthesized gloss, but once an entry has
≥2 displayable clusters the dd is `ddt(cluster)`, not `definitions[0]` — and Stages A/B
copy and re-sort source glosses with no length rule. The step-4 gloss was sorted behind
the long one (工事 "military fortifications"), landed in another sense (上火), or was
never generated for non-default senses at all. The 2026-11-03 dev audit found 1,621 zh /
449 es cluster leads over 20 displayed chars.

**Rule.** For every cluster of a multi-sense entry whose displayed lead is >20 chars, a
model writes one gloss for **that sense** (the step-4 prompt re-scoped from "the word's
most common meaning" to "this sense", which is what keeps sibling senses from all getting
the word's headline). Validation: ≤20 chars, no `()`/`[]`, no ellipsis, no `;` (a semicolon is the source's
gloss delimiter, so "a; b" is two glosses, not one headline — added 2026-11-10 after a PPE
audit found 84 discoverable zh leads like "to keep on; continue"), and not identical
to another sense's headline (the sense picker would show two identical rows). A rejected
answer is fed back with its reason (models miscount characters, so a blind retry returns
the same 21-char answer); attempts are Sonnet → Sonnet with feedback → Opus with feedback.
If the model returns a gloss the cluster already holds, that gloss is **moved** first
instead of duplicated. Labels, scores, readings and cluster order never change.

**Provenance.** A synthesized gloss is a non-source string inside `glosses`, so a
cluster is no longer a subset of `definitions` (it already wasn't a strict partition after
Stage B pruning — see "Ownership"). Nothing marks which gloss was synthesized; the
`⚠ SHORT GLOSS REVIEW` stdout line is the only record. zh re-clustering reads
`definitions` and so drops and regenerates it; **es re-clustering seeds from the stored
clusters** (`buildSenseInput`), so from then on the synthesized gloss is treated as a
source gloss.

**Materialized copies.** `breakdown[char].definition` on multi-char zh words is a frozen
copy of the tagged cluster's lead (`backfill-breakdown-senses.js` → `clusterLeadGloss`),
so changing a character's cluster lead leaves those stale until refreshed. Every other dd
consumer (est segment defs, `ddCollisionKey`, Word Search) resolves at read time; icons
key off `definitions[0]`.

**Both clusterers** run it on every new clustering (zh Stage C.6; es just before
`writeClusters`). **zh** rows clustered before it existed were repaired in place on dev
(2026-11-03) by `server/scripts/backfill/shared/patch-long-cluster-glosses.js --lang=zh`,
which also refreshes the affected `breakdown[char].definition` values (2,273 on dev):
1,605 short glosses placed, 1,621 → 16 long leads. The 16 left are rare non-default
senses where every attempt stayed over 20 chars (e.g. 雅量 "high drinking capacity"); they
print as `FAILED` review lines and are retried by any later run. **es has not been
patched** (Spanish is paused — DEFERRED_WORK.md item 33). **PPE was patched 2026-11-04**
(zh, after `chinese/patch-classifier-senses.js`): 1,606 glosses placed on 1,418 entries, 2,400
breakdown definitions refreshed, 30 clusters left `FAILED` (log on PPE:
`~/deploy-logs/long-glosses-2026-11-04.log`). The
repair was done deliberately **without** a `SCRIPT_VERSION` bump on either clusterer,
because a bump marks the corpus stale and a `--stale` run would re-partition it and
re-mint sense labels.

**The attempt loop is shared with step 4.** `askShortGloss` (same module) runs up to four
attempts (Sonnet ×3, then Opus). Each retry carries the previous answer and its exact
overrun ("27 characters; remove at least 7"), because models miscount characters and a
blind retry returns the same 21-char answer. It parses the FIRST `{…}` in a reply,
non-greedily. Step 4's word-level `generateShortGloss` (`chinese/lib/orderGlosses.js`) uses
the same loop with its own unchanged prompt. Since 2026-11-03 step 4 also leaves a row
**unstamped** when every attempt fails, so the planner retries it instead of treating the
failure as done.

Code: `server/scripts/backfill/shared/lib/senseShortGloss.js` (`needsShortGloss`,
`createSenseShortGlosser`, `withShortGlossFirst`, `validateShortGloss`,
`MAX_SENSE_GLOSS_LEN`), `server/scripts/backfill/shared/patch-long-cluster-glosses.js`,
`chinese/backfill-cluster-definitions.js` (Stage C.6), `spanish/backfill-cluster-definitions.js`
(`run`). The 20-char budget is duplicated in `chinese/lib/orderGlosses.js` and
`spanish/backfill-process-definitions-array.js` (`MAX_FIRST_GLOSS_LEN`); change all three together.

Stage A's model is overridable for A/B testing via the `CLUSTER_MODEL` env var
(defaults to Sonnet; e.g. `CLUSTER_MODEL=claude-opus-4-8` runs the whole split on
Opus). The Opus retry escalation is independent of this.

### Ties: why array order is a ranking, not an accident

Every read path orders a word's senses with the **same** comparator — highest
`frequencyScore` first, nulls last — in three twins that must stay in lockstep:
`sortedSenseClusters` (`src/utils/definitionUtils.ts`), `resolveSelectedCluster`
(`server/utils/definitions.ts`) and `defaultClusterIndex`
(`server/scripts/backfill/shared/lib/senseClusters.js`). The comparator returns 0 for two
clusters sharing a score, and all three sorts are **stable**, so a tie falls through to the
order of the stored `definitionClusters` array. Index 0 of that sorted list is the sense the
card shows as its dd and the one the picker **stars**, so a tie at the top score is not a
cosmetic question — it picks the default sense.

Ties are structural, not rare. The 1–5 scale is coarse **on purpose** (it asks how much a
sense would stand out, not how often it occurs), and Stage C scores each cluster in an
**independent** call that never sees its siblings — so it cannot break its own ties even in
principle. Before v6, when the scorer was accidentally scoring the *headword* for every
cluster, 39.4% of clustered discoverable entries had their default decided this way; v6 cut
the rate but not the mechanism.

**Stage C.5 is the missing comparison** (added 2026-08-28, zh `SCRIPT_VERSION` 9). It shows
one model every cluster that landed on the same band and asks only which of them a learner
meets first — the marginal difference the 1–5 scale was too coarse to record. Its rubric:
everyday concrete usage over figurative; a sense that stands alone as a word over one that
only lives inside fixed compounds; broader coverage over a narrow/domain sense; plain modern
usage over formal, regional or dated. The score is an **input** there and never an output —
the model is explicitly forbidden to re-score, so a "this is really more common" judgement
comes out as an order, not as a band change.

**Core meaning before grammatical function** (rule 3, zh `SCRIPT_VERSION` 10). When a tie
pits a content sense (verb / noun / adjective) against a grammatical-function sense
(classifier, particle, complement — a sense that only counts, links or marks), the content
sense ranks first, even if the function use is heard as often. **Exception:** a word
overwhelmingly learned *as* the function word keeps the function sense first (个, 了, 的,
把). The single test behind both halves: *if a learner could know only one of these senses,
which would they say the word means?* Motivating case: on PPE, 回 starred "classifier for
times/occurrences" over "to go back / return" (both 5, v9). A 2026-09-13 audit found it was
the only discoverable zh word where a classifier won a top-score tie against a content
sense. The 8 words that star a classifier *without* a tie (位, 台, 本, 一头, the metric
units) were judged correct. v10 attacks the case from both ends: Stage C's grammatical-function
line keeps the tie from forming, and rule 3 settles it when one forms anyway.

What C.5 may change is deliberately narrow: **only** the relative order of clusters that
already share a score, and only among the array slots those clusters already occupy.
Cross-band order stays owned by the read-side sort (two opinions about it would be one too
many), and non-displayable clusters are excluded from every tie group since the picker drops
them before it sorts. Because nothing but order changes, C.5 can never orphan a
`vet.selectedSense` label, a per-sense `longDefinition` key or an est sentence tag — all of
which address a cluster **by label**. That is also why `--rescore-only` runs it: a re-score
produces exactly the ties C.5 exists to settle.

Spanish does the same job **inline** rather than as a separate pass (`CLUSTER_RULES` rule 7,
`spanish/backfill-cluster-definitions.js`, `SCRIPT_VERSION` 4): its single generate call
already sees every cluster *and* assigns every score, so it can emit the clusters in ranked
order directly. The zh scorer's per-cluster isolation is what forces zh to pay for an extra
call.

es v4 mirrors rule 3 through the same "which sense would a learner say it means" test, but
**deliberately with the exception side carrying the examples**. Spanish function words are
usually learned *as* their function: a flat "content before function" rule would star
*sobre* "envelope" over "on", *como* "I eat" over "like", *bajo* "short" over "under". es has
no `--rescore-only`, so re-running it re-generates clusters and can re-mint `sense` labels —
heal selectively (`--words=`) rather than draining the whole corpus.

### Shared cores (one source of truth)

The ordering and register logic were extracted out of the two standalone
backfills into `lib/` so the clusterer reuses them verbatim rather than
re-implementing the prompts:

- `lib/orderGlosses.js` — Pass-1 reorder/prune prompt, Pass-2 critic, short-gloss
  synthesis, the parenthetical/validation helpers, and `createGlossOrderer`.
  Imported by `backfill-process-definitions-array.js` (flat array) and
  `backfill-cluster-definitions.js` (per cluster).
- `lib/frequencyScore.js` — the `SCALE_AND_GUIDELINES` rubric, `SCORE_LABELS`,
  and `createFrequencyScorer`. Imported by `backfill-frequency-score.js`
  (word level) and `backfill-cluster-definitions.js` (per cluster).

## Running

```bash
# discoverable, not-yet-clustered entries
docker exec cow-backend npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js
docker exec cow-backend npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --all        # all zh
docker exec cow-backend npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --force      # re-cluster
docker exec cow-backend npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --words=会,中  # specific words
docker exec cow-backend npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --spot-check  # 5 entries, NO writes, verbose
docker exec cow-backend npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --merge-pass  # Stage A.5: consolidate over-fine clusters
docker exec cow-backend npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --no-critic   # skip the Stage B critic
docker exec cow-backend npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --no-tiebreak # skip the Stage C.5 tied-sense ordering
docker exec cow-backend npx tsx scripts/backfill/chinese/backfill-cluster-definitions.js --rescore-only # Stage C only: re-score, keep the partition
```

### ⚠ After a scoring-only `SCRIPT_VERSION` bump, use `--rescore-only`, never `--stale`

A version bump marks every row stale, so `--stale` is the reflex — and it is the wrong
flag here. `--stale` re-runs the WHOLE pipeline (Stage A split → B critic → A.5 merge),
which **repartitions senses and mints new `sense` labels**. Labels are addresses:
`vet.selectedSense` (the learner's saved sense choice), `longDefinition`'s per-sense
keying and the est sentences' `sense` tags all resolve a cluster BY LABEL, and an
unmatched label silently falls back to the default sense. A learner who picked one
sense of 会 would be moved off it.

`--rescore-only` runs Stage C alone: same clusters, same labels, new numbers. Use it
whenever only the frequency rubric changed — as it did on 2026-08-28, when the scale's
axis was re-pointed (see [DEFINITION_MAPPING.md](./DEFINITION_MAPPING.md) §
`frequencyScore`). The same distinction applies to the lazy-enrichment bulk drain,
which spawns steps with `--stale`: see
[DISCOVER_LAZY_ENRICHMENT.md](./DISCOVER_LAZY_ENRICHMENT.md) § 5.

**Every entry with ≥1 definition is clustered — single-gloss words included** (they
become a trivial one-cluster array, never left NULL). There is no `definitions > 1`
gate: downstream consumers key on `definitionClusters IS NULL`, so leaving
single-gloss words unclustered would wrongly read as "not processed".

**Single-definition fast path (zero API calls).** A one-definition entry skips *every*
model call (Stage A/A.5/B/C) and is built locally: the lone definition is used verbatim
as both the cluster's `sense` label and its only gloss, with `reading` = the row's
primary reading. `pos` and `frequencyScore` are **copied from the word-level columns**
(`partsOfSpeech`, `frequencyScore`) rather than re-derived — for a single-sense word
the word-level values already describe that one sense, so no API call is needed. Both
fall back to `null` if their column isn't populated at clustering time, so in the
mark-discoverable pipeline **`backfill-parts-of-speech` and `backfill-frequency-score`
must run before clustering** (the pipeline is ordered accordingly). So a bulk `--all`
run is cheap for the single-gloss majority and only spends tokens on genuinely
polysemous (`≥2`-definition) entries. Trade-off: the `sense` is the raw source gloss,
not a model-cleaned label (e.g. 米饭 → `"(cooked) rice"`, not `"cooked rice"`).
Code: the `definitions.length === 1` branch in `run()`.

It runs in the mark-discoverable §A pipeline **before `backfill-example-sentences`**,
which now reads `definitionClusters` to tag each example sentence with the exact
`sense` it demonstrates (and skips any row that isn't clustered yet). Uncertainty
is surfaced via the `⚠ CLUSTER REVIEW` stdout lines described above (no file) — a
wrong cluster/reading here also propagates a wrong `sense` into the example
sentences downstream.

### Over-compaction: the translation test (zh v11, es v5)

A cluster is shown to the learner as ONE line under its `sense` label, so a gloss the
label does not describe is effectively hidden. Until zh v10 / es v4 the prompts grouped
by **shared origin** — zh Stage A's system line said "each cluster one origin-sense (a
prototype and its extensions)", rule 3 kept "one underlying image applied in a slightly
different frame" together, the A.5 merge rule said "a clear thread of relation is
enough", and the 会 worked example *taught* two bad merges (can + likely-to, meeting +
association). The result was senses like 开 "to open" holding *to turn on | to operate |
(of vehicles) to start | to boil | to write out (a prescription)*.

The rule now (zh `CLUSTER_INSTRUCTIONS` rule 3 + `MERGE_INSTRUCTIONS` rule 3; es
`CLUSTER_RULES` rule 3, shared by generator, validator and regenerator):

- **Translation test.** Take a natural sentence using the word in the gloss's meaning:
  would you translate the word there with the cluster's label? If not, it is a
  different cluster — even when the meanings are historically related.
- **Keep together:** synonyms/paraphrases of one idea; the same idea in different parts
  of speech (结 *to tie | knot*, 会 *meeting | to meet*); domain/scope variants of one idea.
- **Split:** a different action or use (开, 见 see/meet, 管 manage/care about), ability vs
  probability (会/能), space vs time (中间), event vs organization (meeting vs
  association), different question words (怎么 how/why), positive vs negative evaluation
  (意见), a grammatical use vs the content meaning (一些 "slightly …er").
- **Label check:** a label that has to join two different ideas with "/" ("to see / meet")
  means the cluster is two clusters.

**The 2026-10-29 audit.** Every discoverable sense with 3+ glosses (3,179) was reviewed
against this rule; 118 senses on 114 headwords (93 zh, 21 es) were flagged. The headword
list is `server/scripts/backfill/shared/cluster-overcompaction-2026-10-29.json`. Known
limit: the partition rule forbids splitting a gloss's TEXT, so a single gloss that packs
two meanings (和 "and; with; sum", 工夫 "time; effort") cannot be fixed by re-clustering.

**Targeted re-run, not `--stale` on the corpus.** The bump re-stamps every row the audit
did NOT flag (`server/scripts/backfill/shared/restamp-cluster-version.js`: rows stamped at
exactly the previous version, discoverable, word1 not in the audit list → `version` raised,
`restampedFrom` recorded, `ranAt` kept), so the planners see only the flagged rows as
pending. Re-clustering mints new labels, which is acceptable on those rows only because
no learner had a `selectedSense` on any of them at audit time; their label-keyed
dependents (long definitions, est `sense`/`senseDict` tags, breakdown sense labels) must
be re-checked after the re-run.

## The Spanish clusterer

`server/scripts/backfill/spanish/backfill-cluster-definitions.js` — **step 6** of the
mark-discoverable §B3 pipeline, where it replaced `backfill-parts-of-speech.js`. The
canonical order is `REQUIRED_SCRIPTS_ES` in
`server/scripts/backfill/shared/lib/requiredScripts.js`.

> ⚠️ **`spanish/backfill-process-definitions-array.js` MUST run before the clusterer.**
> `checkShape` (below) enforces an exact partition of `definitions`, and process-defs
> re-orders and *prunes* that array — clustering first leaves the stored partition
> pointing at glosses the row no longer has. This matches zh, where process-defs is
> manifest step 4 and clustering step 10.
>
> For es there is a second, stronger reason: process-defs also **splits comma-joined
> synonym runs** (docs/DEFINITION_MAPPING.md, "Step 4, Spanish only"). Cluster first and
> every cluster gloss is a whole synonym list — `abrir`'s partition would contain
> `"to open, open up"` rather than `"to open"` and `"to open up"` — which then propagates
> into `ddt` (the per-cluster dd) and into the sense labels that `longDefinition` and
> `exampleSentences` join on.
>
> One deliberate zh/es divergence sits next to it: zh's single-gloss fast path *copies*
> the word-level `partsOfSpeech`/`frequencyScore` onto the lone cluster, so zh hard-requires
> those steps first. The es fast path writes `frequencyScore: null` and lets the word-level
> column own it, so es has no such dependency — `frequency-score` is ordered ahead of
> clustering only to keep the two pipelines the same shape.

```bash
docker exec cow-backend npx tsx scripts/backfill/spanish/backfill-cluster-definitions.js               # discoverable, never AI-clustered
docker exec cow-backend npx tsx scripts/backfill/spanish/backfill-cluster-definitions.js --force       # re-cluster
docker exec cow-backend npx tsx scripts/backfill/spanish/backfill-cluster-definitions.js --words=cura,perro
docker exec cow-backend npx tsx scripts/backfill/spanish/backfill-cluster-definitions.js --dry-run     # print clusters, write nothing
docker exec cow-backend npx tsx scripts/backfill/spanish/backfill-cluster-definitions.js --spot-check  # first 5 words, implies --dry-run
```

**Shape: one generation call, not zh's four stages.** Where the Chinese clusterer
runs split → merge → order → score as separate passes, the Spanish one asks a single
Opus call for the finished clusters (labels, pos/gender, gloss order, and per-cluster
`frequencyScore` together), then has a Sonnet reviewer accept-or-critique it, with one
Opus regeneration on rejection. It can do this because Spanish starts from a much
stronger prior: Wiktionary already tagged every gloss with its pos and gender, so the
model is *checking and refining* a partition rather than discovering one from a flat
list. `checkShape` still enforces an EXACT PARTITION (every source gloss used once,
verbatim, none invented or dropped) deterministically, before any model judges quality.

| Stage | What | Code |
|---|---|---|
| **Generate** | Opus partitions the entry's glosses into clusters, labels each sense, assigns pos/gender, orders glosses within the cluster, scores each cluster's conversation frequency 1–5, **and emits the clusters most- to least-common** — rule 7, with same-score ties ordered by the marginal difference the 1–5 scale cannot record (and, since v4, a content-vs-grammatical-function tie settled by which sense a learner would say the word *means*), because array order is what breaks a tie on read (see "Ties" above). This is zh's Stage C.5 done inline; one call sees every cluster and its score, so es needs no separate pass. | `generateClusters`, `CLUSTER_RULES` |
| **Check** | Deterministic: exact partition, unique sense labels, score range. No API call. | `checkShape` |
| **Review** | Sonnet judges *quality* only — mixed meanings, mergeable duplicates, violated pos/gender boundaries, a wrong lead gloss, an implausible score, **and a cluster order that would star the wrong default sense**. | `validateClusters` |
| **Retry** | Opus regenerates against the critique; if the retry fails the partition check, the first (mechanically valid) attempt is kept — a rejected retry must never lose a gloss. | `regenerateClusters`, `runPipeline` |
| **Short lead gloss** | Same step as zh Stage C.6, after the partition check: a multi-sense entry's cluster with a displayed lead >20 chars gets a synthesized ≤20-char gloss for that sense placed first. | `shared/lib/senseShortGloss.js` |

**Seeded clusters are input, not output.** Migration 123 wrote a *mechanical* cluster
per merged row for the 9,087 multi-row words, carrying Wiktionary's pos/gender. Those
are fed to the model as the source senses. Because a seeded row is already non-NULL,
the "already clustered?" gate can't be `definitionClusters IS NULL` — it is instead
`enrichmentLog ? 'spanish/backfill-cluster-definitions'`, i.e. *has this script ever
stamped this row*. The migration deliberately did not stamp.

**Single-gloss fast path (zero API calls)**, same idea as zh: the lone gloss becomes
both the label and the only gloss, `frequencyScore` left NULL for the word-level scorer.

**It only ever UPDATEs `definitionClusters` + `partsOfSpeech` on one row.** No INSERT,
no DELETE, no discoverable-toggling — all of which its predecessor did, because senses
were rows. And like zh it never writes `definitions`.

## Consumers

`definitionClusters` is additive metadata; its downstream readers:

| Consumer | Uses | Code |
|---|---|---|
| **Example sentences** (est) — generation | The list of `sense` labels + per-cluster `frequencyScore`, to tag each generated sentence with the target-word sense it demonstrates and to steer coverage toward every register-4/5 sense. | `server/scripts/backfill/chinese/backfill-example-sentences.js` (`buildSenseContext`) — see [EXAMPLE_SENTENCES.md](./EXAMPLE_SENTENCES.md) |
| **Example sentences** (est) — per-segment tagging | Each segment's own cluster labels are offered to the tagging pass, which writes a `senseDict[segment]` label; at read time the matching cluster supplies **both** that segment's displayed dd (`ddt(cluster)`) **and** its pronunciation (`cluster.reading`, tone-marked) — so a heteronym in a sentence reads as the sense the sentence uses (会 = kuài in "to reckon accounts"), including in TTS narration. | `backfill-example-sentences.js` (`tagSentenceSegments`), `server/dal/shared/segmentString.ts` (`buildSegmentMetadata`, `senseReading`), `server/utils/pinyinTones.ts` |
| **sense-picker** (shared `SensePicker`) | **Look (owner's calls, 2026-11-21):** the resting chip is a small WHITE outlined pill (1px `COLORS.border`, an ink ring while open). The open sheet is white (16px corners, 1px `COLORS.border` outline, `SHADOW.lifted`, a short Fade) with **tinted reading bands**: each reading's pinyin sits in a full-width `COLORS.grey` band (`READING_BAND_FILL`, plate print) that labels its group and divides it from the previous one. (The band was `COLORS.header` until 2026-12-17; that grey is nearly identical to the selected row's fill on white, so a selected first row merged with its band. Keep the band visibly darker than the selected row; `cardBeige` was rejected the same day.) **The senses are never divided from each other** — only the reading groups are. No sheet header. Tried and rejected the same day: a card-stock slip sheet (too dark), a chip debossed into the card's beige panel (did not read as a control), and an index-card sheet with rules under every sense. The sheet has **no count and no "commonality" column label** (both dropped for room); each row keeps its meter. **Placement is clamped to the phone frame** (`frameAnchorPosition`, via `anchorPosition` + `frameOverlayHost`): MUI's own clamp is window-relative, so on desktop the sheet used to hang off the 402px phone card; it is now centred under the chip, clamped into the frame with a 12px margin, flipped above the chip when room below is short, and height-capped to the room left. **Two states, one component (redesigned 2026-08-24, artboards 19–25).** RESTING (`.ssel`) is a small pill carrying a counter and a triangle — `1/9` — beside or below the gloss. It replaced a bare triangle, which said "there is a control here" and nothing else; the counter says the two things a learner needs at rest (this word has nine meanings; you are on the first), which is what lets a set-and-forget control be this small and stop asking for attention on a word whose sense is settled. OPEN (`.ssheet`) lifts a compact sheet showing EVERY sense at once, so the choice is made by COMPARING in one look rather than by paging; it closes on the pick. **The showing sense gets a light highlight** (owner's call, 2026-12-13): its row is filled with a light grey, `COLORS.rowHoverBg` (`SELECTED_SENSE_FILL`), weight unchanged (a yellow `COLORS.yelTint` was tried and rejected the same day). (History: it was bold on a `COLORS.background` fill until 2026-11-21, then unstyled until 2026-12-13.) Still a MUI `Menu` underneath the restyle — the portal, anchor tracking, outside-tap dismiss and focus trap are exactly what a sheet lifted off a chip inside a draggable card needs, and hand-rolling them on a gesture-heavy surface would be three bugs. Mounted by the flp / td card view card face (`EnglishBlock`) only. **The eip does not mount it (since 2026-10-29)**: its header shows one dd (the chosen sense's, else the default's), and every sense is listed (never picked from — a sense whose reading differs from the headword's prints it inline at the end of its entry, and a tap on a sense's text opens a popup with its commonality meter; 2026-11-10, docs/SHELF_REDESIGN.md § 7b) as a numbered "Other Translations" list (two columns, column-major, from 5 senses up) at the top of its Definition tab (`EipSenseList`, 2026-11-05 — it replaced a dot-separated list in the header; numbered two-column since 2026-11-07), built by the shared `buildSenseSegments` in `src/components/senseListSegments.tsx` (also used by Memory Map's prompt since 2026-11-04, through `SwipeableTwoLineText`), the chosen sense underlined (`senseSelectedUnderlineSx`) — **only when the host passes a `selectedSenseIndex`** (2026-11-05): `EipSheet` (Dictionary page, acp, Immersive World) passes one only for an entry carrying a persisted `selectedSense`, so a det entry or an unpicked card shows no underline, since it would only repeat the star (`buildSenseSegments` takes `null`) — and the same STARRED senses (dark blue `COLORS.senseStarInk` on both surfaces since 2026-12-13; text-coloured before) — built from the same `sortedSenseClusters` order and `ddt` labels, so the two surfaces still name the senses identically. A pick is made on the card face; the open eip follows it via `useEipTabs.syncEntry`. It self-hides when the entry has no real choice. `ddt(cluster)` renders each cluster as a display string in the dropdown. **zh — sectioned by `reading`**: one `ListSubheader` per distinct pinyin, tone-marked via `numberedToTonedPinyin` and per-syllable tone-colored via `getToneColor`, preserving the frequency sort within each section. **Stars (2026-11-05)**: a row is starred when it is the global default (index 0, always starred) OR its cluster `frequencyScore` is 4–5 (`STARRED_SENSE_MIN_COMMONALITY`). The predicate is the shared `isStarredSense`, used by this picker and by `buildSenseSegments`, so every star surface stars the same senses; the star therefore means "default or very common". **es — flat list**: `senseSections` returns null when no cluster carries a reading (sectioning would emit one meaningless "—" heading over the whole list), so each row renders instead with its own `senseGrammarTag` ("n · m") to carry the disambiguation. Both paths render through the same `renderSenseItem` so selection/star/stop-propagation can't drift apart. **Front/question side censors the readings**: on flp Side 1 (English question side) `EnglishBlock` is passed `censorReadings`, which replaces each pinyin heading with a fixed run of black redaction bars (`RedactedReading`, 2026-11-21; it replaced "-pinyin N-" ordinal labels) — the SAME bars for every section, since sizing them to the reading would leak its syllable count. The grouping still tells the learner which senses share a reading, but the pronunciation and tones (the answer they are supposed to produce) are not leaked. The back/answer side, td's card view, and the community card view leave the prop off and show real tone-colored pinyin. The clusters are ordered by the shared `sortedSenseClusters(entry)` helper (highest frequency first) — the single source of truth both the picker and the persistence layer address. That helper also decides *which* clusters are offered at all: clusters with no displayable English are dropped and the picker is suppressed entirely below two survivors (see "Displayable clusters" below). **Each row carries a commonality meter**: the cluster's own `frequencyScore` renders as an 8px-glyph `CommonalityMeter` trailing the label (`COLORS.onSurface` filled / `COLORS.border` empty), the same meter the eip shows at full size. It is needed because the zh path re-groups by reading, so menu order is not globally frequency-sorted. A cluster whose score is null renders no meter (rather than five hollow dots, which would read as "score 0"). Unlabelled since 2026-11-21 — the column label was dropped for room. **Layout on the card face**: the trigger is out of flow, so the gloss centers and wraps as if it did not exist. `useSenseChipPlacement` then puts it right of the gloss when it fits inside the card's content boundary (the printed panel on Deck Tower stock), and otherwise centered below it (`CardFace.tsx` → `EnglishBlock`). `useShrinkWrapWrappedText` narrows a wrapped gloss to its balanced width first, so that check reads the lines' real width. | `src/utils/definitionUtils.ts` (`ddt`, `senseGrammarTag`, `sortedSenseClusters`, `isStarredSense`, `STARRED_SENSE_MIN_COMMONALITY`), `src/features/flashcards/card/SensePicker.tsx` (`senseSections`, `renderSenseItem`, `frameAnchorPosition`, `RedactedReading`, `READING_BAND_FILL`, `SELECTED_SENSE_FILL`), `src/components/overlayHost.ts` (`frameOverlayHost`), `src/features/flashcards/card/CardFace.tsx` (`EnglishBlock` — mounts it), `src/features/flashcards/card/useShrinkWrapWrappedText.ts`, `src/features/flashcards/card/useSenseChipPlacement.ts`, `src/features/flashcards/FlashcardsLearnPage/EipSenseList.tsx` (the eip's sense list, not the picker), `src/components/senseListSegments.tsx` (`buildSenseSegments`, `SENSE_STAR_SIZE`/`SENSE_STAR_GAP`), `src/components/SwipeableTwoLineText.tsx` (`TwoLineSegment`), `src/components/ScoreMeters.tsx` (`CommonalityMeter`), `src/utils/textUtils.ts` (`numberedToTonedPinyin`), `src/utils/toneColors.ts` (`getToneColor`) |
| **Long definition** (eip Definition tab) | The unit of generation is the cluster × POS pair: `backfill-long-definitions.js` writes one `longDefinition` entry per (cluster, part of speech), keyed by the cluster's `sense` label — a cluster whose `pos` lists several roles gets one definition per role, since the roles carry different meanings (docs/DEFINITION_MAPPING.md #5). `buildSlots` does the expansion; a cluster with no `pos` of its own yields one slot whose POS the model picks from the word-level `partsOfSpeech`. At read time the learner sees only the sense their card is on — resolved server-side by `resolveLongDefinition` and client-side (following the optimistic sense picker, no refetch) by `resolveLongDefinitionForSense`, both using the same sorted-cluster + `selectedSense` pick as dd. A re-clustering that changes a `sense` label orphans that sense's definition until the backfill re-runs (readers fall back to the default sense). | `server/scripts/backfill/chinese/backfill-long-definitions.js`; `server/utils/definitions.ts` (`resolveLongDefinition`, `resolveSelectedCluster`, `longDefToDisplayString`); `server/dal/implementations/DictionaryDAL.ts` (`enrichLongDefinitionMetadataBatch` — ships every sense as `longDefinitionSenses`); `src/utils/definitionUtils.ts` (`resolveLongDefinitionForSense`); `src/features/flashcards/FlashcardsLearnPage/InfoCardPanelBody.tsx` |
| **Character breakdown** (bt tab + Word Search) | Each component character's *context-correct* gloss = the char's cluster keyed by `breakdown[char].sense` (the label written by `backfill-breakdown-senses.js`), rendered via `ddt`. The breakdown tab reads the materialized `breakdown[char].definition`; Word Search re-resolves it live at grid build via `resolveSenseGloss`. Both surface the **same dd**. | `server/utils/definitions.ts` (`resolveSenseGloss`); `server/services/OnDeckVocabService.ts` (`getWordSearchGrid`); `src/utils/breakdownUtils.ts` — see [BREAKDOWN_FEATURE_IMPLEMENTATION.md](./BREAKDOWN_FEATURE_IMPLEMENTATION.md) §5b, [WORD_SEARCH_GAME.md](./WORD_SEARCH_GAME.md) §2/§4 |
| **Per-account sense selection** (`selectedSense`, migration 99) | The learner's chosen sense is persisted **per user per word** so it survives reloads/re-promotion. Stored as the cluster's `sense` LABEL (not an index) so it's stable across re-clustering/re-scoring; resolved back to a sorted index on read (falls back to the default/starred sense if the label no longer matches). Only the card face's picker makes a pick (flp card face, td's card view hero), and both **persist** it. The eip header is display-only (2026-10-29), so an eip tab drilled into a word (on any host, td's card view's trail included) shows the requester's saved sense (or the default) and cannot change it. The index→label conversion is the shared `senseLabelForIndex` helper, so every host stores index 0 as NULL. **Every dd surface READS the pick**, via `resolveDisplayDefinition` — see [DEFINITION_MAPPING.md](./DEFINITION_MAPPING.md) form #3 for the full call-site list. Payloads that flatten dd to a plain string server-side (word-search word list, related words, used-in pass 1) resolve it with the server twin in `server/utils/definitions.ts`. An **open eip follows a pick made on the card underneath it**: entry tabs hold a snapshot, so the flp re-seeds the matching tab via `useEipTabs.syncEntry` whenever `selectedSense` changes — and `syncEntry` re-derives the tab's own `selectedSenseIndex` from the fresher entry, so the panel's underlined sense follows the card. (The reverse direction — an eip-header pick updating the card — went away with the eip's picker on 2026-10-29, along with `useEipTabs.setActiveSenseIndex` and the `onSelectSense` plumbing through `InfoCardSection` / `InfoCardPanelBody`.) `persistSelectedSense`'s optimistic session override lands a card-face pick on the current entry with no refetch. The card face's own sense index therefore re-seeds on `entry.selectedSense`, not just on `entry.id` (`CardFaceSide` in `FlashCardSection.tsx`) — keyed on the id alone, the face's stale local index would out-rank the fresher label until the card was cycled. **Dictionary lookups carry the requester's pick**: `GET /api/dictionary/lookup/:term` attaches `selectedSense` from the caller's vet row when they have that word as a card, so an eip drill-in shows the same sense as their flashcard (absent ⇒ default/starred sense). | vet column `selectedSense` (`database/migrations/99-add-selected-sense-to-vocabentries.sql`); `src/utils/definitionUtils.ts` (`resolveSelectedSenseIndex`, `senseLabelForIndex`, `resolveDisplayDefinition`); `server/utils/definitions.ts` (`resolveDisplayDefinition` — server twin); `src/utils/vocabApi.ts` (`saveSelectedSense`); `src/features/flashcards/FlashcardsLearnPage/useEipTabs.ts` (`syncEntry`); `server/controllers/DictionaryController.ts` (`lookupTerm` — attaches the caller's `selectedSense`); `src/utils/dictEntryAdapter.ts` (carries `definitionClusters` + `selectedSense`); `server/dal/implementations/VocabEntryDAL.ts` (`findRelatedBySharedCharacters`, `findUsedInForCharacter`); `server/services/OnDeckVocabService.ts` (`getWordSearchGrid`); flp: `useCardIconEditor.ts` (`persistSelectedSense`) → `FlashCardSection.tsx` (`CardFace.handleSelectSense`); td's card view: `features/deckTower/cardView/TowerCardView.tsx` (`handleSelectSense`); eip sense list (makes no pick): `EipSenseList.tsx`; server: `PATCH /api/vocabEntries/:id/selectedSense` (`VocabEntryController.updateSelectedSense` → `VocabEntryService.updateSelectedSense` → `VocabEntryDAL.updateSelectedSense`) |

### Classifier senses

**House style (2026-11-03).** A classifier (measure-word) sense's lead gloss reads
**"classifier for <what it counts>"**: 本 "classifier for books", 张 "classifier for flat
objects". The client renders the fixed label in italics, so the card reads *classifier for*
books. The label does **not** count toward the 20-char headline budget: it is a fixed tag,
like a part-of-speech chip, so only "books" is budgeted.

**Which senses.** A sense is a classifier sense when **every** `pos` entry is
`classifier` (`isClassifierSense`). `pos` uses the single value `classifier`; the two
`"measure word"` entries (下, 一个) were normalized. A **mixed** sense (`["noun",
"classifier"]`) is a unit of measure or currency that Chinese counts directly (米 meter,
千克 kilogram, 元 yuan, 61 senses on dev). It keeps its noun gloss, gets no label and no
italics. Note: some units are tagged pure `classifier` (两 tael, 毛 ten cents, 开 carat),
so they got the label ("classifier for taels"). They are inconsistent with the mixed-tagged
units — an open question for the owner (2026-11-03).

**Noun + classifier use = two senses.** Where one cluster fused a noun with its
classifier use and the source carried a classifier gloss (间 `["room", "classifier for
rooms"]`), the classifier glosses were moved verbatim into a new sense right after it:
23 splits on dev, label `"<original label> — classifier"`, pos `["classifier"]`, scored
by the per-sense frequency scorer. The original sense keeps its label, because labels are
addresses. A noun with a classifier use but no classifier gloss (群, 队, 条) is not split.
The clusterer's Stage A/A.5 prompts now carry the same rule for new clusterings (rule 3
SPLIT list, rule 6 pos, merge rule 3), added without a `SCRIPT_VERSION` bump.

**Gaps on the 23 split senses:** no `longDefinition` entry yet (readers fall back to the
default sense's), and est sentences that show the classifier use stay tagged to the noun
sense. `backfill-long-definitions.js --words=` would regenerate **every** sense of those
words, so it has not been run.

**Writers.** `shared/lib/senseShortGloss.js`: `CLASSIFIER_PREFIX`, `isClassifierSense`,
`needsClassifierFormat`, `budgetedLength`, and `validateShortGloss`'s `classifier` option
(true = must start with the label; false = may not start with "classifier"; null =
unknown, for step 4, which has no pos). The one-off repairs were
`chinese/patch-classifier-senses.js` (pos normalization, the splits, 回) and
`shared/patch-long-cluster-glosses.js` (the headlines; `--redo=<file>` replaced 105
earlier generated glosses that were clipped, abbreviated or not in classifier form).

**Display.** `src/utils/definitionUtils.ts` → `CLASSIFIER_LABEL`, `splitClassifierLabel`;
`src/components/GlossText.tsx`. Used by `CardFace` (EnglishBlock), `SensePicker`,
`EipEntryHeader` (the one dd), `SenseList` (the eip's and the Reader's sense list, via `buildSenseSegments`),
`WritingCardFace` and `MiniCard`. No markup is stored or parsed: the italics are a
prefix test on plain text, and where the sense's `pos` is at hand (picker, eip list)
a gloss is split only on a `classifier` sense. Game surfaces draw dd as plain strings and
show the label upright. Test: `src/__tests__/splitClassifierLabel.test.ts`.

### Displayable clusters: the picker's `< 2` gate

The sense picker and the dd/longDefinition resolvers do **not** address every cluster — they
address the **displayable** ones, and only offer a choice when at least two survive.

A cluster is *not* displayable when its lead gloss is entirely parenthetical, so `ddt` strips
it to the empty string. CC-CEDICT writes grammatical-particle senses exactly this way — 了
`(completed action marker)`, 在 `(used before a verb to indicate an action in progress)`.

**Status: 4 new cases on dev (2026-11-03)** — 伯母, 真是, 蒙求 and 思密达 each have one
sense whose lead gloss is fully parenthetical, which hides it from the picker (思密达's
hidden sense is its primary "Korean-style sentence ending" one, so the card shows "a
Korean"); they arrived with later
`/mark-discoverable` batches and are not yet in `REWRITES`. **As of 2026-10-03 the
discoverable corpus carried none.** All 34 such clusters (28 zh
entries; es had none) were rewritten with hand-authored, parenthesis-free glosses by
`server/scripts/backfill/chinese/rewrite-parenthetical-glosses.js` (`REWRITES`, `REMOVALS`),
replacing the old strings in **both** `definitions` and the cluster's `glosses` so the exact
partition holds. Sense labels were left untouched. Two clusters were removed as non-senses:
零 "linking 'and' between numbers" (that 零 is the digit zero; its sentence was retagged to
"zero") and 比 "Taiwan reading note" (a pronunciation note). Before the rewrite the filter
below was hiding the dominant meaning of 了, 的, 过, 在, 来 and 去 — 了 defaulted to "to
understand" (liǎo) — and 分之, a single-cluster entry, rendered no English at all.

**Authoring rule for these glosses:** plain English, at most about five words, **no
parentheses** (they are stripped) and no Chinese characters. Use a natural English equivalent
where one exists ("done, finished", "the former, the latter"), otherwise a short function
phrase ("marks a completed action"). The lead gloss is what the card shows; later glosses
widen coverage ("the one that is…" ¦ "one, the one").

The filter remains as a **safety net** for entries made discoverable later, which still arrive
with raw CC-CEDICT glosses. Re-run the analysis (any lead gloss with `ddt(...) === ''` on a
discoverable row) after a `/mark-discoverable` batch, and add the new cases to the script's
`REWRITES` table.

They are filtered out **before** the `< 2` gate, not after, which has two consequences:

1. they never render as a **blank row** in the dropdown (`renderSenseItem` passes `ddt(cluster)`
   straight into `ListItemText` with no fallback), and
2. an entry left with a single displayable cluster shows **no picker at all** and falls back
   to the flat `definitions[0]` dd — rather than a one-item dropdown.

**The pinyin resolver is deliberately outside this gate** (2026-08-19). `readingCluster`
follows the picker's list whenever one exists — so a displayed gloss and its tones always
describe one sense — but when the gate suppresses the picker it still returns the entry's
primary reading rather than falling back to the `pronunciation` column, because that column
is the unreviewed seed rather than a curated alternative. See "Why pinyin does NOT share the
dd's `< 2` gate" above. Within that fallback it prefers a **displayable** cluster, so a
gloss-less particle sense cannot donate its reading to a card showing a real gloss. (This is
why 了 used to read `liǎo` with "to understand"; since the 2026-10-03 rewrite its `le`
particle senses are displayable and it defaults to `le` "marks a completed action".)

The filter is scoped to this "which sense is the card on?" layer only. **Label-addressed** reads
— a segment's tagged `senseDict` label, a breakdown char's `breakdown[char].sense` — still see
every cluster and apply their own empty-gloss fallback (`resolveSenseGloss` returns `null`;
`buildSegmentMetadata` does `ddt(matchedCluster) || undefined`), because there the cluster is
named explicitly rather than chosen from a list.

Client and server twins must stay in lockstep:
`src/utils/definitionUtils.ts` (`sortedSenseClusters`) and
`server/utils/definitions.ts` (`resolveSelectedCluster`).

### Grammatical defaults: flagged, kept out of acp, never re-ranked

**The case.** 儿 showed the dd "retroflex suffix" and 子 "noun suffix": their suffix sense
(score 5) outranks "child / son" (3). That ranking is **correct**: the suffix is the
dominant use, and the 2026-11-17 bound-form review deliberately lowered both "child / son"
senses to 3 as compound-only (`shared/bound-form-rescore-2026-11-17.json`). So the senses
are not re-ranked. The problem is a card that reads as grammar jargon in acp, where a
learner cannot judge whether they know it. Decided 2026-12-13:

| Kind of word | Treatment |
|---|---|
| Default sense is a grammatical function **and** its dd reads as jargon (了 "completion particle", 吗 "question particle", 儿 "retroflex suffix", 第 "ordinal prefix", …) | Listed in `ACP_EXCLUDED_WORDS` (`server/utils/sortPackRules.ts`): acp never offers it. Data untouched. |
| Default is a grammatical function but the dd reads as a meaning (的 "~'s", 着 "-ing", 吧 "...right?", 的话 "if", 极了 "extremely", 者 "one who ...", 然 "-ly") | Judged fine, left alone. |
| A hidden all-parenthetical sense outscores the default, so the card shows the wrong sense (把 "classifier for things with handles" over its 5-scored object marker) | Rewritten via `REWRITES` in `chinese/rewrite-parenthetical-glosses.js` (see "Displayable clusters" above). |

**Going forward.** The clusterer's grammatical-default check (`chinese/lib/grammaticalDefault.js`,
wired in after Stage C.6, added **without** a `SCRIPT_VERSION` bump because it writes
nothing) prints a `⚠ CLUSTER REVIEW` line for both shapes above when a word is not already
on the list. A human judges the dd and either adds the word to `ACP_EXCLUDED_WORDS` or adds
a `REWRITES` entry. Over the PPE corpus on 2026-12-13 it flags the judged-fine words of the
middle row; that is expected and harmless (re-clustering an existing row is rare).

**The 2026-12-13 PPE survey** (48,379 discoverable zh rows): 17 words listed in
`ACP_EXCLUDED_WORDS` (了 吗 呢 得 被 来着 则个 第 阿 斯 洛 儿 子 巴 士 姆 把); 3 `REWRITES` applied on
PPE (把 → "marks the object", 老几 → "who are you anyway?", 书馆 → "publishing house",
stamped `chinese/rewrite-parenthetical-glosses` v2, 老几 reworded in v3). Not handled: 六甲, whose only cluster
is "(place name)" and so shows no English at all; the source gives no place to name.

Code: `server/utils/sortPackRules.ts` (`ACP_EXCLUDED_WORDS`, `acpExcludedWords`,
`isExcludedFromAcp`), `server/scripts/backfill/chinese/lib/grammaticalDefault.js`,
`server/scripts/backfill/chinese/backfill-cluster-definitions.js`. Where the list is
enforced: [DISCOVER_FLOW.md](./DISCOVER_FLOW.md) § "Card supply gate".

## Human review: model self-flagging via stdout

There is **no review file and no embedding guardrail**. The clustering model
flags its own uncertainty: Stage A returns `{ clusters, reviewNotes }`, and
prompt rule 6 tells it to add a short note to `reviewNotes` for **anything it is
even slightly unsure about** — an ambiguous sense boundary, a gloss that could
sit in two clusters, an uncertain/guessed `reading` (especially heteronyms), an
unsure register/pos, or broken source glosses. It errs heavily toward flagging.

The script augments those with low-confidence signals from the Stage B ordering
critic (`low_confidence` action) and any per-cluster scoring failure, then prints
every note to **stdout** as a greppable line:

```
⚠ CLUSTER REVIEW 中 (id=3216): 'all right / OK (dialect)' — uncertain whether zhong4 or zhong1 …
```

The run summary tallies `Flagged for review: N entries`. The marker string
(`REVIEW_MARKER` in the script) is stable so the **mark-discoverable skill agent
detects these lines and surfaces them to the user** (see
`.claude/commands/mark-discoverable.md`, §A3) — clustering is the last step of
that pipeline. These flags are the cases most likely to need a manual fix (e.g. a
wrong heteronym reading); since that pipeline writes straight to PPE, the fix has to
happen right then rather than at a review gate.
