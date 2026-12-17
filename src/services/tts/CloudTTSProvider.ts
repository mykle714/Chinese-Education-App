import { API_BASE_URL } from '../../constants';
import * as authStorage from '../../utils/authStorage';
import { playbackRoute, readTTSSettings, type AudioRoute } from '../../hooks/useTTSSettings';
import type { TTSProvider, TTSRequest, TTSVoice } from './types';

/**
 * Everything the cache layer needs to identify and, on a miss, fetch one clip.
 *
 * `TTSRequest` is structurally a superset of this, so `speak`/`prepare` pass their own request
 * straight through. It exists because the three cache methods used to take the same four
 * fields POSITIONALLY after the key (`text, lang, pronunciation, stamp`) — adding `voice` to
 * that would have been a fifth positional argument threaded through five call sites, where a
 * transposed pair is a silent wrong-voice bug rather than a type error.
 */
interface SynthArgs {
    text: string;
    lang: string;
    pronunciation?: string | null;
    voice?: TTSVoice;
    stamp?: boolean;
}

/**
 * Server-proxied TTS. POSTs to /api/tts/synthesize, receives an MP3 blob, and
 * plays it through one of TWO sinks selected by the user's audio-route setting.
 * Server handles the Google call + caching.
 *
 * ── The two sinks, and why both exist ───────────────────────────────────────
 * The choice of sink is not an implementation detail: on iOS it decides three
 * user-visible behaviors at once, and the platform does not let us pick them
 * independently.
 *
 *   'passthrough' → HTMLAudioElement. WebKit classifies a media element as
 *      Playback, so it IGNORES the hardware ring/silent switch. Unavoidably it
 *      also takes audio focus (the user's music pauses) and registers with the
 *      system "Now Playing" center, so lock-screen transport controls appear
 *      over a one-word pronunciation clip.
 *
 *   'media' → Web Audio (AudioBufferSourceNode). Not a media session, so it
 *      MIXES with other audio and shows no lock-screen controls, but iOS
 *      silences it when the ring/silent switch is off.
 *
 * There is no third option: the web platform exposes no `mixWithOthers` for the
 * Playback category, so "ignores mute" and "doesn't disturb music" cannot be had
 * together. The app shipped media-only from 2026-06-13 (to kill the lock-screen
 * controls) until the route became a user setting; passthrough is now the
 * default. On Android the mute half is moot (the silent toggle mutes the ringer
 * stream, not the media stream) but the audio-focus half still applies.
 * See docs/AUDIO_PLAYBACK.md.
 *
 * ── Caching ─────────────────────────────────────────────────────────────────
 * One fetch per word feeds both sinks: `blobCache` holds the encoded MP3 and is
 * the shared source of truth, with a per-sink derived cache hanging off it. A
 * route switch therefore costs at most a re-decode, never a round-trip.
 *
 * ── Speed ───────────────────────────────────────────────────────────────────
 * Playback is always 1.0×. There is no speech-rate feature: `playbackRate` on an
 * AudioBufferSourceNode *resamples*, which shifts PITCH along with speed and
 * distorts Chinese tones, so it must never be used to change speed here. A
 * pitch-preserving phase-vocoder time-stretch existed for this and was removed
 * along with the rate setting it served; if a speed control is ever wanted again,
 * bake the rate into synthesis server-side rather than reviving client-side DSP.
 *
 * Requires text on the request (server caches per dictionary entry). If text is
 * missing this provider throws and the caller should fall back to WebSpeech.
 */
/**
 * Is the context actually able to make sound right now?
 *
 * Written as a widened string comparison on purpose: WebKit has a FOURTH state,
 * `'interrupted'`, that the DOM `AudioContextState` union does not include, and
 * it is the state an iPhone lands in after a phone call or an app switch. A
 * `state !== 'suspended'` style check would treat that as healthy and schedule a
 * source into a context that will never play it — whose `onended` then never
 * fires, hanging the caller until its watchdog. Only 'running' is running.
 */
function isContextRunning(ctx: AudioContext): boolean {
    return (ctx.state as string) === 'running';
}

/**
 * Tell WebKit which iOS audio-session category the page wants, via the Audio Session
 * API (`navigator.audioSession`, Safari 16.4+; absent elsewhere, where this is a no-op).
 *
 *   'media'       → `'ambient'`: mixes with other apps' audio and obeys the silent
 *                   switch — exactly what media mode promises, stated explicitly
 *                   instead of relying on WebKit's 'auto' heuristics for Web Audio.
 *   'passthrough' → `'auto'`: hand the decision back to WebKit, which classifies the
 *                   media element as Playback (the behaviour passthrough is built on).
 *
 * Called from `unlock()` on every tap, so a route change takes effect on the next
 * gesture. The assignment is skipped when unchanged (one property read per tap).
 * Documented in docs/AUDIO_PLAYBACK.md § 5.
 */
function applyAudioSessionType(route: AudioRoute): void {
    if (typeof navigator === 'undefined') return;
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (!session) return;
    const wanted = route === 'media' ? 'ambient' : 'auto';
    try {
        if (session.type !== wanted) session.type = wanted;
    } catch {
        // ignore — an unsupported value must never break the tap that called us
    }
}

/**
 * A short synthesized cue (docs/AUDIO_PLAYBACK.md § "Sound effects"). `render` returns
 * mono PCM in [-1, 1] at `sampleRate`; it runs once per key per session, lazily.
 */
export interface SoundEffect {
    key: string;
    sampleRate: number;
    render: () => Float32Array;
}

/**
 * Encode mono float PCM as a 16-bit WAV Blob — the one format every media element
 * plays, so the passthrough sink needs no audio asset and no decoder.
 */
function encodeWav(samples: Float32Array, sampleRate: number): Blob {
    const bytesPerSample = 2;
    const dataBytes = samples.length * bytesPerSample;
    const view = new DataView(new ArrayBuffer(44 + dataBytes));
    const writeAscii = (offset: number, text: string) => {
        for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
    };
    writeAscii(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeAscii(8, 'WAVE');
    writeAscii(12, 'fmt ');
    view.setUint32(16, 16, true); // fmt chunk size
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * bytesPerSample, true); // byte rate
    view.setUint16(32, bytesPerSample, true); // block align
    view.setUint16(34, 16, true); // bits per sample
    writeAscii(36, 'data');
    view.setUint32(40, dataBytes, true);
    for (let i = 0; i < samples.length; i++) {
        const clamped = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(44 + i * bytesPerSample, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    }
    return new Blob([view], { type: 'audio/wav' });
}

// ── Silence trimming (TTSRequest.trimSilence) ──────────────────────────────────────
// A sample counts as sound above −45 dBFS. Google's clips are digitally silent at the edges,
// so this only has to sit under the quietest consonant onset (the same level ffmpeg's
// silencedetect agreed with on our cached clips, 2026-11-17).
const SILENCE_THRESHOLD = 0.0056;
// Silence kept on a trimmed edge, so a consonant's attack/release is never clipped and two
// butted clips still have a hair of air between them. Tuned by ear.
const TRIM_PAD_SEC = 0.03;

/** Where sound starts and stops in a clip, in seconds from its start. */
interface SoundBounds {
    soundStartSec: number;
    soundEndSec: number;
    durationSec: number;
}

/** First and last sample above SILENCE_THRESHOLD on any channel. */
function findSoundBounds(buffer: AudioBuffer): SoundBounds | null {
    let first = Infinity;
    let last = -1;
    for (let c = 0; c < buffer.numberOfChannels; c++) {
        const data = buffer.getChannelData(c);
        let i = 0;
        while (i < data.length && Math.abs(data[i]) < SILENCE_THRESHOLD) i++;
        if (i < first) first = i;
        let j = data.length - 1;
        while (j > i && Math.abs(data[j]) < SILENCE_THRESHOLD) j--;
        if (j > last) last = j;
    }
    if (last < 0 || !Number.isFinite(first)) return null; // all silence: leave it untouched
    return {
        soundStartSec: first / buffer.sampleRate,
        soundEndSec: (last + 1) / buffer.sampleRate,
        durationSec: buffer.duration,
    };
}

/** The [startSec, endSec) slice of a clip to play; endSec null = to the natural end. */
interface PlaySlice {
    startSec: number;
    endSec: number | null;
}

const FULL_CLIP: PlaySlice = { startSec: 0, endSec: null };

export class CloudTTSProvider implements TTSProvider {
    readonly name = 'cloud' as const;

    // Which sink speak() uses. Mirrors the user's setting; useTTS pushes it in
    // so the provider never reads React state itself. Defaults to passthrough to
    // match DEFAULT_SETTINGS in useTTSSettings.
    private route: AudioRoute = 'passthrough';

    // A SURFACE'S OWN route, outranking the app-wide one while that surface is mounted —
    // the Reader document page's audio chip (useReaderAudioSettings), which is its own
    // setting, independent of `tts.settings` (owner's call 2026-11-17). Null = no surface
    // claims the route; the app-wide setting governs. Read by speak(), prefetch() and
    // unlock() (sink, cache warm-up, iOS session type + element priming) through
    // `effectiveRoute`, so all three agree on the sink. docs/AUDIO_PLAYBACK.md § 5.
    private routeOverride: AudioRoute | null = null;

    // --- 'media' sink state (Web Audio) --------------------------------------
    // The single session-scoped AudioContext. Created lazily (decoding needs a
    // context, and that can happen at prefetch time before any gesture) and
    // resumed inside the first user gesture by unlock(). One context is reused
    // for the whole session so decoded buffers stay valid and the gesture
    // activation we earn on iOS persists across utterances.
    private audioCtx: AudioContext | null = null;
    // Frozen-context detection (see isContextFrozen). The context's clock as read on an
    // earlier gesture, compared on a later one; null until the first reading.
    private clockSample: { ctx: AudioContext; contextSec: number; wallMs: number } | null = null;
    // Set by playViaWebAudio's watchdog when a clip was started and the clock never moved.
    // The next gesture then replaces the context.
    private frozenCtx: AudioContext | null = null;
    /** Least wall time between two clock readings before "it did not move" means anything. */
    private static CLOCK_SAMPLE_MS = 1000;
    /** Longest playViaWebAudio waits for resume(), which may otherwise stay pending forever. */
    private static RESUME_TIMEOUT_MS = 1500;
    // The source node for the utterance currently playing, or null when idle.
    // Source nodes are one-shot in Web Audio, so each speak() creates a fresh
    // one; this handle exists only so cancel() can stop the live one.
    private currentSource: AudioBufferSourceNode | null = null;

    // --- 'passthrough' sink state (media element) ----------------------------
    // ONE long-lived element reused for every utterance. Per-utterance audio is
    // swapped in via `src =` rather than `new Audio()` so it inherits the
    // element's user-activation flag (see unlockElement).
    private audioEl: HTMLAudioElement | null = null;
    // True while the element is mid-utterance, so cancel() knows to pause it.
    private elementPlaying = false;
    // Settles the live element utterance's promise. pause() does not fire
    // 'ended', so without this a cancelled utterance would hang until its
    // watchdog fired — seconds, on a long sentence.
    private elementCleanup: (() => void) | null = null;

    // --- Sound effects (short synthesized cues — the game countdown's beeps) ---
    // Effects never touch the narration state above: they have their OWN media
    // element, so a beep can never cancel, pause or strip the src of a word being
    // spoken, and they skip `generation` entirely (an effect is fire-and-forget).
    // The 'media' route plays them on the shared AudioContext like narration.
    // See docs/AUDIO_PLAYBACK.md § "Sound effects".
    private effectEl: HTMLAudioElement | null = null;
    // Same one-way latch as `elementActivated`, for the effect element: it must be
    // primed inside a gesture on its own, because activation lives on each element.
    private effectElActivated = false;
    // Rendered once per effect key, then reused: a decoded buffer for 'media',
    // a WAV object URL for 'passthrough'. A handful of keys, so never evicted.
    private effectBuffers = new Map<string, AudioBuffer>();
    private effectUrls = new Map<string, string>();

    // Monotonic counter incremented on every speak()/cancel(). A speak() in
    // flight captures its generation before awaiting the network fetch; when
    // the fetch resolves, if the generation no longer matches the latest, the
    // call bails out before starting playback. This closes the race where
    // cancel() can't stop playback that hasn't been started yet.
    private generation = 0;

    // --- Caches --------------------------------------------------------------
    // The shared source of truth: one fetch per word, kept as an encoded Blob.
    // Both derived caches below are built from this, and a Blob hands out a
    // FRESH ArrayBuffer copy on every .arrayBuffer() call — which is what makes
    // it safe to decode (decodeAudioData DETACHES the buffer it is given) and
    // still mint an object URL from the same Blob afterwards.
    // Key: `${lang}:${text}:${pinyin}` (see bufferKey).
    private blobCache = new Map<string, Promise<Blob>>();
    // Derived, 'media' sink: decoded PCM, reusable across many source nodes.
    private bufferCache = new Map<string, Promise<AudioBuffer>>();
    // Derived, 'passthrough' sink: object URLs. Capped and revoked on eviction —
    // createObjectURL pins its Blob for the life of the document otherwise, and
    // this map would grow once per distinct word played in a session.
    private urlCache = new Map<string, string>();
    // Derived cache for TTSRequest.trimSilence: where sound starts/ends in each analyzed clip.
    // Filled only for clips a caller asked to trim, so it stays small; null = could not
    // analyze (no Web Audio), which plays the clip whole.
    private boundsCache = new Map<string, Promise<SoundBounds | null>>();
    private static MAX_CACHED_URLS = 64;
    /** Pause before getOrFetchBlob's single retry of a transient failure. */
    private static RETRY_DELAY_MS = 300;

    // --- iOS / mobile autoplay unlock ---------------------------------------
    // WebKit (and to a lesser extent mobile Chrome) only allows audio to start
    // from inside a real user-gesture task. Our speak() awaits a network fetch
    // before playing, which loses gesture context, so without priming, playback
    // is silently dropped.
    //
    // Both sinks need priming, and they need DIFFERENT priming: the context must
    // be resume()d, while the element must have play() called on it. unlock()
    // does both on any gesture regardless of the active route, so a later route
    // switch never has to hunt for a fresh gesture.
    //
    // ⚠️ NOTHING HERE MAY LATCH THE CONTEXT SHUT. This used to hold an
    // `audioUnlocked` flag that, once true, made unlock() a no-op for the rest
    // of the session — and the gesture listener below was `{ once: true }`. That
    // pair caused the app's worst audio bug: iOS suspends the shared context
    // whenever it takes audio focus (an incoming call, another app, locking the
    // screen) and never resumes it on its own, so after one interruption the
    // context stayed suspended, every speak() bailed out silently in
    // playViaWebAudio, and the only cure was reloading the app. The context's
    // own `state` is now the single source of truth for whether the media sink
    // can make sound — see isContextRunning — and unlock() re-primes as often as
    // it is asked to.
    private unlockListenerInstalled = false;
    // The ONE legitimate latch: a media element that has been played once inside
    // a gesture keeps its user-activation for the life of the document, so there
    // is nothing to recover and re-priming would only cost a wasted play(). Set
    // only when the silent clip's play() actually RESOLVES; a rejection leaves it
    // false so the next gesture retries.
    private elementActivated = false;
    // 1-frame silent MP3 (≈ 70 bytes) used to satisfy the gesture-bound play()
    // call on the media element without making any sound.
    private static SILENT_MP3 =
        'data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQxAADB8AhSmxhIIEVCSiJrDCQBTcu3UrAIwUdkRgQbFAZC1CQEwTJ9mjRvBA4UOLD8nKVOWfh+UlK3z/177OXrfP/X9o3/+vXP///0eMpAGoEAGgIQQwQAAFAAAAQADAaqsXQAYWAUgxAYcQEEoYDQSCh4iQUEEhYg6JCAQQEoIASBQiAh4kEEEBYgwQQEcQAQQQECQQECAgQECAgQEDgIDhAYIDBAQICA4QGCAwQECDgIDhAcICBAQICBAQICBAQICAgQEDg=';

    private getToken(): string | null {
        if (typeof window === 'undefined') return null;
        return authStorage.getToken();
    }

    async isAvailable(): Promise<boolean> {
        // Cheap shape check only — we discover server-side misconfiguration on
        // the first actual call (which then surfaces an error and the caller
        // can fall back).
        return Boolean(this.getToken());
    }

    /**
     * Point future utterances at a different sink. Cheap and idempotent — it
     * does NOT interrupt anything already playing, because a route change is a
     * settings edit and cutting off a live word would read as a bug.
     */
    setRoute(route: AudioRoute): void {
        this.route = route;
    }

    /**
     * Claim (or with null, release) the route for a surface that has its own audio
     * setting — see `routeOverride`. Like setRoute, it does not interrupt a live clip.
     */
    setRouteOverride(route: AudioRoute | null): void {
        this.routeOverride = route;
    }

    /** The route speak() will actually use: a surface's claim, else the app-wide mirror. */
    get effectiveRoute(): AudioRoute {
        return this.routeOverride ?? this.route;
    }

    /**
     * Lazily create the session AudioContext. Safe to call before any gesture:
     * the context starts 'suspended' (decoding still works in that state), and
     * unlock() resumes it later. Returns null if Web Audio is unavailable.
     */
    private ensureContext(): AudioContext | null {
        if (typeof window === 'undefined') return null;
        if (this.audioCtx) return this.audioCtx;
        const Ctor: typeof AudioContext | undefined =
            window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        this.audioCtx = new Ctor();
        return this.audioCtx;
    }

    /** Lazily create the one reused media element for the passthrough sink. */
    private ensureElement(): HTMLAudioElement | null {
        if (typeof window === 'undefined') return null;
        if (!this.audioEl) this.audioEl = new Audio();
        return this.audioEl;
    }

    /**
     * Install the global gesture listener that primes both sinks so later
     * programmatic playback is allowed by iOS. Idempotent and cheap — safe to
     * call from any speak()/prefetch() entry point.
     *
     * PERSISTENT, not `{ once: true }`. The listener has to survive because the
     * thing it repairs recurs: every time iOS takes audio focus away the shared
     * context suspends, and the only place we are allowed to resume it is inside
     * a gesture. A one-shot listener spends the session's single recovery on the
     * user's first tap — typically long before anything has gone wrong — and
     * leaves nothing for the interruption that actually breaks audio.
     *
     * The per-tap cost is one `ctx.state` read (see unlock → unlockContext).
     * Never removed: the provider is a session-scoped singleton.
     */
    private ensureUnlockListener(): void {
        if (typeof window === 'undefined') return;
        if (this.unlockListenerInstalled) return;
        this.unlockListenerInstalled = true;

        // pointerdown fires earliest across mouse + touch + pen. `capture: true`
        // ensures we see the gesture even if a child handler stops propagation.
        window.addEventListener('pointerdown', this.handleGesture, { capture: true });
        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', this.handleVisibilityChange);
        }
    }

    /**
     * Every tap, not just the first. Arrow property so it keeps its `this` and
     * so the same function identity is registered once.
     */
    private handleGesture = (): void => {
        this.unlock();
    };

    /**
     * Returning to the foreground after the interruption that suspended us.
     *
     * We cannot count on resuming here — this is not a gesture, and iOS rejects
     * a bare resume() outside one. It is still worth attempting because desktop
     * Chrome and Android usually allow it, and there audio comes back with no
     * tap at all. Where it is refused, recovery is the user's next pointerdown,
     * which reaches unlock() now that nothing latches it shut.
     */
    private handleVisibilityChange = (): void => {
        if (typeof document === 'undefined') return;
        if (document.visibilityState !== 'visible') return;
        const ctx = this.audioCtx;
        if (!ctx || isContextRunning(ctx)) return;
        ctx.resume().catch(() => { /* next gesture retries */ });
    };

    /**
     * Prime BOTH sinks for playback from inside a real user-gesture task (e.g. a
     * button click or pointerdown handler). MUST be called synchronously from
     * the gesture — there must be no `await` between the gesture and this call,
     * which is exactly why speak() cannot do this work itself: it awaits the
     * fetch/decode first, and by then the gesture is gone.
     *
     * REPEATABLE by design, and cheap when there is nothing to do: the fast path
     * is a single `ctx.state` read. It runs on every pointerdown in the app, and
     * that is the point — it is the app's only recovery from an OS interruption
     * suspending the shared context. Do not reintroduce an "already unlocked"
     * latch here; see the field block above for what that latch cost.
     *
     * Skipped for the element while a real utterance is playing on it, so the
     * silent clip's cleanup can't pause live audio — a live play is itself proof
     * of activation. Safe to call outside a gesture too: best-effort, swallows
     * failures, and leaves its flags false so the next gesture retries.
     *
     * Callers that begin playback only after a fetch (e.g. a game's first
     * bubble-drag autoplay) should ALSO call this from an earlier guaranteed
     * gesture such as a start/level button, so both sinks are primed before that
     * fetch rather than racing it.
     */
    unlock(): void {
        if (typeof window === 'undefined') return;
        // A caller may prime from a start button before anything has spoken, so
        // arm the persistent gesture/visibility listeners here too rather than
        // only from speak()/prefetch(). Idempotent, and re-entrant-safe when the
        // listener itself is what called us.
        this.ensureUnlockListener();
        // Read the route LIVE from the settings store, not `this.route`: that mirror is
        // only pushed by a mounted useTTS, and this runs on every tap app-wide.
        // A surface's own route (routeOverride) outranks the app-wide setting.
        // `playbackRoute`: Mute plays a speaker press on 'passthrough', so prime for that.
        const route = this.routeOverride ?? playbackRoute(readTTSSettings());
        applyAudioSessionType(route);
        this.unlockContext();
        // ⛔ The media-element sinks are primed ONLY on the passthrough route. Priming
        // calls play() on an HTMLAudioElement — even muted, on a silent clip — and on iOS
        // that alone takes audio focus and PAUSES the user's music. Priming them in
        // media mode defeated the one promise media mode makes ("mixes, undisturbed"):
        // the first tap of the session stopped the music before a word was ever spoken.
        // Cost: after a media → passthrough switch the elements are primed by the NEXT
        // tap rather than in advance (the chip tap's own pointerdown fires before the
        // route changes) — one gesture later, never a lost utterance on a speaker tap,
        // whose pointerdown primes before its fetch. docs/AUDIO_PLAYBACK.md § 5.
        if (route !== 'passthrough') return;
        // A real utterance is mid-flight; the silent clip's cleanup would pause
        // it and strip its src. The active play already proves activation.
        if (!this.elementPlaying && !this.elementActivated) this.unlockElement();
        if (!this.effectElActivated) this.unlockEffectElement();
    }

    /**
     * 'media' sink priming: resume the shared context inside the gesture.
     *
     * The context's own state IS the latch — a running context needs nothing and
     * returns early, while a suspended or 'interrupted' one is re-primed however
     * many gestures it takes. The one exception is a FROZEN context, whose state
     * claims 'running': resume() is a no-op on it, so it is replaced, here inside
     * the gesture because iOS only lets a new context start from one.
     */
    private unlockContext(): void {
        if (this.audioCtx && this.isContextFrozen(this.audioCtx)) this.discardContext();
        const ctx = this.ensureContext();
        if (!ctx) return;
        if (isContextRunning(ctx)) return;
        try {
            // resume() must be called synchronously inside the gesture task.
            void ctx.resume().catch(() => { /* best-effort; next gesture retries */ });

            // Belt-and-suspenders: play a 1-sample silent buffer in-gesture.
            // Some WebKit builds need an actually-started source (not just
            // resume()) to fully unlock. Inaudible and self-cleaning.
            const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
            const src = ctx.createBufferSource();
            src.buffer = buffer;
            src.connect(ctx.destination);
            src.start(0);
        } catch {
            // ignore — gesture activation is best-effort
        }
    }

    /**
     * Does this context claim 'running' while its clock stands still? WebKit can leave a
     * context that way after an audio interruption: sources start without error, make no
     * sound and never end. Known either from a clip that failed to advance the clock
     * (`frozenCtx`) or from two gestures at least CLOCK_SAMPLE_MS apart reading the same
     * time, which repairs the context on the tap itself, before the clip is lost.
     */
    private isContextFrozen(ctx: AudioContext): boolean {
        if (!isContextRunning(ctx)) {
            // A suspended clock is meant to stand still; resume() is the repair there.
            this.clockSample = null;
            return false;
        }
        if (this.frozenCtx === ctx) return true;
        const now = Date.now();
        const last = this.clockSample;
        if (last && last.ctx === ctx) {
            // Too soon to judge: keep the older reading so rapid taps still add up.
            if (now - last.wallMs < CloudTTSProvider.CLOCK_SAMPLE_MS) return false;
            if (ctx.currentTime === last.contextSec) return true;
        }
        this.clockSample = { ctx, contextSec: ctx.currentTime, wallMs: now };
        return false;
    }

    /**
     * Drop a frozen context so ensureContext() builds a new one. The decoded-buffer caches
     * stay: an AudioBuffer is not tied to the context that decoded it.
     */
    private discardContext(): void {
        const ctx = this.audioCtx;
        this.audioCtx = null;
        this.clockSample = null;
        this.frozenCtx = null;
        console.warn('[CloudTTSProvider] audio context was running with a stopped clock; replacing it');
        try {
            void ctx?.close().catch(() => { /* already closed */ });
        } catch {
            // ignore — it is being thrown away
        }
    }

    /**
     * 'passthrough' sink priming: play a muted silent clip on the shared element
     * so iOS marks it user-activated for the rest of the session. Later
     * programmatic play() calls on the SAME element are then allowed even from a
     * fetch callback, because the activation lives on the element.
     *
     * Unlike the context, this activation is durable — it is not revoked when the
     * OS interrupts us — so `elementActivated` is a real one-way latch. It is set
     * only when play() RESOLVES: a rejection means the browser refused, and
     * recording success there would spend the session's only priming on a
     * gesture that achieved nothing.
     */
    private unlockElement(): void {
        const el = this.ensureElement();
        if (!el) return;
        try {
            el.muted = true;
            el.src = CloudTTSProvider.SILENT_MP3;
            const p = el.play();
            if (p && typeof p.then === 'function') {
                p.then(() => { this.elementActivated = true; })
                    .catch(() => { /* refused — leave the latch open so the next gesture retries */ })
                    .finally(() => {
                        // A real speak() can take over this shared element while
                        // the silent clip is still in flight; only clean up if the
                        // element is still idle.
                        if (this.elementPlaying) return;
                        try {
                            el.pause();
                            el.removeAttribute('src');
                            el.load();
                        } catch {
                            // ignore
                        }
                        el.muted = false;
                    });
            } else {
                // Legacy play() with no promise — no success signal to wait on.
                this.elementActivated = true;
                el.muted = false;
            }
        } catch {
            // ignore — gesture activation is best-effort
        }
    }

    /**
     * Prime the sound-effect element the same way `unlockElement` primes the narration
     * one: a muted silent clip played inside the gesture marks it user-activated for the
     * rest of the session. Kept apart from `unlockElement` on purpose — that one has to
     * dodge a live utterance on its shared element; this element only ever holds beeps.
     */
    private unlockEffectElement(): void {
        if (typeof window === 'undefined') return;
        if (!this.effectEl) this.effectEl = new Audio();
        const el = this.effectEl;
        try {
            el.muted = true;
            el.src = CloudTTSProvider.SILENT_MP3;
            const p = el.play();
            if (p && typeof p.then === 'function') {
                p.then(() => { this.effectElActivated = true; })
                    .catch(() => { /* refused — the next gesture retries */ })
                    .finally(() => {
                        try { el.pause(); } catch { /* ignore */ }
                        el.muted = false;
                    });
            } else {
                this.effectElActivated = true;
                el.muted = false;
            }
        } catch {
            // ignore — gesture activation is best-effort
        }
    }

    /**
     * Play a short synthesized sound effect on the given route. Fire-and-forget: never
     * throws, never awaits, and drops the cue silently if the sink is not allowed to
     * sound yet (a suspended context, an unprimed element) — a missed beep must never
     * break the game that asked for it.
     *
     * The CALLER decides whether to play at all (the mute check) and passes the route,
     * read from the settings store at call time (`src/services/sfx/countdownSounds.ts`).
     * The route is not taken from `this.route` because that mirror is only pushed by a
     * mounted `useTTS`, and a game that never narrates (Writing Grid) mounts none.
     *
     * 'media' → a fresh AudioBufferSourceNode on the shared context, so it mixes with
     * narration rather than cutting it. 'passthrough' → the dedicated effect element,
     * rewound and replayed.
     */
    playEffect(effect: SoundEffect, route: AudioRoute): void {
        if (typeof window === 'undefined') return;
        // So the next tap primes the effect sinks, if nothing has armed the listener yet.
        this.ensureUnlockListener();
        try {
            if (route === 'media') {
                const ctx = this.ensureContext();
                if (!ctx || !isContextRunning(ctx)) return;
                let buffer = this.effectBuffers.get(effect.key);
                if (!buffer) {
                    const samples = effect.render();
                    buffer = ctx.createBuffer(1, samples.length, effect.sampleRate);
                    buffer.getChannelData(0).set(samples);
                    this.effectBuffers.set(effect.key, buffer);
                }
                const src = ctx.createBufferSource();
                src.buffer = buffer;
                src.connect(ctx.destination);
                src.start(0);
                return;
            }
            if (!this.effectEl) this.effectEl = new Audio();
            const el = this.effectEl;
            let url = this.effectUrls.get(effect.key);
            if (!url) {
                url = URL.createObjectURL(encodeWav(effect.render(), effect.sampleRate));
                this.effectUrls.set(effect.key, url);
            }
            if (el.src !== url) el.src = url;
            el.muted = false;
            el.currentTime = 0;
            const p = el.play();
            if (p && typeof p.catch === 'function') p.catch(() => { /* not primed yet — dropped */ });
        } catch {
            // ignore — an effect is decoration
        }
    }

    /**
     * Fetch + decode a line WITHOUT playing it, and report how long it will take to say.
     *
     * ⚠️ **IT DECODES EVEN ON THE 'passthrough' ROUTE**, where playback will go through the
     * `<audio>` element and never touch the decoded buffer. That is deliberate: the duration
     * is the whole product of this call, an element cannot report one without loading, and
     * both sinks are derived from the SAME cached Blob — so the decode costs one extra pass
     * over 8–23 KB and no extra network. The alternative (route-dependent duration, or none
     * on passthrough) would make an audio-paced reveal silently fall back to the timer
     * for every learner on the default route. (Its first caller, Immersive World, was
     * removed 2026-11-09 — docs/ARCHIVED_FEATURES.md; no caller today.)
     *
     * Returns null rather than throwing when the audio cannot be produced or decoded — a
     * missing duration is a legitimate answer meaning "pace it on a timer instead", and this
     * must never be the thing that breaks the caller.
     *
     * ⚠️ It does NOT cancel in-flight playback and does not bump `generation`: preparing the
     * next line while the current one is still being spoken is the normal case.
     */
    async prepare(req: TTSRequest): Promise<number | null> {
        if (!req.text) return null;
        // Arm the unlock listener here too — prepare is usually a paced caller's FIRST call, and
        // waiting until speak() would waste the gesture that got us here.
        this.ensureUnlockListener();
        try {
            const key = this.bufferKey(req);
            const buffer = await this.getOrDecodeBuffer(key, req);
            const ms = Math.round((buffer.duration ?? 0) * 1000);
            return ms > 0 ? ms : null;
        } catch {
            return null;
        }
    }

    async speak(req: TTSRequest): Promise<void> {
        if (!req.text) throw new Error('CloudTTSProvider requires text');

        // Arm the gesture-unlock listener on first call so the next user tap
        // anywhere on the page primes both sinks. No-op after the first install
        // or once already unlocked.
        this.ensureUnlockListener();

        // Stop any in-flight playback first. cancel() also bumps `generation`,
        // so any prior speak() still awaiting its fetch will see the mismatch
        // below and bail out instead of playing an orphaned utterance.
        this.cancel();
        const myGeneration = ++this.generation;

        // Capture the route for the whole call: a settings change mid-fetch must
        // not start playback on one sink having prepared the other's artifact.
        const route = this.effectiveRoute;
        const key = this.bufferKey(req);

        // Which slice of the clip to play (TTSRequest.trimSilence); the whole clip by default.
        const slice = await this.resolvePlaySlice(key, req);
        if (myGeneration !== this.generation) return;

        if (route === 'passthrough') {
            const url = await this.getOrCreateUrl(key, req);
            // Superseded by a newer speak() or a cancel() while the fetch was in
            // flight — drop this call on the floor.
            if (myGeneration !== this.generation) return;
            return this.playViaElement(url, myGeneration, req.onStart, slice);
        }

        const buffer = await this.getOrDecodeBuffer(key, req);
        if (myGeneration !== this.generation) return;
        return this.playViaWebAudio(buffer, myGeneration, req.onStart, slice);
    }

    /**
     * The slice of a clip to play for TTSRequest.trimSilence: the requested edges moved in to
     * where sound starts/ends, less TRIM_PAD_SEC. Any failure plays the clip whole.
     */
    private async resolvePlaySlice(key: string, req: TTSRequest): Promise<PlaySlice> {
        const trim = req.trimSilence;
        if (!trim?.start && !trim?.end) return FULL_CLIP;
        const bounds = await this.getSoundBounds(key, req);
        if (!bounds) return FULL_CLIP;
        const startSec = trim.start ? Math.max(0, bounds.soundStartSec - TRIM_PAD_SEC) : 0;
        const endSec = trim.end ? Math.min(bounds.durationSec, bounds.soundEndSec + TRIM_PAD_SEC) : null;
        if (endSec !== null && endSec <= startSec) return FULL_CLIP;
        return { startSec, endSec };
    }

    /**
     * Where sound starts and stops in a clip. Decodes its own copy of the cached Blob and
     * keeps only the two numbers, so the 'passthrough' route (which never needs PCM) does not
     * pin a decoded buffer for every clip. Null when Web Audio is unavailable.
     */
    private getSoundBounds(key: string, args: SynthArgs): Promise<SoundBounds | null> {
        const cached = this.boundsCache.get(key);
        if (cached) return cached;
        const promise = (async (): Promise<SoundBounds | null> => {
            const ctx = this.ensureContext();
            if (!ctx) return null;
            const decoded = this.bufferCache.get(key);
            const buffer = decoded
                ? await decoded
                : await this.decode(ctx, await (await this.getOrFetchBlob(key, args)).arrayBuffer());
            return findSoundBounds(buffer);
        })();
        // A failed fetch/decode is not remembered: the next speak() retries the analysis.
        promise.catch(() => this.boundsCache.delete(key));
        this.boundsCache.set(key, promise.catch(() => null));
        return this.boundsCache.get(key)!;
    }

    /**
     * 'passthrough' playback. Resolves when the clip ends, errors, or the
     * watchdog fires — never rejects, so a narration failure can't break the UI.
     */
    private playViaElement(
        url: string,
        myGeneration: number,
        // TTSRequest.onStart — fired on the first `playing` (sound is coming out), not on
        // `loadedmetadata` (see the watchdog note below for why those differ).
        onStart?: (durationMs: number | null) => void,
        slice: PlaySlice = FULL_CLIP,
    ): Promise<void> {
        const el = this.ensureElement();
        if (!el) return Promise.resolve();

        return new Promise<void>((resolve) => {
            let watchdog: ReturnType<typeof setTimeout> | null = null;
            // A trimmed end (slice.endSec): the timer that pauses the clip there, since an
            // element has no "stop at" of its own.
            let endTimer: ReturnType<typeof setTimeout> | null = null;
            let settled = false;
            const cleanup = () => {
                if (settled) return;
                settled = true;
                if (watchdog !== null) {
                    clearTimeout(watchdog);
                    watchdog = null;
                }
                if (endTimer !== null) {
                    clearTimeout(endTimer);
                    endTimer = null;
                }
                // Only touch the SHARED element if this utterance still owns it.
                // A newer speak() may already have installed its own handlers on
                // it, and clearing those would strip the live utterance of its
                // end/error callbacks — leaving that promise to hang until its
                // own watchdog fired.
                if (myGeneration === this.generation) {
                    el.onended = null;
                    el.onerror = null;
                    el.onplaying = null;
                    this.elementPlaying = false;
                    this.elementCleanup = null;
                }
                resolve();
            };
            this.elementCleanup = cleanup;

            el.onended = cleanup;
            // Resolve (never reject) on error: a decode/network failure must not
            // hang the caller's "playing" indicator.
            el.onerror = cleanup;
            // The watchdog starts generous and tightens to the clip's REMAINING
            // length once sound is actually coming out — on `playing`, not on
            // `loadedmetadata`. Metadata for a blob URL lands almost instantly, but
            // audible playback can start much later (the output device waking up,
            // iOS activating its audio session on the first word of a run). Timing
            // from metadata let the watchdog resolve while the word was still
            // playing, so a sequenced caller (the acp pack autoplay's gap) started
            // the next word early and cut this one off.
            // A trimmed start is a seek. Set right after `src` below (the spec's default
            // playback start position), and again once metadata lands for engines that drop
            // an early seek — at worst a few ms of the lead silence play first.
            el.onloadedmetadata = slice.startSec > 0
                ? () => {
                    if (el.currentTime < slice.startSec) {
                        try { el.currentTime = slice.startSec; } catch { /* not seekable */ }
                    }
                }
                : null;
            let startReported = false;
            el.onplaying = () => {
                if (settled) return;
                // Where this playback will stop: the trimmed end, or the clip's own end.
                const stopAtSec = slice.endSec ?? (Number.isFinite(el.duration) ? el.duration : null);
                const fromSec = Math.max(el.currentTime, slice.startSec);
                const remainingMs = stopAtSec === null ? null : Math.max(0, (stopAtSec - fromSec) * 1000);
                if (!startReported) {
                    startReported = true;
                    onStart?.(remainingMs);
                }
                if (remainingMs === null) return;
                if (slice.endSec !== null) {
                    // Stop at the trimmed end. pause() fires no 'ended', so settle by hand.
                    if (endTimer !== null) clearTimeout(endTimer);
                    endTimer = setTimeout(() => {
                        if (myGeneration === this.generation) el.pause();
                        cleanup();
                    }, Math.ceil(remainingMs));
                }
                if (watchdog !== null) clearTimeout(watchdog);
                watchdog = setTimeout(cleanup, Math.ceil(remainingMs) + 750);
            };

            this.elementPlaying = true;
            el.muted = false;
            el.src = url;
            try {
                el.currentTime = slice.startSec;
            } catch {
                // Not seekable yet — harmless, a fresh src starts at 0 anyway.
            }
            // Fallback watchdog for the case where playback never starts (the
            // element can stall silently on iOS when the tab loses audio focus).
            watchdog = setTimeout(cleanup, 15000);

            const p = el.play();
            if (p && typeof p.then === 'function') {
                p.catch(() => cleanup());
            }
        });
    }

    /** 'media' playback. Resolves when the clip ends or the watchdog fires. */
    private async playViaWebAudio(
        buffer: AudioBuffer,
        myGeneration: number,
        onStart?: (durationMs: number | null) => void,
        slice: PlaySlice = FULL_CLIP,
    ): Promise<void> {
        const ctx = this.ensureContext();
        if (!ctx) return;

        // The context can be suspended here for two different reasons: the
        // gesture-unlock hasn't fired yet (an autoplay before the user's first
        // tap), or the OS interrupted us and unlock() has not yet had a gesture
        // to repair it. AWAIT the resume rather than firing and forgetting: on
        // desktop and Android it is granted and this call recovers itself, which
        // is the difference between "audio came back" and "audio is dead until
        // the next tap". iOS rejects it outside a gesture, and there we resolve
        // with no audio rather than scheduling a source into a context that will
        // never run it — whose onended never fires and would hang the caller.
        if (!isContextRunning(ctx)) {
            // Bounded: a browser may leave resume() PENDING instead of rejecting it, which
            // would hold the caller's "playing" indicator on forever.
            let resumeTimer: ReturnType<typeof setTimeout> | undefined;
            try {
                await Promise.race([
                    ctx.resume(),
                    new Promise<void>((resolve) => {
                        resumeTimer = setTimeout(resolve, CloudTTSProvider.RESUME_TIMEOUT_MS);
                    }),
                ]);
            } catch {
                // Refused. unlock() retries on the next pointerdown.
            } finally {
                clearTimeout(resumeTimer);
            }
            if (!isContextRunning(ctx)) return;
            // The await above is a fresh cancellation window — a newer speak()
            // or a cancel() may have landed while we waited on the OS.
            if (myGeneration !== this.generation) return;
        }

        const source = ctx.createBufferSource();
        // Always 1.0×: playbackRate resamples and would shift pitch (see class
        // doc). The decoded buffer is played exactly as synthesized.
        source.buffer = buffer;
        source.connect(ctx.destination);
        this.currentSource = source;

        // Playback length of the buffer we're about to start — the real
        // wall-clock duration, used to size the watchdog below.
        // (The trimmed slice when TTSRequest.trimSilence asked for one.)
        const playbackSeconds = Math.max(0, (slice.endSec ?? buffer.duration) - slice.startSec);

        return new Promise<void>((resolve) => {
            // Watchdog handle so we can clear it once onended fires normally.
            let watchdog: ReturnType<typeof setTimeout> | null = null;
            const cleanup = () => {
                source.onended = null;
                if (watchdog !== null) {
                    clearTimeout(watchdog);
                    watchdog = null;
                }
                if (this.currentSource === source) this.currentSource = null;
            };
            // Fires both on natural end and when cancel() calls source.stop().
            source.onended = () => {
                cleanup();
                resolve();
            };
            // Context-clock time the clip will have finished by. The watchdog below
            // runs on the WALL clock, which can run ahead of the context's: a context
            // that is 'running' may still not be advancing while its output device
            // wakes up. See the watchdog for how this is used.
            const startedAtContextTime = ctx.currentTime;
            const endsAtContextTime = startedAtContextTime + playbackSeconds;
            try {
                source.start(0, slice.startSec, playbackSeconds);
                // TTSRequest.onStart: the source is scheduled at "now" on a running context.
                onStart?.(playbackSeconds * 1000);
            } catch {
                // start() can throw if the node is in a bad state — resolve so
                // the caller isn't left hanging.
                cleanup();
                resolve();
            }
            // Safety watchdog: onended is NOT guaranteed to fire — if the
            // AudioContext is suspended mid-playback (mobile backgrounding, an
            // incoming call, the iOS ring/silent switch, or the tab losing audio
            // focus) the source stops without ever firing onended, hanging this
            // promise forever and leaving the caller's "playing" indicator stuck
            // on. Resolve shortly after the clip's own duration so the promise
            // always settles. Margin covers scheduling/decoding slop.
            //
            // The wall-clock deadline alone is wrong when playback starts late: a
            // context that is running but whose clock stalled while the output device
            // woke up has not finished the clip by then, and stopping it would cut
            // the word short (and let a sequenced caller start the next word early).
            // So when the deadline hits and the context is still running and its
            // clock has not reached the clip's end, re-arm for the remaining time.
            // Bounded: only a few re-arms, so a clock that never advances still settles.
            const MAX_REARMS = 3;
            let rearms = 0;
            const onDeadline = () => {
                const remainingSec = endsAtContextTime - ctx.currentTime;
                // One re-arm covers a slow output device. A clock that still has not moved
                // at all is a frozen context: stop waiting, and let the next tap replace it.
                const frozen = isContextRunning(ctx) && rearms > 0
                    && ctx.currentTime === startedAtContextTime;
                if (frozen) this.frozenCtx = ctx;
                if (!frozen && isContextRunning(ctx) && remainingSec > 0.05 && rearms < MAX_REARMS) {
                    rearms += 1;
                    watchdog = setTimeout(onDeadline, Math.ceil(remainingSec * 1000) + 750);
                    return;
                }
                // Stop the (possibly still-scheduled) source so a resumed context
                // can't replay it after we've resolved.
                try {
                    if (this.currentSource === source) source.stop();
                } catch {
                    // already stopped / ended
                }
                cleanup();
                resolve();
            };
            watchdog = setTimeout(onDeadline, Math.ceil(playbackSeconds * 1000) + 750);
        });
    }

    cancel(): void {
        // Bump the generation so any in-flight speak() awaiting its fetch
        // will see the mismatch when it resumes and skip playback.
        this.generation++;
        if (this.currentSource) {
            try {
                // stop() fires onended on the source, which resolves the live
                // speak()'s promise via its handler. Guard against double-stop
                // throwing on an already-finished node.
                this.currentSource.stop();
            } catch {
                // already stopped / ended
            }
            this.currentSource = null;
        }
        if (this.elementPlaying && this.audioEl) {
            this.elementPlaying = false;
            try {
                this.audioEl.pause();
            } catch {
                // already paused / never started
            }
            // pause() does NOT fire 'ended', so settle the live utterance's
            // promise by hand — otherwise its caller waits out the watchdog.
            // Runs after the generation bump above, so cleanup's ownership check
            // correctly sees the element as no longer its own.
            const settle = this.elementCleanup;
            this.elementCleanup = null;
            if (settle) settle();
        }
    }

    /**
     * Fire-and-forget: warm the caches for (text, lang) so a later `speak()`
     * resolves without a network round-trip. Warms the ACTIVE route's derived
     * cache — the shared blob underneath serves the other route too, so a route
     * switch still avoids the wire. Errors are swallowed (and the entry evicted)
     * so failures here never surface — the next real `speak()` re-fetches or
     * falls back.
     *
     * Server-side cache is pre-warmed by the working-loop / mark endpoints
     * before the response reaches us, so this fetch is the cheap follow-up
     * that pulls bytes across the wire.
     */
    prefetch(
        text: string,
        lang: string,
        pronunciation?: string | null,
        voice?: TTSVoice,
        // The coming speak() will pass TTSRequest.trimSilence: analyze the clip's silence now
        // too, so that speak() does not wait on a decode.
        analyzeSilence = false,
    ): void {
        if (!text) return;
        // Arm the gesture-unlock listener as early as possible — prefetch fires
        // during deck load, well before the first speak(), giving the user's
        // very first tap a chance to prime both sinks.
        this.ensureUnlockListener();
        const args: SynthArgs = { text, lang, pronunciation, voice };
        const key = this.bufferKey(args);
        const warm: Promise<unknown> = this.effectiveRoute === 'passthrough'
            ? this.getOrCreateUrl(key, args)
            : this.getOrDecodeBuffer(key, args);
        warm.catch(() => {
            // already evicted by the failing cache layer
        });
        if (analyzeSilence) void this.getSoundBounds(key, args);
    }

    /**
     * Canonical cache key for a (text, lang, pinyin, voice) tuple. Normalizes the
     * language to its short code and trims pinyin so prefetch() and speak() land
     * on the same slot regardless of whitespace or null-vs-undefined. Shared by
     * all three caches so they stay aligned.
     *
     * ⚠️ **The voice belongs in the key.** Without it two NPCs saying the same line share one
     * cached clip, and whoever speaks second is voiced by whoever spoke first — a bug that
     * only shows up on the *second* utterance and looks like the voice feature not working at
     * all. 'default' is spelled out rather than elided so a key can be read without knowing
     * which role is the default.
     */
    private bufferKey(args: SynthArgs): string {
        const shortLang = args.lang.split('-')[0];
        const normalizedPinyin = (args.pronunciation || '').trim();
        return `${shortLang}:${args.voice ?? 'default'}:${args.text}:${normalizedPinyin}`;
    }

    /**
     * The one network path. Everything else derives from this Blob, so a word is
     * fetched at most once per session no matter how the route changes.
     */
    private getOrFetchBlob(key: string, args: SynthArgs): Promise<Blob> {
        const cached = this.blobCache.get(key);
        if (cached) return cached;

        const { text, stamp } = args;
        // Server expects short language code (e.g. 'zh'); strip BCP-47 region.
        const shortLang = args.lang.split('-')[0];
        const normalizedPinyin = (args.pronunciation || '').trim();

        // One POST. Split out so the retry below can re-issue it with a fresh token.
        const post = (): Promise<Response> => {
            const token = this.getToken();
            return fetch(`${API_BASE_URL}/api/tts/synthesize`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                credentials: 'include',
                body: JSON.stringify({
                    text,
                    language: shortLang,
                    // Server uses this as both a cache-key component and an SSML
                    // phoneme hint to Google so the audio matches the displayed pinyin.
                    pronunciation: normalizedPinyin || undefined,
                    // Which voice within the language. Omitted for 'default' so the request
                    // body stays byte-identical to what every flashcard call site sends.
                    ...(args.voice && args.voice !== 'default' ? { voice: args.voice } : {}),
                    // Only ever sent as `false`, and only by a caller whose text is not a
                    // headword — see TTSRequest.stamp. Omitted otherwise so the request body
                    // is byte-identical to what every existing call site sends.
                    ...(stamp === false ? { stamp: false } : {}),
                }),
            });
        };

        const promise = (async (): Promise<Blob> => {
            // ONE retry for a transient failure before the error reaches useTTS — whose
            // catch swaps in the browser voice, so a single dropped request used to make
            // one word of a narrated acp pack come out in a different voice. Transient =
            // a network error (fetch rejected) or a 5xx (e.g. a Google hiccup on a cold
            // synth). NOT retried: 4xx — a bad request, auth failure or 429 rate limit
            // will not succeed on an immediate second try, and retrying a 429 only digs
            // the hole deeper.
            const firstTry = await post().catch(() => null); // null = network error
            const res = firstTry && firstTry.status < 500
                ? firstTry
                : await new Promise((resolve) => setTimeout(resolve, CloudTTSProvider.RETRY_DELAY_MS))
                    .then(post); // the retry's own network error propagates as-is
            if (!res.ok) {
                throw new Error(`TTS server error: ${res.status}`);
            }
            return await res.blob();
        })();

        // On failure, drop the cache entry so the next call can retry.
        promise.catch(() => this.blobCache.delete(key));
        this.blobCache.set(key, promise);
        return promise;
    }

    /** Derived cache for the 'media' sink: decoded PCM. */
    private getOrDecodeBuffer(key: string, args: SynthArgs): Promise<AudioBuffer> {
        const cached = this.bufferCache.get(key);
        if (cached) return cached;

        const promise = (async (): Promise<AudioBuffer> => {
            const ctx = this.ensureContext();
            if (!ctx) throw new Error('Web Audio unavailable');
            const blob = await this.getOrFetchBlob(key, args);
            // .arrayBuffer() hands out a fresh copy, so decodeAudioData detaching
            // it leaves the cached Blob intact for the other sink.
            return await this.decode(ctx, await blob.arrayBuffer());
        })();

        promise.catch(() => this.bufferCache.delete(key));
        this.bufferCache.set(key, promise);
        return promise;
    }

    /** Derived cache for the 'passthrough' sink: object URLs, capped + revoked. */
    private async getOrCreateUrl(key: string, args: SynthArgs): Promise<string> {
        const cached = this.urlCache.get(key);
        if (cached) return cached;

        const blob = await this.getOrFetchBlob(key, args);
        // Re-check after the await: a concurrent call may have won the race, and
        // minting a second URL for the same key would leak the first.
        const raced = this.urlCache.get(key);
        if (raced) return raced;

        const url = URL.createObjectURL(blob);
        this.urlCache.set(key, url);
        this.evictOldestUrls();
        return url;
    }

    /**
     * Keep the URL cache bounded. Object URLs pin their Blob for the life of the
     * document unless revoked, so an unbounded map is a real (if slow) leak in a
     * long study session. Map iteration is insertion-ordered, so the first key is
     * the oldest.
     */
    private evictOldestUrls(): void {
        while (this.urlCache.size > CloudTTSProvider.MAX_CACHED_URLS) {
            const oldest = this.urlCache.keys().next();
            if (oldest.done) return;
            const url = this.urlCache.get(oldest.value);
            this.urlCache.delete(oldest.value);
            if (url) URL.revokeObjectURL(url);
        }
    }

    /**
     * Decode compressed audio bytes to an AudioBuffer. Wraps decodeAudioData to
     * support both the modern promise form and the legacy callback form (older
     * Safari/WebKit only implements the callback signature).
     */
    private decode(ctx: AudioContext, data: ArrayBuffer): Promise<AudioBuffer> {
        return new Promise<AudioBuffer>((resolve, reject) => {
            const maybePromise = ctx.decodeAudioData(data, resolve, reject);
            if (maybePromise && typeof maybePromise.then === 'function') {
                maybePromise.then(resolve, reject);
            }
        });
    }
}
