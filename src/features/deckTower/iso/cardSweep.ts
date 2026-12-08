import { pickRemovedCards, planRuns, runsSettleMs, type CardCollapsePlan } from "./cardCollapse";

/**
 * cardSweep.ts — the plan for a card stack whose removed cards are SWEPT into the focus
 * lever rather than vanishing (docs/ISO_ART_FRAMEWORK.md § "IsoCardSweep",
 * docs/DECK_TOWER.md § "Tower resizes"). Pure: no React, no DOM.
 *
 * Why it exists: the ghost collapse (cardCollapse.ts) makes the removed cards fade away,
 * which reads as cards being DELETED. Focus mode only sets them aside for the day, so the
 * sweep shows them going somewhere — into the lever, which stores them:
 *
 *   0 ── SLIDE ──▶ every removed card slides out of the column toward screen bottom-right
 *                  (world +x), clear of the tower, a little staggered; the top card's
 *                  figure counts down as they go.
 *   fallStartMs ─▶ the kept RUNS drop into the gaps (the ghost collapse's own fall,
 *                  `planRuns`), and at the same moment the slid-out cards start flying to
 *                  the lever ONE AT A TIME, from the top down, `FLY_STAGGER_MS` apart (no cap: a
 *                  big pile streams for longer). Each flies in a straight line into the
 *                  lever, picking up speed, shrinking the whole way so it is at zero size as it reaches it.
 *   landings ────▶ each arrival makes the lever flinch (IsoLever `flinch`).
 *   durationMs ──▶ the last card has landed and the runs have settled.
 *
 * The top card (the lid) is never swept while any card is kept, as in the ghost collapse.
 *
 * Depended on by: towerResizes.ts → `CARD_SWEEP` (makes one), useTowerResize.ts (its clock:
 * the figure and the landing count), IsoCardRuns.tsx (draws `collapse`, the runs),
 * IsoCardSweep.tsx (draws the swept cards). The reverse, `planCardLaunch` (below), is
 * made by towerResizes.ts → `SKY_DROP` and drawn by IsoCardLaunch.tsx.
 */

/** The slides start at random over this many ms… */
const SLIDE_SPREAD_MS = 260;
/** …each taking this long. */
export const SLIDE_MS = 380;
/** A held beat with every card out and the gaps open, before the runs drop and the first card flies. */
const SWEEP_HOLD_MS = 220;
/** Each card's flight to the lever, ms. */
export const FLY_MS = 760;
/** One card leaves for the lever every this many ms. Uncapped by design: the stream's length shows how many cards were set aside. */
export const FLY_STAGGER_MS = 55;

/** One removed card: its place in the column and its timeline. */
export interface SweptCard {
    /** Its index in the column (0 = on the floor). */
    index: number;
    /** Ms after the plan's start that it starts to slide out. */
    slideDelayMs: number;
    /** Ms after the plan's start that it leaves for the lever. */
    flyDelayMs: number;
}

export interface CardSweepPlan {
    /** The kept runs and their fall (no ghosts): what IsoCardRuns draws in the tower's place. */
    collapse: CardCollapsePlan;
    /** Every removed card, highest first (the order they fly in). */
    swept: SweptCard[];
    /** Ms after the start at which each card reaches the lever, ascending. */
    landingsMs: number[];
    /** Ms after the start at which the last card has landed and every run has settled. */
    durationMs: number;
}

export function planCardSweep(cards: number, sweepCount: number, random: () => number = Math.random): CardSweepPlan {
    const removed = pickRemovedCards(cards, sweepCount, random);
    const n = removed.length;
    const runs = planRuns(removed);

    const slideDelays: Array<{ index: number; slideDelayMs: number }> = [];
    for (let i = 0; i < n; i++) if (removed[i]) slideDelays.push({ index: i, slideDelayMs: random() * SLIDE_SPREAD_MS });
    const k = slideDelays.length;

    const fallStartMs = k > 0 ? SLIDE_SPREAD_MS + SLIDE_MS + SWEEP_HOLD_MS : 0;
    // Top down: the stream peels the slid-out pile off from its top, so each card that leaves
    // uncovers the next one to go (and its face), rather than digging out from underneath.
    const swept: SweptCard[] = [...slideDelays].reverse().map((c, rank) => ({ ...c, flyDelayMs: fallStartMs + rank * FLY_STAGGER_MS }));
    const landingsMs = swept.map((c) => c.flyDelayMs + FLY_MS);

    const bottom = swept.find((c) => c.index === 0);
    const collapse: CardCollapsePlan = {
        cards: n,
        remaining: n - k,
        runs,
        ghosts: [],
        floorLeave: bottom ? { delayMs: bottom.slideDelayMs, durationMs: SLIDE_MS } : null,
        fallStartMs,
        durationMs: fallStartMs + runsSettleMs(runs),
    };
    const lastLanding = landingsMs.length > 0 ? landingsMs[landingsMs.length - 1] : 0;
    return { collapse, swept, landingsMs, durationMs: Math.max(collapse.durationMs, lastLanding) };
}

/**
 * Cards still on the tower `elapsedMs` into the plan: a card stops counting halfway
 * through its slide out. Drives the top card's figure counting down as the cards leave.
 */
export function sweptShowingAt(plan: CardSweepPlan, elapsedMs: number): number {
    let showing = plan.collapse.cards;
    for (const c of plan.swept) if (elapsedMs >= c.slideDelayMs + SLIDE_MS / 2) showing -= 1;
    return showing;
}

/** Cards that have reached the lever `elapsedMs` into the plan (each arrival is one lever flinch). */
export function sweptLandedAt(plan: CardSweepPlan, elapsedMs: number): number {
    let landed = 0;
    while (landed < plan.landingsMs.length && plan.landingsMs[landed] <= elapsedMs) landed++;
    return landed;
}

// ── The reverse: a LAUNCH out of the lever ─────────────────────────────────────

/**
 * The sweep run backwards (docs/ISO_ART_FRAMEWORK.md § "IsoCardLaunch"): when focus turns
 * OFF, the cards the lever stored shoot back out of it, one every `FLY_STAGGER_MS` (uncapped,
 * like the sweep), each growing from nothing at the lever to full size as it flies up on a
 * curve (the time-reverse of the curve the sweep used to fly on), into the sky past the screen's top edge. Then the tower's
 * ordinary sky drop brings them down onto the tower (towerResizes.ts → `SKY_DROP` `launch`).
 */
export interface CardLaunchPlan {
    /** Ms after the start at which each card leaves the lever, ascending (each is one flinch). */
    launchesMs: number[];
    /** Per card, where it ends in the sky: a world offset (x, y) from the stack's centre, so the stream fans out a little. */
    spread: Array<{ dx: number; dy: number }>;
    /** World z every card flies up to: off the screen's top edge (planned by the page). */
    skyZ: number;
    /** Ms after the start at which the last card has left the screen and the beat after it is over. */
    durationMs: number;
}

/** The beat after the last card leaves the screen, before the camera climbs for the drop. */
const LAUNCH_HOLD_MS = 240;
/** How far (world units, each way) a launched card's end point is spread round the stack's centre. */
const LAUNCH_SPREAD = 1.2;

export function planCardLaunch(cards: number, skyZ: number, random: () => number = Math.random): CardLaunchPlan {
    const k = Math.max(0, Math.floor(cards));
    const launchesMs = Array.from({ length: k }, (_, i) => i * FLY_STAGGER_MS);
    const spread = launchesMs.map(() => ({ dx: (random() * 2 - 1) * LAUNCH_SPREAD, dy: (random() * 2 - 1) * LAUNCH_SPREAD }));
    const durationMs = k > 0 ? launchesMs[k - 1] + FLY_MS + LAUNCH_HOLD_MS : 0;
    return { launchesMs, spread, skyZ, durationMs };
}

/** Cards that have left the lever `elapsedMs` into the launch (each departure is one lever flinch). */
export function launchedAt(plan: CardLaunchPlan, elapsedMs: number): number {
    let n = 0;
    while (n < plan.launchesMs.length && plan.launchesMs[n] <= elapsedMs) n++;
    return n;
}

// ── Faces: real card content on the cards IN FLIGHT only ───────────────────────

/**
 * How many cards print their real face at once (docs/ISO_ART_FRAMEWORK.md § "IsoCardSweep"
 * → "Faces"): every card in the air (a flight lasts FLY_MS and one leaves every
 * FLY_STAGGER_MS), plus two waiting to leave. Only these are drawn with a face — a sweep or
 * launch of hundreds keeps every other card bare — so the cost of faces stays the same
 * however big the pile.
 */
export const FACE_WINDOW = Math.ceil(FLY_MS / FLY_STAGGER_MS) + 2;
/** How many cards past the window have their icon fetched ahead, so it is in the cache when the card leaves. */
export const FACE_PRELOAD = 2 * FACE_WINDOW;

/** A half-open range of flight ranks (0 = the first card to leave). */
export interface RankRange {
    from: number;
    to: number;
}

/**
 * The flight ranks printing a face, `landed` cards into a sweep: the cards still in the air
 * and the next to leave. A landed card is at zero size in the lever, so it goes back to bare.
 * The cards fly top down, so the next to leave is the top of the slid-out pile, its face in
 * view; every card waiting outside the window sits under it, its face hidden.
 */
export function sweepFaceRanks(landed: number): RankRange {
    return { from: landed, to: landed + FACE_WINDOW };
}

/**
 * The flight ranks printing a face, `launched` cards into a launch: the cards in the air
 * and the next two (still at zero size in the lever). A card that has flown its flight is
 * off the top of the screen, so it goes back to bare.
 */
export function launchFaceRanks(launched: number): RankRange {
    return { from: Math.max(0, launched - FACE_WINDOW + 2), to: launched + 2 };
}

/** The ranks whose icons to fetch ahead: the window and FACE_PRELOAD past it. */
export function preloadRanks(window: RankRange): RankRange {
    return { from: window.from, to: window.to + FACE_PRELOAD };
}
