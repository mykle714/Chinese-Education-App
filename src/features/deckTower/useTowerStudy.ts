import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { bandMaterial, CARD_THICKNESS, frozenBobOffsetPx, type CameraView, type WorldRect } from "./iso";
import { easeDive, studyCameraView, type StudyFrame } from "./towerCamera";
import { CARD_D, CARD_W, FLOOR_Z } from "./towerPlatforms";
import type { TowerWorldId } from "./towerWorlds";
import { KEPT_DECK_CLASS } from "./keptDeck";
import { COLORS } from "../../theme/colors";
import { cardFrameHomeRect } from "../flashcards/FlashcardsLearnPage/cardFrameHomeRect";
import type { FlpTowerHost } from "../flashcards/FlashcardsLearnPage/flpTowerHost";
import { COVER_LIFT_MS, COVER_RETURN_MS, type TowerCover } from "./TowerCoverCard";

/**
 * useTowerStudy — studying the Deck Tower IN PLACE: the camera dives onto the tower's
 * top card, the flp session is laid over it, and every correct card comes off the tower
 * (docs/DECK_TOWER.md § "Studying the tower").
 *
 * Layer: page logic (feature module `src/features/deckTower`). DeckTowerPage owns the
 * scene and asks this hook for the camera, the tower's count while studying, the drop to
 * draw and the fades; this hook owns the clocks and the flp's host contract
 * (FlpTowerHost). No route change: the session is page state.
 *
 *   idle ──tap──▶ preparing ──(deal loaded + card measured)──▶ diving ──▶ uncovering ──▶ studying
 *     ▲                                                                                    │ back
 *     └──────────────────────────── climbing ◀──────────── covering ◀──────────────────────┘
 *
 *   preparing  the world's PARKED session (below) is un-parked — still invisible — and
 *              its card measured: the camera has to know where the card will be before it
 *              flies there. Waits for the session's deal if it is still loading (or was
 *              re-dealt for being stale). The platform's bob is frozen.
 *   diving     DIVE_MS, easeDive: the tower view → straight down onto the top face, which
 *              lands exactly on the measured card (towerCamera.ts). The camera dives onto
 *              the COUNT card as it stands ("N cards"); the session's cards stay hidden
 *              under it (`cardsCovered`). The page fades its tower UI out and the session's
 *              header and buttons in on `e`.
 *   uncovering the count card is handed to its own layer over the session (TowerCoverCard,
 *              `cover`), which rests a beat and slides it off the deck — uncovering the
 *              session's first card where it lay. Like taking the top card off a real deck.
 *              Skipped on an EMPTY tower (a tap on its "0 cards" imprint): there is no
 *              count card, so the session's card simply shows as the camera lands.
 *   studying   the platform is gone and the camera stands still over the top card. The
 *              tower's count is ITS OWN figure, never derived from the flp's working loop
 *              (docs/DECK_TOWER.md § "Running out of ready cards"):
 *                - a CORRECT mark on a card the learner owns takes a card off — a lent
 *                  card was never on the tower, so it takes nothing off;
 *                - an INCORRECT mark changes nothing here (the flp tucks the card back
 *                  into the deck: FlashCardSection's tuck);
 *                - undoing a correct mark on an owned card puts the card back;
 *                - a game break's cleared cards are tallied while it runs and come off
 *                  together as it ends;
 *                - the tower reaching 0 is the bottom: it stays at 0. The flp shows its
 *                  out-of-ready-cards card and goes on with lent words, or its "done for
 *                  the day" card; neither moves the tower, and the learner leaves.
 *   covering   the count card slides back onto the deck (at the session's tally), covering
 *              the session's card; skipped when the tower has run out (no top card).
 *   climbing   CLIMB_MS, the dive in reverse; then the page reconciles the tower with the
 *              server's real count (`onClimbedOut`).
 *
 * Parked sessions (docs/DECK_TOWER.md § "Studying the tower" → "Parked sessions"): each world's flp session
 * MOUNTS as soon as the page lands — every world the account has enabled, not only the one
 * on screen (`dealtWorlds`), so a tap on any world's tower finds its deal already in — and
 * stays mounted,
 * dealt and hidden, for the rest of the page's life — leaving the world does not unmount
 * it, so panning back and forth fetches nothing, and a tap dives at once onto a session
 * that is already laid out. A visit's climb-out parks it again with its working loop kept;
 * a session parked longer than PARKED_LOOP_FRESH_MS is re-dealt (remounted) on its next
 * tap instead, since cards come off cooldown meanwhile. A session parked with an EMPTY deal is
 * re-dealt on any tap the tower counts cards for, however young (`start` → `emptyButCounted`).
 * `sessions` lists them for the page.
 *
 * The platform fades (docs/DECK_TOWER.md § "Studying the tower" → "The platform fades"):
 * the page fades the whole platform out ON THE DIVE and back in on the climb
 * (`platformOpacity`, on the dive's eased `e`) — the cards float on the sky. The deck itself
 * does NOT fade: the page keeps it drawn over the fade (DeckTowerPlatform `keepDeck`), so
 * the dive still lands on the count card, it still slides off and back on, and the
 * session's own fade stays hidden under it. The camera does not follow the tower: only the
 * count changes, and `climbOut` settles the camera on the tower's real top.
 *
 * The study surface earns minute points while `studying` (the page claims it —
 * src/minutePoints/studySurface.ts).
 *
 * Depended on by: DeckTowerPage.tsx. Depends on: towerCamera.ts, TowerCoverCard.tsx (its
 * timings), flpTowerHost.ts.
 */

export type TowerStudyPhase = "idle" | "preparing" | "diving" | "uncovering" | "studying" | "covering" | "climbing";

/** The dive onto the card, and the climb back out. */
const DIVE_MS = 550;
const CLIMB_MS = 480;
/** Give up waiting for the session's card to measure after this, and dive onto the fallback frame. */
const PREPARE_TIMEOUT_MS = 5000;
/**
 * A parked session's deal is used for a tap this long after it was dealt or last studied;
 * past it, the tap re-deals (cards have come off cooldown meanwhile).
 */
const PARKED_LOOP_FRESH_MS = 5 * 60_000;
export interface TowerStudy {
    phase: TowerStudyPhase;
    /** Anything other than idle: the tower page is handed over to the session. */
    active: boolean;
    /** The world being studied. */
    world: TowerWorldId | null;
    /** The studied tower's count while active (the page draws this instead of its own). */
    cards: number;
    /** The tower count the scene stays FITTED to while active (the count at the tap). */
    fitCards: number;
    /** The camera, or null in the plain tower view (idle, preparing). */
    view: CameraView | null;
    /** The dive's position, 0 (tower view) → 1 (on the card). */
    e: number;
    /** The camera's height over the floor (the top face it looks at), world z. */
    cameraZ: number;
    /** The viewBox y on the tower's axis where the screen's middle stood at the tap — the sky's altitude, held for the whole session. */
    startMidY: number;
    /**
     * Every mounted flp session (one per dealt world), with its host contract; the one
     * being studied has `host.parked` false. `key` changes when a stale session is re-dealt
     * (the page remounts it).
     */
    sessions: TowerStudySession[];
    /** The camera is down on the card (uncovering, studying, covering): the session owns the screen. */
    cameraDown: boolean;
    /**
     * The scene's top card shows its print. Off while the count card is its own layer or
     * off the deck (uncovering → covering): the session's cards lie on a bare top then.
     */
    towerPrintShown: boolean;
    /** The count card as its own layer (TowerCoverCard), while it slides off or back on. */
    cover: TowerCover | null;
    /**
     * The studied platform's opacity: it tracks the camera — out on the dive (1 − `e`), 0
     * while down, back in on the climb.
     */
    platformOpacity: number;
    /** Start a session on `world`'s tower of `cards` cards (the stack tap). */
    start: (args: { world: TowerWorldId; cards: number; svg: SVGSVGElement; viewBox: SceneBox; startMidY: number }) => void;
}

/** A mounted flp session (see "Parked sessions" above). */
export interface TowerStudySession {
    world: TowerWorldId;
    key: string;
    host: FlpTowerHost;
}

type LoopReport = Parameters<FlpTowerHost["onLoopChange"]>[0];

/** What a session reports through, made once per world so a parked session's host is stable. */
interface WorldHandles {
    onExit: () => void;
    onMarked: FlpTowerHost["onMarked"];
    onUndone: FlpTowerHost["onUndone"];
    onGameCardCleared: () => void;
    onGameBreakChange: (up: boolean) => void;
    onLoopChange: (loop: LoopReport) => void;
    cardFrameRef: (el: HTMLDivElement | null) => void;
    setDeckHidden: (hidden: boolean) => void;
    dealAnother: () => Promise<number>;
}

/** The scene svg's viewBox (only what the screen ↔ viewBox mapping needs). */
export interface SceneBox {
    minX: number;
    minY: number;
    width: number;
}

/**
 * The session's plate-style buttons (Compare, More Info — the flp's towerPlate.ts):
 * the floor plate's slab in WHITE, per the design — its walls stepped down from white the
 * way a plate's are from its band (`bandMaterial`), so they read as light greys.
 */
export const STUDY_PLATE_TONES = bandMaterial(COLORS.white);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** World z of the top face of a tower of `cards` cards (the floor when empty). */
const topZOf = (cards: number) => FLOOR_Z + Math.max(0, cards) * CARD_THICKNESS;

/** Where the card lands when the session's own card could not be measured: centred, phone-card sized. */
function fallbackFrame(svg: SVGSVGElement, box: SceneBox): StudyFrame {
    const r = svg.getBoundingClientRect();
    const scale = r.width / box.width;
    const width = (window.innerWidth * 0.76) / scale;
    const height = (width * CARD_D) / CARD_W;
    const midY = box.minY + (window.innerHeight * 0.48 - r.top) / scale;
    return { left: box.minX + box.width / 2 - width / 2, top: midY - height / 2, width, height };
}

/** The element's screen box in the scene's viewBox units. */
function toSceneFrame(el: HTMLElement, svg: SVGSVGElement, box: SceneBox): StudyFrame | null {
    const r = cardFrameHomeRect(el);
    const s = svg.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0 || s.width <= 0) return null;
    const scale = s.width / box.width;
    return {
        left: box.minX + (r.left - s.left) / scale,
        top: box.minY + (r.top - s.top) / scale,
        width: r.width / scale,
        height: r.height / scale,
    };
}

export function useTowerStudy(opts: {
    /** Screen px per world unit of the scene's fixed view. */
    unit: number;
    /** The tower's footprint. */
    card: WorldRect;
    /**
     * The worlds whose sessions mount (parked) and deal now: every enabled world, the one
     * on screen first so its deal is requested first. Empty mounts nothing (before sign-in).
     * A world leaving the list (its goal switched off) keeps its mounted session — mounting
     * only ever adds — exactly as a world panned away from does.
     */
    dealtWorlds: readonly TowerWorldId[];
    /** The climb has ended: the tower stands at `cards` again in the tower view. */
    onClimbedOut: (world: TowerWorldId, cards: number) => void;
    /** Each world's focus switch, passed to the studied session's host (`FlpTowerHost.focused`). */
    focusedWorlds: Record<TowerWorldId, boolean>;
    /** Each world's next focus set (`FlpTowerHost.anotherSet`): its size, 0 for no offer. */
    anotherSetSizes: Record<TowerWorldId, number>;
    /** Deal it; resolves to how many cards are ready (DeckTowerPage → `dealAnotherInStudy`). */
    onDealAnother: (world: TowerWorldId) => Promise<number>;
    /**
     * Each world's off-cooldown band counts, passed to the studied session's host
     * (`FlpTowerHost.readyBandCounts`, for the hint pawn's deck-review line). Undefined until loaded.
     */
    readyBandCounts: Record<TowerWorldId, Readonly<Record<string, number>> | undefined>;
    /** Each world's next cooldown release, epoch ms or null (`FlpTowerHost.nextReadyAt`). */
    nextReadyAt: Record<TowerWorldId, number | null>;
    /** Leave the session for acp (`FlpTowerHost.onAddCards`). Stable or not: read at tap time. */
    onAddCards: () => void;
}): TowerStudy {
    const { unit, card } = opts;
    const [phase, setPhase] = useState<TowerStudyPhase>("idle");
    const [world, setWorld] = useState<TowerWorldId | null>(null);
    const [cards, setCards] = useState(0);
    const [fitCards, setFitCards] = useState(0);
    const [u, setU] = useState(0);
    const [cameraZ, setCameraZ] = useState(0);
    const [frame, setFrame] = useState<StudyFrame | null>(null);
    const [bobY, setBobY] = useState(0);
    const [startMidY, setStartMidY] = useState(0);
    const [dealReady, setDealReady] = useState(false);
    // The count card's slide (TowerCoverCard), and the card frame's screen box it lies on.
    const [coverMode, setCoverMode] = useState<TowerCover["mode"] | null>(null);
    const [coverBox, setCoverBox] = useState<TowerCover["box"] | null>(null);
    // The mounted sessions' worlds, in visit order, and each one's deal generation (bumped
    // to remount — re-deal — a stale one).
    const [mountedWorlds, setMountedWorlds] = useState<TowerWorldId[]>([]);
    const [dealKeys, setDealKeys] = useState<Partial<Record<TowerWorldId, number>>>({});

    // Read by the stable callbacks below (the flp holds them for the whole session).
    const latest = useRef({ phase, cards, cameraZ, world, u, opts });
    latest.current = { phase, cards, cameraZ, world, u, opts };
    const sceneRef = useRef<{ svg: SVGSVGElement; box: SceneBox } | null>(null);
    // Per mounted session: its last loop report, its card frame's element, and when its deal
    // was last fresh (dealt, or studied up to the climb-out).
    const loops = useRef(new Map<TowerWorldId, LoopReport>());
    const frameEls = useRef(new Map<TowerWorldId, HTMLDivElement>());
    const freshAt = useRef(new Map<TowerWorldId, number>());
    const timers = useRef<number[]>([]);
    // The game break in progress, and the cards it has cleared so far (still on the tower).
    const gameBreakUp = useRef(false);
    const gameCleared = useRef(0);
    // A game drawn on the bare ground is up: the deck is faded for it.

    const clearClocks = useCallback(() => {
        for (const t of timers.current) window.clearTimeout(t);
        timers.current = [];
    }, []);
    useEffect(() => clearClocks, [clearClocks]);

    // ── Parked sessions: mount every enabled world's as the page lands ─────────
    // Not on each world's first visit (until 2026-11-08): a deal takes a moment, and a
    // tap that beat it — the first dive after arriving, or after panning to a world for
    // the first time — waited on it with the footer already gone.
    const dealtKey = opts.dealtWorlds.join(",");
    useEffect(() => {
        const worlds = latest.current.opts.dealtWorlds;
        if (worlds.length === 0) return;
        setMountedWorlds((ws) => {
            const added = worlds.filter((w) => !ws.includes(w));
            if (added.length === 0) return ws;
            const now = Date.now();
            for (const w of added) freshAt.current.set(w, now);
            return [...ws, ...added];
        });
    // Keyed on the worlds' ids, not the array's identity (a new array every render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dealtKey]);

    // ── Start ─────────────────────────────────────────────────────────────────
    const start: TowerStudy["start"] = useCallback(
        ({ world: w, cards: n, svg, viewBox, startMidY: midY }) => {
            if (latest.current.phase !== "idle") return;
            sceneRef.current = { svg, box: viewBox };
            const now = Date.now();
            const mounted = freshAt.current.has(w);
            // A parked deal that came back EMPTY while the tower now counts cards for this
            // world is stale, however young it is: it was dealt when nothing was playable
            // (e.g. while the day's focus set was exhausted, then focus was switched off)
            // and `useWorkingLoop` never re-fetches on its own. Re-deal it rather than dive
            // into "no cards". A deal holding cards is never thrown away by this rule.
            const parked = loops.current.get(w);
            const emptyButCounted = parked !== undefined && !parked.loading && !parked.hasCard && n > 0;
            if (!mounted) {
                // Tapped before the mount effect reached it: mount it now.
                freshAt.current.set(w, now);
                setMountedWorlds((ws) => (ws.includes(w) ? ws : [...ws, w]));
            } else if (emptyButCounted || now - (freshAt.current.get(w) ?? now) > PARKED_LOOP_FRESH_MS) {
                // Parked too long, or parked empty: re-deal. The remounted session fetches its own loop.
                loops.current.delete(w);
                freshAt.current.set(w, now);
                setDealKeys((k) => ({ ...k, [w]: (k[w] ?? 0) + 1 }));
            }
            setWorld(w);
            setCards(n);
            setFitCards(n);
            setCameraZ(topZOf(n));
            setU(0);
            setFrame(null);
            setStartMidY(midY);
            setDealReady(false);
            setCoverMode(null);
            gameBreakUp.current = false;
            gameCleared.current = 0;
            setPhase("preparing");
            // A parked session already dealt dives at once; one still loading (or just
            // re-dealt) is waited for — its `onLoopChange` sets this.
            const loop = loops.current.get(w);
            setDealReady(loop !== undefined && !loop.loading);
            // The parked card is already laid out: measure it now rather than on a resize.
            measureFrameOf(w);
        },
        []
    );

    // ── The card's frame ──────────────────────────────────────────────────────
    // The studied session's card box, measured into the scene's viewBox units whenever it
    // moves or resizes (the eip sheet, the edit toolbar, its header mounting as it is
    // un-parked). The scroller is locked while a session is up, so the svg does not move
    // under it. Every mounted session reports its frame (WorldHandles `cardFrameRef`); only
    // the studied one's is measured.
    function measureFrameOf(w: TowerWorldId | null) {
        const scene = sceneRef.current;
        const el = w ? frameEls.current.get(w) : undefined;
        if (!scene || !el) return;
        const f = toSceneFrame(el, scene.svg, scene.box);
        if (f) setFrame(f);
    }
    const measureFrame = useCallback(() => measureFrameOf(latest.current.world), []);
    useEffect(() => {
        window.addEventListener("resize", measureFrame);
        return () => window.removeEventListener("resize", measureFrame);
    }, [measureFrame]);

    /**
     * Start the count card's slide (`mode`) over the card frame as it stands on screen now,
     * then go to `then` once it has played. Returns false when there is no frame to lie on.
     */
    const slideCover = useCallback((mode: TowerCover["mode"], ms: number, then: TowerStudyPhase) => {
        const w = latest.current.world;
        const el = w ? frameEls.current.get(w) : undefined;
        const r = el ? cardFrameHomeRect(el) : null;
        if (!r || r.width <= 0) return false;
        setCoverBox({ left: r.left, top: r.top, width: r.width, height: r.height });
        setCoverMode(mode);
        const t = window.setTimeout(() => {
            // One commit: the layer goes as the phase lands, so the scene's top card (or the
            // session's card) takes over in the same frame.
            setCoverMode(null);
            setPhase(then);
        }, ms);
        timers.current.push(t);
        return true;
    }, []);

    // preparing → diving, once the deal is in and the card measured (or on the timeout).
    useEffect(() => {
        if (phase !== "preparing") return;
        const begin = () => {
            const scene = sceneRef.current;
            // The bob was frozen on the tap (the page pauses it while active); aim for it.
            setBobY(frozenBobOffsetPx(scene?.svg ?? null));
            setPhase("diving");
        };
        if (dealReady && frame) {
            // The session settles its card slot over its first frames (its slot padding is
            // measured in a layout effect, the pill after it), and a move without a resize
            // never reaches the ResizeObserver — so measure once more, two frames on, then go.
            let raf = requestAnimationFrame(() => {
                raf = requestAnimationFrame(() => {
                    measureFrame();
                    begin();
                });
            });
            return () => cancelAnimationFrame(raf);
        }
        const t = window.setTimeout(() => {
            const scene = sceneRef.current;
            if (scene) setFrame((f) => f ?? fallbackFrame(scene.svg, scene.box));
            begin();
        }, PREPARE_TIMEOUT_MS);
        return () => window.clearTimeout(t);
    // `frame` changing re-runs this; the re-measure inside sets the same frame, so it settles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phase, dealReady, frame !== null]);

    // The dive and the climb: one clock each, driving `u`.
    useEffect(() => {
        if (phase !== "diving" && phase !== "climbing") return;
        const diving = phase === "diving";
        // A climb can cut a dive short: it flies back from wherever the dive had got to,
        // in proportionally less time.
        const fromU = diving ? 0 : latest.current.u;
        const ms = diving ? DIVE_MS : Math.max(1, CLIMB_MS * fromU);
        const t0 = performance.now();
        let raf = 0;
        const tick = (now: number) => {
            const k = clamp01((now - t0) / ms);
            setU(diving ? k : fromU * (1 - k));
            if (k < 1) {
                raf = requestAnimationFrame(tick);
                return;
            }
            if (diving) {
                // Down on the count card: slide it off the deck to show the first card. An
                // empty tower has no count card, so the session's card just shows.
                if (latest.current.cards === 0) {
                    setPhase("studying");
                    return;
                }
                setPhase("uncovering");
                if (!slideCover("lifting", COVER_LIFT_MS, "studying")) setPhase("studying");
                return;
            }
            // Climbed out: the page takes the tower back at the height it now stands at.
            const { world: w, cards: n } = latest.current;
            if (w) {
                // Parked again: its loop was live until now.
                freshAt.current.set(w, Date.now());
                latest.current.opts.onClimbedOut(w, n);
            }
            setPhase("idle");
            setWorld(null);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    // `slideCover` is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phase]);

    // ── The deck, hidden while the cards are pulled away (FlpTowerHost `setDeckHidden`) ──
    // Straight to the element: it happens under a moving finger, and the page's render is heavy.
    const setDeckHidden = useCallback((hidden: boolean) => {
        const deck = sceneRef.current?.svg.querySelector<SVGGElement>(`.${KEPT_DECK_CLASS}`);
        if (deck) deck.style.visibility = hidden ? "hidden" : "";
    }, []);
    // The climb flies off the deck, so it must be back however the visit ended.
    useLayoutEffect(() => {
        if (phase === "climbing") setDeckHidden(false);
    }, [phase, setDeckHidden]);

    // ── Leaving ───────────────────────────────────────────────────────────────
    const climbOut = useCallback(() => {
        const p = latest.current.phase;
        if (p !== "studying" && p !== "uncovering" && p !== "diving" && p !== "preparing") return;
        clearClocks();
        setCoverMode(null);
        // Leaving mid-game: its cleared cards come off now, unseen, so the reconcile
        // starts from the right height.
        const cardsLeft = Math.max(0, latest.current.cards - gameCleared.current);
        gameCleared.current = 0;
        gameBreakUp.current = false;
        setCards(cardsLeft);
        // Settle the camera on the tower's real top before flying out.
        setCameraZ(topZOf(cardsLeft));
        if (p === "preparing") {
            setPhase("idle");
            setWorld(null);
            return;
        }
        // Down on the deck: put the count card back on it first (there is none to put back
        // on a tower that has run out). Mid-dive the count card never came off.
        if (p !== "diving" && cardsLeft > 0) {
            setPhase("covering");
            if (slideCover("returning", COVER_RETURN_MS, "climbing")) return;
        }
        setPhase("climbing");
    }, [clearClocks, slideCover]);

    // ── The flp's reports ─────────────────────────────────────────────────────
    // Each session reports through its own world's handles; only the studied session's
    // reports move the tower (a parked one cannot be swiped, but its loop reports land
    // here as it deals, and are kept for its next tap).
    const isStudied = (w: TowerWorldId) => latest.current.world === w;
    // The tower's count is its own figure, not the loop's (docs/DECK_TOWER.md § "Running
    // out of ready cards"): only a card it counted — one the learner owns, which the flp
    // dealt because it was off cooldown — comes off or goes back. At 0 it stays at 0.
    const onMarked = useCallback(
        (isCorrect: boolean, lent: boolean) => {
            if (latest.current.phase !== "studying" || !isCorrect || lent) return;
            setCards(Math.max(0, latest.current.cards - 1));
        },
        []
    );
    const onUndone = useCallback(
        (wasCorrect: boolean, lent: boolean) => {
            if (latest.current.phase !== "studying" || !wasCorrect || lent) return;
            setCards(latest.current.cards + 1);
        },
        []
    );
    /** Take the game's tallied cards off the tower. */
    const settleGameCards = useCallback(() => {
        const cleared = gameCleared.current;
        if (cleared === 0 || latest.current.phase !== "studying") return;
        gameCleared.current = 0;
        setCards(Math.max(0, latest.current.cards - cleared));
    }, []);
    const onGameCardCleared = useCallback(() => {
        if (latest.current.phase !== "studying") return;
        gameCleared.current += 1;
        // A mark's answer can land after the game has gone: it comes off on its own.
        if (!gameBreakUp.current) settleGameCards();
    }, [settleGameCards]);
    const onGameBreakChange = useCallback(
        (up: boolean) => {
            gameBreakUp.current = up;
            if (!up) settleGameCards();
        },
        [settleGameCards]
    );
    // The session's "Do another": the new set stands on the run-out tower, under the card
    // that offered it, and the camera rises to its top so the deck still lies right under the
    // session's cards. Not once the learner is leaving: the climb-out re-reads the count.
    const dealAnother = useCallback(async (w: TowerWorldId) => {
        const ready = await latest.current.opts.onDealAnother(w);
        if (ready > 0 && latest.current.world === w && latest.current.phase === "studying") {
            setCards(ready);
            setCameraZ(topZOf(ready));
        }
        return ready;
    }, []);
    // A session that runs dry no longer climbs out by itself: the flp shows its
    // out-of-ready-cards card (and deals lent words) or its "done for the day" card, and
    // the learner leaves (docs/DECK_TOWER.md § "Running out of ready cards").
    const onStudiedLoopChange = useCallback(
        (loop: LoopReport) => {
            // The deal the tap is waiting on has come in.
            if (latest.current.phase === "preparing" && !loop.loading) setDealReady(true);
        },
        []
    );

    // Made once per world (the callbacks they wrap are stable), so a parked session's host
    // keeps its identity and the memoised session never re-renders for the tower's frames.
    const handles = useRef(new Map<TowerWorldId, WorldHandles>());
    const frameObservers = useRef(new Map<TowerWorldId, ResizeObserver>());
    const handlesFor = (w: TowerWorldId): WorldHandles => {
        let h = handles.current.get(w);
        if (h) return h;
        h = {
            onExit: () => { if (isStudied(w)) climbOut(); },
            onMarked: (isCorrect, lent) => { if (isStudied(w)) onMarked(isCorrect, lent); },
            onUndone: (wasCorrect, lent) => { if (isStudied(w)) onUndone(wasCorrect, lent); },
            onGameCardCleared: () => { if (isStudied(w)) onGameCardCleared(); },
            onGameBreakChange: (up) => { if (isStudied(w)) onGameBreakChange(up); },
            onLoopChange: (loop) => {
                loops.current.set(w, loop);
                if (isStudied(w)) onStudiedLoopChange(loop);
            },
            setDeckHidden: (hidden) => { if (isStudied(w)) setDeckHidden(hidden); },
            dealAnother: () => dealAnother(w),
            cardFrameRef: (el) => {
                frameObservers.current.get(w)?.disconnect();
                frameObservers.current.delete(w);
                if (!el) {
                    frameEls.current.delete(w);
                    return;
                }
                frameEls.current.set(w, el);
                if (isStudied(w)) measureFrame();
                if (typeof ResizeObserver !== "undefined") {
                    const ro = new ResizeObserver(() => { if (isStudied(w)) measureFrame(); });
                    ro.observe(el);
                    frameObservers.current.set(w, ro);
                }
            },
        };
        handles.current.set(w, h);
        return h;
    };
    useEffect(() => () => {
        for (const ro of frameObservers.current.values()) ro.disconnect();
    }, []);

    // Parked hosts, one per world, kept by identity until the world's deal is re-keyed.
    const parkedHosts = useRef(new Map<TowerWorldId, FlpTowerHost>());
    const parkedHostFor = (w: TowerWorldId): FlpTowerHost => {
        let h = parkedHosts.current.get(w);
        if (h) return h;
        const { onExit, onMarked: marked, onUndone: undone, onGameCardCleared: gameCardCleared, onGameBreakChange: gameBreakChange, onLoopChange, cardFrameRef, setDeckHidden: deckHidden } = handlesFor(w);
        h = {
            world: w,
            parked: true,
            onExit,
            onMarked: marked,
            onUndone: undone,
            onGameCardCleared: gameCardCleared,
            onGameBreakChange: gameBreakChange,
            onLoopChange,
            // Hidden at once, like under the count card (the page also hides the layer).
            cardsCovered: true,
            cardFrameRef,
            setDeckHidden: deckHidden,
            plateTones: STUDY_PLATE_TONES,
        };
        parkedHosts.current.set(w, h);
        return h;
    };

    // The studied world's focus switch, for its host (a dep below, so a flip re-makes the host).
    const studiedFocused = world !== null && opts.focusedWorlds[world];
    const studiedAnotherSize = world !== null && studiedFocused ? opts.anotherSetSizes[world] : 0;
    // The studied world's ready band counts, for its host (a dep below, like the focus switch).
    const studiedReadyCounts = world !== null ? opts.readyBandCounts[world] : undefined;
    // The studied world's next cooldown release, for its "End of the deck!" card.
    const studiedNextReadyAt = world !== null ? opts.nextReadyAt[world] : null;
    // Read through a ref so the host stays memoised while the caller passes a fresh closure.
    const onAddCardsRef = useRef(opts.onAddCards);
    onAddCardsRef.current = opts.onAddCards;
    const sessions: TowerStudySession[] = useMemo(
        () =>
            mountedWorlds.map((w) => {
                const key = `${w}:${dealKeys[w] ?? 0}`;
                if (w !== world) return { world: w, key, host: parkedHostFor(w) };
                const { onExit, onMarked: marked, onUndone: undone, onGameCardCleared: gameCardCleared, onGameBreakChange: gameBreakChange, onLoopChange, cardFrameRef, setDeckHidden: deckHidden } = handlesFor(w);
                const host: FlpTowerHost = {
                    world: w,
                    parked: false,
                    onExit,
                    onMarked: marked,
                    onUndone: undone,
                    onGameCardCleared: gameCardCleared,
                    onGameBreakChange: gameBreakChange,
                    onLoopChange,
                    // Under the count card: the dive (it has not come off yet), the climb
                    // (it is back on) — and before both, while the session is measured.
                    cardsCovered: phase === "preparing" || phase === "diving" || phase === "climbing",
                    cardFrameRef,
                    setDeckHidden: deckHidden,
                    plateTones: STUDY_PLATE_TONES,
                    focused: studiedFocused,
                    anotherSet: studiedAnotherSize > 0 ? { size: studiedAnotherSize, deal: handlesFor(w).dealAnother } : undefined,
                    readyBandCounts: studiedReadyCounts,
                    nextReadyAt: studiedNextReadyAt,
                    onAddCards: () => onAddCardsRef.current(),
                };
                return { world: w, key, host };
            }),
        // `handlesFor` / `parkedHostFor` read refs and stable callbacks only.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [mountedWorlds, dealKeys, world, phase, studiedFocused, studiedAnotherSize, studiedReadyCounts, studiedNextReadyAt]
    );

    const e = easeDive(u);
    const cameraDown = phase === "uncovering" || phase === "studying" || phase === "covering";
    const showCamera = cameraDown || phase === "diving" || phase === "climbing";
    const view = useMemo(
        () => (showCamera && frame ? studyCameraView(e, { unit, card, topZ: cameraZ, frame, bobY }) : null),
        [showCamera, frame, e, unit, card, cameraZ, bobY]
    );

    // The count card as its own layer: the camera's on-the-card view with no bob (the layer
    // lies on the card frame itself, where the bobbing platform's face is aimed to land).
    const cover: TowerCover | null = useMemo(() => {
        if (coverMode === null || coverBox === null || frame === null) return null;
        const topZ = topZOf(cards);
        return {
            mode: coverMode,
            box: coverBox,
            frame,
            view: studyCameraView(1, { unit, card, topZ, frame, bobY: 0 }),
            card,
            topZ,
            count: cards,
        };
    }, [coverMode, coverBox, frame, unit, card, cards]);

    return {
        phase,
        active: phase !== "idle",
        world,
        cards,
        fitCards,
        view,
        e: showCamera ? e : 0,
        cameraZ,
        startMidY,
        sessions,
        cameraDown,
        towerPrintShown: !cameraDown,
        cover,
        platformOpacity: cameraDown ? 0 : phase === "diving" || phase === "climbing" ? 1 - e : 1,
        start,
    };
}
