# Beginner Keyboard (Chinese writing input)

> **Status: BUILT and mounted app-wide.** The recognizer (§ 6t), the reverse
> lookup (§ 6u), the keyboard surface (§ 6v), its appear/dismiss model (§ 6z) and
> the switch bar (§ 6z-2) all ship, as do in-context component variants (§ 6z-5)
> and buffer-fit re-ranking of the glyph row (§ 6z-6), look-alike components
> sharing one chip (§ 6z-7), the blue direct-commit chip (§ 6z-8), and the
> half-built character surviving a change of field (§ 6z-9), and the ā tone-vowel
> pad as a third keyboard (§ 6z-10), and display forms for components whose font
> glyph is the wrong shape (§ 6z-13, ⺈ and 卯), each also traced into a handwriting
> template so the matcher reads the shape the chip teaches (§ 6z-14), and the private-use
> two-dot ⺼ of 然 祭 炙 (§ 6z-15). §§ 1–4 are the ORIGINAL investigation — how
> small a unit the decomposition system can hand us, and the complete inventory of
> those units — kept because the numbers still describe the corpus; read them as
> the record of how the design was reached, not as open questions. What genuinely
> remains open is collected in § 7.

**Goal.** Let a learner *write* Chinese without already knowing pinyin — by
drawing, not by typing a sound they may not know.

**The interaction (confirmed 2026-09-07).** A drawing area. The learner draws
strokes; the system evaluates the ink into **a component** (or a whole
character). The learner **submits** the component, which **clears the board**, and
they draw the next component of the character they are building. Accumulated
components resolve to candidate characters.

So this is not a keyboard of buttons — it is **component-scoped handwriting
recognition with a composition buffer**. That reframing invalidates most of § 3's
palette-size worry (there are no keys to lay out) and makes § 6 the load-bearing
section.

**Two further decisions, confirmed 2026-09-07:**

- **OPEN recognition.** The app does **not** know which character the learner is
  aiming at. This is the learner's own writing keyboard, not a drill with an
  answer key. So there is no target to grade against — the matcher must rank
  candidates cold. (§ 6c)
- **ORDER-INSENSITIVE lookup.** Components may be submitted in any order; the
  candidate lookup is over the **multiset** of submitted components, not a
  sequence. (§ 6h)
- **AMBIGUITY IS RESOLVED BY THE LEARNER, NOT THE SYSTEM.** A live candidate
  list of possible characters is shown at all times, filtered by what has been
  submitted so far. Writing 人人 shows *every* character containing at least two
  人 — 从, 众, 坐, 两, 座 … — and the learner taps the one they meant. The system
  never guesses a character. (§ 6h, § 6j)

- **THE CANDIDATE LIST IS A SCROLLABLE BAR, SHOWN IN FULL.** It sits at the top
  of the keyboard and holds *every* match, untruncated — the same affordance a
  pinyin IME candidate bar uses. Cells show **glyph + pinyin**, using the naive
  default reading. (§ 6p)
- **EMPTY RESULTS FALL BACK TO 2-CHARACTER WORDS.** When no single character
  matches the buffer, the same component search runs over 2-char det words, whose
  pinyin is context-resolved and therefore better. (§ 6q)

That moves the engineering problem. Uniquely identifying a character stops
mattering; **the ORDER of the candidate list** becomes the whole UX, because the
first handful of visible slots is all most learners will ever read. See § 6j
(length), § 6k (ranking) and § 6p (the bar itself).

---

## 1. The granularity ladder that exists today

Four levels of "smaller than a word" are already modelled in this codebase. Only
two of them are stored as data; the other two are computed or come from a
client-side package.

| # | Level | Where it lives | Shape | Carries meaning? |
|---|---|---|---|---|
| 1 | word → **characters** | `dictionaryentries_zh.breakdown` (jsonb) | `{char: {definition, sense, pronunciation?}}` | **yes** — per-character gloss, sense-tagged in context |
| 2 | character → **visual components** | `dictionaryentries_zh.components` (jsonb, migration 125) | `["木","目","心"]`, ordered most-common-first, multiplicity kept | **no** — shape only |
| 3 | component → **sub-parts** | *not stored*; `componentsOf()` can be re-run on a component | same as level 2 | no |
| 4 | character → **strokes** | `hanzi-writer-data` (npm, already a dependency) | SVG paths + medians per stroke, in stroke order | no |
| 4b | **stroke → which component it belongs to** | *not stored*; derivable from the IDS source's `matches` field — see § 3e | index per stroke | no |

Level 2 is the one the word-search **No Pinyin** hint ladder spends
([WORD_SEARCH_GAME.md § 5a-ii](./WORD_SEARCH_GAME.md)), and it is the level a
beginner keyboard would most plausibly key off.

**Code:** `server/scripts/backfill/chinese/lib/decompose.js`
(`loadDecompositions`, `componentsOf`, `orderByFrequency`) →
`backfill-character-components.js` (writes the column) →
`generate-component-font.js` (subsets the webfont). Runtime read:
`OnDeckVocabService.getWordSearchGrid` → `WordSearchInput.charComponents`.
Client ladder: `src/features/games/wordSearch/componentUnits.ts`.

---

## 2. How far down level 2 actually goes

`componentsOf` is **not** a recursive decomposition to strokes. It applies two
rules (documented at length in `decompose.js`'s header):

- **RULE 1 — a character that IS a radical is atomic.** 口 月 木 目 日 大 行 →
  `[]`. They have no sub-hint worth revealing.
- **RULE 2 — expand a part only when its expansion is a CLEAN RADICAL COMPOUND**
  (≥2 pieces, every piece a *solid* — non-stroke — radical). Otherwise keep the
  part whole.
  - 相 → 木 + 目, both solid radicals → expand, so 想 → `["木","目","心"]`
  - 义 → 丶 + 乂; 丶 is a stroke and 乂 is no radical → 义 stays whole
  - 曲 → 曰 + 丨丨 → 曲 stays whole, so 典 → `["曲","八"]`

There is also a hard `depth >= 3` cap and a cycle guard.

### ⚠️ The consequence that matters for a keyboard: the inventory is NOT closed

The stored components are the *most recognisable* level, not the *smallest*
level. **665 of the 895 distinct components would themselves decompose** if you
ran `componentsOf` on them again:

```
王 → 一 土      门 → 丶 丨      义 → 丶 乂      兴 → ⺍ 一 八
```

So the palette is a **recognition alphabet, not a generative one**. Two keys
cannot be composed into 王; 王 has to be its own key. A keyboard built on this
set is "pick the parts you see", not "build any character from primitives".
If we want a truly closed generative set we would have to either (a) push
decomposition to the stroke level (level 4), or (b) accept the recognition set
and hand-close it. **Open question — see § 4.**

---

## 3. The inventory (measured 2026-09-07)

Measured by re-running `componentsOf` over the det table on the dev box. Two
scopes, because they differ by a factor of 2.5 and the choice is a real design
decision:

### 3a. Whole single-character det table — 9,855 rows

| Metric | Value |
|---|---|
| single-character `dictionaryentries_zh` rows | 9,855 |
| **distinct components** | **895** (219 radicals, 676 non-radical) |
| components used by ≥2 characters | 681 |
| components used by exactly 1 character | 214 |
| characters that are atomic (radical stop) | 209 |
| characters with **no entry in the IDS source at all** | **2,711** — these also yield `[]`, indistinguishably from a genuine radical stop |
| component-count histogram | `0:2920, 1:155, 2:3979, 3:1898, 4:713, 5:156, 6:26, 7:8` |
| full alphabet if atomic characters are also keys (components ∪ atomic chars) | 3,616 |

The 2,711 gap is real: makemeahanzi's `dictionary.txt` holds 9,574 characters and
overlaps the det table on only 7,144 of them. The misses are rare/Ext-A forms
(㐄 㑇 㖞 䁖 …) and traditional variants, plus a handful of junk headwords (`%`,
`A`, `〇`). **A keyboard must not treat "empty components" as "atomic"** — the
word-search ladder can, because an unknown character just costs one reveal, but a
keyboard that offers no parts for a character silently makes it untypeable.

### 3b. Characters appearing in **discoverable** words — 784 chars

This is the corpus a learner can actually meet, and the honest scope for a v1
keyboard.

| Metric | Value |
|---|---|
| distinct characters in discoverable zh words | 784 |
| missing from the IDS source | **0** — full coverage |
| atomic (radical stop) | 75 |
| **distinct components** | **356** (169 radicals, 187 non-radical) |
| avg components per decomposable char | 2.09 (max 6; 6 chars exceed 4) |
| full alphabet (components ∪ atomic chars) | **369** |

Coverage if the keyboard shows only the top-N most common components:

| palette size | decomposable chars fully spellable |
|---|---|
| 50 | 173 / 709 (24.4%) |
| 100 | 337 / 709 (47.5%) |
| 150 | 458 / 709 (64.6%) |
| 200 | 551 / 709 (77.7%) |
| 300 | 655 / 709 (92.4%) |
| **369** | **709 / 709 (100%)** |

The tail is long and flat: of the 356, **199 appear in a single discoverable
character**. A ~150-key board covers two thirds of the corpus; the last third
costs another 200 keys. That shape is the central UX problem of this feature.

### 3c. The 356 discoverable-scope components, most-common-first

Number in parentheses = how many distinct discoverable characters use it.

```
口(80) 木(53) 亻(36) 一(35) 日(35) 氵(34) 人(27) 冂(27) 十(25) 又(25) 土(25) 扌(25)
讠(25) 艹(22) 儿(20) 亠(19) 八(17) 女(17) 寸(17) 辶(17) 厶(16) 宀(16) 纟(16) ⺼(15)
夂(15) 心(15) 匕(13) 大(13) 小(13) 田(13) 钅(13) 力(12) 目(12) ⺈(11) 刂(11) 厂(11)
白(11) 丷(10) 丿(10) 二(10) 广(10) 忄(10) 禾(10) ⺮(9) 丶(9) 冖(9) 囗(9) 子(9) 巾(9)
夕(8) 工(8) 攵(8) 米(8) 耳(8) 阝(8) ⺀(7) ⺊(7) 刀(7) 月(7) 王(7) 丁(6) 冫(6) 几(6)
弓(6) 戈(6) 斤(6) 方(6) 火(6) 疋(6) 矢(6) 青(6) 且(5) 丨(5) 勹(5) 卜(5) 彐(5) 水(5)
灬(5) 牛(5) 立(5) 罒(5) 艮(5) 虫(5) 衤(5) 足(5) 门(5) 不(4) 乂(4) 令(4) 卩(4) 士(4)
少(4) 干(4) 廾(4) 弟(4) 彡(4) 彳(4) 户(4) 欠(4) 止(4) 氏(4) 犬(4) 犭(4) 示(4) 糸(4)
舌(4) 豆(4) 隹(4) 㐌(3) 七(3) 中(3) 乍(3) 乚(3) 乛(3) 也(3) 其(3) 勺(3) 可(3) 合(3)
尤(3) 巳(3) 巴(3) 手(3) 旦(3) 未(3) 每(3) 氺(3) 爫(3) 玉(3) 监(3) 石(3) 礻(3) 禸(3)
羊(3) 聿(3) 至(3) 覀(3) 豕(3) 走(3) 非(3) 音(3) 饣(3) ⺌(2) 㐬(2) 上(2) 下(2) 丩(2)
丬(2) 主(2) 乃(2) 乙(2) 亅(2) 争(2) 亡(2) 交(2) 亥(2) 今(2) 佥(2) 兀(2) 兆(2) 关(2)
凵(2) 凶(2) 勿(2) 匸(2) 卂(2) 咸(2) 夫(2) 夬(2) 官(2) 尸(2) 巨(2) 己(2) 平(2) 廴(2)
廿(2) 戋(2) 文(2) 昔(2) 曰(2) 本(2) 正(2) 殳(2) 比(2) 毛(2) 永(2) 父(2) 甘(2) 生(2)
由(2) 疒(2) 癶(2) 直(2) 矛(2) 穴(2) 缶(2) 耂(2) 者(2) 自(2) 舟(2) 衣(2) 角(2) 言(2)
车(2) 里(2) 雨(2) 马(2) ⺳(1) 㔾(1) 与(1) 专(1) 丙(1) 业(1) 並(1) 丰(1) 义(1) 乑(1)
九(1) 乞(1) 买(1) 予(1) 于(1) 井(1) 亦(1) 亭(1) 亲(1) 亼(1) 介(1) 俞(1) 兑(1) 入(1)
兴(1) 兵(1) 兼(1) 农(1) 凡(1) 刖(1) 则(1) 利(1) 包(1) 北(1) 匚(1) 千(1) 卅(1) 午(1)
单(1) 卖(1) 厉(1) 及(1) 友(1) 叚(1) 叟(1) 右(1) 司(1) 君(1) 吾(1) 哉(1) 哥(1) 唐(1)
垂(1) 壬(1) 天(1) 失(1) 奇(1) 存(1) 孚(1) 宁(1) 宓(1) 尧(1) 尺(1) 居(1) 屮(1) 山(1)
帀(1) 库(1) 延(1) 开(1) 弋(1) 弗(1) 录(1) 彖(1) 彦(1) 总(1) 成(1) 才(1) 执(1) 攸(1)
故(1) 敬(1) 斗(1) 斥(1) 斩(1) 既(1) 昜(1) 显(1) 曲(1) 更(1) 曷(1) 有(1) 末(1) 术(1)
歹(1) 段(1) 殸(1) 母(1) 气(1) 求(1) 無(1) 焦(1) 爪(1) 爰(1) 片(1) 牙(1) 狂(1) 玨(1)
用(1) 甬(1) 申(1) 疏(1) 皿(1) 离(1) 禽(1) 约(1) 羔(1) 羽(1) 肉(1) 臣(1) 臼(1) 舛(1)
色(1) 荒(1) 蒙(1) 虍(1) 行(1) 襄(1) 责(1) 贯(1) 身(1) 辛(1) 连(1) 那(1) 邦(1) 酉(1)
釆(1) 镸(1) 长(1) 间(1) 隶(1) 革(1) 食(1) 首(1) 香(1) 高(1) 鸟(1) 龶(1) 龹(1)
```

### 3d. Regenerating these numbers

The lists above are **derived, not stored** — they are a `GROUP BY` over
`dictionaryentries_zh.components`. Once the column is populated:

```sql
SELECT c AS component, count(DISTINCT word1) AS chars
FROM dictionaryentries_zh, jsonb_array_elements_text(components) c
WHERE char_length(word1) = 1
GROUP BY 1 ORDER BY 2 DESC;
```

✅ **The `components` column was populated on this dev box on 2026-09-07** (9,855
rows written: 6,935 with components, 209 atomic, 2,711 with no source data), so
the SQL above now works here. The figures in § 3 were computed by re-running
`componentsOf` directly against the cached makemeahanzi source, which is
deterministic and gives the same answer the backfill would write. To make the
column real on dev, run:

```bash
docker exec cow-backend npx tsx scripts/backfill/chinese/backfill-character-components.js
docker exec cow-backend npx tsx scripts/backfill/chinese/generate-component-font.js
```

---

### 3e. Stroke-level granularity — yes, and it links back to level 2

`components` itself carries **no stroke data at all** — it is a flat array of
glyphs. But the level-4 stroke corpus and the level-2 decomposition come from
**the same upstream project**, and a third field bridges them.

### The two halves are already aligned

| | source | entries | licence | reaches the client? |
|---|---|---|---|---|
| decomposition (`decomposition`, `matches`) | makemeahanzi `dictionary.txt` | 9,574 | **LGPLv3** | ❌ build-time input only |
| strokes (`strokes`, `medians`) | `hanzi-writer-data` npm | 9,575 | **ARPHIC PL** | ✅ already a bundled dependency |

`hanzi-writer-data`'s own README states it is *derived from the Make Me a Hanzi
project* — hence the matching corpus size. Verified 2026-09-07:

- **784 / 784** characters in discoverable words have stroke data. Full coverage.
- For every character spot-checked (想 相 木 目 心 银 行), `len(matches)` in
  `dictionary.txt` **exactly equals** `len(strokes)` in `hanzi-writer-data`. The
  two files index the same strokes in the same order.

### The bridge: the `matches` field

Each `dictionary.txt` entry carries one entry **per stroke**, naming which
level-1 decomposition part that stroke belongs to:

```
江  decomposition "⿰氵工"   matches [[0],[0],[0],[1],[1],[1]]
                            → strokes 0-2 are 氵, strokes 3-5 are 工
```

This is **level-1 only**, while `components` recurses up to depth 3 (想 → 木 目 心,
not 相 心). But the projection **composes**: recurse through `matches` wherever
`componentsOf` recursed, and every stroke gets labelled with the component it
belongs to, at exactly the depth we stop at. Verified:

```
想  components ["木","目","心"]
    stroke→component  木 木 木 木 | 目 目 目 目 目 | 心 心 心 心
议  components ["讠","义"]
    stroke→component  讠 讠 | 义 义 义
行  components []              (atomic)
    stroke→component  行 行 行 行 行 行
```

**Built 2026-09-27** as `componentStrokesOf` (`server/scripts/backfill/chinese/lib/decompose.js`)
— not a parallel recursion but the SAME one: `componentsOf` and
`componentStrokesOf` share one internal `decompose`, so the parts a character
decomposes to and the parts its strokes are labelled with cannot disagree
(verified: `componentsOf` output byte-identical over all 9,574 source entries
before and after the refactor). Labels are indices into `parts`, not glyphs, so
从's two 人 stay distinct; `matches` paths are resolved through a parsed IDS tree,
so nested paths like 赢's `[1, 0]` land on the right leaf. Over the whole source,
8,602 decomposable characters label every stroke and 716 leave at least one
stroke null. Its first consumer is § 6z-5.

### Coverage and the four ways it breaks

Measured over the 784 discoverable-word characters:

| outcome | count |
|---|---|
| clean projection — every stroke labelled, labels match `componentsOf` | **584** |
| atomic character (no components; every stroke belongs to the char itself) | 75 |
| ≥1 stroke unattributable (`matches` holds `null` for it) | 71 |
| label set disagrees with `componentsOf`'s output | 54 |

So ~75% project cleanly, ~9% are atomic and trivially fine, and **~16% need a
fallback**. The failure modes, all real:

1. **Null matches.** 483 of 9,574 source entries have at least one `null` stroke
   (84 are entirely null, e.g. 心 → `[null,null,null,null]`). The source simply
   does not know which part that stroke serves.
2. **Strokes are not contiguous per part.** 目's matches are
   `[[0],[0],[1],[1],[0]]` — stroke 4 belongs back to part 0. Any UI that assumes
   "component = a contiguous stroke range" will be wrong on these.
3. **A stroke can serve two parts.** 614 source entries have a stroke whose
   `matches` entry lists more than one index (overlapping/shared strokes, ⿻
   structures). "Which component does this stroke belong to" has no single answer.
4. **Depth disagreement.** Where `componentsOf` stopped for a RULE 2 reason that
   `matches` knows nothing about, the label set can drift from the stored column.
   The projection must be reconciled against `components`, not trusted blind.

### What is already shipped client-side

Stroke *rendering* is a solved problem here — no new work needed:

- `src/components/handwriting/GlyphSvg.tsx` — static per-stroke SVG renderer
  (~40 lines), used by Speed Reading. Takes a character, draws each stroke path.
  Knows the corpus coordinate system (y-up, x ∈ [0,1024], y ∈ [-124,900]).
- `src/components/handwriting/HanziGuide.tsx` — a real Hanzi Writer instance:
  animated stroke-order guide and quiz grading.
- `src/components/handwriting/loadCharData.ts` — the loader, **with a pinned CDN
  fallback that is the normal path in production builds** (Rollup cannot resolve
  `import('hanzi-writer-data/<char>.json')`, so it survives as a bare specifier
  the browser cannot load). Any new stroke consumer must use this loader, not a
  raw dynamic import.

### Why this matters for the keyboard

A stroke→component map is what would let the keyboard **show a component
building itself**, or accept partial input — "the user has drawn 4 strokes; that
is 木; offer every character starting with 木". Without it the keyboard can only
work in whole components.

⚠️ **Licensing asymmetry.** Strokes (ARPHIC PL) already ship to the client.
`matches` (LGPLv3) does **not**, and under the existing posture only *derived
per-character facts* may reach the DB. A stroke→component projection is exactly
such a derived fact — the same category as `components` — so it would live in a
**new column** computed by a backfill, not in a shipped data file. **That column
needs explicit confirmation before anyone adds it.**

---

## 4. Open questions

1. **Which scope?** Match against the 356 discoverable-scope components or all
   895? Still open, but low-stakes now: the matcher's cost is per-stroke-count
   bucket, not per-palette, and § 6m shows nothing discoverable is stranded
   either way. A wider set only risks more wrong candidates, not missing ones.
2. ~~**Recognition set or generative set?**~~ **MOOT** — see § 6f. A flat,
   non-closed set is exactly right for a matcher; the learner draws 王 rather
   than composing it.
3. ~~**How does a 356-key board become usable?**~~ **MOOT** — there is no key
   grid. The input is a drawing surface; the only list shown is ranked
   candidates (§ 6c).
4. **Do components need names?** The column carries **shape only** — no gloss,
   no pinyin, no name. Less pressing than for a key grid (the learner recognises
   the shape they just drew), but a candidate list of bare glyphs may still be
   hard to scan. Would need a **new table or column** — explicit confirmation
   required.
5. ~~**Ordering.**~~ **MOOT** — order-insensitive lookup ignores the column's
   ordering entirely (§ 6d). The column is never reordered, so the word-search
   hint ladder is unaffected.
6. **Licensing.** Decompositions come from makemeahanzi (**LGPLv3**), a
   build-time input only — never vendored, never shipped. The existing posture is
   "only derived per-character facts reach the DB". A keyboard that shipped
   makemeahanzi's *definitions*, *etymologies* or *radical names* would be
   shipping more than derived facts; check this before pulling those fields.
7. **Stroke-level input?** § 3e — a stroke→component projection is derivable
   but unbuilt, needs a new column, and has a ~16% fallback rate. Does the
   keyboard need it at all, or is whole-component input enough for v1?
8. ~~**Guided or open recognition?**~~ **ANSWERED 2026-09-07: open** — the app
   does not know the target. See § 6c.
9. ~~**Component order.**~~ **ANSWERED 2026-09-07: order-insensitive** — the
   lookup is over an unordered multiset. See § 6d / § 6h.
10. ~~**Stroke-count strictness.**~~ **ANSWERED 2026-09-07: no gate at all** —
    neither a filter nor a ranking penalty. A hard gate scores 0% whenever the
    learner miscounts, and ungated scoring against all 895 templates costs ~22 ms.
    See § 6s.
11. **How does the learner switch between the two submit paths** (component vs.
    whole character, § 6l) without being asked to understand the distinction?
13. ~~**The one-component list.**~~ **ANSWERED 2026-09-07: show it, in full, at
    every buffer size.** A scrollable candidate bar at the top of the keyboard —
    the same affordance a pinyin IME uses. No truncation, no withholding. See
    § 6p.
14. **Is the usage-count proxy good enough to ship?** § 6k says yes for v1. If
    not, a licensed external frequency list is the alternative.
15. ~~**Should `components` distinguish "atomic" from "no source data"?**~~
    **ANALYSED 2026-09-07 — not worth changing.** § 6o: the residual cost is three
    characters (网 飞 已). Re-derive the distinction where needed; fix migration
    125's misleading column comment opportunistically.
12. **Font.** ~4% of components are not served by Google's Noto Sans SC subset;
   `src/assets/fonts/hanzi-components.woff2` (`FONTS.hanziComponents`) exists for
   exactly this. Any keyboard rendering components must use that stack, and the
   subset must be regenerated if the palette grows beyond the current column.

---

## 6. The recognition architecture (the load-bearing decision)

### 6a. The existing recognizer is the wrong tool

`server/utils/handwritingRecognizer.ts` posts ink to Google Input Tools with
`language: 'zh_CN'`. Its entire job is producing **typeable text** — whole
characters in a lexicon. Hand it 氵 or ⺈ or 龹 and it will return the nearest
whole *character*, because bound component forms are not words. It cannot be
asked to answer "which component is this" and there is no parameter that makes it.

Two further reasons not to build on it:

- **It is the only backend that exists.** `docs/HANDWRITING_RECOGNITION.md` lists
  HanziLookupJS as a "confirmed" offline fallback; **it is not implemented** —
  `handwritingRecognizer.ts` is 128 lines and speaks only to Google. (That table
  has been corrected.)
- It is an **undocumented, unofficial, keyless** Google endpoint that may
  rate-limit or vanish. A drawing surface where every component submission is a
  network round trip inherits that risk on the critical path, plus the latency.

### 6b. The right tool is already in `node_modules`

**Every component in our inventory has a stroke template.** Verified 2026-09-07:

| set | components with `hanzi-writer-data` templates |
|---|---|
| discoverable scope | **356 / 356** |
| whole det table | **895 / 895** |

Including the awkward bound forms — the package ships `⺀.json`, `⺈.json`,
`⺊.json`, `⺌.json` and the rest. The corpus that stores our decompositions also
stores the reference strokes for the things we decompose *into*.

That turns recognition from an **open-set** problem (which of ~9,000 characters
is this?) into a **closed-set nearest-neighbour** problem (which of ≤N component
templates is this?). And N is small, because stroke count gates it:

```
strokes → # discoverable components
1: 8   2: 39   3: 55   4: 64   5: 53   6: 47   7: 29   8: 22   9: 23   10: 7 …
```

**The largest bucket is 64.** Most submissions compare against a few dozen
templates. That is a client-side geometric match — medians are already in the
data, `GlyphSvg.tsx` already knows the coordinate system — with no server call,
no external dependency, no rate limit, and it works offline.

**Recommendation: build a local component matcher; do not extend the Google
proxy.** The Google path stays where it is, serving Practice Writing's whole-
character grading.

### 6c. Guided vs. open — ANSWERED: open

Two products hide behind the same drawing surface:

| | the system knows the target | difficulty |
|---|---|---|
| **Guided** | yes — the learner is answering a prompt, so the expected component sequence is known | **easy**: score the ink against *one* template. This is verification, and `HanziGuide` already does it against a known target. |
| **Open** | no — the learner writes whatever they want | **hard**: rank ≤64 templates and be right often enough that a wrong top-1 isn't infuriating |

**Confirmed: OPEN.** The app does not know the target. So every consequence of
the right-hand column applies: the matcher ranks cold, and top-1 accuracy is not
achievable often enough to be the interaction.

**Therefore the UI must be a candidate list, not an autocorrect.** Show the top
N matched components and let the learner tap one, exactly as every handwriting
IME does. This is not a fallback for when matching fails — it is the primary
affordance, and it changes the accuracy target from "top-1 is right" (hard) to
"the right answer is in the top 5" (very achievable over a ≤64-candidate bucket).
A keyboard that silently picks the wrong component and clears the board is worse
than no keyboard.

### 6d. Component order — no longer a problem

Previously flagged as a gap: `components` is stored **frequency-ordered** for the
word-search hint ladder's escalation contract, not in writing order, so a
sequential submit-and-clear flow would have needed a second ordering derived from
the IDS sequence or the § 3e first-stroke index.

**Order-insensitive lookup dissolves this entirely.** Nothing needs writing order:
the buffer is a bag of components, and the query is multiset containment. The
column's frequency ordering is simply ignored on this read path.

This also removes the risk that mattered most — nobody is now tempted to reorder
the column and break word search.

Two smaller benefits fall out:

- A learner who writes 工 before 氵 still gets 江. Real beginners do this
  constantly, and forgiving it is the point of the feature.
- The frequency ordering is still *useful* here, just for a different job:
  ranking the candidate characters a partial buffer resolves to.

### 6e. Reverse lookup — measured, and one trap

⚠️ **Correcting an earlier claim in this session:** there is **no GIN index** on
`components`. Migration 125's `idx_dictionaryentries_zh_components` is a **btree
on `word1`**, partial-filtered to single-char rows with components present —
useless for containment.

Measured on dev, 2026-09-07, with the column populated:

```sql
SELECT word1 FROM dictionaryentries_zh
WHERE char_length(word1)=1 AND components @> '["木","心"]'::jsonb;
--  想 懋
--  Index Scan ... Rows Removed by Filter: 9853
--  Execution Time: 18.626 ms
```

It reads every row and filters — an effective full scan — at **~18.6 ms**. For a
candidate list that refreshes on each *component submit* (not per stroke) that is
survivable, but it is 18 ms of nothing.

**Recommendation: an in-memory inverted index built at server boot**, not a GIN
migration. The whole column is ~9.8k tiny arrays folding to 895 keys → character
lists. No schema change, no migration to confirm, rebuilt on deploy, and it also
fixes the trap below, which no jsonb operator can.

#### ⚠️ The trap: `@>` silently discards multiplicity

Verified in Postgres:

```sql
SELECT '["人","人"]'::jsonb <@ '["人"]'::jsonb;   -- TRUE  (!!)
```

jsonb array containment is **set** containment, not multiset containment. So a
learner who draws 人 twice — building 从 — matches every character containing a
single 人, and 从 (人+人) is indistinguishable from 众 (人+人+人).

That matters precisely where it hurts most, because **multiplicity is what
disambiguates the worst ambiguity groups** (§ 6i). Any implementation must count
occurrences itself. An in-memory index does this for free; a SQL implementation
would need `jsonb_array_elements_text` + `GROUP BY` + a count comparison, which
is both slower and harder to read.

### 6f. What this design does NOT need

Worth stating, because both were flagged as problems earlier and neither blocks
this:

- **The § 3e stroke→component projection is not required.** It has a ~16%
  fallback rate, needs a new column, and carries LGPL questions — but it only
  matters for grading *mid-component*. Drawing a whole component and submitting
  it needs only the component's own template, and those are 895/895 present.
- **The non-closed palette (§ 2) stops mattering.** "You cannot compose 王 from
  two keys" was a problem for a button grid. Here the learner simply *draws* 王,
  and 王 is a component with its own template. The recognition set being flat is
  exactly right for a matcher.

### 6g. Layering

| Layer | Piece | Reuse or new |
|---|---|---|
| client component | drawing surface | **reuse** `WritingCanvas.tsx` — already emits canonical `Ink`, respects the app's `touchAction` rules; draws a uniform 9 px line (`strokeWidth={9}` — [HANDWRITING_RECOGNITION.md § capture](./HANDWRITING_RECOGNITION.md#reading-in-user-writing-inputs-capture)), render-only so matching is unaffected |
| client util | component matcher (ink → ranked components) | **new** — pure geometry over `hanzi-writer-data` medians |
| client util | template loader | **reuse** `loadCharData.ts` (⚠️ its pinned CDN fallback is the *normal* path in production builds) |
| client feature | composition buffer, submit/clear, candidate list | **new**, under `src/features/` |
| client render | show the accepted component | **reuse** `GlyphSvg.tsx`; font stack must be `FONTS.hanziComponents` |
| ~~server service~~ **client util** | components → candidate characters | **new** — `glyphLookup.ts`, over a bundled asset |
| ~~DAL~~ **build script** | reads `dictionaryentries_zh.components` | `generate-handwriting-lookup.js` — no migration needed |

⚠️ **CHANGED 2026-09-07 — the lookup moved from the server to the client.** It was
specified as a thin server read over a boot-time inverted index (§ 6e). It is now
a bundled asset scanned locally, because the lookup re-runs on **every component
tap and every removal** (§ 6r): a network round-trip per tap is not a keyboard,
it is a search box. The keyboard now makes **no request on any interaction path**.
The cost is asset size, which is the trade § 7b already accepted. See § 6u.

**No new table or column is required for a v1 of this design.** That is the main
thing § 6 establishes — and it is still true, more so: there is no endpoint and no
DAL either.

### 6h. The lookup contract

The composition buffer is a **multiset** of components. The candidate list is:

> every character whose component multiset **contains** the submitted multiset,
> counting occurrences

Order is never consulted. Multiplicity always is, as a **≥ test** per component:
submitting 人 twice keeps every character with *at least* two 人, so 众 (three 人)
stays in the list alongside 从.

Worked, on real data:

| buffer | candidates | |
|---|---|---|
| 人 | 330 | too many to show unranked |
| 人人 | **55** | 座 两 从 众 坐 碎 醉 纵 … |
| 人人人 | **4** | 閦 赑 众 赍 |

The learner selects from the list; the system never commits to a character on
its own. This is what makes open recognition (§ 6c) tractable — a wrong *guess*
would be infuriating, but a correct answer sitting third in a list is fine.

⚠️ This is exactly the semantics `jsonb @>` does **not** give you (§ 6e): bare
containment would return 人 itself for a buffer of 人人. Counting must be done in
the implementation.

### 6i. How much information is in an unordered bag of components?

With the learner resolving ambiguity (§ 6h), this is no longer a correctness
question — it is a *how long is the list* question. Still worth knowing how much
order was actually carrying. Measured over the 6,935 characters that have
components:

| grouping | characters uniquely identified | characters sharing with ≥1 other |
|---|---|---|
| component **set** (multiplicity discarded, i.e. what `@>` gives you) | 6,533 — **94.2%** | 402 |
| component **multiset** (multiplicity kept) | 6,694 — **96.5%** | 241 |

**96.5% of characters are uniquely determined by an unordered bag of their
components.** Order genuinely is not carrying much information, which is what
makes this design viable. Keeping multiplicity recovers 161 more characters —
that is the concrete payoff for not using bare `@>`.

The residual ambiguity is concentrated, not spread:

| component set | n | characters |
|---|---|---|
| 一 | 15 | 不 丝 与 业 长 万 凸 凹 丁 丂 丏 马 专 丌 卌 |
| 口+木 | 8 | 呆 束 榀 啉 橾 杏 噪 喿 |
| 人 | 8 | 从 余 以 令 众 今 介 伞 |
| 口 | 7 | 后 向 右 哉 吕 品 司 |
| 又 | 6 | 发 叒 双 友 叕 及 |

Note the shape: **the bad groups are single-component sets.** A character whose
whole decomposition is "一" cannot be composed — there is nothing to compose.
This is why § 6l exists.


### 6j. Candidate list length — the second component is the cliff

Simulated over a random 1,200 characters, submitting each character's own
components one at a time and measuring the list after every submit:

| buffer size | median candidates | p90 | max |
|---|---|---|---|
| **1 component** | **220** | 879 | 879 |
| **2 components** | **1** | 28 | 189 |
| 3 components | 1 | 5 | 41 |
| 4+ components | 1 | 2 | 16 |
| all components | 1 | 2 | 39 |

At the end of composition, **84.2% of characters are the only candidate** and
**96.0% are in a list of ≤5**.

**The interaction lives or dies on the first submit, and only the first.** One
component leaves a median of 220 candidates; the second collapses it to 1. Two
design consequences:

1. **Do not try to make a useful list out of one component.** ~~Show it truncated,
   or hold it back until the second submit.~~ **Superseded by § 6p** — the
   confirmed behaviour is to show *all* candidates in a scrollable bar, ranked,
   with no truncation, exactly as a pinyin IME does. A 220-long list after one
   component is expected and fine; it is scrolled past, not read.
2. **After two components the list is essentially solved** and needs no further
   cleverness.

⚠️ The simulation submits components in the column's stored **frequency order**,
i.e. most-common-part first — the pessimistic case for early narrowing, and
roughly what a learner writing left-to-right/top-to-bottom actually does (radicals
come first and radicals are common). Treat these as realistic, not best-case.

### 6k. Ranking — CONFIRMED contract

**Confirmed 2026-09-07.** The candidate list is sorted by:

1. **Closeness to the submitted buffer** — ascending. Closeness is the number of
   **extra components** the candidate still needs:
   `distance = |candidate multiset| − |buffer multiset|`.
   Containment (§ 6h) guarantees this is ≥ 0, and `0` means the buffer is exactly
   the candidate's full component bag.
2. **Frequency of the candidate** — descending, as the tie-break within a
   distance tier.

#### The frequency signal — `frequencyScore`, with usage as a further tie-break

**Confirmed: use `dictionaryentries_zh.frequencyScore`.** It is currently
populated on **258 of 9,855** single-character rows (only the discoverable ones,
since `/mark-discoverable` is what fills it), but the intent is to backfill it
across the table, so the contract is written against the real column rather than
around its current coverage.

Until that backfill lands, 97.4% of candidates tie on NULL. So the sort is a
**three-level key**:

| # | key | direction | notes |
|---|---|---|---|
| 1 | `distance` (extra components needed) | ascending | 0 = buffer is the candidate's full bag |
| 2 | `frequencyScore` | descending, **NULLS LAST** | the intended signal |
| 3 | in-corpus usage count (§ 6k-proxy) | descending | breaks the NULL ties; carries the ordering until 2 is filled |

⚠️ **`NULLS LAST` is load-bearing.** Postgres sorts NULLs *first* on `DESC` by
default, so a plain `ORDER BY "frequencyScore" DESC` would put all 9,597
unscored characters **above** the 258 scored ones — the exact inverse of the
intent. This is the single easiest way to get this wrong.

Level 3 is not a stopgap to be removed later: even fully backfilled,
`frequencyScore` is a **1–5 integer**, so it will still produce large tie groups
that need an ordering.

The usage count is free, deterministic, needs no new data or licence, and is
computed in the same boot-time pass as the inverted index (§ 6e):

```sql
SELECT ch, count(*) FROM (
  SELECT regexp_split_to_table(word1,'') ch FROM dictionaryentries_zh
  WHERE language='zh' AND char_length(word1) > 1
) x GROUP BY ch;
```

Coverage: 63.4% of characters score non-zero; those scoring zero are rare, which
is where they belong.

#### The contract, worked

```
buffer 人人  (55 candidates)
  从[d0,u127]  众[d1,u116]  坐[d1,u114]  纵[d1,u60]  巫[d1,u22]  丛[d1,u20] …

buffer 口   (879 candidates)
  后[d0,u381]  司[d0,u197]  向[d0,u154]  右[d0,u68]  哉[d0,u6]
  中[d1,u908]  合[d1,u485]  可[d1,u416]  加[d1,u395] …

buffer 氵   (387 candidates)
  泽[d0,u70]  泾[d0,u8]  海[d1,u638]  流[d1,u400]  河[d1,u333]  清[d1,u300] …
```

#### Was distance-first the right call? Measured: yes.

The visible oddity is that a rare exact match outranks a very common near-match —
哉 (used in 6 words) sits above 中 (908); 泾 (8) above 海 (638). That looks wrong.
It was tested against two alternatives over 600 reasonably-common characters
(used in ≥20 dictionary words), measuring **where the intended character ranks**
as its components are submitted one at a time:

| ranking | after 1 comp (top-5) | after 2 (top-5) | at completion (top-5) |
|---|---|---|---|
| **distance, then usage** (confirmed) | 19.3% | 90.7% | **99.8%** |
| usage only | 16.5% | 91.8% | 98.3% |
| exact-match tier, then usage | 16.0% | 91.6% | 99.8% |

**The three are within noise of each other, and distance-first is the best at
completion** — the moment that matters most, where it puts the intended character
in the top 5 for 99.8% of characters. The cosmetic oddity does not cost the
learner anything measurable, because the `d0` tier is small and is itself
usage-ordered (哉 is last of the five `d0` characters, not first).

Two refinements worth layering on, neither changing the contract:

- **Float `discoverable` characters up within a tie group** — 258 characters the
  app actually teaches.
- **Truncate the display**, don't truncate the query. Top ~12 is enough at every
  buffer size (§ 6j).


### 6l. The single-component hole, and why a second path is needed

Composition input fails for two classes of character:

| class | count (all det) | count (discoverable) | why it fails |
|---|---|---|---|
| **atomic** — `components = []` | 209 | 75 | nothing to submit |
| **single-component** — one part | 155 | 38 | submitting the one part is maximally ambiguous (see 一 → 15 chars) |

For the discoverable corpus that is **113 of 784 characters (14%)** that
composition alone cannot produce — including extremely common ones (口 人 木 不 马).

**So the surface needs a second, parallel path: draw the WHOLE character.** And
that is exactly what the existing Google recognizer is good at — an open-set
lexicon of thousands of whole characters. The two paths are complementary, not
competing:

| path | recognizer | answers |
|---|---|---|
| draw a **component**, submit, repeat | **new** local matcher over 895 stroke templates | 671 / 784 discoverable chars |
| draw the **whole character** | **existing** `POST /api/handwriting/recognize` (Google) | the atomic + single-component remainder, and anything the learner can already write |

Both feed the same candidate list. The learner does not choose a mode; the
surface offers "submit as component" and "submit as character" on the same ink.

⚠️ ~~This makes the whole-character path load-bearing, which sharpens the § 6a
warning: **there is no offline fallback**, so if Google fails, 14% of characters
become untypeable.~~

**RESOLVED 2026-09-07 — the local whole-character matcher was built (§ 6t).** The
template asset is the UNION of components and whole characters, so the
whole-character path is served by the same local matcher as the component path,
scored in one pass and ranked into one row. Google is **not** used by this
keyboard, and there is no network dependency to fail. The table above should be
read as: both rows are the local matcher, distinguished only by the `kind` bits
the candidate carries.

### 6m. Reachability — nothing discoverable is stranded

The 2,711 characters with no IDS source entry (§ 3a) cannot be composed at all.
Verified 2026-09-07 that this does **not** touch the learner-facing corpus:

```
discoverable characters:            784
  with no components (unreachable):   0
  not even a det row:                 0
  atomic (need whole-char path):     75
  single-component (ditto):          38
```

**Zero stranded characters in the discoverable set.** The 2,711 hole is entirely
in rare/traditional/junk headwords. If the keyboard is ever scoped beyond
discoverable words, this stops being true.

---

### 6n. ⚠️ Atomic characters are invisible to the candidate list

Found while testing § 6k's ranking. **Submitting 人 does not offer 人.**

```
buffer 人  → 以 令 余 今 介 伞 内 个 队 从 …      (人 absent)
buffer 口  → 后 司 向 右 哉 中 合 可 加 …          (口 absent)
```

The reason is mechanical: containment asks *candidate bag ⊇ buffer bag*, and an
atomic character's bag is `[]`, which contains nothing. Every atomic character is
therefore **structurally excluded from every candidate list** — including 人 口
木 大 子 一 水 山 心 日, some of the most common characters in the language.

#### The fix: buffer-equals-itself is a distance-0 match

**781 of the 895 components are themselves single-character det headwords.** So
the rule is:

> when the buffer is exactly one component `X` and `X` is a det headword, `X`
> enters the candidate list at **distance 0**

Measured effect: **199 atomic characters rescued**, and they are precisely the
common ones —

```
大 人 子 一 水 山 生 心 无 自 小 白 行 金 气 手 高 面 力 文 儿 口 里 日 工 …
```

2,721 remain unreachable by composition (网 飞 竹 已 毋 … plus rare/junk
headwords) and still need the whole-character path of § 6l.

⚠️ Note this rule interacts with § 6k: 人 would enter at `d0` and tie-break on
usage, landing it **above** the `d0` compounds 以/令/余. That is the desired
behaviour — a learner who draws 人 and nothing else most likely means 人.

### 6o. `components = []` — analysis, and the verdict

**Verdict: not a problem.** After the § 6n rescue rule, the residual is **three
characters**. Full working below, because the conclusion is load-bearing and the
column's documented contract is wrong.

#### The column conflates several cases

```sql
SELECT word1, components FROM dictionaryentries_zh WHERE word1 IN ('口','飞','P');
--  口  []   genuinely atomic (a radical; RULE 1 stops here)
--  飞  []   source has no usable decomposition ("⿻？？")
--  P   []   not a Chinese character at all
```

⚠️ **Migration 125's column comment is wrong.** It states `NULL = not computed;
[] = atomic character with no parts`. `backfill-character-components.js` writes
`[]` for every one of these. It *counts* them apart (`atomic` vs `noSource`) but
only in its console summary, and the code comment there — "We distinguish them so
the second group can be reported rather than silently recorded as atomic" —
describes the log line, not the column. **Nothing distinguishing reaches the
database.**

#### Breakdown of all 2,920 empty rows

| category | count | in a discoverable word | usage ≥20 | rescued by § 6n |
|---|---:|---:|---:|---:|
| no source entry | 2,687 | **0** | 2 | 0 |
| atomic — is a radical | 198 | 71 | 121 | **192** |
| non-CJK headword | 24 | 0 | 1 | 0 |
| atomic — source has no decomposition | 11 | 4 | 4 | 7 |
| **total** | **2,920** | **75** | **128** | **199** |

Two facts do all the work:

1. **The two populations barely overlap in relevance.** The genuinely-atomic ones
   are common (121 of 198 used in ≥20 words) and **97% of them are rescued** by
   the § 6n headword rule. The no-source ones are inert: **zero** appear in any
   discoverable word.
2. **The no-source group is dead weight, not missing coverage.** Their corpus
   usage is median **0**, p90 **0**:

   | used in ≤ N dictionary words | share of the 2,687 |
   |---|---|
   | 0 | **93.5%** |
   | 1 | 98.2% |
   | 5 | 99.6% |

   For comparison, only 47.4% of *all* single-character rows are used in ≤1 word.
   The characters makemeahanzi lacks are overwhelmingly the characters nothing
   else uses either — rare, traditional-only, or Ext-A. The source gap and the
   irrelevance are the same gap.

#### The residual: three characters

Empty-component characters that appear in a discoverable word **and** are not
rescued by § 6n:

```
网 (used in 309 words)    飞 (200)    已 (47)
```

That is the entire learner-facing cost. Why each falls through:

| char | in source? | decomposition | why `[]` |
|---|---|---|---|
| 网 | yes | `⿵冂⿰乂乂` | it **is** a Kangxi radical, so RULE 1 stops — and decompositions use the bound forms 罒/⺳, so 网 never appears as a component and the headword rescue misses it |
| 飞 | yes | `⿻？？` | source knows the character but not its parts |
| 已 | yes | `？` | same |

All three are covered by the whole-character path (§ 6l). If that is not enough,
the cheapest fix is a **three-entry alias list**, not a data pipeline.

#### Worth knowing, not fixing

- **The 24 "non-CJK" rows are legitimate, not junk.** `P`, `CP`, `UP` etc. back
  real det headwords from internet Chinese — `PO文`, `IP剧`, `UP主`, `BP机`,
  `CP值`, `PUA`. They are correctly uncomposable; a learner types them on a normal
  keyboard.
- **The word search is unaffected.** Its hint ladder treats `[]` as "no parts,
  reveal the character", which is the right behaviour for atomic *and* no-source
  characters alike. The conflation costs it nothing, which is why it was never
  noticed.
- **The conflation does have one future cost.** If coverage is ever improved — a
  second decomposition source for the 2,687 — they cannot be found from the column
  alone; the distinction must be re-derived against the makemeahanzi map. Cheap,
  but a trap for whoever tries.

**Recommendation: do not change the column for this feature.** Re-derive the
distinction where it is needed (`ids.has(char)`), fix migration 125's misleading
comment when some other migration touches this table, and spend nothing else on
it. Tracked as question #15.


### 6p. The candidate bar

**Confirmed 2026-09-07.** The candidate list is a **horizontally scrollable bar
at the top of the keyboard**, holding **every** match with no truncation and no
withholding — the affordance every pinyin IME already uses, so it needs no
explanation to a learner who has used a Chinese keyboard.

This settles § 6j's open call in favour of "show it anyway". The reasoning holds
up: a bar that is *sometimes* long is honest, whereas a bar that disappears when
the system is unsure is a feature that appears broken exactly when the learner
most needs feedback that their stroke was understood.

#### The empty row teaches what a component is (2026-11-15)

With the canvas and buffer both clean the bar has no chips, and its whole width
carries the keyboard's one hint: **"To get 你, you can use 亻 + 尔"**, in
`SIZE.bodyLg` (16px), set entirely in the app's Chinese face (`FONTS.cjk` → 975
Maru SC, whose slices also cover Latin, so the characters and the English share one
rounded face — the `TOWER_STUDY_FONT` precedent; regular weight, Maru's only one) with
normal letter spacing, in the keyboard's
hint ink (`KEYBOARD_COLORS.faint`, the same ink as the buffer's "Tap to clear" —
~2.2 : 1 on `org`, well under AA's 4.5 : 1, accepted for placeholder-class copy that
disappears on the first stroke), centred in the band; the characters are plain
inline text. It gives one worked example, phrased as an option ("you can") rather than an order. Wording history: "To write
你, draw 亻 then 尔" in semibold `textSecondary` (2026-11-15) read as a command; on
2026-11-17 an "e.g." prefix, then the equation "亻 + 尔 = 你" (tracked out, faint)
were tried, and the equation read as intimidating and unclear; then "Try it: Build
你 from parts like 亻 & 尔", whose prefix was dropped and whose & became +; then "Build 你 from parts like 亻 + 尔". `SIZE.body` (14px)
was also tried and read awkwardly small. A learner already knows to draw in
the canvas; what they don't know is how this differs from the OS Chinese keyboard
(you build a character out of its **components**, one at a time) or what a
"component" is. A worked example answers both where the word could not. The row
sits on a faded **gold** (`EMPTY_GROUND` = `COLORS.org`, the ramp step one paler than
the drawing ground's `orgM`, since 2026-11-17), not the idle blue, because nothing on
it commits; the faded gold previews the drawing state the hint is about, and the
first stroke brightens it to full `orgM`. The example is the character's left and right **halves**, not the three leaves
`components` stores (`[亻, ⺈, 小]`): drawing 尔 works because `expandGlyph`
expands it to `[⺈, 小]` on entry. (The first example was 好 = 女 + 子.) It
replaced the grey caption "Draw a component or a whole character".
While the handwriting assets load, the same slot says "Loading handwriting data…".

Code: `src/features/beginnerKeyboard/CandidateRow.tsx` → `EMPTY_GROUND`,
`EXAMPLE_TARGET`, `EXAMPLE_COMPONENTS`.

#### What it has to hold

From § 6j, the real sizes this bar must render:

| buffer | median | p90 | max |
|---|---|---|---|
| 1 component | **220** | 879 | **879** (口) |
| 2 components | 1 | 28 | 189 |
| 3+ | 1 | 5 | 41 |

So the common case is a **220-item horizontal scroller**, worst case 879.

#### Consequences

**1. Ranking is now doing all the work.** With no truncation, the sort key (§ 6k)
is the entire product — the first ~8 visible slots are all most learners read,
and everything past them is a scroll nobody performs. This *raises* the stakes on
`frequencyScore` being backfilled; until then level 3 (in-corpus usage) is
carrying the bar, not merely breaking ties.

**2. It must be virtualized, or at least windowed.** 220 glyph cells is a lot of
DOM on a phone, and 879 is far too many to mount eagerly on every submit. Render
a window of the ranked head and extend on scroll. This is a performance
requirement, not a nicety — the bar re-renders on every component submit.

**3. It must scroll NATIVELY.** Per
[UX_AND_NAVIGATION.md](./UX_AND_NAVIGATION.md), the app defaults components to
`touchAction: "none"`, and a scrollable container is an explicit opt-in that
**must not** be driven from JS: a `scrollLeft += dx` inside a non-passive
`touchmove` runs on the main thread and visibly stutters. The bar therefore needs
`overflow-x: auto`, `touch-action: pan-x`, and `overscroll-behavior: contain`.

> **Desktop exception — arrow buttons (built 2026-09-09).** A mouse user has no
> swipe: a vertical wheel does not scroll a horizontal box and the scrollbar is
> hidden, so on `(hover: hover) and (pointer: fine)` only, the scroller is flanked
> by a left and a right chevron that page it by 80% of the visible width. This does
> **not** violate the rule above — the travel is a one-shot native
> `scrollBy({ behavior: 'smooth' })` on a click, not a per-`touchmove`
> `scrollLeft +=` on the main thread. The arrows mount only while the content
> actually overflows, and each greys out (stays mounted, `opacity: 0.25`, so the
> chips do not shift) at its end of the travel.
>
> **Extracted and shared, same day.** The Immersive World composer's hint tray (removed
> 2026-11-09 — [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md)) needed the
> identical control, so the behaviour moved out of `CandidateRow` into
> `src/hooks/useHorizontalScrollArrows.ts` (the desktop gate, the overflow
> measuring, the paging scroll, and an optional end-of-travel callback the tray
> uses to fetch its next page) and `src/components/ScrollArrow.tsx` (the button).
> `CandidateRow` now supplies only the per-mode accent colour the arrows take, and
> passes `candidates` as the re-measure trigger. Behaviour here is unchanged.
> Code: `src/hooks/useHorizontalScrollArrows.ts` → `useHorizontalScrollArrows`;
> `src/components/ScrollArrow.tsx`; `src/features/beginnerKeyboard/CandidateRow.tsx`
> → `arrow`. `CandidateRow` is the hook's only caller today.

**4. It will fight the edge-swipe guard.** A horizontal scroller spanning the
full width sits directly under the iOS back-swipe gesture zone. Every game page
already calls `useBlockEdgeSwipe(true)` for this reason; the keyboard surface must
do the same, and the bar's own horizontal panning must be verified against it
rather than assumed to coexist.

**5. Candidates render through `ForeignText`.** Per the project rule, foreign
words are rendered only via `ForeignText` (`src/components/ForeignText.tsx`) —
`CPCDRow`/cpcd are private to it. Each cell is a single character, so a small
`size` with pinyin shown is the natural configuration; showing pinyin here is
arguably the point, since a learner who cannot yet type pinyin is exactly who
benefits from seeing it attached to the character they just drew.

#### Cell content: glyph + pinyin

> ⚠️ **Not what shipped, and confirmed 2026-09-24 to stay that way.** The chips in
> `CandidateRow` render the bare glyph in `FONTS.hanziComponents` — no
> `ForeignText`, no pinyin — and the product call was to keep them glyph-only.
> Pinyin reaches the candidate row only through the § 6z-4 hint bubbles. The
> reasoning below (default `pronunciation`, context-naive) is what those bubbles
> use; the index now bundles that reading per character (format v2).

**Confirmed 2026-09-07.** Each cell shows the **glyph with its pinyin**, using the
row's default `pronunciation` — **context-naive, and knowingly wrong sometimes**.

The error is quantified, not hand-waved: **11.7% of characters are heteronyms**
(92 of the 784 with per-cluster readings carry more than one distinct reading),
and they include some of the commonest characters in the language —

```
一 为 了 长 重 都 还 着 的 得 和 行 差 少 干 空 种 相 看 教 …
```

A default reading is right whenever the learner wants the *dominant* sense, so
the real miss rate is well under 11.7%. This is accepted: a bar cell has no
context to disambiguate with, and showing a usually-right reading teaches more
than showing none.

⚠️ **Do not "fix" this later by reading `definitionClusters[*].reading`.** Picking
a per-sense reading requires knowing which sense the learner means, which is
exactly the information the keyboard does not have. The correct place for a
context-aware reading is § 6q's word fallback, where the word row's own
`pronunciation` already resolves it.

`pronunciation` coverage is 99.98% on single characters and **100%** on 2-char
words.

#### Still to decide

- What happens on **tap** — commit the character to the output buffer and clear
  the component buffer, presumably, but whether the keyboard then offers **word**
  completions (a second bar, or the same one repurposed) is unspecified and is
  the natural next feature. Note § 6q already builds half of the machinery.


### 6q. The multi-character word fallback

**Confirmed 2026-09-07.** When the single-character search returns **zero**
results, expand the same component search to **2-character words** in det.

The learner is drawing components with no way to signal "this one is finished",
so a buffer can accumulate parts spanning two characters. Nothing single-character
contains it, the bar goes empty, and the feature looks broken at the exact moment
the learner is doing something reasonable.

#### The word bag has to be derived

`components` exists only on single-character rows — a 2-char word has
`breakdown`, not components. So a word's component bag is the **multiset union of
its two characters' bags**:

```
江湖  →  江[氵,工] + 湖[氵,古,月]  →  {氵:2, 工:1, 古:1, 月:1}
```

Derived in the same boot-time pass as the inverted index (§ 6e) — **no new column,
no migration**. Coverage: **56,316 of 57,160** two-character words yield a bag
(the rest contain a character with empty components, § 6o).

#### It works, and the numbers are unusually good

Simulated over 250 discoverable 2-char words, buffer = every component of both
characters:

| | |
|---|---|
| single-char search returns 0 (so the fallback fires) | **58%** |
| of those, the fallback finds the intended word | **146 / 146 — 100%** |
| candidate-list size when it fires | median **1**, p90 **2**, max 17 |

Perfect recall into a list of essentially one item.

#### Fire on EMPTY, not on "few" — the threshold is load-bearing

The obvious relaxation (fire when the single-char list is merely *short*) is much
worse. Same sample, varying the trigger:

| trigger | fires | combined list: median | p90 |
|---|---|---|---|
| **single-char = 0** (confirmed) | 58% | **1** | **2** |
| single-char ≤ 1 | 79% | 1 | 161 |
| single-char ≤ 3 | 86% | 2 | 196 |
| single-char ≤ 10 | 93% | 2 | 215 |

One step of relaxation multiplies the p90 by 80×. **Fire only on empty.**

And always-appending words is catastrophic — the bar at a single common component
would hold:

```
氵   387 single chars  +  4,931 two-char words
口   879 single chars  + 10,778 two-char words
```

Combined-list p90 across the sample: **582**, max **11,657**. Never do this.

#### The known gap, and why it is acceptable

In the other **42%** of cases the single-char search is non-empty, so the fallback
does not fire — and the intended word is not shown even though the word index
*could* find it (verified: 104/104 findable). The learner sees a short wrong list
instead; median **2** candidates, p90 31.

This is accepted because the scenario is largely artificial. The simulation draws
*every* component of both characters without committing, whereas the real flow is:
draw the first character's components → see it in the bar → tap → the buffer
clears → draw the second. A learner reaching a full two-character buffer has
already scrolled past their answer twice. The threshold table above shows the
cure is far worse than the disease.

#### A side benefit: the pinyin is better here

The § 6p heteronym problem is *reduced* on this path. A word row's own
`pronunciation` is already context-resolved — 银行 carries `yín háng`, not the
isolated-character `xíng` — so every fallback candidate shows a reading that is
correct for that word. 100% of 2-char words have a pronunciation.

#### CONFIRMED 2026-09-07: extend to 3- and 4-character words

The fallback pool is **every det word of length 2, 3 or 4**, under the same
empty-only trigger. Bags are derived the same way (multiset union over all of the
word's characters), and coverage barely moves with length:

| word length | rows | bag derivable |
|---|---|---|
| 2 | 57,160 | 57,080 (**99.9%**) |
| 3 | 23,435 | 23,393 (99.8%) |
| 4 | 18,604 | 18,582 (99.9%) |

(These counts apply the § 6n buffer-equals-itself rescue, so they run slightly
ahead of the bare-column 56,316 quoted above.)

**The extension is not optional if 3- and 4-character words are to be reachable
at all.** With a 2-char-only pool, a 3- or 4-character buffer matches *nothing*:

| buffer from a discoverable word of length | list size, 2-char pool only | list size, 2–4 pool |
|---|---|---|
| 3 | median **0**, p90 0, max 1 | median 1, p90 3, max 13 |
| 4 | median **0**, p90 0, max 0 | median 1, p90 1, max 2 |

Recall is **200/200 at length 3 and 200/200 at length 4**.

#### ⚠️ The cost lands on the 2-character case — and ranking absorbs it

Containment is *superset* matching, so a short buffer matches long words freely.
Adding the 3/4-char rows inflates the list a 2-character learner sees:

| pool | list size for a 2-char buffer |
|---|---|
| 2-char words only | median **1**, p90 10, max 35 |
| 2–4 char words | median **9**, p90 49, max 186 |

This is survivable **only because the § 6k distance-first ranking sorts the extra
words to the bottom.** Closeness here is `candidate bag size − buffer size`, so an
exact-length match always precedes a longer word that merely contains the buffer.
Measured over 200 discoverable words per length, ranking the combined 2–4 pool:

| intended word length | top-1 | top-5 |
|---|---|---|
| 2 | 89.5% | **100%** |
| 3 | 98.5% | **100%** |
| 4 | 99.0% | **100%** |

**The intended word is in the first five, every time, at every length.** The list
grew nine-fold and the learner never sees it — which is the whole argument for
extending. If the ranking is ever changed to something that does not lead with
distance, this extension must be re-measured before shipping.

#### Open

- **Are word candidates visually distinguished** from character candidates in the
  bar, or is it one undifferentiated strip?

### 6r. Layout — CONFIRMED 2026-09-07

The keyboard occupies the usual system-keyboard slot at the bottom of the screen
and has three regions:

```
┌──────────────────────────────────────────────────────────┐
│  CANDIDATE ROW  (horizontally scrollable, dual-purpose)   │  ← § 6p
├───────────────────────┬──────────────────────────────────┤
│                       │                                  │
│  SUBMITTED COMPONENTS │        DRAWING SQUARE            │
│  (tap to remove)      │        (1:1 aspect)              │
│                       │                                  │
└───────────────────────┴──────────────────────────────────┘
```

| region | contents | tap does |
|---|---|---|
| **Candidate row** (full width, top) | *idle:* candidate characters/words for the current buffer. *while ink is present:* candidate **components** recognized from the ink. | *idle:* commits that character/word to the text field and clears the buffer. *drawing:* submits that component to the buffer and clears the canvas. |
| **Submitted components** (bottom-left) | the buffer, in submission order | removes that component from the buffer |
| **Drawing square** (bottom-right, majority of the area, **exactly square**) | the ink canvas | draws |

#### The candidate row is modal — this is the one risk worth naming

It shows two different kinds of thing depending on whether the canvas has ink.
That is what makes the single-row layout possible, but it means **the word the
learner is hunting for disappears the instant they start the next stroke**, and
returns when they submit or clear. Two consequences to design for:

1. **The empty-ink state is the word state.** Lifting the pen must NOT clear the
   canvas, or the row would flicker back to words between strokes. The row swaps
   to component mode on `strokeStart` and stays there until the canvas is
   explicitly emptied (component submitted, or an explicit clear).
2. **Some visual difference between the two modes is required** — otherwise a
   learner cannot tell whether the cell they are about to tap will commit a
   character or submit a component, and those are very different actions.
   **Settled:** a per-mode ground (gold while drawing — `orgM`, the friend-code card's
   gold — and blue when idle — `bluM`, the 写 switch key's face — since 2026-11-15; pale blue /
   green tints before; the EMPTY row — canvas and buffer both clean — is a paler gold, `org`,
   `CandidateRow.tsx` → `EMPTY_GROUND`, because nothing on it commits)
   plus the chip's border weight (the border weight was retired 2026-11-15, § 6z-12). A third cue, a vertical text label on the left of the
   row ("What you drew" / "Tap to insert"), shipped first and was **removed
   2026-09-09** by product decision so the chips get the full width — the bar now
   carries no label at all.

#### Removal re-runs the search

Tapping a submitted component removes it and the buffer search re-runs from
scratch (§ 6h). Because the buffer is an unordered multiset (§ 6d) there is no
"undo the last one" semantics to preserve — any component may be removed at any
time, and removing one **widens** the candidate list rather than narrowing it.
This is also the only escape from a misrecognized component, so it must never be
gated on the buffer being non-empty in some other sense.

#### Clearing the canvas — REVISED 2026-09-09: a clear key, ink only; 2026-09-24: undo + redo keys

**Code:** `src/features/beginnerKeyboard/BeginnerKeyboard.tsx` → `handleClear`,
`handleUndo`, `handleRedo`, `handleInkChange`, `inkKeySx`,
`.beginner-keyboard__controls`, `.beginner-keyboard__clear` / `__undo` / `__redo`;
`src/components/handwriting/WritingCanvas.tsx` → the imperative handle's `clear`,
`undo`, `redo`, `canRedo` and its `redoRef` stack; `src/components/handwriting/types.ts`
→ `WritingCanvasHandle`.

The left column, under the component buffer, ends in a **controls section**
(`.beginner-keyboard__controls`; the 1px divider rule that set it off from the parts
was removed 2026-11-15 — the raised keys separate themselves). Its key row holds three
ink keys, left to right:

| key | does | live when |
|---|---|---|
| **`Clear`** | empties the canvas | there is ink |
| **`Undo`** | drops the most recent stroke (LIFO) onto the redo stack | there is ink |
| **`Redo`** | re-appends the most recently undone stroke | the redo stack is non-empty |

All three act on **the canvas ink only — never the component buffer.** The buffer
keeps its own per-chip tap-to-remove, so the controls are orthogonal and neither
undoes the other's work. The redo stack is **dropped by a new stroke and by
`clear()`** (which also covers submitting a candidate), so redo only ever replays a
straight run of undos; a clear itself is not undoable.

**Placement (2026-11-15):** **square** keys (38×38 — the candidate chip face,
`keycapStyle.ts` → `CHAR_KEY_FACE` — able to shrink *as squares* via `aspect-ratio`
to a 30px floor, which the parts column's 152px floor means they never need; 4px apart) **right-aligned against
the canvas** — the row's right margin is `PARTS_COLUMN_PAD`, the same gap to the canvas
the part chips have (the canvas slot has no left inset). They used to split the column width with `flex: 1`.

**⚠️ The bottom-alignment rule:** the bottom of the key row's lips sits on the canvas's
bottom edge, at every keyboard size. The canvas hangs from the **top** of its slot
(`.beginner-keyboard__canvas-slot` `alignItems: flex-start`, 2026-11-17; it was
bottom-aligned before that), so when the width cap binds the spare height collects
**below** it. The `measure` effect records that spare height as `canvasSlack` (0 when the
canvas is height-bound), and the controls row pads its bottom by
`CANVAS_INSET + canvasSlack + KEY_LIP` — the lip paints `KEY_LIP` below the key's box —
so the keys rise with the canvas's bottom edge. Code: `BeginnerKeyboard.tsx` →
`canvasSlack`, the `measure` effect, `.beginner-keyboard__controls`.

**Look (2026-11-15, § 6z-12):** raised white **square** keycaps (38×38), **icon-only** like the
ā pad's ⌫ / ← → keys — Material Symbols `ink_eraser` for Clear (the writing notebook's
Eraser glyph; deliberately *not* ⌫, which on the ā pad deletes a character from the
field), `undo`, `redo`, all through `src/components/Icon.tsx` so they share one weight. The words live in
each key's `aria-label`. A disabled key sits flat at rest and does not press.

For feature testers the § 6w debug chips (dump, 🎯 target) sit on their **own row
inside the controls section, directly above** the ink keys
(`.beginner-keyboard__debug-row`), so the ink keys stay in the same place for every
account.

`Redo`'s enabled state is mirrored into React state by `handleInkChange`, which
wraps the composition's `onInkChange` and re-reads `canRedo()` — every change to
the canvas's redo stack is followed by an ink notification, so that is always current.

The keys are **disabled and greyed (opacity 0.4) when they have nothing to act on** rather than
hidden — a key that appears and disappears as the learner draws is a moving target
in the one row they reach for without looking. Like every other footer key it
swallows `mousedown` so the tap cannot move focus off the field.

Both go through the canvas's imperative handle (`clear()` / `undo()`), not through
the composition hook: the strokes live in the canvas, and each call re-notifies with
the new ink (`undo` re-scores the remaining strokes; `clear` sends an empty ink, which walks the candidate row back out of glyph mode into RESULT mode on
its own). There is deliberately no second write to the composition state.

**Superseded (2026-09-07): "submission is the only exit."** The first build had no
clear button, no undo and no redo, on the reasoning that where such controls live
is a layout question better answered against a running keyboard — it was, and the
answer is the footer row that the `ABC` escape had meanwhile created. The
consequence that decision asked us to accept — that a misdrawn or misrecognized
stroke could only be taken back by the two-step detour of submitting whichever
component the row offered and then tapping it out of the submitted strip — no
longer applies to ink. It still applies to a component already **in** the buffer,
which is why removal must stay unconditional (§ 6r "Removal re-runs the search").

⚠️ **An empty candidate row is still not allowed**, and the clear key does not
buy it back. Before the clear key, an unrecognizable ink was a hard dead end: no
cells to tap, so no way to empty the canvas. Clear is now *an* exit, but it is the
**wrong** exit for a learner who drew a real glyph — taking it throws the stroke
work away, when what they needed was a guess to correct. The component candidate
list
must therefore **never be allowed to come back empty while ink is present** — it
always offers its best guesses, however poor, exactly as § 6p's "show all
possibilities" rule does for characters. Whatever ranking the recognizer uses, the
list is truncated at the bottom, never at the top.

#### Committing — DECIDED 2026-09-07: the buffer always clears

Tapping any candidate — character or word — inserts it at the host field's caret
and **empties the buffer**. There is no "keep going" state.

So there are exactly two ways to type a multi-character word:

1. tap each character as it appears, one commit per character; or
2. draw **every component of the whole word** into one unbroken buffer, wait for
   the single-character list to go empty, and tap the word the § 6q fallback
   surfaces.

⚠️ **Route 2 is the only path to a word candidate, and it is only reachable by
accident.** The fallback fires on an empty single-character list, and the buffer
only reaches that state if the learner keeps drawing past the point where their
first character was already sitting in the bar. Nothing in the UI tells them to
do that. Accepted for v1 — the § 6q measurements (100% recall, top-5 at every
length) describe how well route 2 *works* once entered, not how often anyone
enters it. If word input turns out to matter, the fix is an explicit affordance,
not a change to the fallback rule.

#### Why the square matters

The recognizer (§ 6b/§ 6a) and every stroke template in `hanzi-writer-data` are
defined on a square coordinate system (x ∈ [0,1024], y ∈ [-124,900] — see
`src/components/handwriting/GlyphSvg.tsx`). A non-square canvas would need an
anisotropic normalization before the ink is scored, which distorts exactly the
aspect information that separates 日 from 曰. Keeping the canvas 1:1 makes the
normalization a uniform scale.

⚠️ **The square is the binding constraint on the left column, not the reverse.**
On a narrow phone the square consumes most of the keyboard height, and the
submitted-component strip gets whatever width is left. With a 4-component buffer
(§ 3b: average 2.09, max 6) that strip needs to hold up to six glyphs — it should
wrap or scroll vertically rather than shrink the square.

#### Open

- ~~**How are the two candidate-row modes distinguished?**~~ **Answered:**
  background tint + chip border weight. The leading label that also carried this
  was removed 2026-09-09.

### 6s. Ink → component — the matcher

This is the piece § 6b named but did not specify. Everything below is
**client-side**; there is no server call on the drawing path.

#### The pipeline

```
pointer events                     src/components/handwriting/types.ts  (Ink = Stroke[])
      ↓  on each strokeEnd
normalize      bounding-box centre, uniform scale by max(w, h)
      ↓
resample       each stroke → N points by arc length          (N = 16)
      ↓
score          against every component template               (895 of them)
      ↓
rank ascending → the candidate row (§ 6p), never empty (§ 6r)
```

Re-scored on every `strokeEnd`, not on a timer — the row is always current with
the ink actually on the canvas.

#### The template asset — build-time generated, bundled, not fetched

`hanzi-writer-data` ships `medians`: a sparse polyline per stroke
(木 → 4 strokes of 5, 4, 8, 6 points). Those are the reference trajectories. They
must be **resampled and normalized offline** into a single bundled asset:

| | |
|---|---|
| components with templates | **895 / 895** (§ 6b) |
| total strokes | 6,397 (avg **7.15** per component) |
| payload at N=16, int16 x/y | **400 KB** raw |
| the same as unminified JSON | 1.07 MB |

⚠️ **Do not reach for `src/components/handwriting/loadCharData.ts`.** That helper
fetches *one* character's data at a time, and (per its own comment) falls through
to a pinned CDN in production builds because Rollup cannot resolve
`import('hanzi-writer-data/<char>.json')`. A matcher needs all 895 templates
resident and offline; 895 CDN round trips on keyboard open is not a design.

⚠️ **Licensing.** `hanzi-writer-data` is **ARPHIC Public License**, not OFL. It is
already a bundled client dependency, so shipping it is settled — but a derived
template asset is a derivative work and the ARPHIC notice must ship with it, the
same way `NotoSansSC-OFL.txt` ships beside the subset font (§ 3e /
`generate-component-font.js`). This is unrelated to the makemeahanzi LGPL
question (§ 4.6), which concerns the *decompositions*, not the strokes.

#### RESOLVED 2026-09-07 (B2): all 895 components, N = 8 points, int8 — ~85 KB

The three dials are scope, points-per-stroke (N) and coordinate precision. All
eight combinations were built and brotli-compressed (brotli, because that is what
ships):

| scope | N | bits | strokes | raw KB | **brotli KB** |
|---|---|---|---|---|---|
| **895** | **8** | **8** | 6,397 | 100.8 | **84.9** ← chosen |
| 895 | 16 | 8 | 6,397 | 200.8 | 156.7 |
| 895 | 8 | 16 | 6,397 | 200.8 | 183.6 |
| 895 | 16 | 16 | 6,397 | 400.7 | 367.0 |
| 356 | 8 | 8 | 1,822 | 28.8 | 24.7 |
| 356 | 16 | 16 | 1,822 | 114.2 | 104.6 |

Note brotli barely dents full-precision coordinates (400 → 367 KB) but bites hard
on quantized ones (201 → 157) — int8 is cheaper than its 2× headline.

**Accuracy is flat across every variant.** Synthetic ink, noise 0.05, ~300
components per cell (top-1 / top-5, percent):

| variant | correct stroke count | one too few (joined) | one too many (split) |
|---|---|---|---|
| N=16, int16 | 99.0 / 99.7 | 66.3 / 86.1 | 29.1 / 50.2 |
| N=16, int8 | 100.0 / 100.0 | 64.6 / 86.7 | 32.4 / 48.5 |
| N=8, int16 | 99.7 / 100.0 | **71.4 / 86.7** | **32.4 / 53.8** |
| **N=8, int8** | **99.7 / 100.0** | 66.3 / 86.1 | 31.4 / 52.8 |

The N=16/int16 split-stroke cell reproduces the § 6s gating run's ungated arm
(30.1 / 49.8) to within sampling noise — the two harnesses agree.

The spread is sampling noise, not signal. **The precision dials are free** — 16
points and 16-bit coordinates store detail the matcher never uses, because scoring
averages point distances over a whole stroke and real ink is far noisier than the
quantization. N=8 is also **~40% faster to score**, so the small asset is the fast
one.

**Scope is the one dial that could cost a missed recognition**, so it stays at the
maximum: all **895**. See § 7f — the whole det table is expected to become
discoverable, which makes the 356-component scope a temporary number with no
future.

⚠️ **Make N and the quantization scale generator parameters, not literals.** They
appear in both the offline generator and the client loader, and the byte layout
depends on them. Kept as named build constants in one shared place, revisiting
this decision is a rebuild; hardcoded on both sides, it is a rewrite of both. This
is the entire reason B2 was ever a blocker.

#### Scoring cost — an honest range

Scoring one submission against all 895 templates measured between **~22 ms and
~190 ms** across runs of the same algorithm in Node on the dev box; the spread is
inner-loop shape and JIT, not anything meaningful. Take **tens of milliseconds to
~0.2 s** as the working figure, and note the browser will differ again.

It does not affect any decision here — a component submission is a discrete tap,
not a 60fps path — but it is the reason **N=8 was preferred over N=16 even though
size is not a constraint** (§ 7f): halving the points halves the inner loop.

#### Scoring: order-insensitive, direction-insensitive

Beginners get stroke order wrong constantly, and drawing a stroke backwards is
common. So the cost between one drawn stroke and one template stroke is

```
cost(a, b) = min( mean‖aᵢ − bᵢ‖ , mean‖aᵢ − b₍N₋₁₋ᵢ₎‖ )     ← forward vs reversed
```

and the component score is a **greedy assignment** of drawn strokes onto unused
template strokes, plus a constant for every template stroke left unmatched,
divided by `max(#drawn, #template)`. Greedy rather than Hungarian: the buckets
are tiny (avg 7 strokes) and the assignment is nearly always unambiguous.

#### ⚠️ ANSWERS open question #10: NO stroke-count gate — not a filter, not a penalty

This was the largest open question, and the measurement is unambiguous. Synthetic
ink over 300 components, noise 0.05, comparing a hard `n == ink.length` gate,
`±1`, ungated, and a soft `λ·|Δn|` ranking penalty:

| learner's stroke count | exact gate | ±1 | **ungated** | soft λ=0.02 | soft λ=0.05 |
|---|---|---|---|---|---|
| correct | 99.3 / 100 | 99.3 / 100 | **99.3 / 100** | 99.0 / 100 | 99.3 / 100 |
| one too few (two strokes joined) | **0.0 / 0.0** | 63.3 / 85.4 | **67.3 / 88.1** | 50.0 / 81.3 | 18.4 / 54.1 |
| one too many (a stroke split) | **0.0 / 0.0** | 29.8 / 51.2 | **30.1 / 49.8** | 20.4 / 42.1 | 10.4 / 21.1 |

*(top-1 / top-5, percent.)*

A hard gate scores **exactly zero** when the count is wrong, because the correct
answer is not in the candidate set at all — and getting the count wrong is not an
edge case for a beginner, it is the thing they are here to learn. Ungated wins or
ties everywhere, and the soft penalty only reproduces the same damage in
proportion to λ. **Stroke count must not influence the result at all.**

It is affordable: ungated scoring against all 895 templates measured **~22 ms**
per submission (Node, single-threaded, cold). Gating was never a performance
requirement — § 6b's stroke-count buckets are a description of the data, not a
design constraint.

#### The weak spot: split strokes

Even ungated, a learner who lifts the pen mid-stroke lands at **30% top-1 /
50% top-5** — clearly the worst case, and worse than joining two strokes
(67 / 88). The cause is the assignment model: one drawn stroke maps to at most
one template stroke, so a split stroke leaves a template stroke unmatched and
pays the constant twice over.

The fix, if it proves necessary against real ink, is **many-to-one assignment** —
allow consecutive drawn strokes to be concatenated and matched as one. Deferred:
it multiplies the search, and the numbers above are from synthetic ink.

#### ⚠️ How much to trust these numbers

The synthetic ink is generated by perturbing the templates themselves (scale
0.88–1.12, translation, Gaussian jitter, 20% of strokes reversed, stroke order
shuffled, optionally one stroke merged or split). **Real beginner ink differs in
ways this cannot model** — genuinely different stroke shapes, wrong proportions,
missing strokes entirely, extra strokes.

So read the table as a **comparison between gating strategies**, which is what it
was built for and where it is decisive, and **not** as a prediction of shipped
accuracy. The absolute numbers are optimistic. The candidate-row design (§ 6c)
exists precisely so that they do not have to be right.

> ⚠️ **THE ACCURACY NUMBERS BELOW ARE SYNTHETIC, AND THEY MISSED A TOTAL FAILURE.**
> Everything in § 6h and § 6j was measured on template medians replayed with noise
> and dropped strokes, scoring 85–100% top-1 — while the shipped matcher could not
> read a single real drawing, because the templates were stored vertically
> mirrored (§ 6y). Both sides of the benchmark were mirrored, so the error
> cancelled exactly and the numbers looked excellent.
>
> The bug is FIXED and the numbers below now describe the corrected asset, but
> treat them for what they measure: "can the scorer re-find a glyph it has already
> seen". They are not a prediction about a beginner's hand, and they demonstrably
> cannot see a whole class of failure. Real samples (§ 6w) are the only evidence
> that counts.

## 6t. BUILT 2026-09-07 — the recognizer

#### Where the two halves sit

The recognizer is two programs that never run at the same time, on two very
different inputs, that must land in the same coordinate space or nothing matches:

```
  ════════════ GENERATOR ═════════════        ════════════ RUNTIME ═════════════
  Node in the container, run BY HAND          The learner's browser
  once — its output is committed              on every strokeEnd

  dictionaryentries_zh                        pointer events on the square canvas
  ├─ components → 895 component glyphs        └─ Ink = [{ xs, ys, ts }, …]
  └─ 1-char word1 → 7,144 characters
     (union: 7,258 glyphs with strokes)
                 │                                             │
                 ▼                                             ▼
  hanzi-writer-data/木.json                   raw CSS-pixel coordinates,
  └─ medians: sparse polylines                wherever the canvas happens
     in a 1024-unit design box                to sit on screen
                 │                                             │
                 └───────────────┬─────────────────────────────┘
                                 │   two very different inputs,
                                 │   one canonical transform
                     ┌───────────▼────────────┐
                     │    inkGeometry.ts      │  ← ONE file, imported by both
                     │  resampleStroke   ──── │  8 pts/stroke, even by ARC LENGTH
                     │  normalizeStrokes ──── │  recentre + uniform scale max(w,h)
                     └───────────┬────────────┘
                                 │   both sides now in the same
                                 │   normalized box: x,y ∈ [-0.5, 0.5]
                 ┌───────────────┴─────────────────────────────┐
                 ▼                                             ▼
  quantize ×254 → int8                        Float32 fingerprint
  serialize + stamp the header                (stays in memory, never stored)
                 │                                             │
                 ▼                                             │
  glyph-templates.bin                                          │
  1.25 MB · committed to the repo                              │
                 │                                             │
                 │  fetched + parsed once per session          │
                 │  header checked: points/stroke, quant bits  │
                 ▼                                             │
  Float32Array of 77,416 stroke templates                      │
  + per-stroke centroids, DERIVED at parse                     │
                 │                                             │
                 └───────────────┬─────────────────────────────┘
                                 ▼
                     ┌────────────────────────┐
                     │   glyphMatcher.ts      │
                     │ ① coarse: centroids    │  2 floats/stroke, ~60× cheaper
                     │    ink × all 7,258     │  → best 200 survive
                     │ ② full: all 8 points   │  greedy stroke assignment,
                     │    ink × 200 survivors │  order- and direction-blind,
                     └───────────┬────────────┘  no stroke-count gate
                                 ▼
                     one ranked list, components and
                     characters mixed, each carrying its
                     `kind` bits → the candidate row (§ 6p/§ 6r)
```

The convergence point is the whole design. **A drifted `inkGeometry.ts` does not
crash** — both sides still produce numbers, still sort, still return a top
candidate. It is just wrong, quietly and permanently. Hence one shared file, a
header stamped into the asset, and a test that feeds the committed binary ink
built from the original medians.


The matcher half of § 6s is implemented and tested, over the **union** set —
components *and* whole characters. Nothing of the keyboard UI or the
component→character lookup exists yet.

| file | role |
|---|---|
| `src/components/handwriting/inkGeometry.ts` | `resampleStroke`, `normalizeStrokes`, `fingerprint`, and the two build constants `POINTS_PER_STROKE` (8) and `QUANT_SCALE` (254) |
| `server/scripts/backfill/chinese/generate-handwriting-templates.js` | offline generator → `src/assets/handwriting/glyph-templates.bin` |
| `src/components/handwriting/glyphTemplates.ts` | `parseGlyphTemplates`, `loadGlyphTemplates` (lazy, session-cached), `KIND_COMPONENT`/`KIND_CHARACTER`/`KIND_VARIANT`/`KIND_DISPLAY_FORM` |
| `src/components/handwriting/strokeScoring.ts` | `UNMATCHED_STROKE_COST`, `strokeCost`, `assignmentCost`, `shapeCost` — asset-free so the generator scores variants with the runtime's own metric (§ 6z-5) |
| `src/components/handwriting/glyphMatcher.ts` | `fingerprintInk`, `matchGlyphs` (keeps each glyph's best template), `explainGlyphMatch`, `CANDIDATE_POOL`, `VARIANT_COST_FACTOR` |
| `src/__tests__/glyphMatcher.test.ts` | 16 tests, all passing |

Renamed from `component*` on 2026-09-07 when the asset stopped being
components-only; `component-templates.bin` was deleted in the same pass.

**The asset shipped at 1,252 KB** for 7,258 glyphs / 77,416 strokes (1,275.5 KB
since § 6z-5 appended 317 in-context variants; § 6z-14 adds one display-form
template per display outline, 7,576 templates as of 2026-11-15). That is 12×
the components-only asset, and it is the right trade: it is a one-off download
cached for the session, § 7b expects the det table to keep growing anyway, and it
is what makes whole-character recognition possible at all.

#### Why the set is the union

A learner is never told to draw *parts*. Against a components-only asset, 想
returned 耤 替 赖 越 彗 — confident nonsense with nothing to signal the answer was
never in the set. So both halves are scored in one pass and ranked into one row.

Most entries play both roles (886 of the 895 components are CJK unified
ideographs; 781 are det headwords), so `kind` is a **bitfield on one template**
rather than two templates with identical strokes — duplicates would double-score
the same shape in every match. The bits are load-bearing at the UI: the candidate
row is a single mixed list, and they are what says whether a tap **appends to the
component buffer** or **commits as text** (answered 2026-09-07).

#### The cascade, and why 8× the search is faster

Scoring all 7,258 with the full scorer costs ~1.3 s — impossible for a keystroke.
So each submission runs a cheap pass first: every stroke collapses to its
**centroid** (2 floats instead of 16), making a template ~60× cheaper, and the
best `CANDIDATE_POOL` (200) reach the full scorer.

The prefilter is safe because centroids are invariant to precisely what the full
scorer already ignores — translation, scale, stroke order, stroke direction — so
it discards along the same axis rather than a new one. Recall was **measured, not
assumed**: 100% of true answers survived the coarse pass. It is the same
retrieve-then-rerank shape as gloss confusability's bi-encoder → cross-encoder
([GLOSS_CONFUSABILITY.md](./GLOSS_CONFUSABILITY.md) § 5).

The centroids are **derived at parse time, not stored** — they are a pure function
of the coordinates, so storing them would inflate the asset and add a second
thing that can drift from the shape it summarizes.

#### Measured performance (2026-09-07)

⚠️ All ink is **synthetic** — templates perturbed with jitter, rescaling,
translation, reversed strokes and shuffled order. Absolute numbers are optimistic;
the table is valid as a comparison between configurations.

| configuration | ink | top-1 | top-5 | time |
|---|---|---|---|---|
| components only, exhaustive (895) | clean | 100.0% | 100.0% | 66 ms |
| union + cascade, scored on components | clean | 100.0% | 100.0% | 41 ms |
| union + cascade, all 7,258 | clean | 99.5% | 99.5% | 57 ms |
| components only, exhaustive | noisy | 98.2% | 100.0% | 66 ms |
| union + cascade, components | noisy | 97.8% | 99.6% | 40 ms |
| union + cascade, all | noisy | 97.0% | 99.5% | 59 ms |
| components only, exhaustive | dropped stroke | 67.0% | 90.2% | 61 ms |
| union + cascade, components | dropped stroke | 66.1% | 84.4% | 37 ms |
| **union + cascade, all** | dropped stroke | **85.6%** | **95.5%** | 54 ms |

By drawn stroke count, union cascade on noisy ink: 1–3 → 97.8% / 23 ms;
4–6 → 98.4% / 36 ms; 7–9 → 98.4% / 46 ms; 10–14 → 95.9% / 65 ms;
15+ → 96.8% / 102 ms. **Accuracy is essentially flat in complexity; only time
scales**, and with the *drawn* stroke count rather than corpus size.

The dropped-stroke row is the surprise worth keeping: **more candidates made the
matcher better, not worse** (67% → 86% top-1). A component with a stroke missing
is often another real component, so the small set confidently offers the wrong
neighbour; the character templates give the true answer somewhere better to land.
This is the single most common beginner error, so the union set helps exactly
where it matters most.

#### The drift hazard, and how it is closed

The generator and the runtime must compute *identical* fingerprints; if they
diverge, every stored template silently becomes wrong — scores stay plausible,
rankings quietly rot, and nothing throws. Two defences:

1. **One implementation.** `inkGeometry.ts` is a pure, import-free client module,
   and the generator imports *that file* under tsx rather than reimplementing it.
2. **The asset header is checked at parse.** Points-per-stroke and quantization
   width are written into the blob and compared against the client's constants;
   a mismatch throws with an instruction to regenerate, rather than being read on.

`src/__tests__/glyphMatcher.test.ts` closes the loop from the other side: it
reads the **committed** asset and feeds it ink built from the **original**
hanzi-writer medians, so a drifted generator fails the suite.

#### Behaviour the tests pin

- a component ranks **first** against its own strokes (木 氵 心 目 一 口 女 言)
- stroke **order** shuffled → still first
- stroke **direction** reversed → still first
- scaled to 25% and translated off-centre → still first
- a **missing stroke** (目 minus one) → still in the top 5, which is the
  no-stroke-count-gate rule (§ 6s) expressed as a test
- **nonsense ink still returns candidates** — the § 6r dead-end guard. It predates
  the clear key and survives it: clearing discards the strokes, so an empty row
  would still leave a learner who drew a real glyph with no way to *correct* it
- a **whole character** ranks in its own top 5 (想 你 我 爱 谢 学)
- every candidate carries usable `kind` bits, and 木 comes back as **both**
- a `kindMask` restricts the list without changing its order
- **the coarse prefilter never changes the winner** — a pooled match and an
  exhaustive one over the same set agree
- ⚠️ **simplified-only, by scope**: 請 is absent from the asset even though
  `hanzi-writer-data` ships it, because the inventory comes from the simplified
  det table. **DECIDED 2026-09-07: this version does not accept traditional
  input.** A learner writing traditional gets confident nonsense with no signal —
  accepted, not a bug. Pinned as a test so the boundary is explicit; admitting
  traditional means adding traditional headwords to the det table, which is a
  data question rather than a keyboard one.

#### Asset format

Little-endian, **format version 2**: `"HWCT"`, version, points-per-stroke, quant
bits, reserved, `u32` count; then per template a `u32` codepoint (not `u16` — some
radicals sit outside the BMP), a `u8` **kind** bitfield, a `u8` stroke count, and
`int8` interleaved x/y. Since § 6z-5 a codepoint may repeat: the sorted standalone
block is followed by in-context variants carrying `KIND_VARIANT` (bit 2) on top of
the glyph's own role bits. That is a new flag, not a format change — a reader that
ignores the bit still scores correctly — so the version stayed at 2. § 6z-14 appends
one more block after the variants: display-form templates carrying
`KIND_DISPLAY_FORM` (bit 3), same reasoning, same version. The client decodes into one flat `Float32Array` rather
than ~620k small arrays, so the scoring loop walks memory instead of chasing
pointers.

v2 added the kind byte and widened the count from `u16`. The count is widened
ahead of need — 7,258 is comfortably under 65,535 — because § 7b expects the det
table to keep growing, and a format version bump is cheaper to spend now than
during a data expansion.

#### One tuning knob to revisit against real ink

`UNMATCHED_STROKE_COST` (0.35) in `strokeScoring.ts` sets how hard a
missing or extra stroke is punished. Too low and a three-stroke scribble matches
every eight-stroke component; too high and it becomes the hard stroke-count gate
that § 6s rejected. It is the first thing to tune when real ink is available, and
the likely lever on the weak split-stroke case.

---

## 6u. BUILT 2026-09-07 — the reverse lookup

The buffer→candidate half of § 6h/§ 6k/§ 6n/§ 6q is implemented and tested.
The keyboard UI is still unbuilt.

| file | role |
|---|---|
| `server/scripts/backfill/chinese/generate-handwriting-lookup.js` | offline generator → `glyph-lookup.bin` + `glyph-words.bin` |
| `src/components/handwriting/glyphLookup.ts` | `parseGlyphLookup`, `parseGlyphWords`, `lookupCharacters`, `lookupWords`, `lookupBuffer`, `findHintCharacter` (§ 6z-4), `loadGlyphLookup`, `loadGlyphWords` |
| `src/__tests__/glyphLookup.test.ts` | lookup + § 6z-4 hint-search tests |

### Bundled to the client, not served

| | |
|---|---|
| `glyph-lookup.bin` | **173.3 KB** (format **v3**, 2026-10-31) — 895 components, 9,855 characters, 17,651 component slots, plus per character a 0–5 hint tier in the flags byte and its default reading (§ 6z-4). v1 was 124.6 KB; the readings are the whole difference, and v3 reuses the same flags byte |
| `glyph-words.bin` | **699.8 KB** — 99,200 words of length 2–4 (still format v1; the two files version independently) |

**Two files, because they are needed at different moments.** The character index
must be resident before the keyboard can show anything; the word pool is ~6×
larger and matters only when a search comes back empty. They are fetched in
parallel, and `lookupBuffer` accepts a null pool — until the word asset lands the
keyboard works normally and only the § 6q fallback is inert.

### Atomic characters are carried in the index

The generator loads **all 9,855** single-character headwords, not just the 6,935
that decompose. The 2,920 atomic rows cost ~26 KB and exist solely to serve the
§ 6n rescue — without them 人 口 木 大 子 一 are structurally absent from every
candidate list. They cost nothing at query time either: the scan rejects any
candidate whose bag is smaller than the buffer before doing any work.

### A linear scan, not the § 6e inverted index

§ 6e describes an inverted index, which is the right shape for a server holding
one index for every user. On the client the corpus is 9,855 characters and a full
scan is **0.16–0.55 ms**, far under the frame budget, re-run only on a tap.
Posting lists would add a build step, a second representation to keep consistent
with the bags, and a few hundred KB to save time that was never being spent.

The word pool is 10× larger but fires only on empty, and its bags are derived
once at parse rather than per query, so the same reasoning holds: **4–6 ms**.

### Measured, against the numbers § 6 predicted

Parse: **6 ms** for the index, **68 ms** for the words (including deriving all
522,753 word-bag entries).

| buffer | candidates | time | top of list |
|---|---|---|---|
| 人 | 331 | 0.55 ms | 人 以 令 余 今 介 伞 内 |
| 人人 | **55** | 0.31 ms | 从 坐 众 纵 巫 丛 耸 俎 |
| 人人人 | **4** | 0.16 ms | 众 閦 赍 赑 |
| 口 | 880 | 0.53 ms | 口 后 右 司 向 哉 中 可 |
| 氵 | 388 | 0.41 ms | 泽 泾 氵 海 河 汤 流 清 |
| 氵工 | 3 | 0.32 ms | 江 鸿 茳 |

These match § 6h's measured 55 and 4 exactly. The single-component buffers run
**one ahead** of the numbers quoted there (331 vs 330, 880 vs 879, 388 vs 387)
because the § 6n rescue adds the character itself — and it lands **first**, which
is the intended behaviour: a learner who draws 人 and stops most likely means 人.

The word fallback, buffer = every component of both characters:

| word | candidates | rank | time |
|---|---|---|---|
| 江湖 | 11 | **0** | 4.0 ms |
| 朋友 | 28 | **0** | 5.8 ms |
| 清明 | 8 | 1 | 6.1 ms |
| 图书馆 | 2 | **0** | 4.3 ms |
| 计算机 | 1 | **0** | 3.9 ms |

清明 sits at rank 1 behind 明清 — the two words are anagrams, so their derived
bags are **identical** and no component-based signal can separate them. That is a
floor of the design, not a ranking bug: order is never consulted (§ 6d).

### Behaviour the tests pin

- **multiplicity, not bare containment** — 人人 keeps 从 and 众, drops 人; 人人人
  keeps 众 and drops 从. This is the § 6e `jsonb @>` trap expressed as a test.
- the list **narrows sharply** on the second component (§ 6j's cliff)
- the § 6n rescue fires **only** for a single-component buffer, lands at
  distance 0 and in the top 3, and **never duplicates** a character containment
  already found
- ranking is **distance-first**, unscored characters sort **below** scored ones
  (the NULLS-LAST trap), and NULL-frequency ties break by usage descending
- `limit` truncates the **display, not the search** (§ 6k)
- the fallback fires on **empty, not few**, and stays inert with a null pool

### The NULL sentinel

`frequencyScore` is stored as **0 for NULL** rather than as a nullable field.
97.4% of characters (9,597 of 9,855) are unscored, and a plain descending sort
over a nullable column floats every one of them **above** the 258 the app teaches
— the exact inverse of the intent, and § 6k's single easiest mistake. Storing 0
makes NULLS-LAST fall out of an ordinary descending sort.


## 6v. BUILT 2026-09-07 — the keyboard surface

The § 6r layout, the composition state machine and the host seam are implemented.
**The keyboard is now end-to-end**: draw 氵, tap it, draw 工, tap it, tap 江 —
that walk is a passing test.

| file | role |
|---|---|
| `src/features/beginnerKeyboard/BeginnerKeyboardProvider.tsx` | app-wide focus listener, the `zh` gate, publishes the inset |
| `src/features/beginnerKeyboard/BeginnerKeyboardHost.tsx` | raises the keyboard on focus, OS-keyboard suppression, the `ABC` escape |
| `src/features/beginnerKeyboard/eligibility.ts` | which fields qualify (pure `isEligible` + DOM read) |
| `src/features/beginnerKeyboard/insertAtCaret.ts` | writes through React's value tracker |
| `src/features/beginnerKeyboard/insetContext.ts` | `useBeginnerKeyboardInset`, `--beginner-keyboard-inset` |
| `src/features/beginnerKeyboard/useKeyboardInset.ts` | `useKeyboardInset` / `useKeyboardTransition` — ours ∪ the OS keyboard's occlusion; `unionKeyboardInset` + the `--keyboard-inset` / `--keyboard-inset-timing` variables the provider publishes for popups |
| `src/features/beginnerKeyboard/BeginnerKeyboard.tsx` | the three-region layout; sizes the square canvas |
| `src/features/beginnerKeyboard/CandidateRow.tsx` | the modal row (§ 6p/§ 6r) |
| `src/features/beginnerKeyboard/ComponentBuffer.tsx` | the component buffer, one chip per part, tap to remove one |
| `src/features/beginnerKeyboard/useComposition.ts` | ink + buffer + the derived candidate list |
| `src/features/beginnerKeyboard/compositionRules.ts` | the pure decisions, extracted so they are testable |
| `src/features/beginnerKeyboard/useGlyphAssets.ts` | loads the three assets independently |
| `src/features/beginnerKeyboard/useKeyboardViewport.ts` | web ÷ Capacitor adapter |
| `src/features/beginnerKeyboard/debugSnapshot.ts` | the author dump payload, pure (§ 6w) |
| `src/features/beginnerKeyboard/DebugDumpButton.tsx` | the floating author-only button (§ 6w) |
| `src/__tests__/beginnerKeyboardComposition.test.ts` | 17 tests, all passing |
| `src/__tests__/beginnerKeyboardDebugSnapshot.test.ts` | 10 tests, all passing |
| `src/__tests__/support/inkFromMedians.ts` | the ONE place synthetic ink is built — and flipped (§ 6y) |
| `src/__tests__/support/realInk.json` | two captured hand-drawn samples, the y-inversion regression fixture |

### ~~The mixed row, and what a tap means~~ — SUPERSEDED by § 6x (2026-09-07)

**The rule described here no longer holds.** It was: `kind` bits decide the
action, anything carrying the component bit appends, so tapping 木 buffers 木 and
tapping 想 commits 想.

§ 6x replaced it with **every glyph appends**, because no predicate on the glyph
survives the 尔 case. Kept as a record of what was tried, not as a description of
the code — see § 6x for the rule in force.

The mode is signalled **two ways at once** — a ground colour and the chip's border
weight (a commit chip is outlined heavier). It was three until the row's vertical
label was dropped (2026-09-09); colour alone would fail exactly the learners this
is for, which is why the border-weight channel must stay. That is now a distinction between the two
ROWS rather than between chips within one row, which makes it easier to read, not
harder.

### The canvas is sized from height, and must stay square

`normalizeStrokes` scales ink by the larger box dimension, so ink drawn in a wide
rectangle is squashed relative to the templates **before it is ever scored**. A
non-square canvas degrades recognition rather than merely looking wrong. It is
measured off the lower region's HEIGHT (height is the scarce axis on a keyboard)
and capped at 60% of the width so the buffer column cannot collapse on a narrow
phone.

### Clearing the canvas

The footer row's `Clear` key (§ 6r, added 2026-09-09) empties the **ink** and
nothing else; its `Undo` / `Redo` keys (added 2026-09-24) step through the
strokes one at a time. Submitting a candidate
remains the other way out of a full canvas, and the only one that keeps the work —
which is why `matchGlyphs` must never return an empty list for non-empty ink, and
why that is a test in both suites.

### The host seam

`BeginnerKeyboardProvider` wraps `Layout` in `App.tsx` and listens for `focusin`
on the document — it bubbles, so one listener sees every field in the app,
including ones inside portals. Wrapping inputs individually was rejected: it would
have meant editing scores of call sites and silently missing every input added
later, so the keyboard would work where someone remembered and not where they did
not.

Focusing an eligible field mounts `BeginnerKeyboardHost`, which raises the
keyboard **immediately** — no prompt (see § 7a). It sets `inputMode="none"`, then
**blurs and refocuses**: without the blur, iOS Safari keeps the OS keyboard up and
both are on screen at once. The field keeps focus throughout (every control
prevents `mousedown` default), because insertion happens at the caret.

**The tapped caret survives the dance** (2026-11-21). `focusin` fires inside the tap's
default action, before the browser has moved the caret to the tapped spot, so the blur
is deferred one frame (the tap has landed by then). The caret/selection is then
snapshotted, the field blurred, refocused on the next frame, and the selection restored
(`BeginnerKeyboardHost.tsx` → `refocusKeepingCaret`; also used by `switchToOsKeyboard`).
Before this, the first tap into a field put the caret at the field's old position (its
start or end) rather than where the learner tapped.

`inputMode` is restored on unmount and when `ABC` hands the field back (that key
lives in the switch bar since 2026-09-21 — § 6z-2). A
field left at `"none"` can never raise a keyboard again — a leak that presents as
a permanently dead input, long after the learner has left the page.

⚠️ **Focus loss is not dismissal.** The activation itself blurs the field, so a
naive `focusout` teardown would kill the keyboard at the moment it must survive.
The provider defers the check a frame (mid-blur there is no active element) and
only clears when focus lands outside both the field and our own surface.

⚠️ **The host is keyed per field.** Without the key React reuses the component
across two different fields, and its `inputMode` cleanup runs against the new
field rather than the old — leaving the previous one stuck at `"none"`. A
consequence: nothing that must outlive a field can live in the host — the
`写`/`ABC` choice is held by the provider for that reason (§ 6z-3).

### The viewport adapter

`useKeyboardViewport` is the only file that knows whether the app is a web page
or a native shell.

| | web | Capacitor |
|---|---|---|
| source | `visualViewport` shrink, an **inference** | `keyboardWillShow.keyboardHeight`, a **fact** |
| threshold | 120 px, so a collapsing URL bar is not read as a keyboard | none needed |
| desktop | reports nothing; falls back to 320 px | n/a |

⚠️ **Our keyboard's height is a SETTLED OS reading, never a live one.**
`BeginnerKeyboardHost` caches the OS keyboard's height at module level (so fields
that never saw the OS keyboard still match it), but only after a reading has held
for `OS_HEIGHT_SETTLE_MS` (500 ms) without being superseded; until then it uses
`DEFAULT_HEIGHT` (320 px). The cache used to take *every* visible reading, and
`visualViewport` reports partial heights while the OS keyboard slides. The worst
one came from a dismissal (`ABC` → `写`, or the blur/refocus suppression dropping a
keyboard that had started rising), because the last reading above the 120 px
threshold is a partial one. That value then stuck for the rest of the page's life,
and every later field got a squeezed, half-height keyboard.
(`BeginnerKeyboardHost.tsx` → `observedOsHeight`, `OS_HEIGHT_SETTLE_MS`;
`useKeyboardViewport.ts` → `DEFAULT_HEIGHT`.)

⚠️ **Capacitor is not installed yet.** The native path is written against the
documented `@capacitor/keyboard` events but is reached through a **runtime probe**
of `window.Capacitor.Plugins` rather than an import, so the file compiles and runs
today on the web path. Adopting Capacitor means replacing the probe with the real
import; nothing else in the hook changes.


## 6w. BUILT 2026-09-07 — the author debug dump

Every accuracy number in § 6h and § 6j was measured against **synthetic** ink:
template medians replayed with noise and dropped strokes. That is an honest proxy
for the shape of the problem and a poor one for a real hand — stroke order,
hooks, ligatures and where a stroke starts are all things the synthetic corpus
gets right by construction and a beginner gets wrong constantly.

So when a character misrecognizes on a real device, there is no way to reproduce
it from a description of what happened. The dump closes that gap: it is **the
exact ink**, so `matchGlyphs` can be re-run against it offline and the ranking
inspected.

**The gate is `useTestingFeatures()`** (`src/hooks/useTestingFeatures.ts`,
docs/FEATURE_TESTING.md): the `users.isFeatureTester` grant (migration 178) **and** the
per-device "Enable testing features" switch (td header flask). Until 2026-11-15 it read the account
flag alone, so a tester demoing the app as a learner still saw the button; until migration
185 the gate was `users.isTemplateAuthor`. It is decided in `BeginnerKeyboardProvider` (the
only layer in the feature holding auth) and passed down as `debug`. Like every other
client-side tester check it is **UX only**: nothing here is
privileged, there is no server call behind it, and the same payload is derivable
from the console. The gate exists so the button is not in everyone's way.

**Where it sits.** On its own row (`.beginner-keyboard__debug-row`) directly
above the `Clear`/`Undo`/`Redo` key row, inside the divided controls section at the
bottom of the left column.

It first floated over the keyboard's top edge, on the reasoning that all three
regions (§ 6r) are load-bearing and a button placed in one would either steal a
candidate slot or shrink the canvas — and shrinking the canvas *degrades
recognition*, the one thing a debugging tool must not do. **That was wrong in
practice**: the strip above the keyboard is where the focused field sits, so the
chip covered the very text the author was watching. The footer row costs the
canvas nothing and is beside it rather than above it.

**What one press produces** — logged to the console *and*, where the context is
secure, copied to the clipboard (the label says which):

| field | why |
|---|---|
| `ink` | the strokes, in canvas px, timestamps rebased onto the first sample |
| `canvasSize` | scale context — separates "drew it tiny in a corner" from a matcher failure |
| `buffer` | the components already submitted — flat, and so also the exact list the lookup searched (there was a separate `leaves` field until the buffer went flat; see § 6x) |
| `suggested` | the glyph row **in row order** (after § 6z-6's buffer-fit re-ranking), 40 deep: `cost` (matcher), `rankCost` (what the row sorted by), `variant` (§ 6z-5 template won), `displayForm` (§ 6z-14 template won), `hint` (`你+0` = the bubble's character + components still missing) — snapshot `v: 4` |
| `direct` | the § 6z-8 green direct-commit chip the row led with, or `null` |
| `results` | buffer lookup output, 40 deep |
| `target` | the intended character: its expansion, its rank in the **full** result list, its own cost, and the per-stroke pairings the scorer chose. ⚠️ The target is the author's **persisted** choice (`localStorage`, `beginnerKeyboard.debugTarget`) — it survives reloads, so a dump can carry a stale target from an earlier session; tap the `dump→X` chip to change it |
| `assets` | which of the three assets had loaded, so a thin dump is not read as a bad match |

**Setting the target.** A 🎯 chip beside the dump button opens `window.prompt`,
which borrows the OS keyboard — the one with pinyin on it — so the author types 你
the ordinary way and the footer pays no permanent width. It persists in
`localStorage`, because an author debugs one character over many attempts and
several reloads; the dump button then reads `dump→你`.

`explainGlyphMatch` (`glyphMatcher.ts`) produces the pairings by threading an
optional recorder through the same `assignmentCost` the scorer uses, so the
explanation can never describe an assignment the scorer did not make. ⚠️ It scores
the whole corpus to establish a rank — far more work than the two-stage cascade
does on a keystroke — so it is a debugging path only.

Three decisions worth keeping:

- **Both candidate lists, regardless of mode.** The row is modal and shows one of
  them; the failures worth debugging are precisely the ones where the *other* list
  is the wrong one — a buffer that will not resolve, or a fine glyph guess sitting
  behind a bad lookup.
- **40 deep, not the row's 12.** The usual question is "where *did* the right
  glyph rank?", and a list truncated at what the learner could see cannot answer
  it — rank 19 and "never scored at all" look identical on screen and are
  completely different bugs.
- **Valid JSON, leaf blocks collapsed to one line.** Replayability is the whole
  point, so it must `JSON.parse`; a plainly pretty-printed dump of a 12-stroke
  character runs past a thousand lines and stops being pasteable. A 4-stroke
  character with a one-component buffer comes to 115 lines / 5.5 KB.

`beginnerKeyboardDebugSnapshot.test.ts` pins the round trip: real ink → snapshot →
formatted text → `JSON.parse` → ink → matcher, asserting the candidate list is
unchanged. If the compaction ever loses too much, that fails rather than quietly
producing dumps that debug the wrong thing.

## 6x. BUILT 2026-09-07 — expansion, and why the buffer stopped being a list of components

**Found by the first real hand-drawn sample** (§ 6w's dump, on a device). A
learner writing 你 draws 亻 and then 尔, because that is how a human sees the
character. The index could never match that buffer:

```
你  →  [亻, ⺈, 小]      ← the components column, level-1 leaves
尔  →  [⺈, 小]          ← 尔 is not a component at all; it decomposes too
```

Expecting the learner to know the canonical decomposition is not reasonable —
nothing on screen teaches it, and 尔 is a shape they can see while ⺈ is not.

### The rule

**The 895 components are the alphabet.** Anything selected from outside it is
translated into that alphabet on the way into the buffer
(`expandGlyph`, `glyphLookup.ts`). Drawing 亻 then 尔 now yields `[亻, ⺈, 小]` —
exactly 你's stored bag, so 你 comes back at **distance 0, rank 0**.

Two things it is deliberately NOT:

| not this | why |
|---|---|
| "always expand" | 丁 **is** a registered component (of 打) and also a headword decomposing to `[一]`. Expanding it would destroy 打. A glyph already in the alphabet passes through untouched. |
| recursive | the stored bags are already at leaf granularity — `想 → [木, 目, 心]`, none of which decompose further. Recursing would shred bags past the granularity the index is keyed on. |

Coverage over the 7,258 offerable template glyphs: **6,935 expand**, 209 are
atomic headwords (correct — § 6n's rescue handles them), 114 are absent from the
index entirely (best-effort: they stand for themselves and match nothing).

### ~~The buffer holds SUBMISSIONS, not components~~ — REVERSED 2026-09-09

**The buffer is a flat list of components again.** What follows is the rule that
stood between 2026-09-07 and 2026-09-09, kept because the reasoning for it is
still the honest argument against the current design:

> A chip shows what the learner **drew**; the search runs on what it expands to.
> Draw 尔 and you get one chip reading 尔, contributing `⺈ 小`, with the leaves
> printed under the glyph small and muted. That line is there to be *reassuring*
> rather than instructive — "yes, that counted as two parts" — which is what makes
> an unexpected result row explicable instead of mysterious.
>
> One tap removes the whole submission. Removing half of it would leave a
> component the learner never drew and cannot see.

#### What it is now

Expansion is unchanged — the 895 components are still the alphabet, and
`expandGlyph` still runs on the way in. What changed is that the **leaves** are
what land in the buffer, each as its own chip. Drawing 尔 appends two chips, `⺈`
and `小`, and each is removable on its own.

The `Submission` record is gone; `buffer` is a `string[]`
(`compositionRules.ts` → `bufferAfterSelect`, `bufferAfterRemove`). So is
`bufferLeaves` — the buffer *is* the leaves, and `useComposition` passes it
straight to `lookupBuffer` with nothing to flatten.

| | before | now |
|---|---|---|
| chip | the drawn glyph, leaves printed under it | one component |
| draw 尔 | 1 chip | 2 chips |
| one tap removes | the whole submission (2 components) | 1 component |
| buffer type | `Submission[]` | `string[]` |

#### Why

The strip was a **display list layered over a search list** — two things to keep
in step, and a chip whose glyph was not in the buffer being searched at all. The
small muted leaf line existed only to reconcile them, which is a tell: a UI that
needs a footnote to explain its own contents is showing the wrong contents. One
list, shown verbatim, needs no footnote.

#### The cost, accepted

The quoted rule above is right that a learner can now remove `⺈` and be left
holding `小`, a part they did not draw and may not recognise. It is recoverable
rather than a dead end — the result row repopulates from whatever is left, and
drawing 尔 again re-adds both. Pinned as a test ("removes ONE component, even one
the learner never drew directly") so the behaviour is deliberate rather than
incidental.

Debug dumps (§ 6w) went to **`v: 2`** in the same pass: the snapshot's `buffer`
and `leaves` fields were the same list once the buffer went flat, so `leaves` was
dropped rather than left as a duplicate.

### Consequence: every glyph appends (§ 6r's tap rule is superseded)

The old rule was "carries the component bit → append, otherwise commit". It
cannot survive expansion, and the case that killed it is the motivating one: 尔 is
`kind = 2` (character only) **and** discoverable, so every version of "commit if
it is a real character" sends 尔 to the text field. There is no predicate that
separates "meant as a part" from "meant as a word" — for 尔, 木 and 你 the honest
answer is both.

So the glyph row does exactly one thing, and committing moved entirely to the
result row. Appending a whole character puts its own bag in the buffer, so it
returns at distance 0, rank 0 — the first chip. **Drawing a whole character costs
one extra tap, and it is the same two taps every time.** The modality § 6r calls
"the one risk worth naming" is now a distinction between the two rows rather than
between chips inside one row.

> **Amended 2026-09-28 (§ 6z-8):** the extra tap is gone for the common case. A
> glyph-mode row may now LEAD with one green direct-commit chip repeating the top
> guess. The glyph chips themselves still only append — § 6z-8 does not pick
> "part or word" for the learner; it offers both side by side.

### It also softens § 6k's partial-buffer problem

Measured over the 200 discoverable decomposable characters, before expansion:

| buffer state | components | in top 12 | median rank |
|---|---|---|---|
| after 1st component | 2 | ~90% | 3–5 |
| after 1st component | **3** | **6.9%** | **179** |
| after 1st component | 4 | 0% | ~580 |
| full bag | any | **100%** | **0** |

Distance strictly outranks `frequencyScore`, so 你 — which scores the maximum 5 —
sat at **rank 146** after 亻 alone. Expansion does not change that sort; it makes
it matter less, because the learner reaches the full bag in fewer draws. **The
sort itself is still an open question** (§ 7g).

## 6y. FIXED 2026-09-07 — the y-axis inversion, and why the benchmark could not see it

**The templates were stored vertically mirrored relative to real ink for the whole
of the feature's development.**

hanzi-writer stores strokes in a 1024×1024 box with its origin at the **bottom**
left — which is why its own renderer wraps them in `scale(1, -1) translate(0, -900)`.
A `<canvas>`, and so every stroke a learner draws, has its origin at the **top**
left. Nothing converted between the two.

### What it cost

| ink | rank of 尔 among 7,258 |
|---|---|
| real hand-drawn sample 1 | 1409 |
| real hand-drawn sample 2 | 1670 |
| **either sample, y flipped** | **0** |

The flipped pairings also become the identity permutation (drawn stroke *i* ↔
template stroke *i*), which is the signature of a genuine match; mirrored, the
greedy assignment returned a scramble. Cost of the *best* match was ~0.18 either
way — the corpus median is ~0.28 — so the metric had almost no discrimination
left, which is what a mirrored comparison looks like from the outside.

### Why every test passed anyway

**The synthetic ink was built from the same y-up medians as the templates.** Both
sides were mirrored, the error cancelled exactly, and § 6h/§ 6j reported 85–100%
top-1 for a matcher that ranked real drawings around the 20th percentile. Two
earlier symptoms were misread as noise rather than as this: a flat cost
distribution on real ink, and a scratch harness that "wrongly" negated y and got
亻 and 小 ranked 0 and 2 — it was right, and the vertically-forgiving glyphs were
the ones that survived the mirror.

### The fix, and the guard

The conversion goes in `generate-handwriting-templates.js`, where the foreign
coordinate system enters the app — the shared `fingerprint` normalizes about the
bounding-box centre, so negation commutes with it. The asset was regenerated
(same 7,258 templates, same 1252.2 KB).

Three things now hold the line:

1. **`src/__tests__/support/inkFromMedians.ts`** is the only way a suite builds
   synthetic ink, and it flips. The convention is stated once.
2. **`src/__tests__/support/realInk.json`** checks in the two captured samples
   verbatim. They are the only evidence in the repo about a human hand — never
   regenerate them from medians.
3. **`explainGlyphMatch` asserts the identity permutation** on a real sample, so a
   future inversion shows up as a scrambled assignment rather than a slightly
   worse number.

> **The general lesson.** A benchmark built from the same source as the thing it
> tests cannot see an error in the transform between them. § 6h/§ 6j were not
> merely optimistic — they were structurally blind, and the only reason the bug
> was found is that a real device produced a dump (§ 6w).

## 6z. BUILT 2026-09-09 — appearing, disappearing, and why focus stopped binding

Two changes that only make sense together: the surface now **animates**, and focus
is now a **trigger** rather than the thing that holds it open.

Code: `BeginnerKeyboardProvider` (the whole dismissal model),
`BeginnerKeyboardHost` (the transition and the close chevron),
`eligibility.ts` → `KEEP_OPEN_VALUE`, `isKeepOpenTarget`,
`transition.ts` → `useBeginnerKeyboardTransition`.

### The bug this fixes

§ 7a's rule was *the keyboard exists exactly while an eligible field is focused*,
enforced by a `focusout` handler that cleared the field on the next frame unless
focus had landed on another field or inside our own surface. That is correct for a
field sitting alone on a page and wrong for a field sitting in a **composer row**.

On desktop a `<button>` takes focus when it is clicked. So in the immersive-world
composer, pressing **send** — or the then-present volume chip, or the helper toggle — focused a
button, which was neither a field nor inside the keyboard, and the keyboard was
torn down at the exact moment the learner was using it. Nothing was lost (the text
survives), but the keyboard vanished mid-sentence and had to be re-summoned by
tapping back into the field.

### The model now

| event | result |
|---|---|
| focusin on an **eligible field** | opens the keyboard, or **retargets** an open one — `open` never goes false, so there is no exit/enter flicker between two fields. A retarget **keeps the half-built character** — ink and buffer carry over (§ 6z-9) |
| focusin or pointerdown inside **our own surface** | nothing |
| focusin or pointerdown inside a **`data-beginner-keyboard="keep"`** region | nothing |
| the **close chevron** in the switch bar | closes (it moved out of the keyboard's footer — § 6z-2) |
| in `ABC` mode, the **OS keyboard minimized** from its own controls (Android back, a hide key) while the field keeps focus | closes, as the chevron would — § 6z-2 "Minimizing the OS keyboard" |
| pointerdown or focus **anywhere else** | closes |
| route change, language switch, target field disconnected | closes immediately, no transition |

Three things worth being explicit about:

**1. It is an allow-list, and that direction is deliberate.** A control added
anywhere in the app is, by default, a control that dismisses the keyboard. The
opposite default would mean a new button somewhere unrelated could trap a learner
under a keyboard they cannot close.

**2. `pointerdown` is listened for separately from focus, and in the capture
phase.** Most taps never move focus at all — a touch device does not focus a
`<button>`, and a tap on inert background focuses nothing — so a focus-only model
would leave the keyboard dismissible only by finding something focusable. Capture
so a handler that stops propagation cannot strand it.

**3. Closing raises nothing in our place.** `close()` blurs the target field,
which keeps its text and simply stops being focused. Handing back to the **OS**
keyboard is a different action with its own control (`ABC`), and conflating the
two would mean a learner who wanted the screen back got a system keyboard instead.

### `data-beginner-keyboard` now has two values

The attribute that already carried the opt-out grew a second value rather than
gaining a sibling attribute, because they are the same question asked at two
moments: *may this field raise the keyboard*, and *may this element dismiss it*.

| value | meaning |
|---|---|
| `off` | never raise the keyboard on this field or anything inside it (§ 7a) |
| `keep` | interacting here does not dismiss an open keyboard (this section) |

Both are inherited from any ancestor. **No `keep` region exists today**: the only one was
the Immersive World composer root (removed 2026-11-09), marked on the root rather than on
its buttons so a control added to the row later inherited it. The value stays supported
for the next composer-shaped page.

**Nearest declaration wins (2026-09-20).** The two values nest and shadow each
other: `attributeInForce` in `eligibility.ts` resolves the single closest element
carrying the attribute and reads its value, rather than each value looking for its
own nearest region. Both `isKeepOpenTarget` and `traitsOf`'s `optedOut` go through
it. The case that forced it was inside that one `keep` region — the Immersive World
composer's quick-dictionary field was marked `off`, and with
per-value `closest()` the outer `keep` was found regardless of the inner `off`.
**That marking was removed 2026-09-24** (see *Known gap* below), so no `off`-inside-
`keep` exists today; the nearest-wins rule stays because it is the correct
semantics for any future nesting.

### The transition, and why `field` outlives `open`

`Slide direction="up"`, **300 ms in and 220 ms out** — getting out of the way
should feel immediate, arriving over the learner's content should not. `appear` is
set so the first mount slides in as well; without it the keyboard would animate
away but arrive instantly, which reads as a glitch. `prefers-reduced-motion:
reduce` gets the same two states with a zero-length transition, not a different
behaviour.

The switch bar (§ 6z-2) rides **inside** that sliding surface rather than beside
it, and staggers its own short travel on top — see that section for why it is not
simply given the keyboard's timing.

The exit needs a mounted element with a field to animate against, so the provider
holds two pieces of state instead of one: `open` drives the transition, `field`
survives until the host reports `onExited`. **`open`, not `field`, is the answer to
"is the keyboard up".**

### A reserving page travels with it

The keyboard is portaled over the app and cannot push anything, so a page with
something pinned to the bottom reserves the space itself off the inset context
(§ 7a). That inset is a plain number changing in ONE step — so the immersive-world
composer used to **jump** to its final position in a single frame while the
keyboard was still sliding up behind it. Two events, not one surface arriving.

`transition.ts` is therefore the single description of how the keyboard travels,
and a reserving page borrows it:

```tsx
const keyboardInset = useKeyboardInset();
const keyboardTransition = useKeyboardTransition('padding-bottom');
// …
contentSx={{ paddingBottom: `${keyboardInset}px`, transition: keyboardTransition }}
```

`useBeginnerKeyboardTransition` reads the **direction off the inset itself** — a
non-zero inset can only mean the keyboard is arriving — so a caller never tracks
open/closed of its own. That works because the provider zeroes the inset the
moment the exit STARTS rather than when it finishes: the page gives the space back
while the keyboard slides down, in parallel, instead of snapping back afterwards.
It returns `'none'` under reduced motion.

The durations and curves (`BEGINNER_KEYBOARD_SLIDE_MS`, `BEGINNER_KEYBOARD_EASING`
— matched to the MUI transition tokens `Slide` uses by default) live in that one
module because the host, the provider and every reserving page must agree on them.
No page consumes it today — its only consumer was Immersive World's play page (removed
2026-11-09).

`transitionForInset(inset, property)` is the pure function underneath; the two
hooks (`useBeginnerKeyboardTransition`, `useKeyboardTransition`) are that function
plus a source, so the timings cannot drift apart between them.

## 6z-2. BUILT 2026-09-21 — the switch bar

**The switch belongs to the FIELD, not to either keyboard.** `ABC` used to be a
key inside our own footer row, which made it a **one-way door**: it was on screen
only while the handwriting keyboard was up, so a learner who took the system
keyboard back had no control of ours left anywhere — the only way home was to tap
out of the field and back into it, and nothing on screen said so.

So the switch, and the dismissal beside it, moved **out** of the keyboard into a
bar that outlives both. It is the same object in both states.

Code: `KeyboardSwitchBar.tsx` (the row), `BeginnerKeyboardHost` (which mode it is
in, and where it is anchored), `transition.ts` → `switchBarTransition`,
`KEYBOARD_SWITCH_BAR_SLIDE_MS`.

### What it holds

```
┌──────────────────────────────────────────────┐
│ [写] [ā] [abc]                          [⌄]  │   ← the bar, 44px
├──────────────────────────────────────────────┤
│  the handwriting keyboard, OR nothing of      │
│  ours at all (the OS keyboard is up here)     │
└──────────────────────────────────────────────┘
```

A **row of switch keys** showing every destination (two until 2026-10-29, when
the ā pad made it three — § 6z-10), rather than one key whose label flips. A flipping label is invisible until it is
read, and it is read as a state ("I am on abc") exactly as often as an action
("go to abc"). The Latin key's label is lowercase **`abc`** (2026-11-15, owner). The close chevron sits at the **far** edge: the two are different
kinds of exit — one changes how you type, the other stops you typing — and a
mis-tap between them is expensive.

**Look (restyled 2026-11-15, § 6z-12).** Each destination is its own raised **hued**
keycap, ≈42.43×24 face (11 : 7 as shown, lip included) and 6px apart, in the Friends page's Send / Accept / Remove tile hues
in that page's left-to-right order (owner's pick): **写 blu · ā grn · abc red** —
positional, not a meaning — ramp MID face on MARK lip
(`keycapStyle.ts` → `hueKeySx`). The keyboard on screen is the key **latched down**
(`latchedKeySx`: sunk 3px, lip gone, ink label) while the offers stand on their lips
with `ink2` labels. The close chevron is the app's shared **panel down key**, plain
raised **white** (`src/components/sheet/PanelDownKey.tsx`; gold was tried and dropped 2026-12-18) — it is not a
keyboard, so it takes no destination hue. Until
2026-11-15 the bar was a segmented control: a sunken `well` track with the active
segment filled white, and a bare chevron.

**Height (2026-11-15):** `KEYBOARD_SWITCH_BAR_HEIGHT` is **fixed at 44px** and the key
face is **24px** (`keycapStyle.ts` → `SWITCH_KEY_HEIGHT`), which leaves
(44 − 1px top rule − 24 − 3px lip) / 2 = 8px air above and below (`SWITCH_BAR_PAD`, derived). The owner wanted the keys smaller but the bar's height
kept, so the 4px taken off the keys went into the air around them (6px → 8px a side).
The bar was a flat 40 before the keys were raised. The keys hang from the top padding
(`alignItems: flex-start`) rather than centring, so the air below is measured from the
lip, not the key's box. **Every key is one locked shape** (owner): **11 : 7 as shown** —
the ratio counts the 3px lip, because that is the shape the eye reads — with the width
solved from the face height by `keycapStyle.ts` → `keyWidthForShownAspect`: (24 + 3) ×
11/7 ≈ **42.43 wide**, a raised key showing ≈42.43×27. The latched key has no lip and
reads a little flatter (≈42.43×24). Earlier on 2026-11-15, on a 28px face: 40×28, then
56×28 (2 : 1) and 42×28 (3 : 2) measured on the face alone, then 3 : 2, 2 : 1, 5 : 4,
5 : 3, 10 : 7 and 11 : 7 shown; the flat bar's segments were 44×28. Code:
`KeyboardSwitchBar.tsx` → `KEYBOARD_SWITCH_BAR_HEIGHT`, `SEGMENTS`, `SwitchSegment`,
`SWITCH_BAR_PAD`, `SWITCH_BAR_RULE`; `keycapStyle.ts` → `SWITCH_KEY_WIDTH`, `SWITCH_KEY_HEIGHT`.

`写` is drawn in `FONTS.cjk`, not through `ForeignText`. It is a key **cap**, not a
word the learner is being taught, and must not carry pinyin above it.

### Where it appears — eligible fields only, both directions

The host mounts exactly where the handwriting keyboard is allowed: a Chinese
learner, an eligible field, a non-authoring route (§ 7a). Inside that, the bar is
up in **both** states — over our keyboard, and perched on the OS keyboard after
`ABC`.

⚠️ **A field that declines the keyboard gets no bar.** On
`data-beginner-keyboard="off"` the OS keyboard comes up bare, because there is no
second keyboard to switch to there — offering a Chinese IME over a field that has
declined it would be advertising a door into a wall. Same for a Spanish learner.

### The motion — trailing stagger, NOT the keyboard's timing

The bar starts **parked behind the keyboard's top edge** and is pushed out by it:
`transform: translateY(KEYBOARD_SWITCH_BAR_HEIGHT)` inside a slot that clips, moving to `0` after a
**200 ms delay, over 150 ms** on the keyboard's own `easeOut`. The keyboard's
slide is 300 ms, so the bar begins as the keyboard is nearly home and lands
slightly after it.

The two rejected alternatives are worth recording, because both are the obvious
thing to try:

| | why not |
|---|---|
| **same 300 ms as the keyboard** | the bar travels ~44 px against the keyboard's ~320, so an equal duration is a bar *crawling* up a surface that is itself still moving. Two speeds, one gesture. |
| **same velocity** (~40 ms) | the physically truest "same momentum", and it snaps into place a seventh of the way through the keyboard's travel — the bar arrives before the thing it is supposed to be riding. |

Exit has **no delay**: the bar ducks back behind the keyboard first and the
keyboard leaves over it, which is the entrance played backwards. Reduced motion
gets both states with no travel, as everywhere else in this feature.

⚠️ **The slot CLIPS — that is the whole effect.** The row is not faded in; it is
physically inside a `overflow: hidden` slot of its own height and slides out of
it. Clipping rather than z-index painting because the OS keyboard **is not our
DOM** and cannot be stacked against, so a z-index approach would have needed two
different implementations of one effect. Under our keyboard the slot sits directly
on the surface; under the OS keyboard it is anchored at the measured top edge, so
the parked row is inside a band the browser is not painting anyway.

⚠️ **The bar rides INSIDE the sliding surface** in handwriting mode. Rendered
beside it, the parked bar would have been stranded in mid-air over the page for
the frames before the keyboard arrived underneath it.

### Two things it changed underneath

1. **`source === 'os'` no longer renders nothing.** The host used to return `null`
   the moment the learner took the system keyboard, which is why there was nothing
   to come back from. It now renders the bar alone, `position: absolute` at
   `bottom: osPerch`.
2. **The OS mode owes `onClosed` too.** There is no `Slide` there — nothing of
   ours is travelling but the bar — so a dismissal taken while the OS keyboard is
   up times the callback off the bar's own exit. Without it the provider would
   hold `field` forever and the host would never unmount.

⚠️ **The perch jitters on the web, and that is § 7a's known cost.** `osPerch` comes
from `useKeyboardViewport`, which on the web infers the OS keyboard from a
`visualViewport` shrink and reports nothing until it has actually opened — so
expect a frame or two of the bar sitting low during the system keyboard's own
animation. Capacitor's `keyboardWillShow` removes it. On a desktop with no OS
keyboard at all the perch is 0 and the bar sits at the bottom of the app frame.

⚠️ **Minimizing the OS keyboard closes the bar (2026-11-15).** Hiding the system
keyboard from its own controls (Android's back button, a keyboard's hide key) does
not blur the field, so none of the provider's dismissal events fire. The perch
would fall to 0 and the bar would sit at the bottom of the frame with no keyboard
under it. The host therefore treats a **visible → hidden** edge of
`osKeyboardVisible` in `ABC` mode as the close chevron (`onDismiss`); a re-tap on
the field refocuses and reopens normally. It is edge-triggered on a keyboard the
host has *seen* up, so the OS keyboard's own rise after `ABC`, a desktop with a
hardware keyboard, and the blur that drops the OS keyboard on a switch to `写`/`ā`
never count as a minimize.
Code: `src/features/beginnerKeyboard/BeginnerKeyboardHost.tsx` → `osKeyboardSeenRef` effect.

### Reserved space

A reserving page (§ 7a) now clears the bar as well: in handwriting mode the
measured surface **is** bar + keyboard, and in `ABC` mode the host reports the
bar's height plus the perch. A reserving page needs no change — it reserves off
`useKeyboardInset()`, which is a `Math.max` over both answers.

## 6z-3. BUILT 2026-09-24 — the switch choice is a session preference

**`写` vs `ABC` persists across fields for the rest of the session.** The next
eligible field opens on whichever keyboard the learner left the previous one on;
closing the keyboard (chevron, tap-away, navigation) does not reset it.

Code: `BeginnerKeyboardProvider` → `source` / `setSource`, `readStoredSource`,
`writeStoredSource`, `SOURCE_STORAGE_KEY`; `BeginnerKeyboardHost` (now takes
`source` + `onSourceChange` as props).

⚠️ **It lives in the provider, not the host.** The host is keyed per field (§ 6v, "The host is keyed per field") so its `inputMode` cleanup always targets the right
element — which means any state *in* the host dies on every field change. That is
exactly why `ABC` used to be forgotten the moment the learner tapped into the next
input. The host still owns the *mechanics* of each mode (suppression, blur/refocus,
the OS perch); only the choice moved up.

**"Session" = the browser tab**, via `sessionStorage` (key
`beginnerKeyboard.source`), so a reload keeps the choice but a new tab/app launch
starts back on handwriting — the default the feature exists for. Storage access is
wrapped in try/catch; blocked storage degrades to in-memory only.

A field mounted directly in `os` mode needs no dance: the suppression effect only
runs for `ours`, so the field is focused with its normal `inputMode` and the OS
keyboard comes up on its own, with the bar perched on it.

## 6z-3a. BUILT 2026-10-10 — a field may declare its own default keyboard

**A field carrying `data-beginner-keyboard-default="os"` opens on `ABC` (the OS
keyboard, switch bar perched on it) regardless of the session choice.** `"ours"` and `"pinyin"` (§ 6z-10) are
accepted for symmetry. The only user today is the dictionary search box. (It no longer auto-focuses on
visit — removed 2026-10-12; the learner taps it, or double-taps the footer's Dictionary tab, to raise a keyboard.)

| question | decision (confirmed 2026-10-10) |
|---|---|
| bar on such a field? | **yes** — the default is the opening state, not an opt-out; `写` stays one tap away. (An opt-out is `data-beginner-keyboard="off"`, § 7a.) |
| does a flip there persist? | **per field only.** Flipping on the field changes that field; the session choice (§ 6z-3) every other field opens with is untouched |
| inherited? | **no** — read off the field itself, unlike `off`/`keep` |

⚠️ **The override is re-seeded only when the field changes identity.** Switching
to `写` runs the host's blur → refocus dance, which fires `focusin` on the *same*
field; re-seeding there would snap the choice straight back to `ABC`. Closing and
then refocusing the field (after the exit has released it) re-seeds, so the field
always *opens* on its default.

⚠️ **If a page ever auto-focuses a field, defer it one frame — never MUI `autoFocus`.**
The provider's "close on pathname change" effect runs in the same commit that mounts
the page, after an `autoFocus` focus — it would tear down the bar the focus just
raised. iOS Safari may not raise the OS keyboard for a focus outside a user gesture.
(The dictionary did this from 2026-10-10 until its auto-focus was removed 2026-10-12.)
Today the dictionary focuses its field only on a double tap of the footer's Dictionary tab
(docs/NAVIGATION.md); a request made before the page mounts follows this one-frame rule.

Code: `eligibility.ts` → `DEFAULT_SOURCE_ATTRIBUTE`, `defaultSourceOf`;
`BeginnerKeyboardProvider` → `fieldSource`, `effectiveSource`, `changeSource`;
`SearchField` → `inputAttributes`; `DictionaryPage` (the attribute on its
`SearchField`).

## 6z-3b. BUILT 2026-11-04 — a field may be locked to one keyboard

**A field carrying `data-beginner-keyboard-lock="ours"` can only be typed on the
handwriting keyboard.** It opens on `写` whatever the session or field default says,
and the switch bar drops its `写 · ā · ABC` toggle entirely (a toggle with one usable
segment would be a control that does nothing), keeping only the close chevron.
`"pinyin"` and `"os"` are accepted for symmetry; nothing uses them.

The one user is Memory Map's **word finder** (docs/MEMORY_MAP_GAME.md § 3.7): it dims the
map words that do not contain what the learner wrote, which is fair in a reading game only
because building characters from components proves the learner can read them. Typed pinyin
would make it a lookup that answers the prompt. That field also sets `inputMode="none"`
itself so the OS keyboard never flashes up before the host suppresses it.

| question | decision (2026-11-04) |
|---|---|
| precedence | **lock > field default (§ 6z-3a) > session choice (§ 6z-3)** |
| does it touch the session choice? | **no** — the next ordinary field opens on whatever the learner last picked |
| inherited? | **no** — read off the field itself, like the default attribute |
| re-seeded when? | with the default: only when the field changes identity |

⚠️ **It locks the on-screen keyboard only.** A desktop learner with a physical keyboard
(and an OS pinyin IME) can still type into the field; there is no reliable DOM-level way
to tell an IME's insertion from ours.

Code: `eligibility.ts` → `LOCKED_SOURCE_ATTRIBUTE`, `lockedSourceOf`;
`BeginnerKeyboardProvider` → `fieldLock`, `effectiveSource`, `changeSource`;
`BeginnerKeyboardHost` → `locked`; `KeyboardSwitchBar` → `showToggle`;
`src/games/memory-map/MemoryMapPrompt.tsx` (the attribute on the finder's input).

## 6z-4. BUILT 2026-09-24 — hint bubbles over glyph chips

**While the learner is drawing and has already locked in at least one component,
each glyph chip that would lead to a common character carries a bubble above it
showing that character, with its pinyin.** Tapping the bubble commits the
character straight to the field.

```
  text field ▒▒╭──╮▒▒▒╭──╮▒▒▒     ← bubbles float over the switch bar
  写 | ABC    │是│   │提│
              │shì│  │tí│
              ╰┬─╯   ╰┬─╯
┌──────────────▼──────▼───────┐
│ [疋] [止] [足] [走] ...      │   glyph chips (ink on canvas)
├─────────────────────────────┤
│ parts: 日      │  canvas    │   buffer = 日
```

### The rules (all confirmed 2026-09-24)

| question | decision |
|---|---|
| when | ink on the canvas (GLYPH mode) **and** buffer non-empty. With an empty buffer, one drawn glyph says too little for a suggestion to be anything but noise |
| how many | **one per chip** — every glyph chip that leads anywhere gets its own bubble |
| which character | the best **COMMON** character whose component bag contains *buffer + the chip's glyph*, ranked by § 6k (fewest missing components → `frequencyScore` → discoverable → usage), stepping down to rarer tiers only under "Fallback tiers" below. "On track", not "complete": the hint may still need parts (`distance > 0`) |
| COMMON | hint tier ≥ 4. A character's **hint tier** is the highest `frequencyScore` of any zh headword containing it — itself as a one-character word included — or 0 when none is scored. **978** characters on dev (2026-10-31) |
| tap | **commit** the character, exactly as tapping it in the result row: same `selectCandidate` path, so buffer and ink clear (§ 6r) |
| where | floats **above** the candidate row, over the switch bar — no lane of its own, so it costs no canvas height. The accepted price: a bubble can cover 写/ABC, but only mid-character, which is not when a learner reaches for them |
| reading | the row's default `pronunciation`, context-naive — the same accepted trade as § 6p "Cell content". Rendered through `ForeignText` (project rule) |

⚠️ **The glyph is expanded before the containment test, exactly as a tap would
expand it (§ 6x).** 亻 + 尔 must reach 你, whose bag is `[亻, ⺈, 小]` — searching on
the raw `尔` would never match. Going through `expandGlyph` is what guarantees a
bubble never promises a character its own chip's tap would not lead to.

There is **no § 6n atomic rescue** in the hint search: the would-be buffer always
holds ≥ 2 components, so an atomic character (empty bag) can never be the answer.

### Fallback tiers (added 2026-10-31)

**When no chip in the displayed row has a COMMON hint, the row steps the minimum
hint tier down to 3, then 2, then 1, stopping at the first tier that gives any
chip a bubble.** Tier 0 (no scored headword) never appears.

| question | decision |
|---|---|
| judged on | the **whole displayed row**, not per chip: one COMMON bubble anywhere means no fallback on any chip. A COMMON hint past the display cut does not count, since the learner cannot see it |
| ranking | **unchanged.** § 6z-6's discount stays COMMON-only, so a fallback hint decorates a chip and never moves one. A rare character is not a likely target, so it has no business overturning the ink |
| reach | small: only **56** characters on dev sit in tiers 1–3 (47 / 8 / 1), because `frequencyScore` is NULL on most of the corpus. 8,821 characters are tier 0 |

`widenHintsIfNone` runs after the display cut, so the fallback search only happens
on a stroke whose row has no hint.

### Motion (added 2026-09-24)

The bubbles are meant to feel a little ethereal — rising out of the chips rather
than snapping on like tooltips.

| moment | behaviour |
|---|---|
| appear | after a **750 ms** pause, then **+70 ms per bubble** in a **random order** (shuffled per batch, 2026-09-28 — a left-to-right sweep read as a mechanical scan; the slots stay evenly spaced, so the rhythm and total length are unchanged); each grows up out of its tail (scale 0.2 → 1.08 → 1, 340 ms). The pause is long on purpose (raised from 260 ms): mid-character every stroke churns the hints, and a bubble replaced before its pause ends is dropped unseen — so bubbles only surface once the learner stops writing |
| disappear | **pop**: a quick swell to ×1.3 while fading, leaving a thin ring that expands and dissolves (240 ms) |
| a stroke re-ranks the chips | bubbles **never slide**. A bubble survives only if its chip kept the same **slot**, glyph and hint (keyed `position\|glyph\|hint`); a chip that moved pops its bubble and grows a new one over its new slot, with the newcomers entering as one staggered batch |
| sliding the strip | every bubble **pops as soon as the strip moves**; once it has been still for **180 ms** the chips are re-measured and the bubbles regrow, staggered, over wherever the chips came to rest |
| a bubble removed before it appeared | dropped silently — popping a bubble the learner never saw arrive would flash it |
| `prefers-reduced-motion` | grow and pop collapse to plain fades, no ring; the delay, stagger and scroll behaviour stay, since they are timing rather than movement |

All timings live in `hintMotion.ts` → `HINT_MOTION`. `popMs` is also how long a
popped bubble stays mounted, so the animation and the unmount cannot drift.

⚠️ **Two implementation constraints worth knowing before tuning this:**

- **An entry's delay is frozen when it enters.** Changing a running element's
  `animation` restarts it, so a stagger rank re-derived on every render would
  flick bubbles back to scale 0 mid-grow.
- **The entrance delay is pure CSS** (`animation-fill-mode: both` holds the
  0.2-scale, transparent first frame through the delay, so an unarrived bubble
  can't really be tapped). Only the exit needs a timer — to keep a popping
  bubble mounted — and each exit carries an `exitId`, so a bubble that pops and
  is revived before its timer fires is not removed by the stale timer.

### Cost

The search scans only the ~980 COMMON records (cached per index and tier in a
`WeakMap`), not all 9,855. Since § 6z-6 it runs for every matcher survivor (~200), not just
the 12 chips, so `makeHintFinder` narrows the COMMON records to those containing
the buffer **once per buffer**, and each glyph re-checks only those survivors:
**≈ 0.5 ms for the whole ~200-glyph pool** (measured 2026-09-27 at 763 COMMON
records, buffer 木 / 口),
against ~35 ms for the ink match itself. It is a separate memo from the ink
match, so a buffer change re-derives only the hints and the ranking.

### Data — index format v3

The hint tier (bits 1–3 of the flags byte; v2 held a single COMMON bit at bit 1) and
each character's reading are precomputed into `glyph-lookup.bin` by the generator,
so the keyboard stays offline (§ 6u). The tier is computed at generation time rather
than derived from `glyph-words.bin` at runtime, because the word pool loads
separately and later — hints would otherwise not appear until it landed. Regenerate
after a `frequencyScore` backfill moves, or the tiers go stale.

⚠️ **The generator needs `dictionaryentries_zh.components` populated.** Until
2026-11-14 PPE had never run the components backfill, so a PPE → dev data pull left it
empty on a dev box (found empty 2026-09-24 and 2026-10-31). PPE is now filled (every
single-char row) and the step is in the zh manifest (`requiredScripts.js`), so a pull
carries it. If it is ever empty, re-run `backfill-character-components.js` first. On that date the re-run reproduced
the committed bags **byte for byte** — only `frequencyScore` / discoverable
drift differed.

### Code

- `server/scripts/backfill/chinese/generate-handwriting-lookup.js` →
  `COMMON_FREQ_THRESHOLD`, `HINT_TIER_SHIFT`, `INDEX_FORMAT_VERSION`, `loadCharacters`
  (the `tiers` CTE), `serializeIndex`
- `src/components/handwriting/glyphLookup.ts` → `COMMON_TIER`, `HINT_TIER_SHIFT`,
  `hintTierOf`, `readings`, `makeHintFinder` (and its one-shot wrapper
  `findHintCharacter`), `HintCharacter`, `recordsAtTier`
- `src/features/beginnerKeyboard/compositionRules.ts` → `Candidate.hint`,
  `rankGlyphs` (attaches hints AND applies § 6z-6's re-rank; replaced
  `withHints`), `widenHintsIfNone`, `HINT_FALLBACK_TIERS`, `toGlyphCandidates`,
  `hintCommit`
- `src/features/beginnerKeyboard/useComposition.ts` → `glyphMatches`, `hintFor`,
  `glyphCandidates`
- `src/features/beginnerKeyboard/debugSnapshot.ts` → `buildDebugSnapshot` (applies the tier
  fallback at the same display cut)
- `src/features/beginnerKeyboard/CandidateRow.tsx` → `measureAnchors` (the chip
  centres; the bubbles cannot live inside the scroller, whose `overflow-x: auto`
  also clips vertically), `beginner-keyboard__hint-layer`
- `src/features/beginnerKeyboard/HintBubble.tsx` — the bk wrapper: positions the bubble
  over its chip and commits on tap. The look lives in the shared
  `src/components/hintBubble/HintBubbleSurface.tsx`, which the flp hint pawn's speech bubble
  also uses (`docs/HINT_PAWN.md`) and the app notifications (`docs/NOTIFICATIONS.md`) —
  those two leave with a plain fade (`exit="fade"`), the bk chips keep the pop; the grow / pop / ring keyframes in
  `src/components/hintBubble/bubbleKeyframes.ts`, also played by `CpcdPopup`
  (docs/EIP_SHEET_GESTURES.md § "CpcdPopup motion")
- `src/components/hintBubble/useHintBubblePresence.ts` → `reconcilePresence`
  (pure enter/pop/revive rules), `useHintBubblePresence` (the removal timers)
- `src/components/hintBubble/hintMotion.ts` → `HINT_MOTION`
- `src/features/beginnerKeyboard/CandidateRow.tsx` → `handleScroll` (pop while
  sliding, regrow on settle), `desiredBubbles` (keys bubbles by slot + glyph +
  hint, so a moved chip respawns rather than slides)
- `src/features/beginnerKeyboard/BeginnerKeyboard.tsx` → `handleSelectHint`
- Tests: `src/__tests__/glyphLookup.test.ts` (§ 6z-4 hint search),
  `src/__tests__/beginnerKeyboardComposition.test.ts` (§ 6z-4 hint bubbles —
  日 → draw 疋 → tap → 是; § 6z-6 re-ranking), `src/__tests__/hintBubblePresence.test.ts`
  (stagger, keep-without-restart, move → respawn, pop, silent drop, revival, scroll)

## 6z-5. BUILT 2026-09-27 — in-context component variants

**A component now has, besides its standalone drawing, up to three templates of
the shape it takes INSIDE characters.** A learner draws a component the way it
looks in the character they are writing, not the way it looks alone.

### The sample that found it

A real dump (§ 6w), buffer `[亻, 小]`, the learner writing 你 and drawing its
middle ⺈: a short 丿 and a wide, flat 𠃌 with a small hook. **⺈ ranked 589th; 冖
ranked first.** The only ⺈ template was hanzi-writer's standalone `⺈.json` — a
long diagonal across the whole box and a long descending hook. Normalization
keeps aspect ratio, so a 124×46 px drawing cannot score well against a square
template: both strokes cost ~0.30, next to the 0.35 charged for a stroke that is
simply *missing*.

### How the variants are made (offline)

```
  makemeahanzi matches  ──► componentStrokesOf (§ 3e)  ──►  你 = 亻亻 ⺈⺈ 小小小
  hanzi-writer medians  ──► same stroke order          ──►  cut ⺈'s 2 strokes out,
                                                            normalize them alone
          every character containing ⺈ = one sample (77 for ⺈, ~1,300 for 口)
                                   │
                  greedy set cover (lib/componentVariants.js)
                                   ▼
           ≤ 3 representatives per component, appended as KIND_VARIANT
```

| rule | value | why |
|---|---|---|
| distance | `shapeCost` from `strokeScoring.ts` | the runtime's own scorer — variants chosen by any other metric would look different to the function that ranks them |
| a sample stands in for another | cost ≤ `COVER_RADIUS` **0.08** | in-context samples typically sit 0.03–0.15 from the standalone; the distinct forms (⺈ in 尔, ~0.20) sit well outside |
| seed | whatever the standalone already covers | a component whose context shapes all resemble it gets **no** variants |
| ship a form | covers ≥ `MIN_SUPPORT` **4** samples and ≥ **3%** of them | below that it is a calligraphic one-off or a mislabelled stroke |
| per component | ≤ **3** variants, ≤ **400** samples (commonest characters first) | the asset and the coarse pass both scale with it |
| a sample is used only if | every stroke of its character is labelled, and its stroke count equals the standalone's | a null label or a count mismatch almost always means a labelling fault |
| no standalone drawing | the modal stroke count stands in | such a component had **no** template; a variant can give it one |

**Result (2026-09-27):** 317 variants across 201 components, from 21,729 cuts of
8,593 characters; the asset grew 1,252 → 1,275.5 KB. The standalone block is
**byte-identical** to before (verified), and regeneration is deterministic. The
best-supported forms read like a calligraphy primer: 口 as in 咸 (279 samples),
left-side 木 as in 札 (266), 日 (260), 女 as in 如, 火 as in 灯, 足 as in 跑.

`--no-variants` regenerates without them, for A/B only — the client expects them.

### The runtime

- **One chip per glyph.** `matchGlyphs` keeps each glyph's best-scoring template
  and drops the rest; `explainGlyphMatch` explains that same best template and
  reports `variant: true` when it won.
- **`VARIANT_COST_FACTOR` = 1.15** multiplies every variant's cost — a mild prior
  for a glyph's standalone form. Variants widen what every glyph matches, and
  that cuts both ways: left-side 矢 (as in 知) is a real, common form that sits
  close to a sloppy standalone 尔, and scored **0.162 / 0.154** against 尔's own
  **0.178 / 0.168** on the two checked-in real 尔 samples. At 1.15 尔 wins both
  by ~5%.

**The ⺈ sample now ranks 8th on ink alone** (cost 0.184, by a variant cut
from the 尔 family; was 589th). Ink alone still prefers 冖 — the drawing really
is flat — and § 6z-6 is what settles it.

⚠️ **Both constants are tuned on three real samples.** Every new dump is a
chance to revisit `VARIANT_COST_FACTOR` and `COVER_RADIUS`; nothing here is a
measurement in the sense § 6j's numbers are.

### Code

- `server/scripts/backfill/chinese/lib/decompose.js` → `decompose` (the shared
  recursion), `componentStrokesOf`, `parseIdsTree`, `loadDecompositionEntries`
- `server/scripts/backfill/chinese/lib/componentVariants.js` → `cutComponents`,
  `selectVariants`, `COVER_RADIUS`, `MIN_SUPPORT`, `MIN_SUPPORT_SHARE`,
  `MAX_VARIANTS_PER_COMPONENT`, `MAX_SAMPLES_PER_COMPONENT`
- `server/scripts/backfill/chinese/generate-handwriting-templates.js` →
  `appendVariants`, `KIND_VARIANT`, `--no-variants`
- `src/components/handwriting/strokeScoring.ts` → `shapeCost` (plus the scoring
  primitives moved out of `glyphMatcher.ts`)
- `src/components/handwriting/glyphTemplates.ts` → `KIND_VARIANT`
- `src/components/handwriting/glyphMatcher.ts` → `VARIANT_COST_FACTOR`,
  `templateCost`, the dedupe in `matchGlyphs`, `GlyphCandidate.variant`,
  `MatchExplanation.variant`
- Tests: `server/__tests__/componentVariants.test.ts` (labelling, cutting,
  cover), `src/__tests__/glyphMatcher.test.ts` (one chip per glyph; the real ⺈
  sample reaches the row via a variant; both real 尔 samples still rank 尔
  first), `src/__tests__/support/realInk.json` → `inContext`

## 6z-6. BUILT 2026-09-27 — buffer-fit re-ranking of the glyph row

**While the buffer is non-empty, a glyph whose tap would put the learner on
track to a COMMON character has its match cost discounted before the row is
sorted.** The ink cannot tell a hurried ⺈ from 冖; the buffer can — with `[亻, 小]`
locked in, 你 is exactly one ⺈ away and 冖 completes nothing.

| buffer + glyph … | multiplier (`BUFFER_FIT_DISCOUNT`) |
|---|---|
| **is** a common character's whole bag (hint distance 0) | **× 0.5** |
| is one component short of one (distance 1) | **× 0.75** |
| anything else, or an empty buffer | × 1 — the matcher's order stands |

- **It is the § 6z-4 hint, reused.** "On track to a COMMON character" is exactly
  the question the hint bubble already answers, so `rankGlyphs` asks it once per
  glyph and uses the one answer for both the bubble and the discount. **A chip
  that jumped up the row always carries the bubble explaining why.**
- **A confident drawing is never overridden.** At most a halving, so the prior
  can only overturn a top match that was already half as good — it steps in
  where the ink was ambiguous and nowhere else.
- **It ranks the whole matcher output, then cuts to 12.** A fitting glyph can
  climb from far past the visible row; truncating first would drop it unseen.
- **Always on**, not only when an author has set a 🎯 target — the target is a
  debug-only notion (§ 6w), and the keyboard is open recognition (§ 6c).
- The debug dump runs the same `rankGlyphs`, so `suggested` is in row order
  (§ 6w).

**Result:** on the 2026-09-27 sample, ⺈ (0.184 × 0.5 = 0.092) now leads 冖
(0.108), carrying the bubble 你. Without § 6z-5's variant it would still come
second (0.299 × 0.5 = 0.150) — the two fixes are complementary.

⚠️ **The accepted cost:** a learner writing a character that is NOT common gets
a row that leans toward the common characters their buffer could spell. That is
the same bias the result row's § 6k ordering already has, and the discount is
bounded, but it is a bias. Tuned on one real sample; revisit with every dump.

### Code

- `src/features/beginnerKeyboard/compositionRules.ts` → `BUFFER_FIT_DISCOUNT`,
  `bufferFitFactor`, `RankedGlyph`, `rankGlyphs`, `toGlyphCandidates`
- `src/components/handwriting/glyphLookup.ts` → `makeHintFinder`
- `src/features/beginnerKeyboard/useComposition.ts` → `glyphMatches` (untruncated),
  `hintFor`, `glyphCandidates`
- `src/features/beginnerKeyboard/debugSnapshot.ts` → `buildDebugSnapshot`
  (`suggested` in row order, `rankCost`, `variant`, `hint`; snapshot `v: 3`)
- Tests: `src/__tests__/beginnerKeyboardComposition.test.ts` → "§ 6z-6 buffer-fit
  re-ranking" (order kept on an empty buffer, both tiers, the confident-drawing
  bound, and the real ⺈ sample leading with bubble 你)

## 6z-7. BUILT 2026-09-27 — look-alike components share one chip

**口/囗, 阝/卩, 日/曰 and 土/士 are one component each as far as the keyboard is
concerned.** A drawn box shows one 口 chip, enters the buffer as 口, and the
search finds characters built on either member — 国 (stored `囗 玉`) as well as
叫.

### Why shape cannot separate them

Each pair differs in role or proportion, not stroke shape. The matcher
normalizes every drawing to its own bounding box, which is exactly what erases
size — and a learner fills the canvas whichever one they mean. Measured
2026-09-27: 口 ↔ 囗 templates sit 0.139 apart (a clean drawing separates them; a
real square box lands between), and a § 6z-5 囗 variant sits only 0.116 from
clean 口 ink. 卩 ↔ 阝 are 0.027 apart. § 6z-6 does not rescue it either: the
learner draws 国's frame FIRST, while the buffer is still empty. And a wrong
guess is silent — tap 口, add 玉, and 国 simply never appears.

So the search stops asking, and the learner resolves the ambiguity by tapping
the character they meant (the standing rule, § 6h).

| class | canonical (shown) | characters: canonical vs alias |
|---|---|---|
| 口 囗 | **口** | 880 vs 80 |
| 阝 卩 | **阝** | 137 vs 18 |
| 日 曰 | **日** | 313 vs 15 |
| 土 士 | **土** | 320 vs 40 |

The canonical form is the one building more characters — the shape a learner
most expects to see (口 confirmed by the product call; the rest follow the rule).

### Where it happens

- **Index, at parse** (`glyphLookup.ts` → `mergeComponentAliases`): each alias's
  bag slots are remapped to the canonical id, and `componentIds` maps the alias
  to that id. Every consumer — containment, the hint search, the derived word
  bags, `expandGlyph` — then sees 国 as `[口, 玉]` with no alias logic of its own.
  `expandGlyph('囗')` returns `['口']`.
- **§ 6n rescue** (`lookupCharacters`): a one-component buffer rescues every
  headword in its class, so `[日]` still offers 曰 and `[阝]` offers 卩.
- **Glyph row** (`compositionRules.ts` → `mergeLookAlikes`, run inside
  `rankGlyphs`): 囗's chip folds into 口's at the better of the two costs.

⚠️ **Keyboard-only.** `dictionaryentries_zh.components` still says 囗 for 国, and
no other feature reading that column changes. No asset was regenerated.

⚠️ **The accepted cost:** results widen. `口 土` now answers both 吉 (口士) and
吐 (口土); `日 日` answers 昌 (日曰) as well as 昍.

### The "covers" bubble (BUILT 2026-11-15)

The merge used to be invisible: a learner who drew 士 saw only a 土 chip. Now
**every glyph chip whose glyph heads a class carries a bubble showing the alias
under the word "covers"** (土's chip → `covers / 士`).

- **When:** always on a merged chip (口 土 日 阝), and on ⺈'s chip, whose bubble
  shows the compact font ⺈ beside the flat hat the chip draws (§ 6z-13). With an empty buffer or not,
  every time (it never retires). Glyph-mode chips only, so the § 6z-8 green
  chip and result chips get none.
- **Priority:** one bubble per chip, and `covers` wins over a § 6z-4 hint on
  the same chip. The hint's character can still be reached through the result
  row.
- **Tap:** it does the same as tapping the chip under it (appends the canonical
  component). It does **not** commit, unlike a hint bubble.
- **Layout and size:** "covers" sits ON TOP, but CPCDRow puts its pinyin below
  the glyph. So the bubble is a text band stacked over a **pinyinless**
  `ForeignText` row (`size="sm"`, shared through `BUBBLE_CPCD_SIZE`). A
  pinyinless row pads its glyph on top only, so a floor of half
  `VERTICAL_PADDING.sm` (2px) sits under the glyph to lift it off the bubble's
  bottom edge (`COVERS_GLYPH_FLOOR_PX`). A full 4px pushed "covers" too close to
  the top. The band gets the rest of the `PINYIN_RESERVED_HEIGHT.sm` the row no
  longer reserves (18 − 2 = 16px), so the height still matches a hint bubble. The width deliberately does
  **not** match: the label sits in normal flow with 3px side padding, so the word
  "covers" sets the bubble's width. The wider bubble marks it as a different kind
  from the glyph-wide hints. It uses the pinyin's font (`PINYIN_FONT_SIZE`, condensed, regular) with a
  tight `line-height: 1` in `COLORS.textSecondary`. The glyph uses `COLORS.onSurface`.
- **Motion and placement:** the same as § 6z-4 (same surface, presence hook and
  anchoring). The bubble key includes the kind, so a chip that switches between
  a hint and a covers bubble pops one and grows the other.

### Code

- `src/components/handwriting/componentAliases.ts` → `COMPONENT_ALIASES`,
  `canonicalComponent`, `aliasClass`
- `src/components/handwriting/glyphLookup.ts` → `mergeComponentAliases`,
  `expandGlyph`, the class-wide rescue in `lookupCharacters`
- `src/features/beginnerKeyboard/compositionRules.ts` → `mergeLookAlikes`, `rankGlyphs`,
  `Candidate.covers` (set in `toGlyphCandidates`)
- `src/features/beginnerKeyboard/CandidateRow.tsx` → `bubbleContentFor` (covers-over-hint
  priority), the bubble `onSelect` binding
- `src/features/beginnerKeyboard/HintBubble.tsx` → `HintBubbleContent`, `BUBBLE_CPCD_SIZE`,
  the `'covers'` branch (label band + pinyinless row)
- Tests: `src/__tests__/glyphLookup.test.ts` → "§ 6z-7 look-alike components";
  `src/__tests__/beginnerKeyboardComposition.test.ts` → the one-chip case, and "a merged
  chip says what it covers"

## 6z-8. BUILT 2026-09-28 — the direct-commit chip

**While the learner is drawing with an empty buffer, the glyph row may open with
one chip on a GREEN ground: the top guess, which commits straight to the field.**
The same glyph stays first among the gold chips, for the learner who wanted its
parts.

```
┌── green ──┐┌─────── blue ─────────┐
│ [█我█]     ││ [我] [找] [武] [戗] …  │
└───────────┘└──────────────────────┘
 tap → 我 goes     tap → 我's parts go
 into the field    into the buffer
```

**Why:** since § 6x every glyph chip appends, so drawing 我 put its parts `[扌, 戈]`
in the buffer and the learner had to find 我 again in the result row.
§ 6x's objection to a per-glyph commit rule still stands — no predicate can tell
"meant as a part" from "meant as a word" — so this does not choose: it offers
both.

### The rules (confirmed 2026-09-28)

| question | decision |
|---|---|
| which chip | **the top guess only** — the first chip the gold section shows (after § 6z-7's merge), so the blue direct chip always repeats something visible beside it |
| qualifies when | the character appears in **at least one multi-character det word** (`appearsInWord`, reading the index's `usage` count). Every index record is already a single-character det headword, so "is in det" alone would filter nothing. Measured: 我 70, 你 34, 口 518, 尔 798 qualify; 亻 氵 冖 冂 囗 are all 0 and stay silent — so the real flat-⺈ sample (top guess 冖) offers no direct chip |
| buffer | **empty only.** A commit clears the buffer (§ 6r), so offering one mid-character would silently discard the learner's parts; the § 6z-4 bubbles already offer the commits that make sense there |
| colour | the result row's blue (`COLORS.bluM`, the 写 switch key's face; `grnTint` until 2026-11-15) — it commits exactly as a result chip does. A hairline divider separates it from the gold glyph strip beside it |
| placement | outside the scroller, bleeding to the row's edges: it never scrolls away, and reads as a section of the strip rather than a floating chip |

Because the direct chip is a plain `commit` candidate, `selectCandidate`'s
existing commit rule applies unchanged: buffer and ink clear.

`candidates` itself stays one mode, one meaning (§ 6r): the direct chip is a
separate `directCandidate` field, not a third kind of entry in the list.

⚠️ `usage` is counted over **every** zh det word, not only discoverable ones, and
refreshes only when `glyph-lookup.bin` is regenerated.

### Code

- `src/components/handwriting/glyphLookup.ts` → `appearsInWord`
- `src/features/beginnerKeyboard/compositionRules.ts` → `directCommitCandidate`
- `src/features/beginnerKeyboard/useComposition.ts` → `rankedGlyphs`,
  `directCandidate` (`Composition.directCandidate`)
- `src/features/beginnerKeyboard/CandidateRow.tsx` → `renderChip` (shared by both
  sections), `beginner-keyboard__direct-section`, `beginner-keyboard__candidate--direct`
- `src/features/beginnerKeyboard/BeginnerKeyboard.tsx` → passes `directCandidate`
- `src/features/beginnerKeyboard/debugSnapshot.ts` → `direct`
- Tests: `src/__tests__/beginnerKeyboardComposition.test.ts` → "§ 6z-8 the
  direct-commit chip"; `src/__tests__/beginnerKeyboardDebugSnapshot.test.ts`

## 6z-9. FIXED 2026-09-28 — the half-built character survives a change of field

**Moving focus between eligible fields no longer clears the keyboard.** Ink on the
canvas and components in the buffer carry over to the new field; they are
cleared only when the keyboard actually closes, or by a commit.

**Found by** the iw quick dictionary: a learner stuck mid-character opens it,
which FOCUSES its lookup field (in the since-removed Immersive World composer)
— and everything they had drawn and locked in vanished at the exact moment they
reached for help.

**The cause** was structural, not a reset call. The provider remounts the host
for every field (`key={fieldKey(field)}` — needed so the `inputMode` cleanup
runs against the right field), and the composition lived in `useComposition`'s
local state inside it. Any retarget therefore started from nothing.

**The fix** is the same move § 6z-3 made for the switch choice: the draft
(`CompositionDraft` = `{ buffer, ink }`) is held by `BeginnerKeyboardProvider` in
a ref, passed down through the host, seeded into `useComposition` on mount and
written back on every change. The canvas redraws the carried ink through
`WritingCanvas`'s existing `initialInk`.

| event | draft |
|---|---|
| retarget to another eligible field (opening the quick dictionary) | **kept** |
| switching to `ABC` and back within a field | **kept** (the handwriting surface unmounts in OS mode; it used to lose the draft too) |
| commit (a chip, the direct chip, a hint bubble) | cleared — `selectCandidate`'s reset writes the empty draft back |
| close (chevron, tap outside) | cleared when the exit finishes (`release`) |
| route change, language switch, field disconnected | cleared at once (`closeNow`) |

Decided in passing: this applies to **every** retarget, not only the quick
dictionary — a rule keyed to one field would be arbitrary, and carrying an
unfinished character into the next field is harmless (the learner can clear it).

⚠️ **The unmount reset is gone on purpose.** `BeginnerKeyboard` used to run
`composition.reset` as an effect cleanup, "so a half-built character is not left
for the next field". That is exactly the policy reversed here, and under React
StrictMode (on in `main.tsx`) the cleanup also runs once right after mount in
dev — it would have wiped every restored draft. Clearing on close now belongs to
the provider, which owns the draft.

⚠️ **Not carried:** the canvas's redo stack (it lives inside `WritingCanvas`),
so Redo starts greyed after a retarget. And ink is stored in canvas PIXELS: the
host's height is seeded from a module-level cache (`observedOsHeight`), so the
canvas is normally the same size in the next field — but if a fresh OS-keyboard
height settled in between (e.g. after a stint on `ABC`), the canvas resizes and the
carried strokes are redrawn at their old coordinates, off-centre or clipped. The
MATCH is unaffected (the matcher normalizes to the ink's own bounding box); only
the picture is. Rescaling the ink by the size ratio would fix it if it ever shows.

No automated test: the suite has no DOM, and this is hook plumbing with no pure
rule left to pin.

### Code

- `src/features/beginnerKeyboard/compositionRules.ts` → `CompositionDraft`, `EMPTY_DRAFT`
- `src/features/beginnerKeyboard/BeginnerKeyboardProvider.tsx` → `draftRef`,
  cleared in `release` and `closeNow`
- `src/features/beginnerKeyboard/BeginnerKeyboardHost.tsx` → `draft` prop (pass-through)
- `src/features/beginnerKeyboard/BeginnerKeyboard.tsx` → `draft` prop,
  `initialInk` on `WritingCanvas`
- `src/features/beginnerKeyboard/useComposition.ts` → `CompositionDeps.draft`
  (seeding + the write-back effect)

## 6z-10. BUILT 2026-10-29 — the ā pad (a third keyboard: tone vowels)

**The switch bar now reads `写 · ā · ABC`.** `ā` raises a pad of the 24 tone-marked
pinyin vowels, and nothing else. It replaces the inline `PinyinKeypad` that sat above the
Dictionary's search field for zh learners, and it is offered on **every** field the
beginner keyboard mounts on (decided by the owner 2026-10-29), not just the dictionary.

Design: Claude Design project "Tower Tier 2 - Time of Day", artboard *Dictionary ·
keyboard, pinyin mode*.

```
┌──────────────────────────────────────────────┐
│ [ 写 | ā | ABC ]                          ⌄  │   the switch bar (§ 6z-2)
├──────────────────────────────────────────────┤
│   ā á ǎ à      ē é ě è                       │   red     orange
│   ī í ǐ ì      ō ó ǒ ò                       │   yellow  green
│   ū ú ǔ ù      ǖ ǘ ǚ ǜ                       │   blue    purple
│   [ ⌫ ]                     [ 🔍 Search ]    │
└──────────────────────────────────────────────┘
```

- **Vowels only.** No consonant keys: the learner types "sh" on ABC and switches to ā
  for "í". The owner chose this over adding a QWERTY under the vowels. Numbered pinyin
  ("shi2") typed on ABC still searches.
- **Backspace is bottom LEFT; the action key bottom right.** The artboard put backspace
  right-aligned beside Search, which read as one split button. Holding backspace repeats
  (400 ms delay, then every 70 ms) and deletes whole code points (`deleteBeforeCaret`).
- **← → caret keys sit between backspace and the action key** (owner request,
  2026-10-29): placing the caret by tapping is hard on a phone, and fixing one tone mark
  means stepping back over it. Each moves one code point (`moveCaret`); a selection
  collapses to its start / end instead, as on an OS keyboard. They share backspace's
  hold-to-repeat (`startRepeat`), which stops when the caret reaches the field's end.
  Only the selection changes, so no `input` event fires.
- **The action key reads the field's `enterkeyhint`** — `search` → 🔍 Search, `go` /
  `send` / `next` → that word, otherwise Done; a `<textarea>` gets Return (inserts a
  newline). On a single-line field it dispatches a cancelable `keydown` Enter (so a
  field's own onKeyDown runs), submits the owning `<form>` when one exists and the event
  was not cancelled, then dismisses the keyboard as an OS keyboard's Search would.
- **Colours** follow the older keypad's vowel→hue order (a red, e org, i yel, o grn,
  u blu, ü pur): face = the ramp's SURFACE tier, 3px lip = its MARK tier. The artboard's
  lip (`oklch(.82 .09 h)`) is less saturated than MARK; MARK is the nearest framework
  tier. Backspace / ← → / action keys are white with a `COLORS.grey` lip. Every key carries the
  1px `COLORS.border` outline as an inset ring.
- **Vowels type on RELEASE, with an iOS key preview and slide** (2026-11-29, § 6z-17):
  pressing a vowel raises its keyhole balloon, sliding moves it to the vowel under the
  finger, and lifting types that vowel. Released off the vowel grid, nothing is typed.
- **Same height as the 写 surface** (the host's `keyboardHeight`), on the same
  `COLORS.header` ground, so a 写 ⇄ ā flip swaps the keys in place and never jumps.
- **It suppresses the OS keyboard exactly as 写 does.** The host's suppression effect
  now keys on `suppressOs = source !== 'os'` rather than on `source`, so 写 ⇄ ā does
  not re-run the blur/refocus dance.
- **The session choice can be `pinyin`** (`sessionStorage` `beginnerKeyboard.source`),
  and a field may declare `data-beginner-keyboard-default="pinyin"` (§ 6z-3a).

**Code:**
- `src/features/beginnerKeyboard/PinyinToneKeyboard.tsx` → `TONE_ROWS`, `actionFor`, `startRepeat`, `repeatKeyProps`, `useVowelSlide`
- `src/features/beginnerKeyboard/KeyboardSwitchBar.tsx` → `KeyboardSource`, `SEGMENTS`, `onSelect`
- `src/features/beginnerKeyboard/BeginnerKeyboardHost.tsx` → `suppressOs`, `selectSource`
- `src/features/beginnerKeyboard/insertAtCaret.ts` → `deleteBeforeCaret`, `moveCaret`
- `src/features/beginnerKeyboard/BeginnerKeyboardProvider.tsx` → `readStoredSource`
- `src/features/beginnerKeyboard/eligibility.ts` → `defaultSourceOf`
- `src/components/SearchField.tsx` → `inputAttributes.enterKeyHint`

## 6z-11. REMOVED 2026-11-15 — no colour theming: always the standard grey

**The keyboard has one look: the standard grey keyboard, on every page and at every
time of day.** From 2026-10-29 to 2026-11-15, over a Tier 2 page (the Dictionary), it
took that page's time-of-day look (sky-tinted by day, slate keys at night) through
`tier2Var` CSS variables. The owner removed that so the keyboard is one consistent
object everywhere.

- **Where the colours live:** `KEYBOARD_COLORS` (`keyboardColors.ts`) holds plain
  `COLORS` tokens under keyboard-role names (`ground` = `COLORS.header`, `key`,
  `keyEdge`, `outline`, `ink`, `ink2`, `muted`, `faint`; `well` and `pressed` retired by § 6z-12). Nothing in
  `src/features/beginnerKeyboard/` reads `tier2Var`.
- **The only colour signals left** are content and mode, which never lived in
  `KEYBOARD_COLORS`: the ā pad's vowel ramp hues, and the candidate row's gold / blue
  mode grounds (`CandidateRow.tsx` → `MODE_STYLE`: `COLORS.orgM` drawing — the Friends
  friend-code card's gold, `FollowBody.tsx` → `RAMP.org.mid` — and `COLORS.bluM` idle, the 写 switch key's face).
- **The Tier 2 look itself is unchanged** for the Dictionary page, the slab footer and
  `CpcdPopup` (docs/SHELF_REDESIGN.md § 7b "Time of day").

**Code:** `src/features/beginnerKeyboard/keyboardColors.ts` → `KEYBOARD_COLORS`;
`BeginnerKeyboard.tsx` → `inkKeySx`; `KeyboardSwitchBar.tsx`; `ComponentBuffer.tsx`;
`PinyinToneKeyboard.tsx` → `utilityKeySx`; the keycap look itself (`keycapShadow` — outline ring + the straight-lip rounded edge, docs/designGuidelines.md § "The rounded edge" — and `keyPressSx` → `src/theme/keycapPress.ts`) moved to `keycapStyle.ts` on 2026-11-15 (§ 6z-12).

## 6z-12. BUILT 2026-11-15 — one keycap look for the whole keyboard

**Every tappable thing on the keyboard is the ā pad's raised keycap** (owner's request,
2026-11-15: restyle 写 and the switch bar "to look like the dictionary keyboard pinyin
keyboard"). Until then only the ā pad had raised keys; the 写 surface and the switch
bar used flat 1px-bordered chips with a tint press.

Code: `src/features/beginnerKeyboard/keycapStyle.ts` → `KEY_LIP`, `KEY_RADIUS`, `CHAR_KEY_FACE`,
`keycapShadow`, `keyPressSx`, `latchedKeySx`, `whiteKeySx`, `hueKeySx` (lifted out of
`PinyinToneKeyboard.tsx`; the press itself is `src/theme/keycapPress.ts` →
`keycapPressSx`).

| Key | Face | Lip | Ring | Code |
|---|---|---|---|---|
| ā vowel keys | ramp SURFACE | ramp MARK | 1px `COLORS.border` | `PinyinToneKeyboard.tsx` |
| ā ⌫ / ← → / action | white | `COLORS.grey` | 1px | `PinyinToneKeyboard.tsx` → `utilityKeySx` |
| 写 Clear / Undo / Redo (icons, 38×38 square = the candidate chip face, `CHAR_KEY_FACE`; full size on every phone since the parts column's 152px floor; a 30px flex floor is a backstop) | white | grey | 1px | `BeginnerKeyboard.tsx` → `inkKeySx`, `INK_KEY_SIZE` |
| Parts chips (40px); empty → just the "PARTS" caption | white | grey | 1px | `ComponentBuffer.tsx` |
| Candidate chips (38×38 face = `keycapStyle.ts` → `CHAR_KEY_FACE`, 22px glyph; an invisible `::before` keeps a 44px tap target — `CHIP_FACE`, `CHIP_HIT_SLOP`) | white | grey | 1px `COLORS.border` | `CandidateRow.tsx` → `renderChip` |
| Candidate scroll arrows (28×39 face; 3 : 2 portrait shown — the switch key on end; mouse devices only) | white | grey | 1px | `CandidateRow.tsx` → `arrowKeySx`, via `src/components/ScrollArrow.tsx`'s `sx` prop |
| Switch keys (≈42.43×24 face; 11 : 7 shown) | ramp MID: 写 blu · ā grn · abc red | ramp MARK (latched: none) | 1px | `KeyboardSwitchBar.tsx` → `SEGMENTS` |
| Close key (≈42.43×24 face; 11 : 7 shown) | white | grey | 1px | `src/components/sheet/PanelDownKey.tsx` (`whiteKeySx`) |

Not raised: the canvas (white paper, flat on purpose — it is a writing surface, not a
key; a sunk-key recess — the lip turned inside out — was tried 2026-11-15 and rejected
by the owner) and the § 6w debug chips. (The scroll arrows were flat chevrons until 2026-11-15.)

**Shown aspect ratios count the lip.** When a key is specified "at 3 : 2" the ratio is
the shape the eye reads — face **plus** the 3px lip — not the CSS box. `keycapStyle.ts` →
`keyWidthForShownAspect(faceHeight, aspect)` and `keyFaceHeightForShownAspect(width,
aspect)` solve for the missing side (`aspect` = width ÷ shown height; 3/2 landscape, 2/3
portrait). Users: the switch bar's four keys (11 : 7 → ≈42.43×24 face) and the candidate
scroll arrows (2 : 3 → 28×39 face). A latched key has no lip, so it reads slightly
flatter than its raised neighbours.

**⚠️ The lip paints outside the key's box.** Any `overflow` container holding keys
needs `KEY_LIP` px of room below them: `CandidateRow`'s scroller pads its bottom by
`KEY_LIP` (and the direct-commit section matches, so both sit on one baseline); the
parts buffer's own padding covers it, and its wrapped rows are 8px apart; the controls
section pads its bottom by `CANVAS_INSET + KEY_LIP`, so the lips end on the canvas's
bottom line. The candidate row's vertical padding dropped
from 6px to 4px so the raised chips still fit the 56px floor, so the canvas lost no
height.

Retired with this change: `KEYBOARD_COLORS.well` (the switch bar's sunken track) and
`KEYBOARD_COLORS.pressed` (the chip tint press).

**The commit chip lost its 2px ring (2026-11-15).** A commit chip used to wear a 2px ink
ring as its "this commits" signal; that ring out-weighed the 3px lip and made every chip
in the commit band read as flat (owner's catch on PPE). Every chip now has the 1px outline
and the grey lip, commit and append alike — the row's ground (blue = result/commit,
gold = glyph/append; green / blue tints until the 2026-11-15 recolour) is the only commit/append signal. A green lip on commit chips was
tried the same day and rejected by the owner.

**Candidate scroller edge fade (2026-11-15).** The strip's left/right edge dissolves over
`EDGE_FADE_PX` (24px) only while chips are cut off past it — driven by the same
`canScrollLeft` / `canScrollRight` the scroll arrows read
(`useHorizontalScrollArrows`). A CSS mask, so it works on both modes' tinted grounds and
never intercepts a tap. Local to `CandidateRow.tsx` → `edgeFadeSx`: the app's other edge
fades (`src/components/scrollEdgeFade.ts`) are vertical.

**Parts strip (2026-11-15):** the "PARTS" caption stays (it was briefly dropped and
restored the same day), centred over a 1px `COLORS.rowBorder` divider that spans the
column; the "Parts you pick appear here." sentence is gone. An empty
strip shows only the caption (the two dashed ghost chip outlines that marked it were
removed the same day; the candidate row's worked example teaches instead, § 6p). While
the strip holds parts, a quiet caption-size line, **"Tap to clear"** (it removes the one part tapped, not all)
(`.beginner-keyboard__buffer-hint`, `KEYBOARD_COLORS.faint`), sits centred and pinned to
the bottom of the section — the chips carry no ×, so this is what makes tap-to-remove
discoverable.
**Bottom divider + hint overflow (2026-11-18):** a second 1px `COLORS.rowBorder` rule
(`.beginner-keyboard__buffer-divider`) closes the section off from the ink keys, always
shown (empty or not), so the column is boxed by two rules; the hint sits just above it.
Between the rules only the chip scroller (`.beginner-keyboard__buffer-scroller`) moves —
caption and divider stay fixed. Once the chip rows grow to within `HINT_CLEARANCE` (6px)
of the hint, the hint hides and the chips take its space, then scroll above the divider.
The hint is absolutely positioned over the region's bottom (hidden by `visibility`, not
unmounted), so toggling it never changes the chips' space — no show/hide feedback loop —
and it stays measurable. The chip block carries `KEY_LIP` bottom padding so the scroller
never clips the last row's lip. Code: `ComponentBuffer.tsx` → `useHintFits`.

**Canvas corners (2026-11-15):** 20px radius (was 16px — MUI `borderRadius: 2`). Code: `BeginnerKeyboard.tsx` → `.beginner-keyboard__canvas`.

**Canvas margins (2026-11-15):** equal `CANVAS_INSET` (10px) on top, right and bottom,
and **no left inset**: the gap between the parts and the canvas is the parts column's
own padding (`ComponentBuffer.tsx` → `PARTS_COLUMN_PAD`, 10px), so the parts sit as far
from the canvas as from the screen's left edge. The controls row (ink keys) takes the
same `PARTS_COLUMN_PAD` on both sides. On a phone wide enough for the canvas to be
height-bound, the extra width goes to the parts column.
The canvas is sized from the lower region's height, capped so the parts column keeps
at least `PARTS_COLUMN_MIN_WIDTH` (152px: three 40px part chips + two 6px gaps + 10px
padding a side) — three parts always fit on one row (2026-11-15; it replaced the
`CANVAS_MAX_WIDTH_SHARE` cap, 0.68 of the width, which on a 390px phone left a ~125px
column). On a 390px phone the canvas is now width-bound at 218px, so a little spare
height collects below it (the canvas is top-aligned; the ink keys lift by that slack); the
floor also guarantees the ink keys their full 38px. Code: `BeginnerKeyboard.tsx` →
`CANVAS_INSET` and the `measure` effect, `ComponentBuffer.tsx` →
`PARTS_COLUMN_MIN_WIDTH`.

## 6z-13. BUILT 2026-11-15 — display forms: ⺈ draws as 尔's flat hat, 卯 as 留's top

**A component whose standalone font glyph is the wrong shape renders as an outline
cut from a host character.** Two components today: ⺈ and 卯. The font's ⺈ (U+2E88)
is the compact form at the top of 角 争 负 (a tall 丿 and a short 𠃌 with a long
diagonal drop). In 你 and 尔, the commonest ⺈ characters by far, the hat is wide and
flat with a small hook (the 横 spans ~315 units in hanzi-writer's 你 vs ~216 in the
standalone). Unicode has no codepoint for the flat form, so no font glyph can fix it.

**卯** (added 2026-11-15): 留 carries 97% of 卯's weight in discoverable words (聊 the
rest), and inside 留 both halves are redrawn into a shorter, angled top. The chip shows
留's top half; its covers bubble shows the font's 卯.

**The rule for adding one** (owner, 2026-11-15): a single coherent in-context shape must
cover most of the component's characters, weighted by discoverable-word usage. If the
standard shape is the majority, a redrawn chip only moves the mismatch onto those
characters — so 羊 (美 only, 29%) and ⺼ (然 察, a minority) keep their font glyphs, and
the textbook left-side forms (禾 足 舟) were left as they are.

| | what it shows |
|---|---|
| glyph chip (`CandidateRow`) and Parts chip (`ComponentBuffer`) | the **flat** hat, cut from 尔 · 卯 as drawn in 留 |
| the chip's § 6z-7 covers bubble | `covers / ⺈`: the **compact** font glyph · `covers / 卯`: the font's 卯 |

The two forms are **one chip** (owner, 2026-11-15). Recognition was already merged:
§ 6z-5's in-context variants let a drawn flat hat reach the ⺈ chip. This section only
changes how that one chip looks, and uses the covers bubble to show that it also
stands for the compact shape.

**Display only.** The chip's `text`, the buffer entry, the lookup key and the aria
label stay `⺈`. Since 2026-11-15 (§ 6z-15) the renderer is shared, so Word Search's No
Pinyin hint row draws the same display forms.

### How the outline is made (offline)

`generate-component-display-forms.js` shapes the host (尔) in the committed
`data/hanzi/NotoSansSC-VF.ttf` at wght 400 (the chips' `WEIGHT.regular`) using
harfbuzzjs. It splits the glyph into contours and keeps those passing a bounding-box
predicate (`minY > 380` for 尔; `minY > 360` for 留, whose 田 tops out at maxY 340). The
selection must match an expected count (3 for 尔: 丿, the wide 横, the hook; 小's
contours sit at minY −80 / 67 / 67. 7 for 留). If a font change merges or
splits contours, the script fails rather than shipping a partial hat. The contours keep
their position in the host's em box by default: the font's own ⺈ sits high in the em the
same way, so the flat hat lines up with its neighbours. A row with `centre: true` (卯) is
moved so its middle sits on the ideographic em centre (y = 380, `EM_CENTRE_Y`): the
font's 卯 is full-height, and a half-height outline left at 留's top would hug the top
of the chip. Output is
`componentDisplayForms.generated.ts` (path in font units, y-up), which is committed.

### How it renders

`ComponentGlyph` returns the plain text for every other component. For one with a
display path it returns a 1em × 1em SVG in `currentColor`. Its viewBox
(`EM_BOX_VIEWBOX` = `0 -936 1000 1000`) is the em box a `lineHeight: 1` font glyph
occupies: Noto Sans SC's hhea and OS/2 win metrics are 1160 / −288, so line-height 1
trims 224 units from each side. This keeps vertical centring identical to a text glyph.

**Covers rule:** `toGlyphCandidates` sets `covers` to the § 6z-7 alias class, or,
when the glyph has a display path, to the glyph itself. **Covers font:** the bubble's
`ForeignText` is wrapped in a box that sets `--cjk-font` to `FONTS.hanziComponents`.
Google's Noto Sans SC subset does not serve ⺈ (§ 4.12), and the chips are already
pinned to that face whatever the learner's Chinese typeface is.

**Adding a form:** add a `DISPLAY_FORMS` row (component, host, predicate, count),
re-run the script, **then re-run `generate-handwriting-templates.js`** so the matcher
learns the new outline (§ 6z-14). The generated module also exports
`COMPONENT_DISPLAY_HOSTS` (component → host) for that second script; the client UI
does not read it. `glyphMatcher.test.ts` fails if a display path has no display-form
template.

### Code

- `server/scripts/backfill/chinese/generate-component-display-forms.js` →
  `DISPLAY_FORMS`, `contourBox`, `shiftAndRoundPath`, `EM_CENTRE_Y`
- `src/components/handwriting/componentDisplayForms.generated.ts` →
  `COMPONENT_DISPLAY_PATHS`, `COMPONENT_DISPLAY_HOSTS` (moved from
  `features/beginnerKeyboard/` 2026-11-15, § 6z-15: Word Search reads it too)
- `src/components/handwriting/ComponentGlyph.tsx` → `ComponentGlyph`, `EM_BOX_VIEWBOX`,
  `BASELINE_DROP` (shared: the keyboard chips and Word Search's hint row)
- `src/features/beginnerKeyboard/CandidateRow.tsx` → `renderChip` (append chips);
  `ComponentBuffer.tsx` → the buffer chip glyph
- `src/features/beginnerKeyboard/compositionRules.ts` → `toGlyphCandidates` (covers)
- `src/features/beginnerKeyboard/HintBubble.tsx` → the `'covers'` branch's
  `--cjk-font` wrapper
- Tests: `src/__tests__/beginnerKeyboardComposition.test.ts` → "a chip drawn as a cut
  outline covers its own compact font glyph"

## 6z-14. BUILT 2026-11-15 — every display outline is also a template

**What the chip shows and what the matcher scores are the same shape.** § 6z-13
changed only how ⺈ *looks*. Its templates still came from hanzi-writer-data, whose
尔 hat has a long 丿, a bar near the 丿's foot and a short hook. Noto's 尔 hat (the
chip) has a short 丿, a bar across its middle and a hook that drops **below** the 丿.
A learner copies the chip, so a real dump (2026-11-16, empty buffer) ranked ⺈
**25th** at 0.264 (best template: the § 6z-5 尔 variant, penalty included) with 冖
first at 0.153 — off the visible row entirely.

**Fix:** `generate-handwriting-templates.js` → `appendDisplayForms` traces every
`COMPONENT_DISPLAY_PATHS` outline into stroke medians and appends it as a template
with `KIND_DISPLAY_FORM` (bit 3) on top of the glyph's role bits. It takes **no**
`VARIANT_COST_FACTOR` penalty: it is the form we teach, not a squeezed in-context
one. The matcher keeps each glyph's best template as before, and reports
`displayForm` beside `variant` (debug dump `v: 4`).

| sample (ink alone) | before | after |
|---|---|---|
| 2026-11-16 flat hat, empty buffer | ⺈ #25 (0.264), 冖 first (0.153) | ⺈ **#1** (0.143) |
| 2026-09-27 flat hat (drawn after 亻 小) | ⺈ #8 (0.249), 冖 first (0.108) | ⺈ **#1** (0.078) |

⚠️ The 2026-11-16 margin over 冖 is thin (0.143 vs 0.153). Both samples are in
`realInk.json`; revisit with every new ⺈ dump.

### Tracing an outline into strokes (`lib/outlineMedians.js`)

A font outline is closed **contours**, not strokes, and the two do not line up — 尔's
横钩 is two contours (the bar and the hook). So:

1. **Each contour → a centreline.** Rasterize it (4 font units/px), thin it to a 1-px
   skeleton (Zhang–Suen), keep the skeleton's longest path (double-sweep BFS), which
   drops the corner spurs thinning leaves. Per contour, so strokes that touch never
   merge into one skeleton with a junction to untangle.
2. **Pieces → strokes, by a guide.** The guide is the same component's hanzi-writer
   strokes cut out of the **same host** (`COMPONENT_DISPLAY_HOSTS`, via
   `componentStrokesOf` + `cutComponents`): it knows the stroke count, order and
   direction but not the font's proportions. Both sides are bbox-normalized. Every
   guide stroke must receive at least one piece: one anchor piece per stroke is chosen
   by a minimum-cost matching on each piece's extra distance over its nearest stroke
   (`assignPieces` → `minCostMatching`, Hungarian), and the remaining pieces take their
   nearest stroke. Plain nearest-stroke assignment broke on § 6z-15's 然: Noto sets the
   two dots lower and further right than hanzi-writer's Kai, so both fell to one guide
   dot. When nearest-stroke already covers every stroke (⺈, 卯) the result is
   identical. Pieces are then ordered and oriented along their stroke by projection,
   and concatenated.

It **throws** rather than guesses when there are fewer contours than guide strokes:
one contour then spans several strokes, which it does not split. The generator lets that stop the build: a chip whose shape the matcher
cannot read is the bug this section exists to prevent. Display forms are traced even
under `--no-variants`.

### Code

- `server/scripts/backfill/chinese/lib/outlineMedians.js` → `parseOutline`,
  `contourCentreline`, `assignPieces`, `minCostMatching`, `outlineMedians`
- `server/scripts/backfill/chinese/generate-handwriting-templates.js` →
  `appendDisplayForms`, `KIND_DISPLAY_FORM`
- `server/scripts/backfill/chinese/generate-component-display-forms.js` → emits
  `COMPONENT_DISPLAY_HOSTS`
- `src/components/handwriting/glyphTemplates.ts` → `KIND_DISPLAY_FORM`
- `src/components/handwriting/glyphMatcher.ts` → `TEMPLATE_SOURCE_BITS`,
  `GlyphCandidate.displayForm`, `MatchExplanation.displayForm`
- `src/features/beginnerKeyboard/debugSnapshot.ts` → `suggested[].displayForm`, `v: 4`
- Tests: `server/__tests__/outlineMedians.test.ts`;
  `src/__tests__/glyphMatcher.test.ts` → "ranks every captured sample first on ink
  alone", "§ 6z-14: carries a template traced from every display outline"

## 6z-15. BUILT 2026-11-15 — a private-use component: the two-dot ⺼ (U+E000)

**The top-left of 然 and 祭, and the top of 炙, is stored as its own component, U+E000:
夕 with a second dot.** Etymologically it is ⺼ ("meat", 4 strokes), and makemeahanzi
stores it that way (然 via 肰 = ⺼ 犬; 祭 = ⺼ 寸 示) or as 月 (炙). But it is written in an
old squashed shape that looks like 夕 plus a dot (cjkvi IDS `⿴𠂊冫`; 夕 is `⿴𠂊丶`). A
learner copying 然 draws neither a 月 nor a 夕, and the shape-not-etymology rule
(`decompose.js` header, "the shape as it actually appears is what we want") says store
what they see. Owner, 2026-11-15: a separate chip, accurate, rather than storing 夕.

**No codepoint exists** for `⿴𠂊冫` (checked against cjkvi-ids: 35 characters contain it,
none encodes it alone). Every component is one character end to end (the template asset
stores a u32 codepoint per glyph, chip `text` is the buffer entry), so it takes the first
Private Use Area codepoint, defined once for both halves in
`server/contracts/privateComponents.ts` (`MEAT_TWO_DOT_FORM`, `PRIVATE_COMPONENT_NAMES`,
`isPrivateComponent`). No font maps it: **it is only ever drawn from its outline.**

| characters | stored parts (dev, 2026-11-15) |
|---|---|
| 然 | 犬 灬 U+E000 |
| 祭 · and through it 察 擦 蔡 嚓 镲 | 寸 示 U+E000 (+ 宀 / 扌 / 艹 / 口 / 钅) |
| 炙 | 火 U+E000 |

Unchanged on purpose: 肰 on its own (written with a plain 月) keeps ⺼; 燃 keeps 然 whole;
every other ⺼ character (脸 脚 背 能) keeps ⺼.

### Where each piece lives

| layer | piece |
|---|---|
| pipeline | `lib/decompose.js` → `WRITTEN_FORM_OVERRIDES` (parent, from, to, `notAsRoot`), `writtenForm`, applied inside `decompose` so the stored column (`componentsOf`) and the template stroke labels (`componentStrokesOf`) agree. U+E000 is in `RADICALS`, or RULE 2 would refuse 肰's expansion |
| data | `dictionaryentries_zh.components` — a new VALUE, no new column. PPE needs a targeted re-run: `docs/PRIVATE_COMPONENT_DEPLOY_RUNBOOK.md` |
| assets | `glyph-lookup.bin` / `glyph-words.bin` (896 components), `glyph-templates.bin` (one § 6z-5 variant + the § 6z-14 display-form template; hanzi-writer has no standalone drawing for it) |
| outline | `generate-component-display-forms.js` row: 然's five top-left contours (`maxX < 530 && minY > 150`), centred on both axes (`centre: true`, `EM_CENTRE_X/Y`) because there is no font glyph to line up with. Written to the generated module as an escaped `'\uE000'` key (`keyLiteral`) |
| client | `ComponentGlyph` names it via `PRIVATE_COMPONENT_NAMES` (aria); `ComponentBuffer`'s "Remove …" label likewise; `toGlyphCandidates` gives it **no** self-covers bubble (no font glyph to show) |
| other readers | Word Search's No Pinyin hint row draws parts through `ComponentGlyph` (the renderer moved to `src/components/handwriting/`), so it shows the outline instead of an empty box. `generate-component-font.js` is not involved: U+E000 cannot be subset |

### Recognition (dev, 2026-11-15, neat printed strokes)

| drawing | glyph row |
|---|---|
| 然's top-left, empty buffer | 夕 **U+E000** 爫 … (2nd) |
| same, after 犬 灬 | **U+E000** (hint 然) first |
| 祭's top-left, empty buffer | **U+E000** first |
| 炙's top, empty buffer | 爫 夕 **U+E000** (3rd) |

⚠️ **The accepted risk:** the separate chip competes with 夕. A learner who leaves out the
second dot gets 夕, and 然 is then not found from its parts (writing the whole character
still works). The look-alike merge (§ 6z-7) was offered as the forgiving alternative and
declined in favour of accuracy.

### Code

- `server/contracts/privateComponents.ts` → `MEAT_TWO_DOT_FORM`, `PRIVATE_COMPONENT_NAMES`,
  `isPrivateComponent`
- `server/scripts/backfill/chinese/lib/decompose.js` → `WRITTEN_FORM_OVERRIDES`, `writtenForm`
- `server/scripts/backfill/chinese/generate-component-display-forms.js` → the U+E000 row,
  `keyLiteral`, `EM_CENTRE_X`
- `src/components/handwriting/ComponentGlyph.tsx`; `src/games/word-search/WordSearchHintRow.tsx`
- `src/features/beginnerKeyboard/compositionRules.ts` → `toGlyphCandidates`;
  `ComponentBuffer.tsx` → the remove label
- Tests: `src/__tests__/glyphLookup.test.ts` (896 components);
  `server/__tests__/outlineMedians.test.ts` → "gives every guide stroke a piece even when
  two pieces sit nearest the same one"

## 6z-16. BUILT 2026-11-21 — reading which keyboard is up (renumbered from a duplicate 6z-15, 2026-11-29)

A page can ask which keyboard is on screen: `useActiveKeyboardSource()` returns `'ours'`
(写), `'pinyin'` (ā), `'os'` (abc) or `null`. The provider publishes the **effective**
source (field lock → field default → session choice, § 6z-3a/b) and only while `open`. It does
not use `field`, which outlives `open` by one exit transition. `null` = no keyboard up, a
non-zh account (provider disabled), or no provider in the tree. It cannot see a field that opts
out (`data-beginner-keyboard="off"`), where the OS keyboard comes up unannounced.

First consumer: the cyoa editors, where abc typing does not count as minute-points activity
(docs/CYOA_FEATURE.md § 8).

### Code

- `src/features/beginnerKeyboard/activeSourceContext.ts` → `ActiveKeyboardSourceContext`,
  `useActiveKeyboardSource`
- `src/features/beginnerKeyboard/BeginnerKeyboardProvider.tsx` → publishes it beside the inset context

## 6z-17. BUILT 2026-11-29 — the key preview (the iOS key-press balloon)

While a finger (or the mouse) is down on a key that **writes**, an enlarged copy of what it
writes rises above it in a keyhole-shaped balloon grown out of the key, as on the iPhone
keyboard. The finger covers the key it is pressing, so the balloon is the learner's
confirmation of which key they hit.

**Which keys** (owner, 2026-11-29): every tap that writes to the text box or the parts
collection, and nothing else.

| Surface | Keys | Writes | Typing |
|---|---|---|---|
| ā pad | the 24 tone vowels | text box | **on release, with slide** (below) |
| 写 candidate row | every chip: glyph mode (appends a part), result mode and the direct chip (commit) | parts / text box | on the chip's own click (release) |
| 写 parts strip | every parts chip | parts (removal) | on the chip's own click (release) |
| — | ⌫ / ← → / action, Clear / Undo / Redo, switch bar, hint bubbles | — | no balloon |

Utility keys get no balloon (iOS gives none either), and neither do the hint bubbles,
which are balloons already. **Touch and mouse** both raise it (owner's call: iOS is touch-only,
but the app also runs in a desktop phone frame).

**Slide (ā pad only).** As on iOS, sliding moves the balloon to whichever vowel is under the
finger, and lifting types it, so a learner who lands on ǎ can slide to à first. Released
off the vowel grid, nothing is typed. The 4px key gaps and 16px group gaps are not dead:
the balloon stays on the last vowel until the finger reaches another. A second finger
landing while the first is down types the first finger's vowel at once ("rollover").
The vowel keys' `onClick` now serves only keyboard access (Enter/Space, `event.detail === 0`).
The 写 chips do **not** slide: a swipe on the candidate row (pan-x) or the parts strip
(pan-y) is a scroll, and the browser's `pointercancel` drops the balloon at once.

**The shape.** One silhouette: a head (the glyph at `SIZE.display`, or `SIZE.heading` for a
multi-character word chip, which also widens the head), an S-curve neck with vertical
tangents and zero curvature at both ends (a smootherstep, `6τ⁵ − 15τ⁴ + 10τ³`, so the neck
joins the head and the key with G2 continuity), and a bottom that lies **exactly over the key's held face**.
**The balloon exists only pressed down** (owner, 2026-12-18): it sits `KEY_LIP` below the
key's resting box and has no lip, so the key visibly goes down as the balloon grows out of
it. The held box is the key's rect minus its own current `translateY`, plus `KEY_LIP`
(`useKeyPreview.tsx` → `show`), so it is right whether or not the press class landed before
the measurement. Its foot ends where a raised key's lip ends, so a vowel slid onto, which
the press delegate does not sink, is covered and looks pressed too. Head flare = 0.3 × key width, clamped
9–14px a side; head height = 1.15 × key height, floor 52px; head radius 12; neck gap 10.
Every corner is G2 (docs/designGuidelines.md § "G2 corners"): the head's always, the foot's
only where the engine draws the key itself G2 (`HTML_CORNER_EXPONENT`), so the foot always
sits exactly on the key. Code: `src/components/keyBalloon/balloonLayout.ts` → `layoutBalloon`.
An edge key's head is clamped 4px inside the frame and never cut into the key, so it goes lopsided
like iOS's.

**The look = the key's own** (owner: colour matches the key): the ā vowels' ramp SURFACE
face, the white chips' white face. It is drawn as SVG because
a box-shadow cannot follow a keyhole outline, layer for layer mirroring the
held key (`keycapStyle.ts` → `pressedShadow`): face → rim light
(`rimLightColor`, top-facing edges only: a face copy shifted 2px down over a rim-coloured
fill) → 1px inset outline ring (a 2px stroke clipped to the silhouette).

**Timing.** It stays up at least `KEYCAP_MIN_HELD_MS` (the key press's own floor), so a quick
tap still shows it. `pointercancel` / `pointerleave` drop it immediately.

**Mounting.** Portalled to the phone frame (`frameOverlayHost`) as `absolute`, z-index 1350
(above the keyboard's 1300). It cannot sit beside the key: the keyboard is inside `Slide`'s
transform, and both chip scrollers clip vertically. Coordinates are captured at show time,
so it survives the chip re-rendering or unmounting under it (a commit replaces the row).
`pointer-events: none`, so the slide tracking's `elementFromPoint` sees straight through it.

### Code

- `src/features/beginnerKeyboard/KeyPreview.tsx` → `KeyPreviewBalloon` (the SVG; header = the full spec)
- `src/features/beginnerKeyboard/keyPreviewLayout.ts` → `layoutPreview`, `ownTranslateY`, `KeyPreviewSpec` (the silhouette geometry itself is `src/components/keyBalloon/balloonLayout.ts` → `layoutBalloon`; `layoutPreview` fills in the keycap radius)
- `src/features/beginnerKeyboard/useKeyPreview.tsx` → `useKeyPreview` (`show`, `hide`, `pressProps`, `node`)
- `src/features/beginnerKeyboard/PinyinToneKeyboard.tsx` → `useVowelSlide`, `vowelPreviewSpec`, `VOWEL_ATTR`
- `src/features/beginnerKeyboard/CandidateRow.tsx` → `renderChip` (`preview.pressProps`)
- `src/features/beginnerKeyboard/ComponentBuffer.tsx` → the parts chip (`preview.pressProps`)
- `src/theme/roundedEdge.ts` → `rimLightColor`, `filletColor` (exported for this SVG form)
- `src/features/beginnerKeyboard/keycapStyle.ts` → `KEY_RADIUS_PX`
- Tests: `src/__tests__/beginnerKeyboardKeyPreview.test.ts`

## 7. Outstanding before we can build

**Nothing is blocking as of 2026-09-07.** What remains is one build task and a set
of things that can be settled while building. The host surface, the template
asset, the candidate-row modes and the commit semantics were all answered that
day.

### 7a. Host surface — ANSWERED 2026-09-07: app-wide

> ⚠️ **Amended 2026-09-09 by § 6z.** This section describes the keyboard as bound
> to focus ("available anywhere a text field is focused"). Focus is now only the
> TRIGGER: the keyboard stays up after focus moves away, and dismissal is its own
> set of events. Everything else here — the document listener, the opt-out policy,
> the inset contract — is unchanged.

**The keyboard is available anywhere a text field is focused.** It is not tied to
one feature.

⚠️ **REVISED 2026-09-07 — there is no swap bar. The keyboard just comes up.**
This section originally specified an app-rendered bar above the OS keyboard,
offering to replace it ("Don't know the pinyin?"). That was struck during the
build for two reasons: it made the app's own input method a *suggestion*, and it
cost a tap on every field for a learner who cannot type pinyin at all — which is
precisely the learner this exists for. Focusing an eligible field now raises the
beginner keyboard directly, with the OS keyboard suppressed via `inputMode`.

**There is still an escape to Latin text**: an `ABC` key inside the keyboard hands
the field back to the system keyboard for the rest of that focus — the same
affordance every IME has, costing nothing until it is wanted.

That makes the keyboard a **shared component**, not a feature-owned one — it is
mounted once by the app shell rather than per page. Its only contract with a host
field is "insert this text at the caret".

#### Who gets it — DECIDED 2026-09-07: Chinese learners only

Gated on the account's `selectedLanguage === 'zh'`. This is a Chinese handwriting
IME — it can only ever produce hanzi — so raising it for a Spanish learner would
replace their keyboard with one that cannot type their language.

The check lives in `BeginnerKeyboardProvider`, **not** in the per-field
eligibility policy, because it is a fact about the USER. Mixing it in would make
that policy untestable without an auth context. Switching language mid-session
removes the keyboard immediately; the host's unmount effect restores the field.

#### Which fields — opt-OUT

Default yes; `data-beginner-keyboard="off"` on a field or any ancestor declines
for a whole region. Excluded by content type: `password`, `email`, `number`,
`tel`, `url`, `date` — anything that cannot hold a Chinese character. An opt-IN
list was rejected: it would have meant editing every input in the app and would
silently miss every one added later.

The policy is a pure predicate (`isEligible`) over a `FieldTraits` record, split
from the DOM read so it can be tested in the node environment the suite runs in. The
DOM read resolves the attribute by nearest declaration, so an `off` region inside a
`keep` region (and vice versa) behaves the way the markup reads — see *`data-beginner-keyboard`
now has two values*.

#### No route gate

The keyboard is gated wholesale only by the account's language (`zh`). A second, path-based
gate (`DISABLED_PATHS` / `isKeyboardDisabledPath`) once switched it off on the desktop Night
Market template editor and Immersive World scene editor; it was deleted with those
features on 2026-11-09. Per-field opt-out (`data-beginner-keyboard="off"`) is the only
remaining exclusion.

#### Giving up space — `useBeginnerKeyboardInset()`

The keyboard is portaled into the **frame-level** overlay host
(`src/components/overlayHost.ts` → `frameOverlayHost`), so it is **not** in any
page's layout flow and cannot shrink one by existing. Most pages scroll, and a
scrolling page handles an occluded bottom correctly on its own.

⚠️ **Frame level, never the nearest page surface — or the footer covers it.**
`nearestOverlayHost` (what sheets used until 2026-10-06; they now host at the frame too) stops at a transformed page Surface
(`NodePage`'s page-slide), which is its own stacking context: the keyboard's
`zIndex: 1300` was sealed inside it and the frame-level footer bar
(`FooterPresenter`, `zIndex: 100`) painted over the keyboard on most pages
(fixed 2026-09-24). At the frame the two compete directly and the keyboard wins.
**The footer does not move** — the keyboard simply covers it (decided
2026-09-24). Do not give the keyboard a `useHideFooter` hold the way sheets
have; the bar stays put underneath and is revealed unchanged when the
keyboard slides away. (`useHideFooter` would also be unreachable here:
`BeginnerKeyboardProvider` sits above `FooterVisibilityProvider`, inside
`MobileDemoFrame`.) Code: `BeginnerKeyboardHost.tsx` → the `host` memo.

Pages with something **pinned** to the bottom that scrolling cannot reveal must
opt in. The motivating case was Immersive World's play page (removed 2026-11-09): a fixed
viewport with a composer pinned under it, which reserved the inset as `paddingBottom`.
No page opts in today.

The height is **measured** off the live surface (a `ResizeObserver`), not computed
from a nominal keyboard height — that is the only number that stays correct
mid-animation. It is published twice from that one measurement:
`useBeginnerKeyboardInset()` for React layout, and `--beginner-keyboard-inset` on
`:root` for plain CSS.

##### ⚠️ A reserving page wants `useKeyboardInset()`, not this one

`useBeginnerKeyboardInset()` reports **our** surface — everything of ours between
the bottom of the app and the top of whatever is up. Since § 6z-2 that includes
the `ABC` state: the switch bar stays on screen perched on the OS keyboard, so the
host reports the bar's height **plus the perch it is sitting on** (`osPerch`,
gated on `osKeyboardVisible`), which is the distance a reserving page actually has
to clear.

It is still 0 on a field marked `data-beginner-keyboard="off"`, and for a Spanish
learner, where no host mounts at all and the OS keyboard covers the same pinned controls
unannounced. So a page reserving off the beginner inset alone still reserves
**nothing** there.

`useKeyboardInset()` (`useKeyboardInset.ts`) unions the two: our measured inset
with `useKeyboardViewport()`'s OS occlusion, gated on `osKeyboardVisible` because
that hook's `height` is a size HINT (it falls back to a default so our surface
never collapses on a hardware-keyboard desktop), not an occlusion. `Math.max`
rather than a sum — the two are mutually exclusive by construction, and max is
what keeps the handover between them from flickering through a doubled or zero
inset. Reserve off `useKeyboardInset()` unless a page genuinely wants to ignore
the OS keyboard.

##### Popups get the union automatically

Dialogs and sheets do not opt in: `BeginnerKeyboardProvider` publishes the union as
`--keyboard-inset` (+ `--keyboard-inset-timing`) on `:root` for every learner, the MUI
theme pads every Dialog root by it, and `SheetPanel` pads its body's scroll element by
`useKeyboardInset()`. See docs/UX_AND_NAVIGATION.md § Keyboard and popups. Code:
`useKeyboardInset.ts` → `unionKeyboardInset`, `KEYBOARD_INSET_CSS_VARIABLE`;
`transition.ts` → `timingForInset`.

#### ⚠️ Driving a controlled React input from outside React

Nearly every input in this app is controlled. `setRangeText` and `field.value = …`
mutate the DOM but bypass React's value tracker, so the next render paints the old
value straight back — the symptom is **a character appearing and then vanishing**,
with no error. Dispatching `input` alone does not help either: the tracker sees no
change and drops the event.

`insertAtCaret` writes through the **native prototype setter** (which does not
touch React's cache) and then dispatches a bubbling `input` event, so `onChange`
fires normally. This is the standard interop shim; if it ever regresses, look for
vanishing characters rather than an exception.

#### ⚠️ The OS keyboard cannot host a bar — this app has no native wrapper

Verified 2026-09-07: there is **no Capacitor, Cordova, React Native, Ionic,
Electron or Tauri dependency**. This is a web app in a mobile browser. A row
attached to the system keyboard is an iOS `inputAccessoryView` — a native API. A
web page cannot draw above the OS keyboard, and cannot replace it.

The behaviour is still reachable, but it is three pieces of our own:

| what | how |
|---|---|
| A bar that *appears* to sit on the OS keyboard | a `position: fixed` row positioned against **`window.visualViewport`**, which shrinks when the keyboard opens. Standard technique; known to jitter during the iOS open/close animation. |
| Suppressing the OS keyboard once swapped | set **`inputmode="none"`** on the focused field (or `readOnly`) so it keeps focus and the caret but raises no system keyboard. `navigator.virtualKeyboard` is Chromium-only — not usable as the mechanism. |
| Our keyboard itself | a fixed bottom panel occupying roughly the space the OS keyboard vacated (§ 6r) |

Two consequences to design around, both flagged now rather than discovered later:

1. **Swapping is a re-focus dance.** Toggling `inputmode` on a focused input does
   not reliably dismiss an already-open keyboard on iOS — it usually needs a
   blur/refocus, which risks losing the caret position. The caret offset must be
   captured and restored explicitly — done by `refocusKeepingCaret` since 2026-11-21
   (§ above, "The tapped caret survives the dance").
2. **`visualViewport` is the only measurement available**, and it reports nothing
   until the keyboard has actually opened. There will be a frame or two where the
   bar is mispositioned. Budget for it; do not treat it as a bug.

#### DECIDED 2026-09-07: build on Capacitor, revisit RN only if it falls short

This is consistent with the standing recommendation in
[REACT_NATIVE_MIGRATION.md](./REACT_NATIVE_MIGRATION.md) — *"do not migrate …
ship Capacitor if native packaging is wanted"* — and it does **not** clear that
doc's gate 3. Capacitor supplying the keyboard mechanics is the ordinary case
that recommendation anticipates, not a new argument for RN. If the keyboard turns
out to need a true `inputAccessoryView`, that becomes a gate-3 candidate and gets
re-argued there, with evidence.

⚠️ **Capacitor is additive, not a replacement — the web path still has to be
built.** Capacitor wraps the same Vite build and the app stays reachable in a
browser (that doc's distribution table: *"Same build, unchanged"*). Unless
browser access is dropped, **both** keyboard-mounting paths ship, and every
browser user gets the `visualViewport` one. So the platform difference has to be
an adapter, not a branch scattered through the keyboard:

```
useKeyboardViewport()          ← one hook, two implementations
  web     → window.visualViewport  +  inputmode="none"  +  blur/refocus
  native  → @capacitor/keyboard: keyboardWillShow.keyboardHeight,
            Keyboard.hide(), setResizeMode('none')
```

Everything above that hook — the canvas, the matcher, the candidate row, the
buffer — is identical on both. **Build the web implementation first**: it is the
one that must exist regardless, and it is testable in the dev browser today
without any of Capacitor's toolchain.

Also worth pricing in before the wrap happens, none of it keyboard work: the
**Apple Developer Program ($99/yr)**, iOS and Android build toolchains, and a
distribution route (TestFlight internal ≤100 testers needs no App Review). Deploy
stops being "rebuild the container" for the native targets.

#### What Capacitor actually fixes

[REACT_NATIVE_MIGRATION.md](./REACT_NATIVE_MIGRATION.md) § "Concrete product
demands on a native shell" now carries this keyboard as a ledger row. The short
version:

| the web problem above | `@capacitor/keyboard` |
|---|---|
| `visualViewport` reports nothing until the keyboard has opened, and jitters through the iOS animation | `keyboardWillShow` fires **before** the animation with the exact `keyboardHeight`. The bar is positioned from a fact, not a measurement. |
| `inputmode="none"` + blur/refocus does not reliably dismiss an open iOS keyboard, and risks the caret | `Keyboard.hide()` dismisses it without touching focus. The caret dance disappears. |
| the WebView reflows underneath our fixed panel | `setResizeMode('none')` |

⚠️ **What Capacitor does NOT give is a native accessory bar.** Under Capacitor the
app is still a WebView; `Keyboard.setAccessoryBarVisible()` only toggles the
system's own Done/prev/next bar, it does not let us put our content in it. The
keyboard stays a web-rendered surface either way — Capacitor makes it *reliable*,
not *native*. (This mattered more when the design still had a swap bar sitting
above the OS keyboard; now that the keyboard replaces it outright, the accessory bar
is doubly irrelevant.)

Which is fine, because **the accessory bar is not actually needed.** Once
`Keyboard.hide()` works, our keyboard simply replaces the OS keyboard in its own
fixed panel and the swap control can live at the top of that panel. The accessory
bar is only needed for the *before* state — offering the swap while the OS
keyboard is still up — and a row at a known-exact keyboard height is visually
indistinguishable from one attached to it.

React Native is the only option that supplies the literal thing (its iOS-only
`InputAccessoryView` is a real `inputAccessoryView`). That is a very large lever
for a cosmetic gain and does not move that doc's recommendation.

**Nothing in § 6r or § 6s changes under any of these.** The canvas, the matcher
and the candidate row are DOM and JS in all three worlds; only the mounting and
dismissal mechanics differ. **Build for web now** — the fallbacks work — and treat
Capacitor as an upgrade that deletes two workarounds rather than a precondition.

### 7a-2. Former blockers, all now answered

| # | question | where | status |
|---|---|---|---|
| B2 | Template asset scope and precision | § 6s | **RESOLVED 2026-09-07: all 895 components, N=8, int8 — ~85 KB brotli.** Accuracy is flat across every variant, so the precision dials are free and N=8 is also ~40% faster to score. Scope stays maximal because it is the only dial that can cost a missed recognition. N and the quantization scale must be **generator parameters, not literals**. |
| B3 | How the two candidate-row modes are distinguished | § 6r | **ANSWERED 2026-09-09: ground tint + chip border weight, no label.** Shipped as a blue tint while drawing / green when idle, with commit chips outlined heavier. (2026-11-15: recoloured — org mid gold while drawing, blu mid blue when idle; the heavier outline retired.) The vertical row label that was the third channel was removed the same day so the chips get the bar's full width. |
| B4 | Does the buffer survive committing a character? | § 6r | **ANSWERED 2026-09-07: no.** Committing a candidate always clears the buffer. Multi-character words are reachable **only** through the § 6q fallback — the learner draws all of the word's components in one unbroken buffer and taps the word when it appears. See § 6r "Committing". |

### 7b. Design assumption: the whole det table becomes discoverable

**Confirmed 2026-09-07.** Every decision here is made for the end state where all
9,855 single-character rows (and all 99k multi-character words) are discoverable,
not for today's subset. Concretely:

| already sized for the end state | why |
|---|---|
| **The component inventory** | 895 is derived from *every* single-char det row, not the discoverable ones. It cannot grow — the 356 discoverable-scope figure quoted throughout § 3 is a temporary number with no future. |
| **The template asset** (§ 6s) | 895 scope, chosen for exactly this reason. |
| **The § 6q word fallback** | its pool is all 57,160 / 23,435 / 18,604 det words of length 2 / 3 / 4, already ignoring `discoverable`. |
| **The § 6j candidate-length numbers** | simulated over a random 1,200 characters drawn from the whole table. |

Two things that **do** move as discoverability spreads, neither blocking:

- **The candidate bar gets longer**, since the § 6j lists are already whole-table
  but the *realistic* lists today are shorter. § 6p's "show everything, scrollable"
  rule was chosen partly because it degrades gracefully; a truncating design would
  not have.
- **`frequencyScore` becomes load-bearing.** It is the primary ranking tie-break
  (§ 6k) and is populated on 258 of 9,855 rows. Today the in-corpus usage count
  does the work; as coverage grows the ordering shifts under the same contract.

And the one build task this forces: the component subset font must be regenerated
with `--all` (§ 7c), not at discoverable scope.

### 7c. ~~One build task~~ DONE 2026-09-07

✅ **Regenerated.** `hanzi-components.woff2` went from 68.1 KB (an earlier,
partial component set) to **205.8 KB** covering all 895 components, via
`generate-component-font.js --all`. The committed binary was rewritten.

⚠️ **The run needed a container restart first.** `generate-component-font.js`
reads its source face from `/app/data/hanzi/NotoSansSC-VF.ttf`, which is the
repo-root `data/` bind mount — and that mount had silently vanished inside
`cow-backend` (a known WSL2 flake). The script's error message says
"restore it from git", which is misleading: the file was present on the host the
whole time. `docker restart cow-backend` fixed it in one second.

Original task text:

**Regenerate the component subset font.** `src/assets/fonts/hanzi-components.woff2`
was generated from an earlier state of `dictionaryentries_zh.components`; the
column has since been repopulated (§ 3d). Any keyboard rendering components must
use `FONTS.hanziComponents` (§ 4.12), and ~4% of components are not served by
Google's Noto Sans SC subset — they render as tofu without it. Run `generate-component-font.js --all` — the keyboard uses the
895-component scope (§ 6s), and § 7f expects the whole det table to become
discoverable anyway. Note it rewrites a committed binary.

### 7d. Decidable during the build

- **Lookup scope: 356 or 895 components?** (§ 4.1) Low stakes — a wider set risks
  more wrong candidates, never missing ones.
- **Do components need names?** (§ 4.4) Would need a **new table or column** —
  requires explicit confirmation before anything is added.
- **Are word candidates visually marked** as distinct from character candidates?
  (§ 6q)
- **Many-to-one stroke assignment** for split strokes (§ 6s) — only if real ink
  shows the 30%/50% split-stroke case matters.
- **`frequencyScore` coverage.** 258 of 9,855 rows populated (§ 6k), so the
  primary tie-break is largely inert today and the in-corpus usage count is doing
  the work. The ranking contract does not change as coverage grows.

### 7e. Explicitly out of scope for v1

- **Stroke-level input** (§ 3e / § 4.7) — derivable, but needs a new column and
  has a ~16% fallback rate. Whole-component input is the v1 interaction.
- **Any use of the Google recognizer** (§ 6a). It stays where it is, serving
  Practice Writing.

### 7g. OPEN: does distance deserve to outrank frequency? (§ 6k)

`compareCharacters` sorts distance ascending, then `frequencyScore` descending.
Distance 0 genuinely is an exact-match signal and must stay first. **Distance 1 vs
2 is not a confidence signal** — a 3-component character is not less likely than a
2-component one — and it is what buried 你 at rank 146 behind rarer 2-component
characters (§ 6x's table).

§ 6x reduces the damage without answering the question, because the learner now
reaches distance 0 in fewer draws. Not changed, because any reweighting has to be
measured against the same 200-character set rather than argued.

### 7f. Housekeeping

- This doc is **not linked from CLAUDE.md**. It should become a grandchild link
  once the feature is real — needs the user's go-ahead.
- `src/components/handwriting/recognize.ts` takes a `token` parameter and calls
  raw `fetch`, violating
  [FRONTEND_LAYERING.md](./FRONTEND_LAYERING.md) ("no API function takes a
  `token`"). Pre-existing and on the Practice Writing path, not this one — but if
  the keyboard ever touches that file, fix it in the same pass.
- Migration 125's column comment on `components` is wrong (§ 6o): it claims
  `NULL = not computed; [] = atomic`, when `[]` also means "no source data".

## 8. Related docs

- [WORD_SEARCH_GAME.md](./WORD_SEARCH_GAME.md) § 5a-ii — the only current consumer
  of `components` (the No Pinyin hint ladder)
- [BREAKDOWN_FEATURE_IMPLEMENTATION.md](./BREAKDOWN_FEATURE_IMPLEMENTATION.md) —
  `breakdown` vs `components`, the level-1 table
- [PRACTICE_WRITING.md](./PRACTICE_WRITING.md) /
  [HANDWRITING_RECOGNITION.md](./HANDWRITING_RECOGNITION.md) — the level-4
  (stroke) path and the existing Hanzi Writer dependency
