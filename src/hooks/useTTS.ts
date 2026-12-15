import { useCallback, useEffect, useRef, useState } from 'react';
import type { VocabEntry } from '../types';
import { tts } from '../services/tts';
import type { TTSLang, TTSProvider, TTSRequest, TTSVoice } from '../services/tts';
import { playbackRoute, useTTSSettings } from './useTTSSettings';
import { useAuth } from '../AuthContext';
import { resolveDisplayPronunciation } from '../utils/definitionUtils';

/**
 * Map the user's selected study language → the TTS tag we narrate in. Without
 * this, narration was hardcoded to Mandarin, so Spanish cards were read by the
 * Chinese voice. Unknown/missing languages fall back to English (a neutral
 * default rather than assuming Chinese).
 */
function toTTSLang(selectedLanguage: string | undefined): TTSLang {
    switch (selectedLanguage) {
        case 'zh': return 'zh-CN';
        case 'es': return 'es-US';
        default: return 'en-US';
    }
}

/**
 * Why a narration fired. 'manual' = the user pressed a speaker button (always
 * speaks); 'auto' = the app decided to speak (gated on the autoplay setting, and
 * subject to the media-mode fallback rule below); 'surface' = automatic narration on a
 * surface with its OWN audio setting (the Reader's tap-to-hear, useReaderAudioSettings) —
 * the caller has already gated it, so the app-wide autoplay flag does not apply, but the
 * media-mode fallback rule still does.
 */
type SpeakTrigger = 'auto' | 'manual' | 'surface';

/**
 * useTTS — single entry point for narrating flashcards.
 *
 * Owns three things call sites should not re-derive:
 *   • the audio ROUTE (passthrough/media), pushed down into the cloud provider;
 *   • the AUTOPLAY flag — the app's single autoplay setting, which every
 *     automatic narration site must gate on (`autoSpeak`/`autoSpeakSentence`
 *     do it for you). A speaker BUTTON always speaks, in every mode;
 *   • the cloud→browser fallback, including the rule below.
 *
 * ⚠️ Fallback rule. `WebSpeechProvider` uses `speechSynthesis`, an OS sink we
 * cannot route: on iOS it ignores the ring/silent switch and takes audio focus,
 * i.e. it always behaves like 'passthrough'. In 'media' mode that breaks the
 * mode's promise, so an AUTOMATIC utterance stays silent when cloud TTS fails
 * rather than talking over the user's music with the phone on silent. A MANUAL
 * press still falls back — the user asked for sound, and a worse voice beats
 * none. In 'passthrough' mode the fallback matches the mode and always runs.
 * (This path is not hypothetical: it was live for three days during the
 * 2026-08-21 Google BILLING_DISABLED outage.)
 */
export function useTTS() {
    const { settings, update, mode, setMode, cycleMode, setVoice } = useTTSSettings();
    const { user } = useAuth();
    // Keep the provider's sink in sync with the setting. Done in an effect (not
    // during render) because it mutates module-level singleton state.
    // `playbackRoute`, not the raw stored route: in Mute a speaker press always plays on
    // 'passthrough' so a silenced iPhone still hears it (useTTSSettings → playbackRoute).
    const route = playbackRoute(settings);
    useEffect(() => {
        tts.cloud.setRoute(route);
    }, [route]);
    // The language to narrate in, derived from the user's current study language.
    const ttsLang = toTTSLang(user?.selectedLanguage);
    // The voice to narrate in — the learner's `/settings` → Narration → Voice choice. It is
    // the DEFAULT for every call, not a floor: a caller that names a voice overrides it (no
    // caller does today; Immersive World did, per speaking character — removed 2026-11-09,
    // archived in docs/ARCHIVED_FEATURES.md).
    const settingsVoice = settings.voice;
    // The text of the MANUAL narration currently in flight (a speaker-button press),
    // or null when idle. Buttons compare their target text to this to decide whether
    // to show the loading spinner, so only the pressed button spins when several are
    // visible at once. Automatic narration ('auto' / 'surface') never sets it: a
    // speaker button enters its playing state only from its own tap, not because the
    // app happened to narrate the same word (docs/AUDIO_PLAYBACK.md § 4
    // "Only a press lights the speaker").
    const [speakingKey, setSpeakingKey] = useState<string | null>(null);
    const isSpeaking = speakingKey !== null;
    // Identifies the speakText call that set `speakingKey`, so its `finally` clears the
    // key only if no later call has claimed it. Compared by call, not by text: an
    // autoplay of 你好 cancelled by a press on 你好's speaker ends with the same text,
    // and a text check let the autoplay's `finally` wipe the press's spinner.
    const speakingOwnerRef = useRef(0);
    // Track the active provider so cancel() hits the right one even after
    // settings change mid-playback.
    const activeProviderRef = useRef<TTSProvider | null>(null);

    const cancel = useCallback(() => {
        if (activeProviderRef.current) {
            activeProviderRef.current.cancel();
            activeProviderRef.current = null;
        }
        // Belt and suspenders: also cancel both singletons in case state drifted.
        tts.browser.cancel();
        tts.cloud.cancel();
        setSpeakingKey(null);
    }, []);

    // Shared playback core for any (text, pronunciation) pair. Used by both
    // speak(entry) and speakSentence(text, pronunciation) so the cancel +
    // primary→browser fallback logic lives in one place. Everything plays at the
    // synthesized speed — the app has no speech-rate control.
    const speakText = useCallback(async (
        text: string,
        pronunciation?: string | null,
        trigger: SpeakTrigger = 'manual',
        voice?: TTSVoice,
        // TTSRequest.onStart, forwarded to whichever provider ends up playing (cloud, or
        // the browser fallback — which reports a null duration).
        onStart?: (durationMs: number | null) => void,
        // Language override for this one clip; omitted = the study language (ttsLang).
        langOverride?: TTSLang,
        // TTSRequest.trimSilence, cloud only (the browser fallback has no clip to trim).
        trimSilence?: TTSRequest['trimSilence'],
    ) => {
        // Caller's voice wins; otherwise the learner's setting.
        const chosenVoice: TTSVoice = voice ?? settingsVoice;
        if (!text) return;
        // Automatic narration is the only thing the autoplay setting gates; a
        // deliberate speaker press speaks in every mode, including 'off'.
        if (trigger === 'auto' && !settings.autoplay) return;

        cancel();

        const lang: TTSLang = langOverride ?? ttsLang;
        // Narration always runs "auto": cloud is primary (better voice), browser
        // is the fallback. There is no user engine choice anymore.
        const primary = tts.cloud;
        activeProviderRef.current = primary;
        // Only a speaker press lights a speaker (see `speakingKey`).
        const owner = ++speakingOwnerRef.current;
        if (trigger === 'manual') setSpeakingKey(text);

        try {
            await primary.speak({
                text,
                lang,
                pronunciation: pronunciation ?? undefined,
                voice: chosenVoice,
                onStart,
                trimSilence,
            });
        } catch (err) {
            // Cloud failed (server unreachable, key missing, etc.). Whether we
            // may fall back to the browser voice depends on the mode — see the
            // fallback rule in the hook doc.
            // The route that actually played: a surface's own route claim
            // (CloudTTSProvider.setRouteOverride) outranks the app-wide one.
            if (trigger !== 'manual' && tts.cloud.effectiveRoute === 'media') {
                console.warn('[useTTS] cloud provider failed; suppressing browser fallback in media mode:', err);
                return;
            }
            console.warn('[useTTS] cloud provider failed, falling back to browser:', err);
            try {
                activeProviderRef.current = tts.browser;
                // `voice` is deliberately NOT forwarded: WebSpeechProvider picks an OS voice by
                // language tag and exposes no gender control we can rely on across browsers, so
                // the fallback voices every speaker the same. A wrong-gendered fallback voice is
                // a cosmetic regression on a path that is already the degraded one; refusing to
                // speak would not be.
                await tts.browser.speak({
                    text,
                    lang,
                    pronunciation: pronunciation ?? undefined,
                    onStart,
                });
            } catch (err2) {
                console.warn('[useTTS] fallback provider also failed:', err2);
            }
        } finally {
            if (activeProviderRef.current === primary || activeProviderRef.current === tts.browser) {
                activeProviderRef.current = null;
            }
            // Only clear if this invocation is still the latest — a subsequent
            // speakText() may have already cancelled us and claimed speakingKey
            // before our finally ran. (A non-manual call never set it, but if it
            // is still the latest, the key is already null.)
            if (speakingOwnerRef.current === owner) setSpeakingKey(null);
        }
    }, [settings.autoplay, cancel, ttsLang, settingsVoice]);

    // ⚠️ THE PRONUNCIATION HINT MUST BE THE ONE ON SCREEN. It is passed to the cloud
    // provider and reaches Google TTS as an SSML <phoneme> tag, so it genuinely
    // decides which reading is spoken — which makes a disagreement with the displayed
    // pinyin audible, not cosmetic.
    //
    // This used to send the raw `entry.pronunciation` column while every card face
    // rendered `resolveDisplayPronunciation` (the SENSE-AWARE reading). For a
    // polyphone the two differ by construction: 和 displays huó on its "to blend"
    // sense and was narrated hé from the headword column. A learner hearing one
    // syllable while reading another has no way to tell which is wrong — and for a
    // beginner drilling recognition, that is worse than no audio.
    //
    // `senseIndexOverride` mirrors the resolver's own parameter, for a caller holding
    // a LIVE sense pick that has not yet round-tripped to `entry.selectedSense`
    // (the flp's eip picker). Omit it and the entry's persisted sense is used, which
    // is correct for every surface that has no picker — the games, the cdp, discover.
    const speak = useCallback(async (entry: VocabEntry, senseIndexOverride?: number) => {
        if (!entry || !entry.entryKey) return;
        await speakText(entry.entryKey, resolveDisplayPronunciation(entry, senseIndexOverride));
    }, [speakText]);

    /**
     * Changing the audio MODE must never itself make a sound.
     *
     * Every automatic-narration effect on every surface is gated on `autoplay`, so
     * putting `tts.autoplay` in such an effect's dep list looked harmless — but it
     * makes the effect RE-RUN on the off → on edge and narrate the card the learner
     * is already looking at, purely because they tapped the header chip. Tapping a
     * settings control is not a request to hear a word; the speaker button is.
     * So the surfaces key their narration effects on CONTENT identity only.
     *
     * The other half of that rule lives here rather than in each of them: turning
     * audio off DOES have to stop whatever is currently speaking, or "mute" leaves
     * a word playing. Edge-triggered on the on → off transition, so a deliberate
     * speaker-button press while muted is not cancelled out from under the user.
     */
    const wasAutoplayOnRef = useRef(settings.autoplay);
    useEffect(() => {
        if (wasAutoplayOnRef.current && !settings.autoplay) cancel();
        wasAutoplayOnRef.current = settings.autoplay;
    }, [settings.autoplay, cancel]);

    // Automatic variant of speak() — for narration the user did not ask for by
    // pressing something (a card flip revealing the Chinese face, a game
    // revealing a word). Gated on the autoplay setting and subject to the
    // media-mode fallback rule.
    const autoSpeak = useCallback(async (entry: VocabEntry, senseIndexOverride?: number) => {
        if (!entry || !entry.entryKey) return;
        await speakText(entry.entryKey, resolveDisplayPronunciation(entry, senseIndexOverride), 'auto');
    }, [speakText]);

    // Automatic narration on a surface that gates it with its OWN setting (trigger
    // 'surface'): the Reader's tap-to-hear, gated on the Reader audio chip rather than the
    // app-wide autoplay flag. Still obeys the media-mode fallback rule.
    const surfaceAutoSpeak = useCallback(async (entry: VocabEntry, senseIndexOverride?: number) => {
        if (!entry || !entry.entryKey) return;
        await speakText(entry.entryKey, resolveDisplayPronunciation(entry, senseIndexOverride), 'surface');
    }, [speakText]);

    // surfaceAutoSpeak for a run of text with no entry of its own — the Reader's tap-to-hear
    // on a selected PHRASE (src/reading/useReadingKeycap; docs/READER_SEGMENTATION.md
    // § "Phrase stepping"). `pronunciation` = the words' readings joined, when all are known.
    const surfaceAutoSpeakText = useCallback(async (text: string, pronunciation?: string) => {
        await speakText(text, pronunciation, 'surface');
    }, [speakText]);

    // Narrate an arbitrary Chinese sentence. Pronunciation is the optional
    // space-separated pinyin hint (one token per GSA segment) — see
    // buildSentencePronunciation. Server-side cache is keyed on text+pinyin+voice
    // so repeat plays of the same sentence reuse the same cached MP3.
    //
    // `voice` picks which voice within the language, for a speaker that is a character with a
    // gender rather than the app reading a card. Its only caller was Immersive World
    // (removed 2026-11-09, archived — docs/ARCHIVED_FEATURES.md); omit it everywhere else.
    //
    // `options.onStart` fires when sound actually starts, with the clip's length in ms (null
    // on the browser fallback) — TTSRequest.onStart. Its caller is the Reader's read-aloud
    // (useReaderReadAloud), which paces its word highlight across each clause's clip.
    //
    // `options.lang` reads this clip in another language than the study language: the
    // read-aloud uses it for the document's own language and for English runs inside a
    // Chinese document (readAloudClauses → ReadAloudClause.voice). `options.trimSilence`
    // cuts the clip's synthesized edge silence where the read-aloud butts two voice runs
    // together mid-clause (TTSRequest.trimSilence).
    const speakSentence = useCallback(async (
        text: string,
        pronunciation?: string,
        voice?: TTSVoice,
        options?: {
            onStart?: (durationMs: number | null) => void;
            lang?: TTSLang;
            trimSilence?: TTSRequest['trimSilence'];
        },
    ) => {
        await speakText(text, pronunciation, 'manual', voice, options?.onStart, options?.lang, options?.trimSilence);
    }, [speakText]);

    // Automatic variant of speakSentence() — same gating as autoSpeak.
    const autoSpeakSentence = useCallback(async (text: string, pronunciation?: string, voice?: TTSVoice) => {
        await speakText(text, pronunciation, 'auto', voice);
    }, [speakText]);

    /**
     * Synthesize a sentence WITHOUT playing it and report how long it will take to say, in ms
     * — or null when there will be no audio to pace against.
     *
     * ⚠️ **BUILT FOR ONE CALLER, WHICH NO LONGER EXISTS**: Immersive World (removed 2026-11-09, archived — docs/ARCHIVED_FEATURES.md),
     * where the audio was the clock and the typewriter could not start until the duration was
     * known. No caller today. Every other narration site should keep calling `autoSpeakSentence` and forget.
     *
     * It returns null — meaning "pace it on a timer instead" — in exactly three ordinary
     * situations, and this hook is where two of them are decided:
     *
     *   1. **Autoplay is off.** An automatic utterance stays silent, so there is no clock.
     *   2. **Cloud TTS failed on the `media` route.** The browser voice is not a legal
     *      fallback for automatic narration there (see the hook doc's fallback rule), and it
     *      could not report a duration anyway.
     *   3. A deadline the CALLER imposes (Immersive World used ~400 ms), which is not enforced
     *      here because "how long may this line wait" is the caller's decision, not the
     *      provider's. Race this promise; a late answer is dropped, not awaited.
     *
     * `stamp: false` is passed because a paced line is a sentence, not a headword, and the
     * server's `det."ttsVoice"` stamp would be a guaranteed-zero-row UPDATE on every cache miss.
     *
     * ⚠️ **Pass the same `voice` to the following `autoSpeakSentence`.** The voice is part of
     * the provider's cache key, so a mismatch measures one clip and plays another — the reveal
     * and the audio then drift apart, which is the exact failure audio-as-clock exists to
     * prevent, and it costs a second synthesis to do it.
     */
    const prepareSentence = useCallback(async (
        text: string,
        pronunciation?: string,
        voice?: TTSVoice,
    ): Promise<number | null> => {
        if (!text) return null;
        if (!settings.autoplay) return null;
        try {
            return await tts.cloud.prepare({
                text, lang: ttsLang, pronunciation, voice: voice ?? settingsVoice, stamp: false,
            });
        } catch {
            return null;
        }
    }, [settings.autoplay, ttsLang, settingsVoice]);

    // Cancel on unmount so a stale utterance can't outlive the page — but ONLY an
    // utterance THIS instance started. The providers are app-wide singletons, so an
    // unconditional cancel() here let any unmounting instance silence narration a
    // different instance owns. That is how the acp lost the first word of its first
    // pack: the header AudioModeChip mounts in the same commit the pack lands in,
    // StrictMode's dev remount ran its cleanup AFTER the page's autoplay effect had
    // started word one, and the cancel bumped the provider generation mid-fetch.
    // `activeProviderRef` is set for the whole of speakText (fetch + playback) and
    // cleared in its finally, so it is exactly "this instance has something in flight".
    // See docs/AUDIO_PLAYBACK.md § "Only the speaker stops on unmount".
    useEffect(() => {
        return () => {
            if (activeProviderRef.current) cancel();
        };
    }, [cancel]);

    /**
     * Prime the cloud provider's in-session cache for this entry so the next
     * speak() resolves without a network round-trip. Runs in every mode —
     * including 'off', where a speaker press is still possible and is exactly
     * the case that most wants to be instant. Skipped when the server signaled
     * that synthesis failed for this card (hasAudio === false).
     */
    const prefetch = useCallback((entry: VocabEntry | null | undefined) => {
        if (!entry || !entry.entryKey) return;
        if (entry.hasAudio === false) return;
        // Same resolver AND same voice as `speak`, or the prefetch warms a cache key nothing
        // will ever ask for (the buffer is keyed on text + pinyin + voice).
        tts.cloud.prefetch(entry.entryKey, ttsLang, resolveDisplayPronunciation(entry), settingsVoice);
    }, [ttsLang, settingsVoice]);

    /**
     * Prime the cloud provider's shared AudioContext for autoplay. Call this
     * synchronously from a real user gesture (e.g. a button click) when the next
     * autoplay will be triggered by code that runs after an `await` — such as a
     * drag handler that narrates only once playback begins — so mobile autoplay
     * policy doesn't leave the context suspended for that first programmatic
     * play.
     */
    const unlockAudio = useCallback(() => {
        tts.cloud.unlock();
    }, []);

    // Sentence variant of prefetch — warm the cloud cache without playing. `lang` must match
    // the later speakSentence's `options.lang`, or the warmed cache key is never asked for.
    // `analyzeSilence`: the coming speakSentence will pass `trimSilence`, so measure the
    // clip's edge silence now as well (CloudTTSProvider.prefetch).
    const prefetchSentence = useCallback((
        text: string,
        pronunciation?: string,
        voice?: TTSVoice,
        lang?: TTSLang,
        analyzeSilence?: boolean,
    ) => {
        if (!text) return;
        tts.cloud.prefetch(text, lang ?? ttsLang, pronunciation, voice ?? settingsVoice, analyzeSilence);
    }, [ttsLang, settingsVoice]);

    return {
        speak,
        speakSentence,
        // Automatic narration — gated on `autoplay`; use these anywhere the user
        // did not press something to ask for sound.
        autoSpeak,
        autoSpeakSentence,
        /** Automatic narration gated by the CALLER's own setting (the Reader audio chip). */
        surfaceAutoSpeak,
        /** surfaceAutoSpeak for text with no entry (the Reader's selected phrase). */
        surfaceAutoSpeakText,
        cancel,
        prefetch,
        prefetchSentence,
        /** Synthesize ahead of time and report the clip's duration (no caller today). See above. */
        prepareSentence,
        unlockAudio,
        isSpeaking,
        speakingKey,
        /** Whether narration fires on its own. Speaker buttons ignore this. */
        autoplay: settings.autoplay,
        /** The 3-state control's value, for the settings picker and the header chip. */
        mode,
        setMode,
        /** One-tap advance through off → passthrough → media. Backs AudioModeChip. */
        cycleAudioMode: cycleMode,
        /** Which voice reads to the learner, and its setter. Backs the /settings Voice picker. */
        voice: settings.voice,
        setVoice,
        settings,
        updateSettings: update,
    };
}
