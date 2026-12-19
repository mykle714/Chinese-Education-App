import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "../../AuthContext";
import { useTestingFeatures } from "../../hooks/useTestingFeatures";
import { fetchLanguageSummary, markBankingSeen } from "../minutePointsSync";
import { planBankingRun, sampleBankingRun, type BankingFrame, type BankingPlan } from "./bankingAnimation";
import { readBankingAlwaysPlay } from "./bankingAlwaysPlay";
import { acquireStickerSceneLock } from "../../stickers/stickerSceneLock";

/**
 * DailyBankingContext — owns the ONE running instance of the td daily banking animation
 * (docs/DAILY_MINUTE_BANKING.md § 5) and hands its frames to the three views that draw
 * it: a header flame (`MinutePointsFireBadge`, when the host's header has one), the profile picture
 * (`BankingAvatarButton`) and the ember overlay (`BankingEmbers`).
 *
 * ── WHY A CONTEXT ────────────────────────────────────────────────────────────────────
 * The embers leave the minute bank on td's platform floor (TowerBankPrint, the `flame`
 * anchor; td's header has had no flame since 2026-12-18), the avatar lives in the `trailingContent` that
 * DeckTowerPage passes (DeckTowerAvatar), and the embers in a portal — siblings with no
 * shared parent below PageHeader. DeckTowerPage mounts `DailyBankingProvider` around its
 * screen; anywhere else there is no provider, `useBankingFrame()` returns null, and the
 * badge is unchanged. (The old Home page carried the run until 2026-11-04.)
 *
 * ── THE OPT-OUT BOUNDARY ─────────────────────────────────────────────────────────────
 * The tower's flp sessions mount INSIDE the td tree (parked ones on arrival, clipped
 * away), each with its own PageHeader flame. Under the provider those flames would draw
 * the run and — the last to mount wins — steal the `flame` anchor, aiming the embers at
 * an invisible badge. DeckTowerPage wraps them in `DailyBankingOptOut`, which re-provides
 * "no provider" to its subtree.
 * The run reads yesterday's figures from the server summary, not from `useMinutePoints`
 * (the live clock knows only today).
 *
 * ── WHY AN EXTERNAL STORE, NOT STATE ─────────────────────────────────────────────────
 * The run is driven by requestAnimationFrame. Holding the frame in the provider's state
 * would re-render the whole Deck Tower page (scene, pawns and all) 60 times a second
 * for up to ~5.5s.
 * Instead the frame sits in a tiny store and only the three leaf subscribers re-render,
 * via `useSyncExternalStore`. The context value itself never changes identity.
 *
 * LAYER: client state. Server calls go through `minutePointsSync`
 * (`fetchLanguageSummary`, `markBankingSeen`).
 */

type Listener = () => void;

/** Minimal observable holding the current frame (null = no run on screen). */
interface FrameStore {
    subscribe: (listener: Listener) => () => void;
    getSnapshot: () => BankingFrame | null;
    set: (frame: BankingFrame | null) => void;
}

function createFrameStore(): FrameStore {
    let frame: BankingFrame | null = null;
    const listeners = new Set<Listener>();
    return {
        subscribe: (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        getSnapshot: () => frame,
        set: (next) => {
            frame = next;
            listeners.forEach((l) => l());
        },
    };
}

/** The two on-screen points embers fly between. Filled by the views' refs. */
export type BankingAnchor = "flame" | "avatar";

interface DailyBankingContextValue {
    store: FrameStore;
    anchors: Record<BankingAnchor, { current: Element | null }>;
}

const DailyBankingContext = createContext<DailyBankingContextValue | null>(null);

/** Used when no provider is mounted: a store that is always empty and never notifies. */
const EMPTY_STORE: FrameStore = {
    subscribe: () => () => {},
    getSnapshot: () => null,
    set: () => {},
};

/**
 * A rAF gap longer than this is treated as the tab having been hidden (rAF stops while
 * it is), and the run's clock is shifted forward by the gap — so a backgrounded tab
 * PAUSES the animation rather than jumping to its end on return.
 */
const MAX_FRAME_GAP_MS = 100;

/**
 * Fetch the summary, decide whether today's run is owed, and if so play it. Lives in
 * the provider so exactly one instance runs per td mount. The run outlives the header:
 * diving into a study unmounts td's header, and the run keeps its clock and finishes
 * unseen (the embers draw nothing once an anchor is gone; it is already stamped seen).
 *
 * ── TWO STEPS: THE PLAN, THEN THE CLOCK ──────────────────────────────────────────────
 * 1. The PLAN is fetched as soon as the learner is known — even while `held` (td's launch
 *    or home screen covers the header). An owed run puts its OPENING frame (yesterday's
 *    figure on a full flame) in the store right away and holds it there. So the header's
 *    flame is the run's flame from its first paint, and does not paint today's live flame
 *    first and then snap to yesterday's once the summary answers (user, 2026-12-13).
 * 2. The CLOCK starts once released. Only then is the run stamped seen
 *    (`markBankingSeen`), so a run that is never uncovered is never lost for the day.
 */
function useDailyBankingRun(store: FrameStore, held: boolean): void {
    const { user, token } = useAuth();
    // "Always play" is honoured only while testing features are on (useTestingFeatures).
    const testingFeatures = useTestingFeatures();
    const language = user?.selectedLanguage || "zh";

    // The legacy summary fetch takes a token; read it from a ref so a silent refresh
    // never re-runs the effect below (CLAUDE.md "Never reload on token refresh").
    const tokenRef = useRef(token);
    useEffect(() => { tokenRef.current = token; }, [token]);

    // The owed run's plan, or null (none owed, or the summary has not answered yet).
    const [plan, setPlan] = useState<BankingPlan | null>(null);
    // The plan whose clock has started, so a later hold/release never replays it.
    const startedPlanRef = useRef<BankingPlan | null>(null);

    // Step 1 — THE PLAN. Not gated on `held`: see TWO STEPS above.
    useEffect(() => {
        if (!user?.id) return;
        let cancelled = false;

        (async () => {
            const summary = await fetchLanguageSummary(language, tokenRef.current);
            // The server owns "owed today?" — it compares the streak dates, the client
            // never does. The one override is the feature-tester "always play" toggle (§ 8),
            // honored only on a feature-tester account so a stale localStorage key on a shared
            // device cannot affect a learner. A zero yesterday never plays either way
            // (Q11a): there is nothing to drain.
            const forced = testingFeatures && readBankingAlwaysPlay();
            if (cancelled || !summary || summary.yesterdayMinutes <= 0) return;
            if (!summary.bankingPending && !forced) return;

            const next = planBankingRun(summary.yesterdayMinutes, summary.todayMinutes);
            // Show the opening frame now, frozen until the clock starts (step 2).
            store.set(sampleBankingRun(next, 0));
            setPlan(next);
        })();

        return () => {
            cancelled = true;
            setPlan(null);
            store.set(null);
        };
        // Stable identities only: user id + language. A language switch re-checks, and
        // replays for the other language if its run is owed (Q3).
    }, [user?.id, testingFeatures, language, store]);

    // Step 2 — THE CLOCK. Waits while held (td's launch screen or home screen is up —
    // docs/LAUNCH_SCREEN.md, docs/HOME_SCREEN.md § "What waits"): the run is stamped seen as
    // it starts, so starting it unseen would lose it for the day.
    useEffect(() => {
        if (!plan || held || startedPlanRef.current === plan) return;
        startedPlanRef.current = plan;
        let cancelled = false;
        let rafId = 0;

        // Mark it seen at the START (§ 5): a tab closed mid-run must not replay the
        // run on another device. Fire-and-forget — the run is presentational, so a
        // failed stamp only means it may play once more; it is never worth blocking on.
        markBankingSeen(language).catch((err) => {
            console.warn("[daily-banking] failed to mark the run seen", err);
        });

        // The run locks the sticker scene while it plays (docs/CALENDAR_STICKERS.md § 3a).
        const releaseStickerLock = acquireStickerSceneLock();
        let lockReleased = false;
        const releaseLockOnce = () => {
            if (lockReleased) return;
            lockReleased = true;
            releaseStickerLock();
        };

        let elapsed = 0;
        let last = performance.now();
        const step = (now: number) => {
            if (cancelled) return;
            const gap = now - last;
            last = now;
            // Advance by the real frame time, except across a hidden-tab gap.
            elapsed += gap > MAX_FRAME_GAP_MS ? 0 : gap;
            const frame = sampleBankingRun(plan, elapsed);
            if (frame.done) {
                // Hand back to the live badge / plain avatar.
                store.set(null);
                releaseLockOnce();
                return;
            }
            store.set(frame);
            rafId = requestAnimationFrame(step);
        };
        // The opening frame is already in the store (step 1); the first tick advances it.
        rafId = requestAnimationFrame(step);

        return () => {
            cancelled = true;
            cancelAnimationFrame(rafId);
            store.set(null);
            releaseLockOnce();
        };
        // `language` is read only for the stamp; a language switch replaces `plan` (step 1).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [plan, held, store]);
}

/**
 * Mounted by DeckTowerPage around its screen. Only td plays the banking run.
 * `held`: the run waits (td's launch screen or home screen covers the header); it starts once released.
 */
export function DailyBankingProvider({ children, held = false }: { children: React.ReactNode; held?: boolean }) {
    const value = useMemo<DailyBankingContextValue>(
        () => ({ store: createFrameStore(), anchors: { flame: { current: null }, avatar: { current: null } } }),
        []
    );
    useDailyBankingRun(value.store, held);
    return <DailyBankingContext.Provider value={value}>{children}</DailyBankingContext.Provider>;
}

/**
 * Hides any provider above it, so the flames inside its subtree draw the live readout and
 * never register as an anchor. Wraps td's study sessions (see THE OPT-OUT BOUNDARY).
 */
export function DailyBankingOptOut({ children }: { children: React.ReactNode }) {
    return <DailyBankingContext.Provider value={null}>{children}</DailyBankingContext.Provider>;
}

/** The current banking frame, or null when no run is playing (or there is no provider). */
export function useBankingFrame(): BankingFrame | null {
    const store = useContext(DailyBankingContext)?.store ?? EMPTY_STORE;
    return useSyncExternalStore(store.subscribe, store.getSnapshot);
}

/**
 * A callback ref that registers an element as one end of the ember path. Returns a
 * harmless no-op ref outside a provider so callers need no branch.
 */
export function useBankingAnchorRef(anchor: BankingAnchor): (node: Element | null) => void {
    const ctx = useContext(DailyBankingContext);
    return useCallback(
        (node: Element | null) => {
            if (ctx) ctx.anchors[anchor].current = node;
        },
        [ctx, anchor]
    );
}

/** Read access to both anchors, for the overlay that flies between them. */
export function useBankingAnchors(): DailyBankingContextValue["anchors"] | null {
    return useContext(DailyBankingContext)?.anchors ?? null;
}
