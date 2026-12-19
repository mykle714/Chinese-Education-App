import { RIM_WIDTH, insetRect, leverFootprint, type PawnRoam, type WorldRect } from "./iso";
import { FLP_CARD_ASPECT, FLP_CARD_CORNER_RATIO } from "../flashcards/constants";

/**
 * towerPlatforms.ts — the Deck Tower's platform and the layout of everything on it
 * (docs/DECK_TOWER.md § "Scene").
 *
 * Layer: page constants (feature module `src/features/deckTower`). Pure geometry — no
 * React, no colour. Every world (towerWorlds.ts) stands the SAME platform in the same
 * spot; only its colours change. DeckTowerPage fits its viewBox to this layout and
 * DeckTowerPlatform.tsx draws it.
 */

/**
 * The platform's slab. Its top surface is the floor, z = 0. It floats (IsoLevitate). Corner
 * radius 0.9 → 1.05 (owner, 2026-12-07: "more rounded"; 1.5 and then 1.2 read as too much); the notebook stack and the lever
 * hatch in the corners still fit inside the rim up to r ≈ 1.8.
 */
export const PLATFORM: WorldRect = { x: 0, y: 0, w: 11, d: 11, r: 1.05 };
export const PLATFORM_THICKNESS = 1.5;

/** The platform's top: the towers and the pawns stand on it. */
export const FLOOR_Z = 0;
/** The sky's ground plane, below the platform — it receives the platform's shadow. */
export const GROUND_Z = -PLATFORM_THICKNESS - 1.6;

/**
 * The card footprint — portrait, long side along world y. Centred on the platform.
 * Its proportions are the flp card's (`FLP_CARD_ASPECT`, the card FlashCardSection draws):
 * the study camera lands the tower's top card exactly on the flp card laid over it
 * (docs/DECK_TOWER.md § "Studying the tower"), so the two must be one shape — corners
 * included (`FLP_CARD_CORNER_RATIO`, 0.45 at this width). Deepened from 6.6 (2026-10-24)
 * to match.
 */
export const CARD_W = 4.8;
export const CARD_D = (CARD_W * FLP_CARD_ASPECT.height) / FLP_CARD_ASPECT.width;
const CARD: WorldRect = {
    x: PLATFORM.x + (PLATFORM.w - CARD_W) / 2,
    y: PLATFORM.y + (PLATFORM.d - CARD_D) / 2,
    w: CARD_W,
    d: CARD_D,
    r: CARD_W * FLP_CARD_CORNER_RATIO,
};

/**
 * The deck's name plate, printed on the floor in front of the tower (the strip between
 * the stack's front-left face and the platform edge), centred along the card's width but
 * narrower than it (`LABEL_PLATE_W`). It names the deck while a tall tower's top card is
 * scrolled off screen, and it is the deck switch: tapping it swaps the world's tower to its
 * other deck (towerDecks.ts).
 * It is part of the floor — a floor decal, not an obstacle — so pawns walk over it,
 * stepping up onto the slightly raised push button (DeckTowerPlatform → `pawnSteps`).
 */
/**
 * The plate's width (world units). Was the full card width (CARD_W = 4.8) until 2026-11-15;
 * narrowed so the plate reads as a button rather than a strip. Keep it wide enough for the
 * longer label, "LEARNING"/"MASTERED" at IsoFloorLabel's 0.58 font (~3.6 units of print).
 */
const LABEL_PLATE_W = 4.0;
const LABEL_PLATE: WorldRect = { x: CARD.x + (CARD_W - LABEL_PLATE_W) / 2, y: CARD.y + CARD_D + 0.5, w: LABEL_PLATE_W, d: 1.1, r: 0.25 };

/**
 * The focus lever's hatch centre (IsoLever, docs/FOCUS_MODE.md § 5): the LEFT corner of the
 * floor on screen (low x, high y — the platform's back-right corner mirrored across the
 * screen), beside the near end of the floor plate. Far enough off the tower's front-left
 * corner (~1.5 units diagonally) that the pawn — 1.2 units wide with its clearance — can
 * still walk round the tower past it.
 */
const LEVER_AT = { x: 1.2, y: 9.85 };


/**
 * Where the pawn starts, front-right of the tower. From there it wanders (`roam`). x sits
 * ~1.2 units off the tower's right face (CARD x + w = 7.9) — nudged in from 9.55
 * (2026-10-25); the walkable minimum is PAWN_FOOT_RADIUS + OBSTACLE_CLEARANCE off it.
 */
const PAWN_AT = { x: 9.1, y: 7.5 };

/**
 * The Writing Notebook's paper stack (IsoPaperStack, docs/DECK_TOWER.md § "The notebook
 * stack") — writing world only: the RIGHT corner of the floor on screen (high x, low y),
 * the focus lever's corner mirrored. A portrait sheet (US-letter-ish, 1.2 × 1.55). Its
 * left edge stands 1.45 units off the tower's right face (CARD x + w = 7.9), so the pawn
 * (1.2 wide with its clearance) can still walk between them round to the tower's back.
 */
const NOTEBOOK: WorldRect = { x: 9.35, y: 0.6, w: 1.2, d: 1.55, r: 0.1 };

/**
 * Where a corner fixture's soft-introduction floor print stands (IsoFloorPrint,
 * docs/DECK_TOWER.md § "Corner fixture labels"). The print is turned to read along world −y
 * (`run="-y"`, up-right on screen) and set flush to its end (`anchor="end"`), so its lines
 * run toward the fixture from the floor in front of it (+y — "under" it on screen, the way
 * the deck plate sits in front of the tower) and stop `FIXTURE_LABEL_GAP` off its front-left face, row 2's arrow nearest it (hung past
 * it — IsoFloorPrint `tail`). Across the run (world x) the two-line block
 * is centred on the fixture, but never so far right that its second line crosses the rim:
 * `FIXTURE_LABEL_MAX_X` caps the block's +x edge.
 *
 * The line count, size and pitch are restated here (`FIXTURE_LABEL_LINES`,
 * `FIXTURE_PRINT_FONT_SIZE`, `FIXTURE_PRINT_LINE_HEIGHT`) rather than read off
 * DeckTowerPlatform's `FIXTURE_PRINT`, because DeckTowerPlatform imports this file — keep
 * the two in step when a print's copy or size changes.
 */
const FIXTURE_LABEL_GAP = 0.28;
/** DeckTowerPlatform `FIXTURE_PRINT.fontSize` (both prints). */
const FIXTURE_PRINT_FONT_SIZE = 0.7;
/** IsoFloorPrint's default `lineHeight`: a line's pitch as a multiple of its font size. */
const FIXTURE_PRINT_LINE_HEIGHT = 1.25;
/** "WRITING / NOTEBOOK" + hung "→" (FIXTURE_PRINT.notebook). */
const FIXTURE_LABEL_LINES = 2;
/** The block's breadth across its run (world x): one glyph height plus a pitch per extra line (2 lines at 0.7 → 1.575). */
const FIXTURE_LABEL_BREADTH =
    FIXTURE_PRINT_FONT_SIZE + (FIXTURE_LABEL_LINES - 1) * FIXTURE_PRINT_FONT_SIZE * FIXTURE_PRINT_LINE_HEIGHT;
/** The print's right limit: the rim's inner edge, less a hair so no glyph touches it. */
const FIXTURE_LABEL_MAX_X = PLATFORM.x + PLATFORM.w - RIM_WIDTH - 0.15;
/** The print's `at`: its end (along −y) a gap off the fixture's +y face, centred on its x within the rim. */
function labelUnder(fixture: WorldRect): { x: number; y: number } {
    return {
        x: Math.min(fixture.x + fixture.w / 2, FIXTURE_LABEL_MAX_X - FIXTURE_LABEL_BREADTH / 2),
        y: fixture.y + fixture.d + FIXTURE_LABEL_GAP,
    };
}

/** `roam` with one corner fixture appended as obstacle 2 (DeckTowerPlatform's layer slots follow this index). */
function roamWithCornerFixture(fixture: WorldRect): PawnRoam {
    return { area: insetRect(PLATFORM, RIM_WIDTH), obstacles: [CARD, leverFootprint(LEVER_AT), fixture] };
}

/**
 * The minute bank's print on the floor (TowerBankPrint.tsx), facing up in the strip right of
 * the tower: it reads along world −y (up-right on screen). x is midway between the tower's
 * shadow (0.28 past its right face) and the rim. At scale 1 the digits take about
 * half of that strip's ~2.7 units (3.2-unit type, filling it, read as too big, 2026-12-18).
 * `maxWidth` is nearly the platform's whole depth; only a long figure shrinks to it.
 */
const BANK_PRINT: BankPrintSpot = { at: { x: 9.5, y: PLATFORM.y + PLATFORM.d / 2 }, maxWidth: 10, scale: 1 };
/** The same on the writing world: the run stops at y 2.5, short of the notebook stack. */
const BANK_PRINT_BY_NOTEBOOK: BankPrintSpot = { at: { x: 9.5, y: 6.5 }, maxWidth: 8, scale: 1 };
/**
 * The same print while the notebook's si label is on the floor: that label takes the strip's
 * right part (x ≥ ~9.1), so the figure shrinks into the 0.9-unit lane beside the tower.
 */
const BANK_PRINT_BESIDE_LABEL: BankPrintSpot = { at: { x: 8.65, y: CARD.y + CARD.d / 2 }, maxWidth: 5.8, scale: 0.45 };

/** Where the minute bank's floor print is centred, its widest run, and its size (1 = full). */
export interface BankPrintSpot {
    at: { x: number; y: number };
    maxWidth: number;
    scale: number;
}

export interface TowerPlatformLayout {
    platform: WorldRect;
    /** The tower's footprint. */
    card: WorldRect;
    labelPlate: WorldRect;
    /** The minute bank's floor print, right of the tower; `bankPrintByNotebook` on the writing world, `bankPrintBesideLabel` while the notebook's si label is up. */
    bankPrint: BankPrintSpot;
    bankPrintByNotebook: BankPrintSpot;
    bankPrintBesideLabel: BankPrintSpot;
    /** The focus lever's hatch centre. Its hatch is an obstacle in `roam`. */
    leverAt: { x: number; y: number };
    pawnAt: { x: number; y: number };
    /** The notebook paper stack's footprint (writing world only). */
    notebook: WorldRect;
    /** Where the notebook's si floor print ends (IsoFloorPrint `anchor="end"`), in front of the stack. */
    notebookLabelAt: { x: number; y: number };
    /**
     * Where the pawn may wander: the floor inside the platform's rim, around the tower.
     * The plate is NOT an obstacle — the pawn steps up onto it (IsoPawn `steps`). Obstacles are listed in
     * BACK-TO-FRONT draw order (the pawn reports its slot among them, `depthRankAmong`).
     */
    roam: PawnRoam;
    /**
     * `roam` on a platform that also stands the notebook stack: the same area, with the
     * stack appended as obstacle 2 — DeckTowerPlatform's layer slots follow this index.
     */
    notebookRoam: PawnRoam;
}

export const TOWER_LAYOUT: TowerPlatformLayout = {
    platform: PLATFORM,
    card: CARD,
    labelPlate: LABEL_PLATE,
    bankPrint: BANK_PRINT,
    bankPrintByNotebook: BANK_PRINT_BY_NOTEBOOK,
    bankPrintBesideLabel: BANK_PRINT_BESIDE_LABEL,
    leverAt: LEVER_AT,
    pawnAt: PAWN_AT,
    // Back to front: the tower, then the lever's hatch (wholly in front of the tower's
    // front-left face), so it draws after the stack.
    roam: { area: insetRect(PLATFORM, RIM_WIDTH), obstacles: [CARD, leverFootprint(LEVER_AT)] },
    notebook: NOTEBOOK,
    notebookLabelAt: labelUnder(NOTEBOOK),
    notebookRoam: roamWithCornerFixture(NOTEBOOK),
};
