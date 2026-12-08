import { planCardCollapse, planCardLaunch, planCardSweep, type CardCollapsePlan, type CardLaunchPlan, type CardSweepPlan } from "./iso";
import { fallEasing, fallMs, fallParams } from "../../theme/gravity";

/**
 * towerResizes.ts — the library of animations that change a standing tower's height in
 * place (docs/DECK_TOWER.md § "Tower resizes"). Pure: no React, no DOM.
 *
 * Layer: page logic (feature module `src/features/deckTower`). Every action that makes a
 * tower SHORTER plays one of `TOWER_SHRINKS`, and every action that makes one TALLER plays
 * one of `TOWER_GROWS` — picked by `pickTowerShrink` / `pickTowerGrow`, the same shape as
 * the deck swaps' `DECK_TRANSITIONS` (deckTransitions.ts). Callers (all via DeckTowerPage →
 * `startResize`):
 *   - the focus lever (focus on shrinks to today's set, focus off grows back to the pile);
 *   - cooldown releases, opening at the last height, a hidden tab's return and climbing out
 *     of a study (grows only);
 *   - a deck swap's new tower: a 0 → count SKY_DROP at the swap's ready beat, no camera
 *     (docs/DECK_TOWER_TRANSITIONS.md § "The new tower's sky drop").
 *
 * An animation here only PLANS: given the card counts (and, for a grow, where the sky is),
 * it returns a `TowerResizePlan`. useTowerResize.ts plays the plan's clock and
 * DeckTowerPlatform.tsx draws it, switching on `kind` — so a new animation is an entry in
 * a list below, a `kind` in `TowerResizePlan`, and a branch in each of those two.
 *
 * Depended on by: useTowerResize.ts (plays a plan), DeckTowerPlatform.tsx (draws one),
 * DeckTowerPage.tsx (plans a grow's camera move), useTowerStudy.ts (a study's spawn reuses
 * `SKY_DROP`'s plan and `IMPACT_MS`, drawn its own way for the study camera).
 */

/** A sky drop's landing follow-through: the platform's sink and the smoke both finish inside it. */
export const IMPACT_MS = 760;

/** What every shrink is planned from. */
export interface TowerShrinkStart {
    /** Cards standing now. */
    fromCards: number;
    /** Cards standing at the end (fewer). */
    toCards: number;
}

/** What every grow is planned from: the counts, and the page's camera move to the landing. */
export interface TowerGrowStart {
    /** Cards standing now — the new cards land on their top. */
    fromCards: number;
    /** Cards standing at the end (more). */
    toCards: number;
    /** World units from the landing (the standing tower's top) up past the screen's top edge, once the camera has moved. */
    skyAbove: number;
    /** The camera move's length, ms (0 when it is already there). */
    cameraMs: number;
    /**
     * The focus lever's grow (focus off) launches the cards back out of the lever first
     * (iso/cardSweep.ts → `planCardLaunch`): up past the screen's top edge, as seen BEFORE the
     * camera move, to `skyZ` (world units above the floor). Omitted: no launch.
     */
    launch?: { skyZ: number };
}

/** A tower dropping onto the standing one from above the screen (SKY_DROP). */
export interface TowerDrop {
    key: number;
    /** Cards already standing — the drop lands on their top. */
    baseCards: number;
    /** Cards in the dropping tower. */
    cards: number;
    /** World units the dropping tower starts above its landing. */
    lift: number;
    fallMs: number;
    /** The fall as a CSS easing (src/theme/gravity.ts → `fallEasing`), planned with `fallMs` so the two agree. */
    fallEase: string;
}

/** One planned resize. `kind` names the animation, and is what the player and the renderer switch on. */
export type TowerResizePlan =
    | { kind: "ghost-collapse"; fromCards: number; toCards: number; collapse: CardCollapsePlan }
    | { kind: "card-sweep"; fromCards: number; toCards: number; sweep: CardSweepPlan }
    | {
          kind: "sky-drop";
          fromCards: number;
          toCards: number;
          /** The cards launched out of the lever before anything else (focus off); null: none. Its `durationMs` delays the camera and the drop. */
          launch: CardLaunchPlan | null;
          cameraMs: number;
          drop: Omit<TowerDrop, "key">;
      };

export interface TowerShrink {
    id: string;
    plan: (start: TowerShrinkStart) => TowerResizePlan;
}

export interface TowerGrow {
    id: string;
    /** Whether it needs the page's camera move to the landing first (`TowerGrowStart.cameraMs`). */
    usesCamera: boolean;
    plan: (start: TowerGrowStart) => TowerResizePlan;
}

// ── Shrinks ────────────────────────────────────────────────────────────────────

/**
 * GHOST COLLAPSE (out of rotation since 2026-12-07 — see `TOWER_SHRINKS`): the cards that go, picked at random, ghost out a few at a time (each
 * leaving a light wireframe that holds a beat and fades), the top card counting down, then
 * every floating run drops into the gaps under gravity (iso/cardCollapse.ts, IsoCardRuns).
 */
export const GHOST_COLLAPSE: TowerShrink = {
    id: "ghost-collapse",
    plan: ({ fromCards, toCards }) => ({
        kind: "ghost-collapse",
        fromCards,
        toCards,
        collapse: planCardCollapse(fromCards, fromCards - toCards),
    }),
};

/**
 * CARD SWEEP: the cards that go, picked at random, slide out of the tower toward the
 * screen's bottom-right; the kept runs drop into the gaps while the slid-out cards fly one
 * by one on a curve into the focus lever, shrinking to nothing as they reach it, and the
 * lever flinches at each arrival (iso/cardSweep.ts, IsoCardRuns + IsoCardSweep + IsoLever
 * `flinch`). It replaced the ghost collapse on the focus lever (2026-12-07) because cards
 * vanishing in place read as the deck being DELETED; the sweep shows them being stored.
 */
export const CARD_SWEEP: TowerShrink = {
    id: "card-sweep",
    plan: ({ fromCards, toCards }) => ({
        kind: "card-sweep",
        fromCards,
        toCards,
        sweep: planCardSweep(fromCards, fromCards - toCards),
    }),
};

// ── Grows ──────────────────────────────────────────────────────────────────────

/**
 * SKY DROP: the camera climbs to the standing tower's top, a tower of the new cards falls
 * in from above the screen's top edge (CSS free fall), and on landing the whole loaded
 * platform sinks under the blow while a ring of smoke puffs bursts round the join.
 * Turning focus OFF prefixes a LAUNCH (`TowerGrowStart.launch`): the cards the lever stored
 * fly back out of it, one by one, up off the screen, and the drop brings them down — the
 * card sweep (`CARD_SWEEP`) in reverse.
 */
export const SKY_DROP: TowerGrow = {
    id: "sky-drop",
    usesCamera: true,
    plan: ({ fromCards, toCards, skyAbove, cameraMs, launch }) => {
        const lift = Math.max(0, skyAbove);
        // Time and curve from the same fall parameters (src/theme/gravity.ts), so the two agree.
        const fall = fallParams("skyDrop");
        return {
            kind: "sky-drop",
            fromCards,
            toCards,
            launch: launch && toCards > fromCards ? planCardLaunch(toCards - fromCards, launch.skyZ) : null,
            cameraMs: Math.max(0, cameraMs),
            drop: { baseCards: fromCards, cards: toCards - fromCards, lift, fallMs: fallMs(lift, fall), fallEase: fallEasing(lift, fall) },
        };
    },
};

// ── Registry ───────────────────────────────────────────────────────────────────

/**
 * Every animation a shrink may pick from. GHOST_COLLAPSE is kept in the library but out of
 * rotation: the only shrink today is the focus lever's, and it must show the cards going
 * INTO the lever (CARD_SWEEP), not vanishing.
 */
export const TOWER_SHRINKS: readonly TowerShrink[] = [CARD_SWEEP];
/** Every animation a grow may pick from. */
export const TOWER_GROWS: readonly TowerGrow[] = [SKY_DROP];

export function pickTowerShrink(): TowerShrink {
    return TOWER_SHRINKS[Math.floor(Math.random() * TOWER_SHRINKS.length)];
}

export function pickTowerGrow(): TowerGrow {
    return TOWER_GROWS[Math.floor(Math.random() * TOWER_GROWS.length)];
}
