import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

/**
 * The live audio route `unlock()` reads (via `readTTSSettings`). Mutable so a test can
 * switch to 'media'; reset to the app default ('passthrough') before each test.
 */
let mockRoute: 'passthrough' | 'media' = 'passthrough';
/** The live autoplay flag; false = Mute. Reset to on before each test. */
let mockAutoplay = true;
// playbackRoute is the REAL implementation (the rule under test in the Mute case below);
// only the stored settings are faked.
vi.mock('../hooks/useTTSSettings', async (importOriginal) => ({
    playbackRoute: (await importOriginal<typeof import('../hooks/useTTSSettings')>()).playbackRoute,
    readTTSSettings: () => ({ autoplay: mockAutoplay, route: mockRoute, voice: 'female' }),
}));

/**
 * Regression tests for the "audio dies until I restart the app" bug.
 *
 * The failure (fixed 2026-08-28): iOS suspends the shared AudioContext whenever
 * it takes audio focus — an incoming call, an app switch, the screen locking —
 * and never resumes it on its own. `CloudTTSProvider` held a one-way
 * `audioUnlocked` flag AND registered its gesture listener with `{ once: true }`,
 * so after the session's first tap there was no path left that could ever call
 * `resume()` from inside a gesture, which is the only place WebKit accepts it.
 * Narration went permanently silent while game sound effects — which re-resume
 * on every tap — kept working.
 *
 * These tests pin the three properties that make recovery possible. They assert
 * REPEATABILITY, not iOS behavior, which no headless test can reach:
 *   1. the gesture listener is persistent, not one-shot;
 *   2. unlock() resumes a context that has gone un-running mid-session;
 *   3. a refused element play() does not latch, so a later gesture retries.
 * A context that claims 'running' with a stopped clock is replaced on a gesture, and no
 * playback promise hangs on it or on a resume() that never settles.
 * Plus the media-route rule: no media element is ever played there (iOS would pause the
 * user's music), and the audio session is declared 'ambient'.
 *
 * Covers: src/services/tts/CloudTTSProvider.ts → unlock, unlockContext, isContextFrozen,
 * playViaWebAudio, unlockElement, ensureUnlockListener. Documented in docs/AUDIO_PLAYBACK.md § 5.
 */

type Listener = (ev?: unknown) => void;

/** Minimal AudioContext double: only what unlockContext/ensureContext touch. */
class FakeAudioContext {
    // Starts suspended, exactly as a context constructed outside a gesture does.
    state = 'suspended';
    sampleRate = 48000;
    /** Never advances by itself: a test moves it to model a healthy clock. */
    currentTime = 0;
    closed = false;
    destination = {};
    resumeCalls = 0;
    /** Flip false to model WebKit refusing a resume outside a gesture. */
    resumeAllowed = true;

    resume(): Promise<void> {
        this.resumeCalls += 1;
        if (!this.resumeAllowed) return Promise.reject(new Error('refused'));
        this.state = 'running';
        return Promise.resolve();
    }
    close(): Promise<void> { this.closed = true; this.state = 'closed'; return Promise.resolve(); }
    createBuffer() { return { duration: 0 }; }
    createBufferSource() {
        return { buffer: null, connect() { }, start() { }, stop() { }, onended: null };
    }
}

/**
 * Controls whether the NEXT-constructed element's play() resolves. The provider
 * creates its element lazily inside unlock(), so a test that needs the first
 * attempt refused has to set this before it, not on the instance after.
 */
let playResolves = true;

/** Minimal HTMLAudioElement double. Refusal models an autoplay-policy block. */
class FakeAudio {
    src = '';
    muted = false;
    playCalls = 0;
    playResolves = playResolves;
    play(): Promise<void> {
        this.playCalls += 1;
        return this.playResolves ? Promise.resolve() : Promise.reject(new Error('refused'));
    }
    pause() { }
    load() { }
    removeAttribute() { }
}

interface Registration { type: string; handler: Listener; options?: AddEventListenerOptions }

let registrations: Registration[] = [];
let contexts: FakeAudioContext[] = [];
let elements: FakeAudio[] = [];

/** Let queued promise callbacks (resume/play continuations) run. */
const flush = () => new Promise<void>(resolve => setTimeout(resolve, 0));

/** Fire every registered listener of a type, honoring `{ once: true }` removal. */
function dispatch(type: string): void {
    for (const reg of [...registrations]) {
        if (reg.type !== type) continue;
        reg.handler();
        if (reg.options?.once) registrations = registrations.filter(r => r !== reg);
    }
}

const g = globalThis as Record<string, unknown>;

beforeEach(() => {
    registrations = [];
    contexts = [];
    elements = [];
    playResolves = true;
    mockRoute = 'passthrough';
    mockAutoplay = true;
    const target = {
        addEventListener(type: string, handler: Listener, options?: AddEventListenerOptions) {
            registrations.push({ type, handler, options });
        },
        removeEventListener(type: string, handler: Listener) {
            registrations = registrations.filter(r => !(r.type === type && r.handler === handler));
        },
    };
    g.window = {
        ...target,
        AudioContext: function () { const c = new FakeAudioContext(); contexts.push(c); return c; },
        Audio: function () { const a = new FakeAudio(); elements.push(a); return a; },
    };
    g.document = { ...target, visibilityState: 'visible' };
    g.AudioContext = (g.window as { AudioContext: unknown }).AudioContext;
    g.Audio = (g.window as { Audio: unknown }).Audio;
});

afterEach(() => {
    delete g.window;
    delete g.document;
    delete g.AudioContext;
    delete g.Audio;
});

/**
 * A fresh provider per test. All the unlock state we exercise is per-INSTANCE
 * (`unlockListenerInstalled`, `elementActivated`, `audioCtx`), so a new object is
 * a clean session; the module itself needs no reset.
 */
async function makeProvider() {
    const { CloudTTSProvider } = await import('../services/tts/CloudTTSProvider');
    return new CloudTTSProvider() as unknown as { unlock(): void };
}

/** Play a 1 s clip straight on the media sink, skipping the fetch + decode. */
function playClip(provider: unknown): Promise<void> {
    return (provider as {
        playViaWebAudio(buffer: { duration: number }, generation: number): Promise<void>;
    }).playViaWebAudio({ duration: 1 }, 0);
}

describe('CloudTTSProvider gesture unlock', () => {
    it('keeps the pointerdown listener registered after the first gesture', async () => {
        const provider = await makeProvider();
        provider.unlock();

        const before = registrations.filter(r => r.type === 'pointerdown');
        expect(before).toHaveLength(1);
        // The bug: `{ once: true }` here spent the session's only recovery on
        // whatever the user happened to tap first.
        expect(before[0].options?.once).toBeFalsy();

        dispatch('pointerdown');
        expect(registrations.filter(r => r.type === 'pointerdown')).toHaveLength(1);
    });

    it('resumes a context that was suspended AFTER a successful unlock', async () => {
        const provider = await makeProvider();
        provider.unlock();
        await flush();

        const ctx = contexts[0];
        expect(ctx.state).toBe('running');
        const resumesAfterFirstUnlock = ctx.resumeCalls;

        // The OS takes audio focus. WebKit's fourth state, absent from the DOM
        // `AudioContextState` union — a `!== 'suspended'` check would miss it.
        ctx.state = 'interrupted';

        // The user taps. Under the old latch this call did nothing at all.
        dispatch('pointerdown');
        await flush();

        expect(ctx.resumeCalls).toBeGreaterThan(resumesAfterFirstUnlock);
        expect(ctx.state).toBe('running');
    });

    it('costs no resume() call when the context is already running', async () => {
        const provider = await makeProvider();
        provider.unlock();
        await flush();
        const ctx = contexts[0];
        const settled = ctx.resumeCalls;

        // The common case: hundreds of taps through a healthy session.
        dispatch('pointerdown');
        dispatch('pointerdown');
        await flush();

        expect(ctx.resumeCalls).toBe(settled);
    });

    it('replaces a context that claims to run while its clock stands still', async () => {
        vi.useFakeTimers();
        try {
            const provider = await makeProvider();
            provider.unlock();
            dispatch('pointerdown'); // first clock reading
            vi.advanceTimersByTime(5000);
            contexts[0].currentTime = 5; // healthy: the clock moved
            dispatch('pointerdown');
            expect(contexts).toHaveLength(1);

            vi.advanceTimersByTime(5000); // frozen: it did not
            dispatch('pointerdown');
            expect(contexts).toHaveLength(2);
            expect(contexts[0].closed).toBe(true);
            expect(contexts[1].state).toBe('running');
        } finally {
            vi.useRealTimers();
        }
    });

    it('settles a clip on a frozen context after one re-arm, and the next tap replaces it', async () => {
        vi.useFakeTimers();
        try {
            const provider = await makeProvider();
            provider.unlock();
            let settled = false;
            void playClip(provider).then(() => { settled = true; });
            // A 1 s clip: 1.75 s deadline + one re-arm. It used to spin for 7 s.
            await vi.advanceTimersByTimeAsync(3600);
            expect(settled).toBe(true);
            dispatch('pointerdown');
            expect(contexts).toHaveLength(2);
        } finally {
            vi.useRealTimers();
        }
    });

    it('does not hang when resume() never settles', async () => {
        vi.useFakeTimers();
        try {
            const provider = await makeProvider();
            provider.unlock();
            contexts[0].state = 'interrupted';
            contexts[0].resume = () => new Promise<void>(() => { });
            let settled = false;
            void playClip(provider).then(() => { settled = true; });
            await vi.advanceTimersByTimeAsync(1600);
            expect(settled).toBe(true);
        } finally {
            vi.useRealTimers();
        }
    });

    it('retries element priming when the browser refused the silent play()', async () => {
        // The browser blocks the first attempt — e.g. the "gesture" was a
        // synthetic event, or the tab had not been interacted with yet.
        playResolves = false;
        const provider = await makeProvider();
        provider.unlock();
        await flush();

        const el = elements[0];
        expect(el.playCalls).toBe(1);

        // A rejected play() proves nothing was activated, so the next gesture
        // must try again. The regression was recording success on ATTEMPT.
        el.playResolves = true;
        dispatch('pointerdown');
        await flush();
        expect(el.playCalls).toBe(2);

        // ...and once it succeeds the latch closes: element activation is
        // durable, so further gestures must not pay for a redundant play().
        dispatch('pointerdown');
        await flush();
        expect(el.playCalls).toBe(2);
    });

    // The 2026-11-17 bug: unlock() primed the media elements on every route, and on iOS a
    // media element's play() — even muted and silent — pauses the user's music, which is
    // exactly what media mode promises not to do.
    it('never plays a media element on the media route', async () => {
        mockRoute = 'media';
        const provider = await makeProvider();
        provider.unlock();
        dispatch('pointerdown');
        await flush();
        expect(elements.reduce((n, el) => n + el.playCalls, 0)).toBe(0);
        // The context — media mode's own sink — is still primed.
        expect(contexts[0]?.resumeCalls).toBeGreaterThan(0);
    });

    it('sets the iOS audio session to ambient on the media route, auto on passthrough', async () => {
        const audioSession = { type: 'auto' };
        const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
        Object.defineProperty(globalThis, 'navigator', { value: { audioSession }, configurable: true });
        try {
            mockRoute = 'media';
            const provider = await makeProvider();
            provider.unlock();
            expect(audioSession.type).toBe('ambient');
            mockRoute = 'passthrough';
            provider.unlock();
            expect(audioSession.type).toBe('auto');
        } finally {
            if (nav) Object.defineProperty(globalThis, 'navigator', nav);
            else delete (globalThis as Record<string, unknown>).navigator;
        }
    });

    // The 2026-12-14 bug: the chip reaches Mute from media, so Mute remembers 'media', and a
    // speaker press in Mute played on an ambient session — silent on a silenced iPhone.
    it('in Mute, primes passthrough even when media is the remembered route', async () => {
        const audioSession = { type: 'auto' };
        const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
        Object.defineProperty(globalThis, 'navigator', { value: { audioSession }, configurable: true });
        try {
            mockRoute = 'media';
            mockAutoplay = false;
            const provider = await makeProvider();
            provider.unlock();
            expect(audioSession.type).toBe('auto');
            await flush();
            expect(elements.reduce((n, el) => n + el.playCalls, 0)).toBeGreaterThan(0);
        } finally {
            if (nav) Object.defineProperty(globalThis, 'navigator', nav);
            else delete (globalThis as Record<string, unknown>).navigator;
        }
    });
});
