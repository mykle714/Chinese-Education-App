import { useCallback, useEffect, useRef, useState } from "react";
import { cardsShowingAt, launchedAt, prefersReducedMotion, sweptLandedAt, sweptShowingAt, type CardCollapsePlan, type CardLaunchPlan } from "./iso";
import { IMPACT_MS, type TowerDrop, type TowerResizePlan } from "./towerResizes";
import type { CardSweepPlan } from "./iso";
import type { FocusCardFace } from "../../../server/contracts/focusMode";

/**
 * useTowerResize — plays one world's tower resizes: the shrinks and grows of
 * towerResizes.ts (docs/DECK_TOWER.md § "Tower resizes").
 *
 * Layer: page logic (feature module `src/features/deckTower`). DeckTowerPage runs one per
 * world and plans each resize there (it owns the counts and the camera); this hook owns the
 * clock of the one in progress and draws nothing. Callers: every `startResize` in DeckTowerPage (the focus
 * lever, cooldown releases, opening at the last height, a deck swap's new tower — see towerResizes.ts).
 *
 *   ghost-collapse  one clock, 0 → collapse.durationMs; the top card counts down as the
 *                   ghosts go.
 *   card-sweep      one clock, 0 → sweep.durationMs; the top card counts down as the cards
 *                   slide out, and `sweepLanded` counts them into the lever (its flinch).
 *   sky-drop        0 ── launch ──▶ ── cameraMs ──▶ drop mounts ── fallMs ──▶ LANDS ── IMPACT_MS ──▶ end
 *                   cards fly out    page scrolls       the new cards     platform sinks,
 *                   of the lever     to the landing     fall from above   smoke puffs
 *                   (focus off only; `launch.durationMs`, else 0 — `launched` counts them out)
 *
 * While a resize plays, the settled tower keeps standing at `fromCards` (`heldCards`), so the
 * page's build-up never sees the count change mid-animation; the new count takes over at
 * the end.
 *
 * HOLD. The focus lever's new count arrives from the server some time after the tap, so
 * it first `hold`s the tower at the height it stands at — tagged with the counts' fetch
 * `version` it is waiting to see change — and the page `play`s (or `release`s) once the
 * re-read lands. Holding counts as busy. A hold taken with `quietShrink` is one whose
 * shrink is the learner's own progress (marks, in a session or a game), not an action to
 * show: the page `release`s it instead of playing the collapse.
 *
 * The clock is a rAF loop that only re-renders when what it shows changes (the counted-down
 * figure, the drop phase): the motion itself is CSS (IsoCardRuns, the drop's fall, the
 * sink, IsoSmokePuff). Under prefers-reduced-motion nothing plays: the count just changes.
 */

export interface TowerCollapse {
    key: number;
    plan: CardCollapsePlan;
    /** The top card's figure right now. */
    figure: number;
}

/** A focus-off launch in progress: the cards flying out of the lever (IsoCardLaunch) and how many have left it. */
export interface TowerLaunch {
    key: number;
    plan: CardLaunchPlan;
    /** Cards that have left the lever so far — IsoLever `flinch`. */
    launched: number;
    /** What each card prints while in flight, in launch order (the lever's `setAside`); null = bare cards. */
    faces: FocusCardFace[] | null;
}

/** A card sweep in progress: the cards leaving for the lever (IsoCardSweep) and how many have reached it. */
export interface TowerSweep {
    key: number;
    plan: CardSweepPlan;
    /** Cards that have reached the lever so far — IsoLever `flinch`. */
    landed: number;
    /** What each card prints while in flight, in flight order (the lever's `setAside`); null = bare cards. */
    faces: FocusCardFace[] | null;
}

export interface TowerResizeView {
    /**
     * A shrink's kept runs in progress (drawn in place of the tower): a ghost collapse, or a
     * card sweep's runs (its `sweep` draws the cards that leave).
     */
    collapse: TowerCollapse | null;
    /** A card sweep's removed cards on their way to the lever (null unless one plays). */
    sweep: TowerSweep | null;
    /** A sky drop's launch prelude: the cards leaving the lever (null unless one is playing). */
    launch: TowerLaunch | null;
    /** A sky drop's falling tower, once the camera has reached the landing (null before and after). */
    drop: TowerDrop | null;
    /** A sky drop's camera move: the page scrolls to the landing over `durationMs` (null until a launch prelude is over). */
    camera: { key: number; durationMs: number } | null;
    /**
     * The drop has hit the tower (the impact is playing). From here the tower stands at the
     * new count, so the page counts it on the tower — the pawn's startle fires on impact.
     */
    dropLanded: boolean;
    /** The count the settled tower stands at while a resize plays or is held; null when idle. */
    heldCards: number | null;
    /** The count a playing resize ends at (null when idle or only held). */
    toCards: number | null;
    /** A hold waiting for the counts' fetch `version` to move past this. */
    holdVersion: number | null;
    /** The hold's shrink, if it turns out to be one, just shows (see HOLD above). */
    holdQuietShrink: boolean;
    /** The hold is the focus lever's: a grow it resolves to launches the cards out of the lever first. */
    holdFromLever: boolean;
    /** The lever hold's moved cards' faces (`FocusSetResponse.setAside`), for `play`; null otherwise. */
    holdFaces: FocusCardFace[] | null;
    busy: boolean;
    /**
     * `busy` minus an UNBIDDEN sky drop (`play(…, { unbidden: true })`): one the learner did
     * not ask for — a cooldown release, or cards that came off cooldown while they were away
     * (opening at the last height, back from Add Cards or another tab). Such a drop must not
     * hold the learner on this world: td's world changes and its move to the cards page read
     * this, not `busy`, and the drop plays on (unseen, off screen) while the learner is away
     * (docs/DECK_TOWER.md § "Tower resizes" → "What a resize locks"). Everything the learner
     * started — a lever pull's launch and drop, a deck swap's new tower, the shrinks — and
     * every hold still lock.
     */
    locksNavigation: boolean;
    /** A resize has been asked for at least once (the page stops animating build-ups for count changes). */
    everResized: boolean;
}

export interface TowerResizeControls {
    /** Freeze the tower at `cards` until the counts' fetch `version` changes (then `play` or `release`). */
    hold: (cards: number, version: number, opts?: HoldOptions) => void;
    /** Drop a hold without animating: the new count just shows. */
    release: () => void;
    /**
     * Play a planned resize (a no-op under reduced motion, or when the counts do not change).
     * `faces`: what the cards of a sweep / launch print while in flight, in flight order.
     * `unbidden`: a sky drop the learner did not ask for, which leaves navigation free
     * (`locksNavigation`). Ignored for any other plan.
     */
    play: (plan: TowerResizePlan, faces?: FocusCardFace[] | null, opts?: { unbidden?: boolean }) => void;
}

interface HoldOptions {
    quietShrink?: boolean;
    fromLever?: boolean;
    /** The lever's moved cards' faces, handed back by `holdFaces`. */
    faces?: FocusCardFace[];
}

type Playing = { key: number; startedAt: number; plan: TowerResizePlan; faces: FocusCardFace[] | null; unbidden: boolean };

/** A sky drop's frames (the clock only re-renders when the frame changes). */
const DROP_LAUNCH = -1;
const DROP_CAMERA = 0;
const DROP_FALLING = 1;
const DROP_LANDED = 2;

export function useTowerResize(): TowerResizeView & TowerResizeControls {
    const [playing, setPlaying] = useState<Playing | null>(null);
    const [held, setHeld] = useState<{ cards: number; version: number; quietShrink: boolean; fromLever: boolean; faces: FocusCardFace[] | null } | null>(null);
    const [everResized, setEverResized] = useState(false);
    // Collapse: the figure showing. Drop: DROP_CAMERA → DROP_FALLING (the drop is mounted) →
    // DROP_LANDED (it has hit the tower: the impact plays).
    const [frame, setFrame] = useState(0);
    // The lever's flinch count: a sweep's cards that have reached it, or a launch's that have
    // left it (a sweep's figure rides `frame`).
    const [leverCount, setLeverCount] = useState(0);
    const nextKey = useRef(1);
    // Read by the callbacks, so they stay stable and still see the latest state.
    const busyRef = useRef(false);
    busyRef.current = playing !== null;

    const hold = useCallback((cards: number, version: number, opts?: HoldOptions) => {
        if (busyRef.current) return;
        setEverResized(true);
        setHeld({ cards, version, quietShrink: opts?.quietShrink ?? false, fromLever: opts?.fromLever ?? false, faces: opts?.faces ?? null });
    }, []);

    const release = useCallback(() => setHeld(null), []);

    const play = useCallback((plan: TowerResizePlan, faces?: FocusCardFace[] | null, opts?: { unbidden?: boolean }) => {
        setHeld(null);
        if (busyRef.current) return;
        setEverResized(true);
        if (prefersReducedMotion() || plan.toCards === plan.fromCards || plan.fromCards < 0 || plan.toCards < 0) return;
        setFrame(
            plan.kind === "ghost-collapse"
                ? plan.collapse.cards
                : plan.kind === "card-sweep"
                  ? plan.sweep.collapse.cards
                  : plan.launch
                    ? DROP_LAUNCH
                    : DROP_CAMERA
        );
        setLeverCount(0);
        setPlaying({
            key: nextKey.current++,
            startedAt: performance.now(),
            plan,
            faces: faces ?? null,
            // Only a sky drop can be unbidden (a launch is always the lever's, so never).
            unbidden: (opts?.unbidden ?? false) && plan.kind === "sky-drop" && !plan.launch,
        });
    }, []);

    // The resize's clock: one rAF loop per plan, ending it (the new count takes over) at its end.
    // A drop's landing is timed from the frame its tower MOUNTED, not from the plan's start:
    // its CSS fall starts on that paint, so this keeps DROP_LANDED (which the page's startle
    // check reads) on the same frame as the visible impact.
    useEffect(() => {
        if (!playing) return;
        const { plan } = playing;
        let raf = 0;
        let droppedAt: number | null = null;
        const tick = (now: number) => {
            const elapsed = now - playing.startedAt;
            let next: number;
            let done: boolean;
            if (plan.kind === "ghost-collapse") {
                next = cardsShowingAt(plan.collapse, elapsed);
                done = elapsed >= plan.collapse.durationMs;
            } else if (plan.kind === "card-sweep") {
                next = sweptShowingAt(plan.sweep, elapsed);
                setLeverCount(sweptLandedAt(plan.sweep, elapsed)); // bails out when unchanged
                done = elapsed >= plan.sweep.durationMs;
            } else {
                // A launch prelude runs first; the camera move and the drop are timed after it.
                const launchMs = plan.launch?.durationMs ?? 0;
                if (plan.launch && elapsed < launchMs) setLeverCount(launchedAt(plan.launch, elapsed));
                if (droppedAt === null && elapsed >= launchMs + plan.cameraMs) droppedAt = now;
                const sinceDrop = droppedAt === null ? -1 : now - droppedAt;
                next =
                    elapsed < launchMs ? DROP_LAUNCH : sinceDrop < 0 ? DROP_CAMERA : sinceDrop < plan.drop.fallMs ? DROP_FALLING : DROP_LANDED;
                done = sinceDrop >= plan.drop.fallMs + IMPACT_MS;
            }
            if (done) {
                setPlaying(null);
                return;
            }
            setFrame(next); // bails out when unchanged
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [playing]);

    const plan = playing?.plan;
    const key = playing?.key ?? 0;
    return {
        collapse:
            plan?.kind === "ghost-collapse"
                ? { key, plan: plan.collapse, figure: frame }
                : plan?.kind === "card-sweep"
                  ? { key, plan: plan.sweep.collapse, figure: frame }
                  : null,
        sweep: plan?.kind === "card-sweep" ? { key, plan: plan.sweep, landed: leverCount, faces: playing?.faces ?? null } : null,
        launch:
            plan?.kind === "sky-drop" && plan.launch && frame === DROP_LAUNCH
                ? { key, plan: plan.launch, launched: leverCount, faces: playing?.faces ?? null }
                : null,
        drop: plan?.kind === "sky-drop" && frame >= DROP_FALLING ? { key, ...plan.drop } : null,
        camera: plan?.kind === "sky-drop" && frame !== DROP_LAUNCH ? { key, durationMs: plan.cameraMs } : null,
        dropLanded: plan?.kind === "sky-drop" && frame === DROP_LANDED,
        heldCards: plan ? plan.fromCards : held ? held.cards : null,
        toCards: plan ? plan.toCards : null,
        holdVersion: held && !plan ? held.version : null,
        holdQuietShrink: held?.quietShrink ?? false,
        holdFromLever: held?.fromLever ?? false,
        holdFaces: held?.faces ?? null,
        busy: playing !== null || held !== null,
        // An unbidden sky drop is the only resize that leaves navigation free. (`play` clears
        // the hold, so a playing drop is never also a hold.)
        locksNavigation: held !== null || (playing !== null && !playing.unbidden),
        everResized,
        hold,
        release,
        play,
    };
}
