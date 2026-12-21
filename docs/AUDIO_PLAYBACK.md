# Audio Playback

How the app makes sound: the one user-facing narration setting, the two output
sinks it selects between, and the rules every narration call site must follow.

**Status:** BUILT 2026-08-28, no migration (the setting is client-side only).
Gesture-unlock latching fixed the same day — the "audio dies until I restart the
app" bug, [§ 5](#-unlock-must-never-latch).
**Not yet verified on a physical iPhone** — see [§ 8](#8-what-still-needs-a-device).

---

## 1. The setting

There are **two** narration settings, and this section is about the first: *whether and where*
audio plays. The second — *who says it* — is the Voice picker, [§ 6](#6-which-voice--one-per-language-plus-a-gender-role).

One way in: the **`AudioModeChip`**, a header chip on every audio-bearing surface that
CHANGES the mode in place: each tap advances off → passthrough → media → off, in
`AUDIO_MODE_ORDER`. Rendered on the flp (`TowerStudyHeader`), `PageHeader` surfaces, acp,
Match Speed, Word Search, the Reader and CYOA. It goes through `useTTSSettings`.

`/settings` had a **Narration** section (three `OptionRow`s explaining the states) until
2026-12-14; it was removed because the chip already sets the mode wherever audio plays, so the
table below is the only place the states are explained at length. Three states:

| State | Autoplay | Route | iOS silent switch | Other audio | Lock-screen controls |
|---|---|---|---|---|---|
| **Mute** (`off`) | no | `passthrough` for a speaker press (stored route remembered) | **ignored** — a press plays | **pauses** music/video | **appear** |
| **Default** (`passthrough`) | yes | media element | **ignored** — plays anyway | **pauses** music/video | **appear** |
| **Media** (`media`) | yes | Web Audio | **honored** — silent | **mixes**, undisturbed | none |

**Default: `passthrough`.** A learner who turns audio on wants to hear it, and
the worst failure is "I pressed play and nothing happened" because a hardware
switch was flipped. The cost is visible and self-explanatory; silence is not.

`off` (shown to the learner as **Mute**) is **not a third route** — it is autoplay turned off. A speaker button
still speaks in every state, including `off`. This is why the stored model has
two fields and the UI has three states:

```ts
// src/hooks/useTTSSettings.ts
interface TTSSettings { autoplay: boolean; route: 'passthrough' | 'media' }
type AudioMode = 'off' | 'passthrough' | 'media'   // the UI projection
```

Selecting Mute clears `autoplay` and **leaves `route` untouched**, so an
off → on round trip returns to the route the user picked.

### A speaker press in Mute is always heard

The stored `route` and the route audio **plays on** differ in Mute: there the only sound
is a deliberate speaker press, so it always plays on `passthrough`, which ignores the
silent switch, whatever route is remembered. `playbackRoute(settings)` (`autoplay ? route
: 'passthrough'`) is that rule, and every route consumer reads it instead of the raw
`route`: `useTTS` (→ `CloudTTSProvider.setRoute`), `CloudTTSProvider.unlock` (audio
session type + element priming) and `useReaderAudioSettings` (the Reader's own Mute and
route claim).

Why this was needed: the chip cycles off → passthrough → media → off, so a learner who reaches
Mute through the chip **always** has `media` remembered. Before 2026-12-14 a press in Mute
then played on the ambient Web Audio sink, and on a silenced iPhone it made no sound at all
(first seen on the eip's example-sentence speaker; it affected every speaker button).
Sound effects are unaffected, because `countdownSounds` plays nothing in Mute.

*Code:* `src/hooks/useTTSSettings.ts` → `playbackRoute`; `src/hooks/useTTS.ts`;
`src/services/tts/CloudTTSProvider.ts` → `unlock`; `src/reading/useReaderAudioSettings.ts`.

### The chip

`src/components/AudioModeChip.tsx` is self-contained — it reads the setting itself
rather than taking value/onChange props, so no surface can drift in label, icon or
cycle order, and adding it to a new header is one tag. A surface that must hide it
(a reading run where hearing the word hands over the pronunciation being tested — no
current surface; the archived Bubble Match and Bucket Drop did) simply does not render it.

**The reading pages have their own setting: the Reader document page and the cyoa story
page** (docs/CYOA_FEATURE.md § 3.1). The Reader's header and the story page's header
both show `ReaderAudioChip`, the same skin bound to `useReaderAudioSettings` (`localStorage`
`reader.audio`, default **default**) — one setting shared by both pages — which gates their
tap-to-hear and claims the route for the page while it is mounted (§ 5). It is not this setting, and changing one never
changes the other. See [USER_DOCUMENT_FEATURE_SUMMARY.md](./USER_DOCUMENT_FEATURE_SUMMARY.md)
§ "Tap-to-hear".

**In an flp game break** the break's header row replaces the study header from the circle
grow's first frame, and draws its own chip at the row's right end, level with the arrow. It is
drawn twice — `ink` white for the sky and the default `COLORS.iconColor` for the white ground —
the dark copy clipped to the growing circle, so the chip turns dark as the white arrives under
it. An adapter hides it with `FlpBreakGame.hidesAudioChip` (the row exists before the Stage
does): no adapter sets it today (the archived Bucket Drop did, on a reading run).
Writing Grid narrates nothing but **shows** the chip since 2026-11-10, because its countdown
beeps (§ 7a) and the chip is how they are muted. See docs/FLP_GAME_BREAKS.md § 6.
*Code:* `src/features/flashcards/FlashcardsLearnPage/gameBreak/GameBreakChrome.tsx`.

It reads **`useTTSSettings`, not `useTTS`**. The chip never plays anything, and a
`useTTS` instance is a *playback* instance — mounting one in a header once let the
chip's own lifecycle cancel another surface's narration (§ 4, "Only the speaker stops
on unmount").

Each state shows a speaker glyph plus one word: `volume_off`/**mute** ·
`volume_up`/**default** · `graphic_eq`/**media**. The glyphs make it legible as an
audio control before the label is read; the labels are the mode's own names (the
retired `/settings` picker used the same words).

**Two labels are copy, not the stored value** — `off` and `passthrough` are
persisted contracts and do not move:

- **`mute`, not `off`.** `off` names the setting's state; `mute` names what the tap
  does to the phone in the learner's hand.
- **`default`, not `passthrough`.** It *is* the default route
  (`DEFAULT_SETTINGS.route`), and "passthrough" names the iOS audio-session
  mechanism — accurate, but nothing a learner can act on. The subtitle explains.

**Skins.** Two, picked by `skin`. `"boxed"` is the flp study header's: it draws the chip as the
`outlined` `HeaderIconButton`'s 36 px box with the label in it (`pageHeaderSizing.ts` →
`boxedChipSx`; docs/DECK_TOWER.md § Studying the tower → "The audio chip"). Every other
surface — a game break's header row included (since 2026-12-21) — uses the default, `"outlined"`: no fill in any state: the glyph
and label in `ink`, bundled by a thin 1px pill outline in that same ink
(`pageHeaderSizing.ts` → `outlinedChipSx`, also the skin of `PageHeader` → `HeaderActionChip`),
12 px type / 15 px glyph (`OUTLINED_CHIP_TEXT_PX` / `OUTLINED_CHIP_ICON_PX`), the label in
the page header title's face — Instrument Sans (`pageHeaderSizing.ts` → `PAGE_HEADER_TITLE_FONT`,
which `PageHeader`'s title also reads) — at semibold 600, the title's weight and the Reader's
keys' (`readerStyles.ts` → `readerKeySx`), pinned so a bold ancestor (the acp header
layer) cannot push it to bold. With no fill to light
up, the label alone carries the state, in both skins. `ink` is the other per-surface choice: it defaults to
`COLORS.iconColor` (--ink2, the header's icon ink) on paper; the Deck Tower study header passes
white for the sky (docs/DECK_TOWER.md § Studying the tower → "The audio chip") and the acp
its ground look's `ink` (docs/SORT_CARDS_REQUIREMENTS.md), and the Reader document page its
time-of-day look's primary `ink` to match the Read key beside it
(docs/USER_DOCUMENT_FEATURE_SUMMARY.md § Tap-to-hear). On a game's accent ground,
`gameSurfaceSx` skips the bare chip in its filled-toggle rules (`:not(.page-header__toggle--bare)`)
and re-inks its glyph, label and outline to full ink, like the header's other icons.
History: until 2026-11-04 every surface but the tower and the acp drew a filled chip in the
mono face — grey when muted, mid blue (`COLORS.bluM`, `tone="blu"`) when audible. Instrument
Sans was tried for the label on 2026-11-04 and reverted to 975 Maru the same day; on 2026-11-18
the whole outlined family (audio chip, `HeaderActionChip`, Superposition's hint button) moved to
the header title's face for good, by owner decision.
*Code:* `src/components/AudioModeChip.tsx` (`skin`, `ink`, `sx`),
`src/components/PageHeader.tsx` → `HeaderCycleChip` (`tone="bare"`, `fitLabels`, `iconPx`),
`src/components/pageHeaderSizing.ts` → `outlinedChipSx`, `boxedChipSx`,
`src/games/shared/gameSurface.ts` → `gameSurfaceSx`.

⚠️ **Verify every glyph name against Material Symbols.** `multitrack_audio` was the
first choice for `media`; it is a Material *Icons* name absent from the Symbols face,
so it rendered as the raw string `MULTITRACK_AUDIO` in the flp header — see
`src/components/Icon.tsx`.

Header width is the cheaper thing to spend than clarity: `PageHeader` ellipsizes its
title and holds `rightContent` at `flexShrink: 0`, so a wider chip costs deck-name
characters on the flp and nothing else. The labels were once shortened to "loud" and
"mix" purely for width, and that is the failure mode to avoid — **a label must be a
plain word for the mode, never an abbreviation invented for the chip.**

The chip **does not resize as it cycles**: `HeaderCycleChip`'s `fitLabels` stacks every
label (`MODE_LABELS`) in one grid cell and shows only the current one, so the box is always
the longest label (`default`) in the chip's real face, and the controls to its left hold
still under the thumb. Adding or renaming a state in `MODE_CHIP` resizes it automatically.
(The older `widthCh` sizing — `ch` of the mono face plus `CYCLE_CHIP_SLACK_CH`, with
`cycleChipFontPx` shrinking `default` a size down — still exists in `HeaderCycleChip` but no
longer applies to this chip: its face is not mono, so `ch` would measure the wrong thing.)

The **icon is pinned to the chip's left edge** and the label centres in the space
that is left, rather than the pair centring together. The icon is the chip's anchor —
what says at a glance which control this is, before the word is read — and an anchor
that slides as the label changes length is not one. It also gives the label a
constant-size box in every state, which is what keeps a shrunken word optically
centred. (The immersive-world volume chip was the other control laid out this way;
it was removed on 2026-09-23, and Immersive World itself on 2026-11-09 — [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md).)

The `ariaLabel` carries the full meaning, since a screen reader gets neither a glyph
nor any hint that the control cycles.

### ⛔ Changing the mode must not make a sound

Tapping the chip changes a setting; it is not a request to hear a word. The speaker
button is.

Every automatic-narration effect is gated on `autoplay`, which made putting
`tts.autoplay` in such an effect's **dep list** look harmless — but it re-runs the
effect on the off → on edge, so switching to `default` (or `media`) narrated the card
already on screen, and on the acp replayed the entire on-deck pack. Both effects now
key on **content identity only** (`currentEntry?.id`, `currentPack?.packKey`).

The opposite direction still has to work — turning audio off must stop whatever is
mid-utterance, or "mute" leaves a word playing. That lives **once**, in `useTTS`,
edge-triggered on the on → off transition so a deliberate speaker press while muted
is not cancelled out from under the user. Surfaces get it for free and must not
re-add the flag to a dep list to obtain it.

**The one control that does make a sound is the Voice picker** (§ 6), and it does not break
this rule: its sample plays through `autoSpeakSentence`, so it is gated on `autoplay` like every
other automatic utterance and a muted phone stays muted. The rule forbids a settings tap
narrating *the card already on screen*; auditioning the voice you are choosing is the control
doing its job.

*Code:* `src/hooks/useTTS.ts` → the `wasAutoplayOnRef` effect;
`src/features/flashcards/FlashcardsLearnPage/FlashcardsLearnPage.tsx` → the
`chineseVisible` narration effect; `src/features/discover/AddCardsPage.tsx` → the
pack autoplay effect.

`HeaderCycleChip` (`src/components/PageHeader.tsx`) is its skin: the same `.lhd .tg`
chip as `HeaderToggleChip` but with **no `aria-pressed`**, which is boolean and
cannot describe three states.

### One value, not one per hook instance

`useTTSSettings` is backed by a **module-level store** read through
`useSyncExternalStore`, not by `useState`. `useTTS` is called from ~13 components
and several are mounted at once — on the flp, the header's `AudioModeChip` and the
page's card-flip narration effect are two separate hook instances of the same
setting.

With per-instance `useState` they diverged on every tap: the chip flipped its own
copy to `off` and wrote localStorage, while the page's copy stayed `autoplay: true`
and kept narrating (and kept lighting the speaker spinner) until the page
remounted. The chip *looked* obeyed and wasn't. Any future knob added to
`TTSSettings` inherits the shared store for free; **do not reintroduce local state
for it.** A `storage` listener adopts writes from other tabs (that event does not
fire in the writing tab, so `setSettings` notifies its own listeners directly).

*Code:* `src/hooks/useTTSSettings.ts` → `getSnapshot`, `subscribe`, `setSettings`.

*Code:* `src/hooks/useTTSSettings.ts` → `TTSSettings`, `AudioMode`,
`AUDIO_MODE_ORDER`, `useTTSSettings` (`mode`/`setMode`/`cycleMode`);
`src/components/AudioModeChip.tsx` → `MODE_CHIP`, `MODE_LABEL_WIDTH_CH`; `src/components/PageHeader.tsx` →
`HeaderCycleChip`; `src/components/cycleChipSizing.ts` → `cycleChipFontPx`, `cycleChipWidthCh`; `src/pages/settings/SettingsBody.tsx` → `NARRATION_VOICE_OPTIONS`.

---

## 2. Why two sinks, and why not three

On iOS the sink decides three behaviors **at once**, and the web platform does
not let them be chosen independently:

- **`passthrough` → `HTMLAudioElement`.** WebKit classifies a media element as
  the Playback audio category, so it ignores the ring/silent switch. Inseparably,
  it also takes audio focus (the user's music pauses) and registers with the
  system "Now Playing" center, so lock-screen transport controls appear over a
  one-word pronunciation clip.
- **`media` → Web Audio `AudioBufferSourceNode`.** Not a media session, so it
  mixes with other audio and shows no lock-screen controls — but iOS silences it
  when the ring/silent switch is off.

**There is no third option.** The platform exposes no `mixWithOthers` for the
Playback category, so "ignores mute" and "doesn't disturb music" cannot be had
together. That trade *is* the setting.

**Android:** the mute half is moot — Android's silent toggle mutes the *ringer*
stream, not the *media* stream, so audio is audible on silent either way. The
audio-focus half (whether music keeps playing) still applies, so the two routes
still differ there.

**History.** The app played through `HTMLAudioElement` until **2026-06-13**
(commit `2a11641`), which switched to Web Audio purely to kill the lock-screen
controls, accepting silent-switch obedience as a documented trade-off. The route
became a user setting on 2026-08-28; that old behavior is now `passthrough`.

*Code:* `src/services/tts/CloudTTSProvider.ts` → `setRoute`, `playViaElement`,
`playViaWebAudio`.

---

## 3. Caching — one fetch, two derived caches

A word is fetched **at most once per session** regardless of route:

```
blobCache   Map<key, Promise<Blob>>          ← the only network path
  ├── bufferCache Map<key, Promise<AudioBuffer>>   'media':       decoded PCM
  └── urlCache    Map<key, string>                 'passthrough': object URLs
```

The Blob is the source of truth because **`decodeAudioData` detaches the
ArrayBuffer it is given** — you cannot decode a buffer and keep the bytes. A Blob
hands out a *fresh copy* on every `.arrayBuffer()` call, so decoding for one sink
leaves the other sink's source intact. A route switch therefore costs at most a
re-decode, never a round trip.

`urlCache` is capped at `MAX_CACHED_URLS` (64) and **revokes on eviction**:
`createObjectURL` pins its Blob for the life of the document otherwise, which is
a real leak across a long study session.

All three caches share `bufferKey` — `${shortLang}:${voice}:${text}:${pinyin}` (the voice
role is load-bearing too, see § 6 "The voice is part of every cache key") — so
`prefetch()` and `speak()` always land on the same slot. The pinyin component is
load-bearing: the server uses it as an SSML `<phoneme>` hint, so 中 zhōng and 中
zhòng are genuinely different audio.

**One retry for a transient failure.** `getOrFetchBlob` re-issues the POST once, after
`RETRY_DELAY_MS` (300 ms), when the first attempt hits a network error or a **5xx**. It does
not retry a 4xx: a bad request, an auth failure or a 429 will not succeed a moment later, and
retrying a 429 only digs deeper into the limit. Without the retry, one dropped request went
straight to `useTTS`'s browser fallback (§ 4 "The fallback rule"), which made a single word of an
acp pack play in the OS voice while its neighbours used the cloud voice. A failure that
survives the retry still evicts its `blobCache` slot, so the next `speak()` or `prefetch()`
tries again from scratch.

**The server's disk cache.** Behind the session caches sits `TTSService`'s on-disk MP3 cache.
Keys are `sha256(voice:text:pinyin)`, and `/api/tts/synthesize` and the pre-warm both read it
before any Google call. On PPE it lives on the `cow_tts_cache` named volume (`TTS_CACHE_DIR=/app/cache/tts`),
so it survives `up --build`. The default path sits inside the build output and used to be
wiped on every deploy. Each Google call is capped at `GOOGLE_TTS_TIMEOUT_MS` (8 s), because the
pre-warm holds an endpoint's response until synthesis finishes. The pre-warm uses
`ensureCached`, which on a hit checks only that the file exists and never reads its bytes.

*Code (server):* `server/services/TTSService.ts` → `CACHE_DIR`, `GOOGLE_TTS_TIMEOUT_MS`,
`ensureCached`, `hasCachedFile`, `synthesize`, `callGoogle`; `docker-compose.ppe.yml` →
`TTS_CACHE_DIR`, `tts_cache`; `server/Dockerfile` (mount-point ownership).

*Code:* `CloudTTSProvider` → `getOrFetchBlob`, `RETRY_DELAY_MS`, `getOrDecodeBuffer`,
`getOrCreateUrl`, `evictOldestUrls`, `bufferKey`.

### 3b. Erhua (儿化) — one fused `<phoneme>` for the pair (2026-09-28)

The pinyin hint is one `<phoneme>` per Han character, and Google voices each tag as its
own syllable. The det stores a rhotacizing 儿 as a bare `r` syllable (一会儿 =
`yī huì r`), so the naive hint `…<phoneme ph="hui4">会</phoneme><phoneme ph="r5">儿</phoneme>`
was heard as three sounds, *yi · hui · r*, instead of *yī huìr*.

`buildPinyinSsml` now folds a 儿 whose syllable is a bare `r` (or `r5`) into the
preceding Han character's tag: `<phoneme ph="hui4r">会儿</phoneme>`. Two alternatives
were A/B-tested by ear and rejected: `ph="hui4 r5"` in a single tag, and dropping the
hint on the pair (either still split the syllable or varied by word). Rules:

- A full-syllable 儿 (儿子 *ér zi*) is untouched. Only a bare `r` fuses.
- Fusion never crosses a non-Han character. A 儿 after punctuation keeps its own tag.
- A fused-syllable pinyin (`huìr` against 会儿) is still a count mismatch and bails to
  plain text, as before.

**Cache.** Text and pinyin are unchanged by the fix, so the disk key alone would keep
serving the old split MP3s. `cacheKey` therefore appends `ERHUA_SSML_VERSION` when the
pinyin has an erhua syllable. That re-synthesizes erhua words only and leaves every
other cached clip hit. Bump the constant if the erhua SSML changes again. The old split
MP3s are orphaned on disk rather than deleted.

*Code:* `server/services/TTSService.ts` → `buildPinyinSsml`, `isErhuaSyllable`,
`hasErhuaSyllable`, `ERHUA_SSML_VERSION`, `TTSService.cacheKey`.
*Tests:* `server/__tests__/pinyinSsml.test.ts`.

### 3a. `prepare()` — synthesize and decode WITHOUT playing (2026-09-06)

Every other entry point plays and forgets: `speak()` fetches, decodes and starts the clip as
one call, resolving when the audio finishes. There is no moment at which the duration is known
and playback has not started — and that moment is exactly what a surface needs where
**the audio is the clock** and a line's typewriter reveal is spread across the clip's own
duration. Its first caller was Immersive World (removed 2026-11-09 — [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md)); it has no
caller today.

`prepare(req)` warms the same caches `speak` reads and returns the clip's duration in **ms**,
or `null`. So prepare-then-speak costs one synthesis, not two.

Three things about it are deliberate:

- **It decodes even on the `passthrough` route**, where playback goes through the `<audio>`
  element and never touches the decoded buffer. An element cannot report a duration without
  loading, both sinks derive from the same cached Blob, and without this every learner on the
  default route would silently lose the audio-paced reveal.
- **`null` is an answer, not a failure** — it means *pace it on a timer instead*. It is returned
  when autoplay is off, when the cloud call fails, and when there is no decoder.
- **It does not cancel in-flight playback** and does not bump `generation`: preparing the next
  line while the current one is still being spoken is the normal case.

`WebSpeechProvider.prepare` always returns `null` — `speechSynthesis` synthesizes inside the OS
and exposes no buffer and no duration. That is not a gap to fill: it is why the browser voice
can only ever drive the timer-paced reveal.

Its companion is `TTSRequest.stamp`. `POST /api/tts/synthesize` stamps `det."ttsVoice"` on a
cache miss, which is meaningful for a headword and a guaranteed-zero-row `UPDATE` for a
sentence; `stamp: false` skips it. Opt-OUT, so no existing caller changed behaviour.

*Code:* `CloudTTSProvider` → `prepare`; `useTTS` → `prepareSentence`;
`server/controllers/TTSController.ts` → `synthesize`; `server/services/CardAudioService.ts` →
`synthesizeForRequest`.

---

### 3c. `onStart` — the clip's real length, the moment it starts (2026-11-17)

`TTSRequest.onStart(durationMs | null)` is called **once**, when sound actually starts:
- on the media element's first `playing` event (not `loadedmetadata`, for the reason in the
  watchdog note), with the remaining length;
- right after the Web Audio source's `start`, with the buffer's length;
- on the utterance's `onstart` for the browser voice, with `null`, since `speechSynthesis`
  exposes no length.

A superseded or cancelled request never calls it. It is not part of the cache key.
`useTTS.speakSentence(text, pinyin, voice?, { onStart })` forwards it to whichever provider
ends up playing, including the browser fallback. The same options object takes `lang`, a
per-clip language override (default: the study language); `prefetchSentence`'s 4th
argument must match it, since the cache key includes the language. The read-aloud uses it
for the document's language and for English runs in a Chinese document.

Unlike `prepare()` (§ 3a), it needs no extra call and is not gated on `autoplay`, so a
manual paced caller gets the length too. Its caller is the Reader's read-aloud, which spreads
a clause's word highlight over the clip (docs/USER_DOCUMENT_FEATURE_SUMMARY.md § Read
aloud). That caller also treats "`onStart` never fired" as "no sound came out" and stops its
sequence.

*Code:* `src/services/tts/types.ts` → `TTSRequest.onStart`; `CloudTTSProvider` →
`playViaElement`, `playViaWebAudio`; `WebSpeechProvider` → `speak`; `useTTS` → `speakText`,
`speakSentence`; `src/reading/useReaderReadAloud.ts`.

**`trimSilence` — butting two clips together (2026-11-17).** Every Google clip carries
≈120 ms of silence before the speech and ≈230 ms after it (measured with ffmpeg
`silencedetect` on our cache). Between two sentences that reads as a natural pause, but
where the read-aloud switches voice mid-clause (我昨天买了 | iPhone) it stacks into a ~350 ms
hole. `TTSRequest.trimSilence: { start?, end? }` cuts the requested edge back to where sound
begins/ends (`findSoundBounds`: first/last sample above −45 dBFS, `SILENCE_THRESHOLD`),
keeping `TRIM_PAD_SEC` (30 ms). The bounds come from decoding the cached Blob once per clip
(`getSoundBounds`, cached as two numbers in `boundsCache`, so the passthrough route does not
pin PCM). Media route: `source.start(0, offset, duration)`. Passthrough route: a seek for the
start, and a timer that pauses the element at the trimmed end (an element has no "stop at").
`onStart` reports the trimmed length. Not part of the cache key; the browser fallback ignores
it; no Web Audio = the clip plays whole. `prefetchSentence`'s 5th argument
(`analyzeSilence`) measures the bounds ahead of time so the `speak` never waits on a decode.

*Code:* `CloudTTSProvider` → `resolvePlaySlice`, `getSoundBounds`, `findSoundBounds`,
`prefetch`; `useTTS` → `speakSentence` (`options.trimSilence`), `prefetchSentence`;
`src/reading/readAloudClauses.ts` → `ReadAloudClause.joinsPrevious` / `joinsNext`.

---

## 4. Autoplay vs. manual — the rule every call site follows

`useTTS` exposes **two pairs** of narration functions. Which one you call is the
whole contract:

| Call | Use when | Gated by autoplay? |
|---|---|---|
| `speak(entry)` / `speakSentence(text, pinyin)` | the user pressed a speaker button | **no** — always speaks |
| `autoSpeak(entry)` / `autoSpeakSentence(text, pinyin)` | the app decided to speak | **yes** — no-op when autoplay is off |

A third, `surfaceAutoSpeak(entry)` (trigger `'surface'`), is automatic narration on a
surface that gates it with its OWN setting: the app-wide autoplay flag does not apply, the
media-mode fallback rule does. Its only callers are the reading engine's tap-to-hear (the
Reader and cyoa): `surfaceAutoSpeak(entry)` for a word (`useReaderWordActions` →
`autoSpeakSelected`), and its text form `surfaceAutoSpeakText(text, pinyin)` for a selected
phrase, which has no entry of its own (`useReadingKeycap` → `phraseSpeech`;
READER_SEGMENTATION.md § "Phrase stepping").

The gate lives inside the hook, so a call site never re-checks the setting.
Automatic sites today: the flp card-flip narration, the acp on-deck pack
sequence, Word Search's find/replay plays, Memory Map's answer feedback and per-prompt word
(`MemoryMapStage` — the prompt waits for the answer narration to end rather than cancelling it), Speed
Reading's per-round clue (`SpeedReadingStage` → `autoSpeak`, distinct from the
manual `speak` its speaker button uses), and the bubble games' reveal. **A
game-tile tap counts as automatic**, not manual — only a dedicated speaker button
breaks the silence of `off`.

> ⚠️ **A speaker button must not be HIDDEN in `off` either.** Because the manual pair
> always speaks, a surface that renders its speaker button only when narration actually ran
> takes away the learner's one way to hear a line at exactly the moment they have no other.
> Immersive World's speech bubble did this until 2026-09-09 — `IWBubble.replayable` meant "a
> clip was decoded", so muting the app removed the button from every NPC line. It is now
> shown on every line the learner did not speak themselves, and the press pays the synth
> round-trip when nothing was cached (Immersive World has since been removed — [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md)).

> Calling the manual pair from an automatic site is a real bug, not a style slip:
> it plays audio in `off` **and** lights the speaker button's spinner, because
> `speakingKey` is set for manual narration (see below). Speed
> Reading's round-landing effect did exactly this until 2026-08-28.

### Only a press lights the speaker

`speakingKey`, the text every speaker button compares against to show its playing
spinner, is set **only by manual narration** (`speak` / `speakSentence`). Automatic
narration (`autoSpeak*`, `surfaceAutoSpeak*`) plays without setting it, so a speaker
button enters its playing state only from its own tap, never because the app happened
to narrate the same word (the acp pack autoplay, a flp card flip, Memory Map's prompt).
Until 2026-12-14 any narration that ran set it, and the acp's speaker glyphs spun one
after another through every pack autoplay.

Ownership of the key is by **call**, not by text (`speakingOwnerRef`): each `speakText`
call takes a new owner number, and its `finally` clears the key only if it is still the
latest. A text comparison let an autoplay of 你好, cancelled by a press on 你好's own
speaker, clear the press's spinner as it unwound.

*Code:* `src/hooks/useTTS.ts` → `speakText`, `speakingKey`, `speakingOwnerRef`.

### Only the speaker stops on unmount

Both providers are app-wide singletons, so a `useTTS` instance's unmount cleanup can
silence narration some *other* instance started. The cleanup therefore cancels only
when **this** instance has an utterance in flight (`activeProviderRef` is set for the
whole of `speakText` — fetch and playback — and cleared in its `finally`). A page that
leaves mid-word still stops its own word; a component that never spoke stops nothing.

It used to cancel unconditionally, and the acp lost the **first word of its first
pack** in dev (2026-09-28): the header `AudioModeChip` mounts in the same commit the
pack lands in, StrictMode's dev remount ran the chip's cleanup *after* the page's
autoplay effect had started word one, and the cancel bumped the provider generation
while that word was still fetching — so it was dropped and the loop moved on. The
chip now also reads `useTTSSettings` directly (§ 1), which removes that instance
entirely; the ownership check is what protects every other pairing.

*Code:* `src/hooks/useTTS.ts` → the "Cancel on unmount" effect.

### A manual press ends an autoplay sequence

A multi-word autoplay run (the acp pack) awaits each word in turn. A speaker press
mid-run cancels the current word, whose promise resolves — and the loop's *next*
`autoSpeakSentence` would then cancel the word the learner asked for. So every manual
narration on the acp (card speaker buttons and the eip's) first ends the run; the
rest of the pack is not resumed afterwards.

The run leaves a **600 ms gap** between words (`AUTOPLAY_GAP_MS`), so the pack is
heard as separate words rather than one phrase. The stop check comes *after* the gap,
so a press that lands during the silence still ends the run before the next word.

### The Reader pre-warms a document's words

`POST /api/tts/prewarm` (`TTSController.prewarm` → `CardAudioService.prewarmClips`)
synthesizes a client-supplied batch of (headword, pinyin) clips to the disk cache in the
background, throttled, default voice only. Its one caller is the Reader on document open,
alongside a per-move neighbour prefetch
([USER_DOCUMENT_FEATURE_SUMMARY.md](./USER_DOCUMENT_FEATURE_SUMMARY.md) § "Tap-to-hear").
`TTSService.synthesize` joins concurrent misses for one clip (`inFlightSyntheses`), so a
pre-warm and a learner's request for the same word call Google once.

### acp pack audio is fetched ahead, never on its turn

The gap between two narrated words should be exactly `AUTOPLAY_GAP_MS`. That holds only
when the next word is already in the session cache. The run awaits each word in turn, so
fetching a word only when its turn came would add a full `/api/tts/synthesize` round-trip
to every gap, and also a live Google synth on the server for a word nobody had heard yet.
Two pre-warms prevent that:

| Layer | What | When |
|---|---|---|
| Client | `prefetchSentence` for every card of every pack in the acp queue (on-deck and buffered), with the same arguments the autoplay passes | whenever the set of held `packKey`s changes |
| Server | `CardAudioService.prewarm` on the refilled pack's cards before `POST /api/starterPacks/nextPack` responds | each refill only; its latency is hidden behind the buffered packs |

The initial `GET /api/starterPacks/:language` deliberately does **not** pre-warm, so the
first paint never waits on Google. The client prefetch, which fires as soon as those packs
arrive, covers them instead. Set mode (`GET /api/starterPacks/:language/provisionalSet`)
has no server pre-warm either and relies on the same client prefetch.

*Code:* `src/features/discover/AddCardsPage.tsx` → the queue prefetch effect
(`queuedPackKeys`); `server/controllers/StarterPacksController.ts` → `nextPack`;
`server/services/CardAudioService.ts` → `prewarm`.

### A word's promise settles when its sound ends, not on a wall-clock guess

A sequenced caller (the acp gap above) is only as good as `speak()`'s promise, and
`CloudTTSProvider` settles that promise with a **watchdog** as well as the
end-of-clip event, because the end event is not guaranteed to fire (backgrounding, an
interrupted context). The watchdog is timed from when **sound starts**, not from when
playback was requested. The first word of a run can start audibly late while the
output device wakes up or iOS activates its audio session. A watchdog armed before
that fired mid-word, the loop's gap began, and the next word cut this one off. That
was the "second word plays too soon after a slow first word" bug.

- **passthrough (`<audio>`)** arms the tight watchdog on `playing`, for the clip's
  *remaining* length + 750 ms. It used to arm on `loadedmetadata`, which lands
  almost at once for a blob URL. Until `playing` fires, a 15 s fallback applies.
- **media (Web Audio)** records the context-clock time the clip ends at. When the
  wall-clock deadline hits while the context is still running but its clock has not
  reached that time, the watchdog re-arms for the remainder (at most 3 times, so a
  frozen clock still settles). Only then does it stop the source and resolve.

*Code:* `src/services/tts/CloudTTSProvider.ts` → `playViaElement`, `playViaWebAudio`.

*Code:* `src/features/discover/AddCardsPage.tsx` → `packAutoplayRunRef`,
`AUTOPLAY_GAP_MS`, `stopPackAutoplay`, `handlePlayCardAudio`, `handleEipSpeak`, `handleEipSpeakSentence`,
and the pack autoplay effect.

### The fallback rule

`WebSpeechProvider` (`speechSynthesis`) is an **OS sink we cannot route**: on iOS
it ignores the silent switch and takes audio focus, i.e. it always behaves like
`passthrough`. So when cloud TTS fails:

- in `passthrough` — fall back freely; the browser voice matches the mode.
- in `media` — fall back **only for a manual press**. An automatic utterance
  stays silent rather than talking over the user's music with the phone on
  silent.

This path is not hypothetical: it was live for three days during the 2026-08-21
Google `BILLING_DISABLED` outage, when every disk-cache miss fell back to the
browser voice with no signal ([DEFERRED_WORK.md](./DEFERRED_WORK.md) item 12).

*Code:* `src/hooks/useTTS.ts` → `SpeakTrigger`, `speakText`, `autoSpeak`,
`autoSpeakSentence`.

---

## 5. Gesture unlock (iOS autoplay policy)

WebKit only lets audio start from inside a real user-gesture task, and `speak()`
awaits a network fetch first — which loses gesture context. Both sinks are
therefore primed on the **first pointerdown anywhere on the page**, and they need
*different* priming:

- **Context:** `resume()`, plus a 1-sample silent buffer (some WebKit builds need
  an actually-started source).
- **Element:** `play()` on a muted 1-frame silent MP3 data URI, so iOS marks the
  element user-activated. Per-utterance audio is swapped in via `src =` on the
  **same** element, because the activation lives on the element.

The **context** is primed on every route. The **elements** (narration + effect) are
primed **only on the `passthrough` route** — `unlock()` reads the route live from
`readTTSSettings()` on each tap, unless a surface has claimed the route
(`CloudTTSProvider.setRouteOverride`; today only the Reader document page, from its own
audio chip). The claim outranks the app-wide route in `unlock()`, `speak()` and
`prefetch()` alike (`effectiveRoute`), so the sink, the cache warm-up and the iOS session
category agree:

> ⛔ **Never `play()` a media element in `media` mode — not even muted and silent.**
> On iOS any media-element `play()` takes audio focus and pauses the user's music.
> `unlock()` used to prime both sinks regardless of route, so in media mode the
> session's first tap stopped the music before a word was spoken (fixed 2026-11-17).
> The cost: after a media → passthrough switch the elements are primed by the *next*
> tap (the chip's own pointerdown fires before the route flips). A speaker tap's
> pointerdown primes before its fetch, so no utterance is lost.

`unlock()` also sets the **Audio Session API** category (`navigator.audioSession.type`,
Safari 16.4+, no-op elsewhere): `'ambient'` in `media` mode — mix with other audio,
obey the silent switch, stated explicitly rather than left to WebKit's `'auto'`
heuristics for Web Audio — and `'auto'` in `passthrough`.

> ⚠️ Call sites that begin playback only *after* an await (a game's first
> drag-triggered narration) must call `tts.unlockAudio()` synchronously from an
> earlier guaranteed gesture — a start or level button. There must be no `await`
> between the gesture and that call. Existing examples: `SpeedReadingStage`,
> `MemoryMapStage`, `WordSearchStage`, `AddCardsPage`.

### ⛔ Unlock must never latch

**Priming is not a one-time event, and no code on this path may treat it as one.**
The two sinks differ, and the difference is the whole rule:

| Sink | Activation | Revoked by the OS? | May latch? |
|---|---|---|---|
| Element (`passthrough`) | user-activation flag on the element | no — durable for the document's life | **yes** — `elementActivated`, set only when `play()` *resolves* |
| Context (`media`) | `AudioContext.state === 'running'` | **yes**, constantly | **no** — the state itself is the only truth |

iOS suspends the shared `AudioContext` every time it takes audio focus: an
incoming call, an app switch, the screen locking. It does **not** resume on the
way back, and WebKit only accepts `resume()` from inside a gesture's call stack —
which `speak()` can never be in, because it awaits the fetch/decode first.

So the app's *only* recovery is the global `pointerdown` listener, and it must be
**persistent, not `{ once: true }`**, with `unlock()` **repeatable, not latched**.
The fast path costs one `ctx.state` read per tap.

**This was a real bug, fixed 2026-08-28.** `unlock()` held an `audioUnlocked`
flag that made it a no-op for the rest of the session, and the listener was
`{ once: true }` — so the session's single recovery was spent on whatever the
user tapped first, typically long before anything went wrong. After one
interruption the context stayed suspended, every `speak()` returned silently from
`playViaWebAudio`'s not-running guard, and **the only cure was reloading the app**.
Game blips kept working throughout, which is the diagnostic signature. A
redundant second latch (`audioUnlockedRef` in `AddCardsPage`) was removed in the
same pass.

Supporting details:

- **`isContextRunning`** compares against `'running'` through a widened `string`,
  because WebKit has a fourth state — `'interrupted'` — that the DOM
  `AudioContextState` union omits, and it is exactly the state a phone call
  leaves behind. A `!== 'suspended'` check would call it healthy and schedule a
  source that never plays, hanging the caller until its watchdog.
- **`playViaWebAudio` awaits its `resume()`** instead of firing and forgetting.
  Desktop and Android grant it without a gesture, so that call recovers itself
  rather than dropping one utterance. iOS refuses, and there the next tap is the
  fix. The await is a fresh cancellation window, so the generation is re-checked
  after it.

- **A `'running'` state is not proof of sound.** A context can claim `'running'` while
  its clock (`currentTime`) stands still: sources start without error, make no sound
  and never fire `onended`, and `resume()` does nothing. `isContextFrozen` detects it
  from two gestures at least a second apart reading the same `currentTime`, or from a
  clip whose watchdog saw no clock movement after one re-arm (`frozenCtx`).
  `unlockContext` then discards the context and builds a new one inside the gesture,
  logging a `[CloudTTSProvider]` warning.
- **No wait on the context is unbounded.** `resume()` may stay pending rather than
  reject, so `playViaWebAudio` gives it `RESUME_TIMEOUT_MS`; otherwise the speaker's
  playing state never ends.

A `visibilitychange` handler also attempts a resume on return to the foreground.
It is best-effort by construction — not a gesture — and exists only so the
platforms that allow it need no tap at all.

*Code:* `CloudTTSProvider` → `ensureUnlockListener`, `handleGesture`,
`handleVisibilityChange`, `unlock`, `unlockContext`, `unlockElement`,
`applyAudioSessionType`, `isContextRunning`, `isContextFrozen`, `discardContext`,
`playViaWebAudio`, `SILENT_MP3`.
*Tests:* `src/__tests__/ttsUnlockRecovery.test.ts` — pins the three repeatability
properties (persistent listener, mid-session resume, no latch on a refused
`play()`), the frozen-context replacement and the bounded waits. Verified to fail against the pre-fix logic.

---

## 6. Which voice — one per language, plus a gender role

**Status:** BUILT 2026-09-09, no migration.

Narration resolves a voice from **two** axes, both server-side:

| Axis | Where it comes from |
|---|---|
| **Language** | The learner's `selectedLanguage`, mapped by `useTTS` → `toTTSLang` and resolved by `TTSService.voiceForLang`. Keeps a Spanish word off the Mandarin voice. |
| **Role** (`TTSVoiceKey`) | The **caller**: `'default'` \| `'male'` \| `'female'`, defaulting to `'default'`. Added so an Immersive World NPC drawn as a man was voiced as a man (that feature was removed 2026-11-09 — [ARCHIVED_FEATURES.md](./ARCHIVED_FEATURES.md)); today only the learner's `/settings` Voice choice sets it. |

The provider (Google Cloud TTS) carries both genders in every locale we use. Voice
names verified against `GET texttospeech/v1/voices` on our own service account,
**2026-09-09** — the genders below are the provider's `ssmlGender`, not the docs':

| Language | `default` / `female` | `male` |
|---|---|---|
| `zh` (`cmn-CN`) | `cmn-CN-Wavenet-A` | `cmn-CN-Wavenet-B` |
| `es` (`es-US`) | `es-US-Neural2-A` | `es-US-Neural2-B` |
| `en` (`en-US`) | `en-US-Wavenet-F` | `en-US-Neural2-D` |

Each cell is overridable via env (`GOOGLE_TTS_VOICE_ZH`, `…_ZH_MALE`, and the `ES`/`EN`
equivalents), so swapping a voice is a restart, not a deploy.

Three deliberate choices in that table:

- **`'female'` resolves to the SAME voice as `'default'`.** The disk cache is keyed on the
  resolved voice **name**, not the role, so this makes every MP3 cached before this feature
  shipped still a hit — and it means the flashcard voice and a female NPC are one voice rather
  than two that merely sound alike.
- **The male voice is from its language's own family** (`Wavenet` with `Wavenet`, `Neural2`
  with `Neural2`), so a cast does not mix synthesis generations mid-conversation. **English
  is the exception**: its female is `Wavenet-F` but its male is still `Neural2-D` (see below).
- **No `Chirp3-HD-*` voices**, though they sound better and Mandarin alone has 30 of them
  (16 male / 14 female — enough for one voice per NPC). They are a different price tier and
  **do not accept SSML**, which would silently drop the pinyin `<phoneme>` hint that keeps a
  polyphone's audio matching the reading on screen (§ 3, `buildPinyinSsml`). Read that
  function before putting a Chirp3 voice in the `zh` column.

**The English female voice is `en-US-Wavenet-F`** (owner's pick 2026-11-17). It is the
*language* fallback for an unknown language, and it reads the Reader read-aloud's English runs
inside a Chinese document (§ 3c), right next to the Chinese voice. It was chosen by ear, from
samples of every en-US female Neural2 / Wavenet / Chirp3-HD voice played in a real
Chinese → English → Chinese switch, as the closest match to `cmn-CN-Wavenet-A`: higher and
softer than the deep, neutral `en-US-Neural2-C` it replaced. Being the same family as the
Chinese voice helps. Old `Neural2-C` MP3s stay on disk under their own cache keys and are
simply no longer requested.

### The learner's choice — `/settings` → Voice (BUILT 2026-09-09)

`/settings` carries a **Voice** picker — two `OptionRow`s, *Female*
and *Male* — that sets the voice for everything the app reads TO the learner: flashcards,
example sentences, game reveals. It is stored in the same `tts.settings` localStorage blob as
`autoplay` and `route` (`TTSSettings.voice`, typed `NarrationVoice`), so it needs no migration
and no column, and it shares the store that keeps every mounted `useTTS` in agreement (§ 1).
It is **per device**, not per account — the trade accepted for shipping it without a column.

**Default: Male on a fresh device (2026-12-14); Female stays left, Male right** (`NARRATION_VOICE_ORDER`,
fixed regardless of the default). A device that already has a `tts.settings` blob without a usable
`voice` (written before 2026-09-09, a legacy blob, or junk) is an existing learner and reads as
Female (`EXISTING_LEARNER_VOICE` in `src/hooks/useTTSSettings.ts`), so no one's voice swapped
under them. The server's *default* voice is still the female one, so the pre-warm caveat below
now applies to most new learners.

| | |
|---|---|
| **Two options, not three** | `NarrationVoice` is `'female' \| 'male'`. `TTSVoice`'s third value, `'default'`, resolves to the *same provider voice* as `'female'`, so offering it would be one setting with two names for one outcome. The stored value says what the learner picked rather than "whatever we ship", and because `'female'` is a member of `TTSVoice` it crosses the wire unchanged and shares the default voice's cache slots. |
| **It applies per language** | Picking *Male* gets the male voice of whatever they are studying, not one fixed voice. The language axis is still resolved from `selectedLanguage`. |
| **It is a DEFAULT, not a floor** | `useTTS` uses it whenever the caller names no voice. A caller that names one wins (no caller does today; Immersive World did, per speaking character). The picker's subtitle still says "Characters in a story keep their own voices". |
| **Its own `SettingsSection`** | The page's pattern is one control per card. It used to sit directly under the Narration section; since that section was removed (2026-12-14) the mode is set only by the header chips, and Voice is the only narration control on `/settings`. |

**Tapping an option plays a sample** — 你好 / *Hola* in the voice just chosen — because for a
voice control, hearing it is the only way to make the choice. It plays through
**`autoSpeakSentence`, the AUTOMATIC path**, so it obeys the current narration mode (set by the header chips): silent in **Mute**, and on whichever route is selected. That is what keeps § 1's
⛔ *changing the mode must not make a sound* rule intact where it actually matters — a muted
phone stays muted — and it is why the sample is not routed through the manual `speakSentence`,
which would speak in every mode.

The sample is a fixed greeting rather than a word from the learner's deck: one short synthesis,
identical audio for both voices so they can be compared, and no vocabulary they may not have
met. The zh sample carries its pinyin, for the same reason every other narration call does
(§ 3). ⚠️ The `onChange` handler passes the **new** value explicitly to
`autoSpeakSentence` rather than reading the store it just wrote — the callback closes over the
previous render's voice, so relying on the write would demo the voice being replaced.

**⛔ A non-default voice must not stamp `det."ttsVoice"`.** That column is shared dictionary
data meaning "this row has cached audio in the voice the app reads with", so one learner
picking *Male* must not rewrite it for everybody. Every stamp, whether from
`/api/tts/synthesize` or from a pre-warm, goes through one policy,
`CardAudioService.recordAudioVoice`. It skips the stamp unless
`TTSService.isDefaultVoice(lang, voiceKey)`; the check lives in `TTSService` because only it
knows `'female'` and `'default'` are the same voice. The policy also says **when** to stamp:
only after a fresh synthesis (a cache miss), which overwrites the column through
`DictionaryDAL.stampTtsVoice`. A cache hit never writes. Nothing in the app reads `ttsVoice`
today, so a write on every hit only cost a pool client and an `UPDATE` per card. Before the picker existed this could not
happen (Immersive World was the only non-default caller and it already passed `stamp: false`), which is
exactly why the guard had to be added *with* the picker.

**Consequence worth knowing: the server's pre-warm only covers the default voice.**
`CardAudioService.prewarm` (flp loop + mark replacement, game pools, acp pack refills) synthesizes each card with no voice role, so a
learner on *Male* misses the disk cache on the first play of each word and pays one on-demand
synthesis (~0.2–0.4 s) — after which it is on disk forever and in the session's buffer cache.
`hasAudio` likewise reflects the default voice's success, which is a fine proxy: a word that
fails to synthesize in one voice fails in both. Making the pre-warm voice-aware would need the
preference on the server, which is the localStorage trade above.

### Role, never a voice name, on the wire

`POST /api/tts/synthesize` accepts `voice: 'default' | 'male' | 'female'` and nothing else;
`toTTSVoiceKey` narrows anything unrecognized back to `'default'`. A provider voice **name**
on the wire would let any authenticated caller synthesize through an arbitrary — and
arbitrarily priced — Google voice on our billing account, and would turn a client typo into a
provider 400 instead of a default. The role → name mapping stays entirely in `TTSService`.

### ⚠️ The voice is part of every cache key

It is folded into both caches, and it has to be in both:

- **Server**, `TTSService.cacheKey` → `sha256(provider:voiceName:text:pinyin)`. Adding a voice
  therefore *adds* cache slots and never invalidates one.
- **Client**, `CloudTTSProvider.bufferKey` → `lang:voice:text:pinyin`. Without the voice here,
  two NPCs saying the same line share one in-session clip and **whoever speaks second is voiced
  by whoever spoke first** — a bug that appears only on the second utterance and reads as the
  whole feature not working.

The corollary for `prepare()`-then-`speak()` callers (§ 3a): **pass the same voice to both.**
A mismatch measures one clip's duration and plays another, which is precisely what an
audio-as-clock contract cannot survive, and it pays for a second synthesis to do it.

### The browser fallback does not carry the role

`WebSpeechProvider` picks an OS voice by language tag and exposes no gender control that can be
relied on across browsers, so `useTTS` deliberately does **not** forward `voice` to it. A
wrong-gendered voice on the already-degraded fallback path is cosmetic; refusing to speak would
not be.

*Code:* `server/services/TTSService.ts` → `TTSVoiceKey`, `TTS_VOICE_KEYS`, `toTTSVoiceKey`,
`voiceForLang`, `voiceTag`, `cacheKey`, `synthesize`; `server/controllers/TTSController.ts` →
`synthesize`; `server/services/CardAudioService.ts` → `recordAudioVoice`, `prewarm`;
`server/dal/implementations/DictionaryDAL.ts` → `stampTtsVoice`; `src/services/tts/types.ts` → `TTSVoice`, `TTSRequest.voice`;
`src/services/tts/CloudTTSProvider.ts` → `SynthArgs`, `bufferKey`, `getOrFetchBlob`;
`src/hooks/useTTS.ts` → `speakText`, `speakSentence`, `autoSpeakSentence`, `prepareSentence`,
`prefetchSentence`.

---

## 7. What this setting does NOT cover

**There is no answer-feedback sound.** Every mark surface (the flp, all games, Practice
Writing) marks silently, and `markFlashcard` (`src/api/flashcards.ts`) makes no sound call.
Apart from narration, the app's only sound is the game countdown's beeps (§ 7a), which
follow this setting too. So the setting covers all app audio, and there is one
`AudioContext` (CloudTTSProvider's) with one unlock listener.

Two earlier sound layers are gone, both deleted with their assets: the
synthesized WebAudio blips in `src/games/runtime/gameSounds.ts` (2026-09-05) and
the sampled marimba arpeggio that replaced them (`src/services/audio/markArpeggio.ts`,
`src/hooks/useMarkArpeggio.ts`, `src/assets/Marimba/`; 2026-09-30). A future
effects layer is an open backlog item ([BACKLOG.md](./BACKLOG.md) § 8); it would
need its own persistent, repeatable gesture unlock (§ 5) and a decision on
whether it follows this setting.

### 7a. Sound effects — the game countdown's beeps (2026-11-10)

The one effects layer: a **tick** on each of 3 · 2 · 1 and a different, brighter
**release** beep when the board goes live, in every flp break game's pre-run countdown
([GAMES_FEATURE.md](./GAMES_FEATURE.md) § "The countdown").

- **Synthesized, no asset.** Each beep is an enveloped sine (A5 tick, 120 ms; E6 release,
  380 ms), rendered once per session into mono PCM (`renderBlip`).
- **It follows this setting like autoplay narration does.** A beep is automatic sound, so
  **mute → silent**. `default` plays it through a media element (it sounds through the iOS
  silent switch), and `media` plays it through Web Audio (it obeys the switch and mixes with
  music). The setting is read at each beep (`readTTSSettings`, outside React), so flipping
  the chip mid-count changes the next beep.
- **It never touches narration.** `CloudTTSProvider.playEffect` has its own media element
  (`effectEl`), primed by the same gesture listener as the narration element
  (`unlockEffectElement`, a one-way latch like `elementActivated`). It ignores
  `generation`, so a beep can never cancel or strip the src of a word being spoken. On
  `media` it is a fresh source node on the shared context, so it mixes with narration.
- **The route is passed in, not read from `this.route`.** That mirror is pushed only by a
  mounted `useTTS`, and Writing Grid never mounts one.
- **A dropped beep is fine.** With a suspended context or an unprimed element the cue is
  skipped silently. It never throws into the game.
- ⚠️ **Not verified on a physical iPhone** (§ 8). The known risk: some iOS versions let only
  one media element play at a time, so on `default` a beep could pause a word playing on the
  narration element. The countdown runs before any narration, and Speed Reading and Memory
  Map hold their first word until the release, so the two do not overlap by design.

*Code:* `src/services/sfx/countdownSounds.ts` → `playCountdownSound`, `TICK`, `RELEASE`;
`src/services/tts/CloudTTSProvider.ts` → `SoundEffect`, `playEffect`, `unlockEffectElement`,
`encodeWav`; `src/hooks/useTTSSettings.ts` → `readTTSSettings`;
`src/games/shared/useGameCountdown.ts` (the caller).

There is also **no full-mute state** any more. The old master switch
("Speak Chinese words aloud", `TTSSettings.enabled`) silenced everything
including speaker buttons; it was removed when the three states landed. The
phone's own mute switch covers the case in `media` mode.

---

## 8. What still needs a device

Everything here typechecks and the suite passes, but the behavior that motivates
the whole feature is **not observable on desktop or headless**:

- Does `passthrough` actually bypass the iOS ring/silent switch? (The premise
  comes from WebKit's Playback classification and the repo's own 2026-06-13
  finding, not from a measurement on current iOS.)
- Do the lock-screen controls reappear in `passthrough`, and stay away in `media`?
- Does `media` still mix with background music — including across the session's
  first tap (the 2026-11-17 element-priming fix, § 5)?
- Does the element sink's unlock survive a route switch mid-session?
- **Does narration survive an interruption?** Take a call (or play a video in
  another app) mid-session, come back, and press a speaker button. This is the
  2026-08-28 fix in [§ 5](#-unlock-must-never-latch); the repeatability half is
  unit-tested, but only a device shows whether iOS actually grants the resume on
  the following tap.

Test on a physical iPhone with the ringer switch OFF and music playing.

---

## 9. Migration from the pre-unification settings

Three separate flags collapsed into `autoplay`:

| Old | Key | Now |
|---|---|---|
| `TTSSettings.enabled` (master mute) | `tts.settings` | deleted; `false` → `autoplay: false` |
| `FlashcardLearnSettings.autoplayChinese` (flp + Bubble Match + Hydra + Match Speed) | `flashcard.learn-settings` | deleted; `false` → `autoplay: false` |
| `DiscoverSettings.autoplay` (acp) | `discover.settings` | hook **deleted** (it held nothing else); `false` → `autoplay: false` |

Any explicit `false` migrates to `autoplay: false` — the closest available
meaning. Note it is not identical for the old master switch, whose `false` also
silenced speaker buttons; under the new model a deliberate press always speaks.
`route` has no predecessor and takes the default.

The migration runs once, on first read of a blob with no `route` key. Stale keys
left behind in the other blobs are inert (their loaders spread defaults over the
parsed object).

**The quick toggles survived, became three-state, and consolidated into the header.** Every surface
that offered an autoplay control still offers one, now reading and writing the
unified flag — and all of them are in the **page header** as an `autoplay` chip:
flp (`FlashcardsLearnHeader`), acp (`AddCardsPage` header actions), Match Speed
(`MatchSpeedHeader`) and Word Search (`WordSearchHeaderControls`, added 2026-08-29 —
the game narrates found words, blue matches and review rungs, so it needed a mid-play
mute like the rest). The two
that were buried — flp's settings-sheet row and Match Speed's dialog row — moved up
on 2026-08-28, so the chip means the same thing and sits in the same place
everywhere. The *setting* was unified; the affordances were made consistent.

Memory Map narrates automatically and is gated by the same flag but exposes **no**
control of its own; its header is unchanged. Word Search was in that group until
2026-08-29 and now renders the chip (see above).

**Two settings sheets are gone.** `SettingsPanelBody` and the header's settings cog
were deleted on 2026-08-28: audio moved to the header chip, tone coloring moved to
`/settings` → Display (it is a display preference applying to every reading the app
renders, not a study control belonging to one page), and the progress-category chip
on the card back was removed outright along with its `showProgressCategory` setting
and `CardFace`'s `CategoryChip` / `cornerBadge` slot. `useFlashcardLearnSettings` now
holds two booleans and has no sheet of its own.

`MatchSpeedSettingsDialog` followed it on the same day. Its rows were the same three
settings, and once audio became a header chip and tone coloring moved to `/settings`
it held a single row — and nothing at all for a Latin-script language, since every
row was script-gated. Pinyin became a header chip beside the audio one and the cog
was removed. **`/settings` → Display is now the only place tone coloring is edited**,
in any surface. One side effect worth knowing: Match Speed's `clockPaused` lost a
source (it is now `noticeOpen || backgroundPaused`), which is correct — the pause
rule covers input-blocking overlays, and a header chip leaves the board playable.

*Code:* `src/hooks/useTTSSettings.ts` → `migrateLegacy`, `loadSettings`.

---

## Referenced by / depends on

- `src/hooks/useTTSSettings.ts` — the settings, their projection and their migration;
  `NarrationVoice`, `NARRATION_VOICE_ORDER`, `setVoice` (§ 6)
- `src/hooks/useTTS.ts` — trigger contract, fallback rule, route push-down, voice role (§ 6)
- `server/services/TTSService.ts` — the language × role voice table and the disk cache (§ 6)
- `server/controllers/TTSController.ts` — request validation, incl. the voice role (§ 6)
- `src/services/tts/CloudTTSProvider.ts` — both sinks, all three caches, unlock
- `src/services/tts/WebSpeechProvider.ts` — the unrouteable fallback; carries no voice role (§ 6)
- `src/reading/useReaderReadAloud.ts` — the Reader's read-aloud, the one `onStart` caller (§ 3c)
- `src/pages/SettingsPage.tsx` — `AUDIO_MODE_OPTIONS`; `NARRATION_VOICE_OPTIONS`,
  `VOICE_SAMPLE` and the voice section (§ 6)
- `server/services/CardAudioService.ts` — `prewarm` (default-voice only), `synthesizeForRequest`,
  the one `ttsVoice` stamp policy `recordAudioVoice` (§ 4, § 6)
- `server/dal/implementations/DictionaryDAL.ts` — `stampTtsVoice` (§ 6)
- `server/controllers/StarterPacksController.ts` — `nextPack` pre-warms the refilled pack (§ 4)
- `src/__tests__/ttsUnlockRecovery.test.ts` — unlock repeatability regression tests
- `src/features/discover/AddCardsPage.tsx` — `unlockAudio` (no local latch, § 5);
  `stopPackAutoplay`, the queue prefetch effect (§ 4)
- `src/components/AudioModeChip.tsx` — reads `useTTSSettings`, never `useTTS` (§ 1, § 4);
  also `ReaderAudioChip`, the same skin on the Reader's own setting
- `src/reading/useReaderAudioPreload.ts`, `src/api/tts.ts` — the Reader's
  pre-warm + neighbour prefetch (§ 4)
- `src/reading/useReaderAudioSettings.ts` — the Reader's own audio setting and its
  route claim (§ 1 The chip, § 5)
- `src/services/sfx/countdownSounds.ts`, `src/games/shared/useGameCountdown.ts` — the countdown beeps (§ 7a)
- [EXAMPLE_SENTENCES.md](./EXAMPLE_SENTENCES.md) — est narration call sites
- [REACT_NATIVE_MIGRATION.md](./REACT_NATIVE_MIGRATION.md) — `expo-audio`'s
  `playsInSilentMode` is this setting, natively, if the app ever ports
- [DEFERRED_WORK.md](./DEFERRED_WORK.md) item 12 — the missing fallback metric
