import React, { memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
    IsoPlatform,
    IsoScene,
    IsoSolid,
    ISO,
    faceTransform,
    makeProjector,
    platformTone,
    prism,
    sortBinCellOffset,
    SORT_BIN_CELLS,
    SORT_BIN_PLATFORM,
    SORT_BIN_THICKNESS,
    type WorldRect,
} from "../deckTower/iso";
import { COLORS } from "../../theme/colors";
import { g2RoundedRectPath } from "../../theme/corners";
import { FONTS } from "../../theme/fonts";
import { WEIGHT } from "../../theme/scale";
import type { SortLook } from "./sortTimeOfDay";
import { SORT_BIN_DECK as DECK, SORT_BIN_DECK_W as DECK_W, SORT_BIN_NUMBER_AT, SORT_BIN_PRINT_INK as PRINT_INK, SortBinPrint } from "./SortBinPrint";
import { KEYCAP_POP_TRANSITION } from "../../theme/keycapPress";
import MiniCardSvg from "../../components/MiniCardSvg";
import { MINI_CARD_DIMENSIONS, MINI_CARD_WIDTH, type MiniCardSize } from "../../components/miniCardFace";
import { useFontLoadEpoch } from "../../hooks/useFontLoadEpoch";
import { baselineInLineBox, fontLineMetrics, measureAdvance } from "../../utils/canvasText";
import type { DiscoverCard } from "../../types";
import { stripParentheses } from "../../utils/definitionUtils";
import ToyPlatformDrag from "./ToyPlatformDrag";
import CarriedCard, { type CarriedCardHandle, type CarriedPose } from "./CarriedCard";
import { HELD_CLEARANCE_PX, carriedRaise, carriedTiltAt } from "./carriedTilt";

/**
 * SortBins — acp's four drop targets, one per utcm band, drawn as iso decks on floating
 * platforms (docs/SORT_CARDS_REQUIREMENTS.md § 5.3 "Bins"; Claude Design "Tower Tier 2 -
 * Time of Day", the "Sort ·" artboards → `sbins` / `sdeck`).
 *
 * Layer: feature UI (`src/features/discover`), drawn with the Deck Tower's iso kit
 * (docs/ISO_ART_FRAMEWORK.md). One IsoScene holds all four bins, laid out as a
 * tetromino on the ISO GRID (sortPlatformMetrics.ts → SORT_BIN_CELLS; +isoX "right" = up-right, +isoY "top" = up-left):
 * an S piece — Target down-right of Unfamiliar, Comfortable up-right of Target, Mastered
 * down-right of Comfortable (user layout 2026-11-09). Each bin is
 *   - a platform in its band's colour floating over the page ground (IsoPlatform
 *     `floating`, its shadow cast on the ground), all four bobbing in sync;
 *   - while EMPTY, the bin's rating number (1–4, which the page's prompt "Rate each card
 *     1–4…" names) printed big in the middle of the platform's top (NumberPrint);
 *   - a deck of cream card stock, one layer per card sorted into it THIS SESSION — the
 *     first sort covers the number, and the deck grows as the learner sorts (Undo takes
 *     a layer back off, uncovering the number again at zero);
 *   - the top card's FACE: the mini preview card (MiniCardSvg — MiniCard drawn as native SVG)
 *     of the last word sorted there, mapped flat onto the top layer (DeckFace). No count
 *     (user request 2026-11-09: "get rid of the count").
 *
 * While a card is held over one bin, that bin grows (ACTIVE_SCALE), says its sentence in a
 * speech bubble rising from its top (SpeechBubble), and shows the held card in iso — a
 * ghost top card hovering PLACE_DROP_PX over its deck (HoverGhost), while the page fades
 * the flat held card out (user request 2026-11-22). Let go there, and the flat card
 * despawns and the ghost falls onto the deck from where it hovered
 * (`.sort-bins__placed--from-hover`). Everywhere else during a drag the held card is drawn
 * at the pointer (the carried card, CarriedCard.tsx, SortBinsHitTester `carry`): off the dock
 * it turns from flat to iso with the pointer's height, fully iso by the lower platforms, and
 * flattens again on the way back down; off a bin it is iso throughout.
 *
 * The page hit-tests drops through `hitTesterRef` (SortBinsHitTester): the pointer is
 * mapped back onto the world floor and matched to the nearest platform, so the test
 * follows the iso diamonds rather than their overlapping screen boxes.
 *
 * A bin holding cards hands a press to the page (`onTopCardGrab`), which picks its top
 * card back up and lets the learner carry it to another bin (useBinCardMove, § 5.3
 * "Moving a sorted card"); while the card is in the hand, `heldFromBinId` draws its deck
 * without it.
 *
 * Each bin sits in a `.sort-bins__bin-slot--<index>` group the page animates for its
 * per-platform entrance; inside it a ToyPlatformDrag group lets the learner tug an EMPTY
 * platform a little and springs it back (§ 5.3 "Toy drag"); `--sort-bins-units-per-px` (useUnitsPerScreenPx) lets that
 * animation cover a true screen distance inside the scaled SVG.
 *
 * Depends on: deckTower/iso, sortTimeOfDay.ts, ToyPlatformDrag.tsx, CarriedCard.tsx, carriedTilt.ts. Depended on by: AddCardsPage.tsx, useBinCardMove.ts.
 */

/**
 * The scene's drop hit test, handed to the page through `hitTesterRef`.
 *   - `snapshot()` freezes the scene's screen transform — called at drag START, so the
 *     highlight and the drop test share one geometry and a drag-move reads no layout. A
 *     card picked up off the dock passes its `DockPickup`, which its tilt is measured from.
 *   - `binAt(clientX, clientY)` maps the pointer onto the world floor (z 0) and returns the
 *     bin whose platform is nearest, if within HIT_MARGIN; null otherwise.
 *   - `highlight(binId)` marks the bin a held card is over (null = none): it grows
 *     (ACTIVE_SCALE) and says its sentence (SpeechBubble). No bin's colours ever change —
 *     the growth is the whole cue (user request 2026-10-29; the other bin used to
 *     desaturate). The active bin is SortBins' OWN state, set imperatively from the drag
 *     handler, so a held card crossing platforms re-renders only this scene (and only the
 *     two bins whose `active` flipped) — not the whole page. As page state it re-rendered
 *     AddCardsPage on every crossing, which lagged a quick sweep over several platforms.
 * The bob and the active-bin growth are ignored (a few px, well inside the margin).
 */
export interface SortBinsHitTester {
    snapshot: (dock?: DockPickup) => void;
    binAt: (clientX: number, clientY: number) => string | null;
    /**
     * `card` is the held card: the active bin draws it as an iso ghost hovering over its
     * deck (HoverGhost) while the page hides the flat card. Omitted/null = no ghost.
     */
    highlight: (binId: string | null, card?: DiscoverCard | null) => void;
    /**
     * The held card's pointer, every drag move (null `card` = let go): the scene draws
     * `card` just above it (the carried card; carriedRaise, so the finger does not cover
     * it) for the WHOLE drag. `binAt` still tests the pointer itself. Its tilt follows the pointer's
     * height (carriedTiltAt): flat where it left the dock, iso by the lower platforms, and
     * back (user request 2026-12-18). Without a `DockPickup` it is iso throughout. Returns
     * true while it is drawn — always, once `snapshot` has run — so the caller hides its
     * flat card. Over a bin the carried card fades out and the bin's hover ghost takes over,
     * so `highlight` must be called too. Re-renders at most the CarriedCard.
     */
    carry: (clientX: number, clientY: number, card: DiscoverCard | null) => boolean;
}

/** A card's place on the dock as a drag picks it up, in client px. */
export interface DockPickup {
    /** Where the press landed. */
    pointerX: number;
    pointerY: number;
    /** The flat card's centre and drawn width. */
    centerX: number;
    centerY: number;
    width: number;
    size: MiniCardSize;
}

export interface SortBinSpec {
    id: string;
    /** The platform's and deck's colour (the band's ramp MID tier, `BAND_MID`). */
    color: string;
    /** The bin's sentence: said in its speech bubble while a card is held over it, and its accessible name. */
    label: string;
    /**
     * An emoji/emoticon shown in the caption only, on a line of its own under the sentence
     * (not in the accessible name, so a screen reader never spells out "¯\_(ツ)_/¯").
     * Kept out of the caption's lowercasing and line balancing.
     */
    emoticon?: string;
}

interface SortBinsProps {
    /** Exactly four bins, in SORT_BIN_CELLS order (Unfamiliar, Target, Comfortable, Mastered). */
    bins: readonly SortBinSpec[];
    /** The cards sorted into each bin this session, by bin id, oldest first. */
    decks: Record<string, readonly DiscoverCard[]>;
    look: SortLook;
    /**
     * Filled with this scene's drop hit test and highlight (`SortBinsHitTester`), which
     * the page calls from the held card's drag handlers.
     */
    hitTesterRef: React.MutableRefObject<SortBinsHitTester | null>;
    /**
     * A press on a bin that holds cards: the page may pick its top card back up and carry
     * it to another bin (useBinCardMove, § 5.3 "Moving a sorted card"). Omitted = every
     * bin is only a toy.
     */
    onTopCardGrab?: (binId: string, e: React.PointerEvent<SVGGElement>) => void;
    /**
     * The bin whose top card is in the learner's hand right now: its deck is drawn without
     * that card (it snaps off — no lift-off, see `topCardHeld`; a release that is not a
     * move sets it back down). `decks` itself still holds it — the page's stacks change only on a move.
     */
    heldFromBinId?: string | null;
    /** The bin under a press that has not become a drag yet: its top card lifts (`topCardPressed`). */
    pressedBinId?: string | null;
    className?: string;
}

// ── Geometry (world units) ──────────────────────────────────────────────────────────
/**
 * How much smaller the four S-laid bins are than the artboard's two (`setProj(13, …)`).
 * Applied to the projector's UNIT, so every world-unit size below (slab, deck, type)
 * shrinks with it. 0.7 (raised from 0.66 on 2026-11-09, user request "increase the size
 * of the platforms") with SORT_BIN_GAP 1.9 spans ~372 of the 390 box — ~9px each side, so
 * this is about the largest the S piece can go without overflowing a phone's width.
 */
const BIN_SCALE = 0.7;
const UNIT = 13 * BIN_SCALE;
/** World units per mini-card px on the deck's face (DeckFace's scale). */
const FACE_UNITS_PER_PX = DECK_W / MINI_CARD_WIDTH;
/** The platform, a unit wider than the deck all round. */
const PLATFORM: WorldRect = SORT_BIN_PLATFORM;
const PLATFORM_THICKNESS = SORT_BIN_THICKNESS;
/** The ground the platforms' shadows fall on, this far below their undersides. */
const GROUND_GAP = 1.6;
/**
 * One card layer's pitch, and its solid height (the rest is the seam between layers).
 * Thickened 2026-11-09 (user request: "increase the thickness of a card"), from 0.2 / 0.15.
 */
const LAYER_PITCH = 0.42;
const LAYER_SOLID = 0.34;
/**
 * The most layers a deck draws. A long session can sort far more than this; past it the
 * deck stops growing. Cut from 20 to 10 with the thicker cards, so a full deck stays
 * about as tall as it was (4.2 vs 4 units). On the iso grid a full deck
 * (~32px at BIN_SCALE) stays clear of the platform behind it: its top maps ~3.3 world
 * units back along the floor diagonal, short of the neighbour across the SORT_BIN_GAP.
 * The scene's viewBox (LAYOUT) makes room for it on the farthest bin.
 */
const MAX_LAYERS = 10;

// ── The bin's caption (viewBox px ≈ screen px: the scene is ~390 wide on a phone) ────
/**
 * While a card is held over a bin, its sentence pops up in a CAPTION just above the bin's
 * top (user request 2026-11-09 sourced it from the hovered platform; redrawn 2026-12-14,
 * "don't look like speech bubbles": the tail is gone and the body is a capsule — a label
 * tag, not someone talking). Flat white card stock, no outline (the iso style has none),
 * lowercase grey type. Still named "bubble" in code (SpeechBubble, layoutBubble, the
 * bubble layer).
 */
const BUBBLE_TEXT_PX = 14;
const BUBBLE_LINE_PX = 17;
const BUBBLE_PAD_X = 12;
const BUBBLE_PAD_Y = 7;
/** The widest the caption's text runs before it wraps; every current label fits one line. */
const BUBBLE_MAX_TEXT_W = 240;
/**
 * The widest caption kept on ONE line. A sentence wider than this splits into two evenly
 * balanced lines (`balanceTwoLines`) rather than running long or wrapping greedily:
 * Unfamiliar's and Comfortable's captions are two even lines, Target's and Mastered's
 * one (user, 2026-12-14).
 */
const BUBBLE_ONE_LINE_MAX_W = 200;
/** A wrapped (multi-line) caption's corner radius; a one-line caption is a full capsule. */
const BUBBLE_RADIUS = 10;
/**
 * The gap between the caption's bottom and the bin's top (or the hover ghost's back corner,
 * bubbleTipFor). The old speech bubble stood ~44px up on its tail to clear a FLAT held
 * card; the held card is iso now (the carried card), so the caption sits close.
 */
const BUBBLE_TIP_GAP = 12;
/** The caption's type, for its measured baseline (`fontLineMetrics`). */
const BUBBLE_FONT = { family: FONTS.sans, sizePx: BUBBLE_TEXT_PX, weight: WEIGHT.semibold };
/** The least gap between the bubble and the scene box's sides, so it never leaves the screen. */
const BUBBLE_EDGE = 8;
const BUBBLE_FILL = COLORS.white;
const BUBBLE_POP_MS = 160;
/**
 * The bubble's layer: an SVG covering the page, portalled into the page's STACKING ROOT
 * (`stackingRootOf` — the NodePage's slide wrapper, which usePageSlide keeps transformed)
 * at this z-index. There it paints over the page header and the toolbar keycaps (user
 * request 2026-11-09 — inside the scene it was under both, and a far bin's bubble reaches
 * up into them) but UNDER the held card, DraggableCard's 1000 in the same stacking context
 * (user request 2026-11-09: the bubble must not cover the card). Portalled to <body> it
 * sat above the whole page, card included: the page's transform makes the card's 1000
 * local to the page.
 */
const BUBBLE_LAYER_Z = 999;
/**
 * The carried card's layer (SortBinsHitTester `carry`): over the on-deck cards
 * (DraggableCard's 1000, same stacking context): a carried card starts over the dock and
 * must not slide under its neighbours there.
 */
const CARRIED_LAYER_Z = 1001;

/**
 * The nearest ancestor of `el` that starts a stacking context AND is a containing block
 * for an absolutely positioned child (a transform / will-change: transform / filter, or a
 * positioned element with a z-index) — where the bubble layer can sit among the page's own
 * z-indexed layers. Falls back to <body>.
 */
function stackingRootOf(el: Element | null): HTMLElement {
    for (let node = el?.parentElement ?? null; node && node !== document.body; node = node.parentElement) {
        const cs = getComputedStyle(node);
        if (
            cs.transform !== "none" ||
            cs.filter !== "none" ||
            /transform/.test(cs.willChange) ||
            (cs.position !== "static" && cs.zIndex !== "auto")
        ) return node;
    }
    return document.body;
}

const proj = makeProjector(UNIT);

/**
 * The tetromino (sortPlatformMetrics.ts → `SORT_BIN_CELLS`, `SORT_BIN_GAP`,
 * `sortBinCellOffset`): an S piece —
 * Target down-right of Unfamiliar, Comfortable up-right of Target, Mastered down-right of
 * Comfortable. `CELL_WORLD` is each bin's world offset,
 * in `bins` order.
 */
const CELL_WORLD = SORT_BIN_CELLS.map(sortBinCellOffset);
/**
 * Paint order: farthest first (smallest world x + y — the cell highest up the screen), so
 * a nearer bin always paints over the shadow and front edge of the one behind it.
 * Indices into `bins` / SORT_BIN_CELLS.
 */
const DRAW_ORDER = CELL_WORLD.map((w, i) => ({ depth: w.x + w.y, i })).sort((a, b) => a.depth - b.depth).map(({ i }) => i);

/** Headroom above the tallest deck for the bob and the active-bin growth, viewBox px. */
const SCENE_TOP_MARGIN = 6;
/**
 * How far the box's bottom edge sits below the nearest platform's front corner, viewBox
 * px: the bins hang past the box's bottom edge (the scene is `overflow: visible`) toward
 * the on-deck cards, as the user placed them 2026-10-29.
 */
const SCENE_BOTTOM_MARGIN = 16;
/** The scene box's width — the 390px artboard. */
const SCENE_WIDTH = 390;

/**
 * The scene layout, derived once from the cells: each bin's screen origin (the group
 * centred horizontally in the 390 box) and the viewBox that holds the whole group, from
 * a full `MAX_LAYERS` deck on the farthest bin down to just past the nearest bin's front
 * corner. Sharp-cornered extents, so it errs a hair generous.
 */
const LAYOUT = (() => {
    const corners = [
        [PLATFORM.x, PLATFORM.y],
        [PLATFORM.x + PLATFORM.w, PLATFORM.y],
        [PLATFORM.x, PLATFORM.y + PLATFORM.d],
        [PLATFORM.x + PLATFORM.w, PLATFORM.y + PLATFORM.d],
    ];
    const deckTopZ = MAX_LAYERS * LAYER_PITCH;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    // The highest EMPTY platform's top surface (z = 0) — where the bins visibly start
    // before any card is sorted, as opposed to `minY`, which also reserves a full deck.
    let platformTopY = Infinity;
    const raw = CELL_WORLD.map((w) => proj.project(w.x, w.y, 0));
    CELL_WORLD.forEach((w) => {
        for (const [cx, cy] of corners) {
            const top = proj.project(w.x + cx, w.y + cy, 0);
            platformTopY = Math.min(platformTopY, top.y);
            const under = proj.project(w.x + cx, w.y + cy, -PLATFORM_THICKNESS);
            minX = Math.min(minX, top.x);
            maxX = Math.max(maxX, top.x);
            maxY = Math.max(maxY, under.y);
        }
        // The deck's back corner at its full height is the bin's highest point.
        minY = Math.min(minY, proj.project(w.x + DECK.x, w.y + DECK.y, deckTopZ).y, proj.project(w.x + PLATFORM.x, w.y + PLATFORM.y, 0).y);
    });
    const shiftX = SCENE_WIDTH / 2 - (minX + maxX) / 2;
    const top = Math.floor(minY - SCENE_TOP_MARGIN);
    const bottom = Math.ceil(maxY + SCENE_BOTTOM_MARGIN);
    return {
        origins: raw.map((p) => ({ x: p.x + shiftX, y: p.y })),
        viewBox: `0 ${top} ${SCENE_WIDTH} ${bottom - top}`,
        height: bottom - top,
        /** viewBox px from the box's top down to the highest empty platform's top (deck headroom + SCENE_TOP_MARGIN). */
        headroom: platformTopY - top,
        /** viewBox px of the EMPTY platform cluster: highest platform top → nearest platform's underside. */
        cluster: maxY - platformTopY,
    };
})();

/**
 * The scene's width ÷ height (its viewBox). The page sizes the scene's box to it, so the
 * box's top edge IS the scene's top (the headroom over a full deck on the farthest bin),
 * and places the box by its platforms using the two width fractions below
 * (AddCardsPage → `BinsArea` / `BinsScene`).
 */
export const SORT_BINS_ASPECT_RATIO = SCENE_WIDTH / LAYOUT.height;

/**
 * The scene's empty headroom (box top → highest empty platform's top, ~42 viewBox px: a
 * full `MAX_LAYERS` deck + SCENE_TOP_MARGIN) as a fraction of the scene's WIDTH. A
 * fraction of width so the page can turn it into a CSS percentage margin (percent margins
 * resolve against the containing block's width, which is the scene box's width), and
 * the value tracks the SVG's scale on any phone width. The page places the scene box so
 * the platforms you SEE (not the room reserved for decks that have not grown yet) sit
 * where its above/below split puts them: box top = platform top − this × scene width
 * (AddCardsPage → `BinsArea`'s `--sort-*` variables, user 2026-11-14).
 */
export const SORT_BINS_HEADROOM_WIDTH_FRACTION = LAYOUT.headroom / SCENE_WIDTH;

/**
 * The EMPTY platform cluster's height (highest platform top → nearest platform's
 * underside, before any deck grows) as a fraction of the scene's WIDTH. It is the "object"
 * the page splits the spare height around — space above it vs below it (AddCardsPage →
 * `BinsArea`, SORT_SPACE_ABOVE_SHARE). Decks grow up from the platforms into the space
 * above, so the split does not move as cards are sorted.
 */
export const SORT_BINS_CLUSTER_WIDTH_FRACTION = LAYOUT.cluster / SCENE_WIDTH;

/**
 * How far off a platform (world units, measured on the floor) a held card still counts
 * as over it — about the gap, so a drop in a gap lands on the nearer neighbour.
 */
const HIT_MARGIN = 2;

/**
 * PLACING a card: when a bin's count goes UP, its new top card (with the count printed on
 * it) is set down onto the deck from PLACE_DROP_PX above — fading in as it comes down,
 * landing, and settling with a small bounce. This is the WHOLE drop animation: the
 * dragged card despawns the instant it is let go (no fall to the bin — removed by user
 * request 2026-10-29). A count going down by ONE (Undo) plays it backwards (`.sort-bins__lifted`). viewBox px (≈ screen px: the scene is ~390 wide on a phone).
 */
const PLACE_DROP_PX = 28;
const PLACE_MS = 320;
/**
 * A beat between letting go of the card and the new top card starting down, so the
 * despawn and the set-down read as two moments rather than one (user request
 * 2026-10-29). The `both` fill holds the keyframes' 0% (invisible, raised) during it.
 */
const PLACE_DELAY_MS = 120;
/** A press's lift of the top card (`.sort-bins__press`), and its settle back. */
const PRESS_LIFT_MS = 180;
/** A held card's rise above the pointer, and a dock card's change to the regular face, as it is picked up (`.sort-bins__carried-pickup`). */
const PICKUP_RESIZE_MS = 140;

/**
 * The hover ghost's crossfade (user request 2026-11-22): it fades in over the deck as the
 * flat held card fades out (DraggableCard → HOVER_GHOST_FADE_MS, the same length), and
 * back out when the card leaves the bin. Not when it is DROPPED: then the ghost becomes
 * the falling top card with no fade.
 */
export const HOVER_GHOST_FADE_MS = 120;

/**
 * The drop-target cue: the bin a held card is over grows by this much, so it is plain
 * which deck the card will land on. It settles back the moment the card is let go,
 * while the new top card is set down. Scaled about the bin's own box centre; the page's hit-test uses rects
 * snapshotted at drag start, so the growth never feeds back into which bin is hovered.
 * The grow uses the tower plate's overshoot (theme/keycapPress → KEYCAP_POP_TRANSITION;
 * keys themselves now snap, this timing survives only for non-press motion).
 */
const ACTIVE_SCALE = 1.1;

const BIN_CSS = `
@keyframes sort-bins-place {
    0%   { transform: translateY(-${PLACE_DROP_PX}px); opacity: 0; }
    30%  { opacity: 1; }
    70%  { transform: translateY(0); }
    85%  { transform: translateY(-1.5px); }
    100% { transform: translateY(0); }
}
.sort-bins__placed { animation: sort-bins-place ${PLACE_MS}ms cubic-bezier(0.3, 0.6, 0.4, 1) ${PLACE_DELAY_MS}ms both; }
/* Dropped from the hover ghost: the card is already visible PLACE_DROP_PX up, so it just
   falls — gravity's ease-in to the deck, then the same settle bounce — with no delay. */
@keyframes sort-bins-place-from-hover {
    0%   { transform: translateY(-${PLACE_DROP_PX}px); animation-timing-function: cubic-bezier(0.55, 0, 1, 0.45); }
    70%  { transform: translateY(0); animation-timing-function: ease-out; }
    85%  { transform: translateY(-1.5px); animation-timing-function: ease-in; }
    100% { transform: translateY(0); }
}
.sort-bins__placed--from-hover { animation: sort-bins-place-from-hover ${PLACE_MS}ms linear both; }
/* The hover ghost: lifted PLACE_DROP_PX (the inner group), crossfading in and out. */
.sort-bins__ghost-lift { transform: translateY(-${PLACE_DROP_PX}px); }
@keyframes sort-bins-ghost-fade { from { opacity: 0; } to { opacity: 1; } }
.sort-bins__ghost { animation: sort-bins-ghost-fade ${HOVER_GHOST_FADE_MS}ms ease-out both; pointer-events: none; }
.sort-bins__ghost--leaving { animation: sort-bins-ghost-fade ${HOVER_GHOST_FADE_MS}ms ease-in reverse both; }
/* Undo: the place animation BACKWARDS — the old top card lifts off and fades out. */
.sort-bins__lifted { animation: sort-bins-place ${PLACE_MS}ms cubic-bezier(0.3, 0.6, 0.4, 1) reverse both; }
@media (prefers-reduced-motion: reduce) { .sort-bins__placed, .sort-bins__placed--from-hover, .sort-bins__lifted, .sort-bins__ghost { animation: none; } }
/* The carried card crossfades with a bin's hover ghost (HOVER_GHOST_FADE_MS each way). */
.sort-bins__carried { transition: opacity ${HOVER_GHOST_FADE_MS}ms ease-out; }
.sort-bins__carried--over-bin { opacity: 0; }
@media (prefers-reduced-motion: reduce) { .sort-bins__carried { transition: none; } }
/* Picked up, the carried card rises from where it lay to above the pointer, easing from its dock size to the regular face. */
@keyframes sort-bins-carried-pickup { from { transform: translateY(var(--carried-pickup-rise)) scale(var(--carried-pickup-scale)); } to { transform: translateY(0px) scale(1); } }
.sort-bins__carried-pickup { animation: sort-bins-carried-pickup ${PICKUP_RESIZE_MS}ms ease-out both; }
@media (prefers-reduced-motion: reduce) { .sort-bins__carried-pickup { animation: none; } }
/* A press on a bin's top card: it rises to the hover-ghost height on the place curve, and
   settles back when the press ends without a drag (useBinCardMove → pressedBinId). */
.sort-bins__press { transition: transform ${PRESS_LIFT_MS}ms cubic-bezier(0.3, 0.6, 0.4, 1); }
.sort-bins__press--lifted { transform: translateY(-${PLACE_DROP_PX}px); }
@media (prefers-reduced-motion: reduce) { .sort-bins__press { transition: none; } }
.sort-bins__bin {
    transform-box: fill-box;
    transform-origin: 50% 50%;
    transition: transform ${KEYCAP_POP_TRANSITION};
}
.sort-bins__bin--active { transform: scale(${ACTIVE_SCALE}); }
@media (prefers-reduced-motion: reduce) { .sort-bins__bin { transition: none; } }
@keyframes sort-bins-bubble-pop {
    0%   { transform: scale(0.6); opacity: 0; }
    100% { transform: scale(1); opacity: 1; }
}
/* The caption pops up from its bottom centre (transform-origin set per caption). */
.sort-bins__bubble {
    transform-box: view-box;
    animation: sort-bins-bubble-pop ${BUBBLE_POP_MS}ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
    pointer-events: none;
}
@media (prefers-reduced-motion: reduce) { .sort-bins__bubble { animation: none; } }
`;

/**
 * Text measurement for the speech bubble (SpeechBubble), in px at type size 1: measured at
 * 100px through the shared canvas measurer (src/utils/canvasText.ts) and scaled back, for
 * sub-pixel precision in the bubble's tiny viewBox units.
 */
const BUBBLE_MEASURE_FONT = { family: FONTS.sans, sizePx: 100, weight: WEIGHT.semibold };
function measureWidth(text: string): number {
    return measureAdvance(text, BUBBLE_MEASURE_FONT) / 100;
}
/** Greedy word wrap of `words` at type size `size` into lines no wider than `maxWidth`. */
function wrapWords(words: string[], size: number, maxWidth: number): string[] | null {
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
        // A single word wider than the box can't be wrapped: this size fails.
        if (measureWidth(word) * size > maxWidth) return null;
        const candidate = line ? `${line} ${word}` : word;
        if (measureWidth(candidate) * size <= maxWidth) {
            line = candidate;
        } else {
            lines.push(line);
            line = word;
        }
    }
    if (line) lines.push(line);
    return lines;
}
/**
 * A two-line caption split evenly: of every break between two words, the one whose
 * longer line is shortest. Greedy wrap fills the first line and strands a word or two
 * on the second ("i could pick this word out in a" / "sentence"); a caption reads as one
 * block when its lines are near-equal (user, 2026-12-14). Only the two-line case: the
 * caller falls back to greedy wrap when either balanced line would exceed
 * BUBBLE_MAX_TEXT_W.
 */
function balanceTwoLines(words: string[]): [string, string] {
    let best: [string, string] = [words.slice(0, -1).join(" "), words[words.length - 1]];
    let bestW = Infinity;
    for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(" ");
        const b = words.slice(i).join(" ");
        const w = Math.max(measureWidth(a), measureWidth(b));
        if (w < bestW) {
            bestW = w;
            best = [a, b];
        }
    }
    return best;
}

/** A bin's caption, laid out in scene (viewBox) px. */
interface BubbleLayout {
    x: number;
    y: number;
    w: number;
    h: number;
    radius: number;
    lines: string[];
    /** Each line's ALPHABETIC baseline (scene y), from the font's measured metrics. */
    baselines: number[];
    /** Where the caption pops from: its bottom centre, over the bin. */
    tip: { x: number; y: number };
}

/**
 * Lays `sentence` out as a caption whose bottom sits BUBBLE_TIP_GAP above `source` (the
 * bin's top, scene px): lowercase, one line up to BUBBLE_ONE_LINE_MAX_W, else two even
 * lines (`balanceTwoLines`), else word-wrapped to BUBBLE_MAX_TEXT_W; centred over the
 * source but slid inward to stay BUBBLE_EDGE inside the scene's width.
 *
 * The lines sit on measured ALPHABETIC baselines — the font's ascent/descent centred in
 * each line box, as CSS would (`baselineInLineBox`) — not `dominant-baseline: central`.
 * `central` centres the em box, which WebKit computes differently: on iPhones the text
 * rode high, leaving a gap between it and the caption's bottom (user report 2026-12-14;
 * docs/ISO_ART_FRAMEWORK.md § "Text in the iso kit").
 */
function layoutBubble(
    sentence: string,
    source: { x: number; y: number },
    emoticon?: string,
): BubbleLayout {
    const words = sentence.toLowerCase().split(/\s+/).filter(Boolean);
    // One line when it fits BUBBLE_ONE_LINE_MAX_W; else two even lines when each fits
    // BUBBLE_MAX_TEXT_W; else (a sentence too long for two) greedy wrap.
    const fitsW = (text: string, max: number) => measureWidth(text) * BUBBLE_TEXT_PX <= max;
    const whole = words.join(" ");
    const balanced = words.length > 1 ? balanceTwoLines(words) : null;
    const lines = fitsW(whole, BUBBLE_ONE_LINE_MAX_W)
        ? [whole]
        : balanced && balanced.every((l) => fitsW(l, BUBBLE_MAX_TEXT_W))
          ? balanced
          : (wrapWords(words, BUBBLE_TEXT_PX, BUBBLE_MAX_TEXT_W) ?? words);
    // The emoticon gets its own last line, added AFTER the sentence is split so it never
    // shifts the balanced break.
    if (emoticon) lines.push(emoticon);
    const textW = Math.max(...lines.map((l) => measureWidth(l) * BUBBLE_TEXT_PX), 0);
    const w = Math.ceil(textW) + 2 * BUBBLE_PAD_X;
    const h = lines.length * BUBBLE_LINE_PX + 2 * BUBBLE_PAD_Y;
    const x = Math.min(Math.max(source.x - w / 2, BUBBLE_EDGE), SCENE_WIDTH - BUBBLE_EDGE - w);
    const bottom = source.y - BUBBLE_TIP_GAP;
    const y = bottom - h;
    const baselineInLine = baselineInLineBox(BUBBLE_LINE_PX, fontLineMetrics(BUBBLE_FONT));
    const baselines = lines.map((_, i) => y + BUBBLE_PAD_Y + i * BUBBLE_LINE_PX + baselineInLine);
    const radius = lines.length === 1 ? h / 2 : BUBBLE_RADIUS;
    return { x, y, w, h, radius, lines, baselines, tip: { x: x + w / 2, y: bottom } };
}

/**
 * Where a bin's caption rises from, relative to the bin's origin: the back corner of its top
 * — the deck's top card when it has one (its back corner sits higher than the platform's),
 * else the bare platform's — so the caption sits off the back edge without covering it.
 */
function bubbleTipFor(count: number, ghost: boolean): { x: number; y: number } {
    // With a hover ghost the caption rises off the GHOST's back corner instead — one layer
    // above the deck, lifted PLACE_DROP_PX — so it never covers the hovering card.
    if (ghost) {
        const back = proj.project(DECK.x, DECK.y, Math.min(count + 1, MAX_LAYERS) * LAYER_PITCH);
        return { x: back.x, y: back.y - PLACE_DROP_PX };
    }
    const shown = Math.min(count, MAX_LAYERS);
    const platformBack = proj.project(PLATFORM.x, PLATFORM.y, 0);
    if (shown === 0) return platformBack;
    const deckBack = proj.project(DECK.x, DECK.y, shown * LAYER_PITCH);
    return deckBack.y < platformBack.y ? deckBack : platformBack;
}

/** The bin's caption: the white capsule, then the sentence's lines, centred. */
const SpeechBubble: React.FC<{ layout: BubbleLayout }> = ({ layout }) => (
    <g
        className="sort-bins__bubble"
        aria-hidden
        style={{ transformOrigin: `${layout.tip.x}px ${layout.tip.y}px` }}
    >
        <path className="sort-bins__bubble-body" d={g2RoundedRectPath(layout.x, layout.y, layout.w, layout.h, layout.radius)} fill={BUBBLE_FILL} />
        <text
            className="sort-bins__bubble-text"
            textAnchor="middle"
            fontFamily={FONTS.sans}
            fontSize={BUBBLE_TEXT_PX}
            fontWeight={WEIGHT.semibold}
            fill={PRINT_INK}
        >
            {layout.lines.map((line, i) => (
                <tspan key={i} x={layout.x + layout.w / 2} y={layout.baselines[i]}>
                    {line}
                </tspan>
            ))}
        </text>
    </g>
);

/**
 * The rim light's white for the deck's TOP layer (IsoSolid → `roundedEdge`,
 * docs/ISO_ART_FRAMEWORK.md § "The rounded edge"). The acp's scene is lit by its `SortLook`,
 * not an iso wash, so this is the unwashed palette's. The layers under the top get no edge:
 * each sits under the next, and a fillet there would read as a doubled seam.
 */
const TOP_EDGE_LIGHT = ISO.edgeLight;
/** A bin with no deck yet (a stable empty list, so the bin's memo holds). */
const NO_CARDS: readonly DiscoverCard[] = [];

interface SortBinProps {
    spec: SortBinSpec;
    /** The bin's rating number, 1–4 (its place in `bins` + 1), printed on its empty top. */
    number: number;
    /** The cards sorted into this bin this session, oldest first; the last is the top card. */
    cards: readonly DiscoverCard[];
    active: boolean;
    /** The held card, while it is over THIS bin: drawn as the hover ghost. Null otherwise. */
    hoverCard: DiscoverCard | null;
    /**
     * This bin's top card is in the player's hand (`heldFromBinId`). The card it drops
     * from `cards` then SNAPS off the deck — no Undo lift-off, since the hand (the carried card,
     * SortBinsHitTester `carry`) is already drawing it (user request 2026-12-14).
     */
    topCardHeld: boolean;
    /**
     * A press is resting on this bin and has not become a drag yet (`pressedBinId`): the
     * top card rises off the deck to the hover-ghost height, like the start of the Undo
     * lift-off but without fading (user request 2026-12-14). Released there, it settles
     * back; dragged off, `topCardHeld` takes over and the card leaves the deck at once.
     */
    topCardPressed: boolean;
    look: SortLook;
}

/** True when the device asks for reduced motion (the place animation is then off). */
function prefersReducedMotion(): boolean {
    return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

/**
 * The deck's top FACE: the mini preview card (the dock's own card — the same word,
 * pinyin, icon and gloss the learner just dragged) lying flat on the top layer at height
 * `z`, mapped onto the face by `faceTransform` composed with the card px → world scale
 * (user request 2026-11-09: "fully render the minipreview card in iso").
 *
 * Drawn as NATIVE SVG (MiniCardSvg, MiniCard's SVG twin laid out on MiniCard's own
 * numbers), not the HTML MiniCard in a <foreignObject>: WebKit painted that HTML without
 * the SVG transforms, so on iOS the face sat flat and unrotated at the scene's corner
 * (fixed 2026-11-10). Like the old foreignObject face, it has no raised shadow — the iso
 * layer under it is its thickness — and keeps its hairline ring.
 */
const DeckFace: React.FC<{ card: DiscoverCard; z: number }> = ({ card, z }) => (
    <g className="sort-bins__face" transform={`${faceTransform(proj, z)} translate(${DECK.x} ${DECK.y}) scale(${FACE_UNITS_PER_PX})`}>
        <MiniCardSvg
            className="sort-bins__face-card"
            language={card.language}
            entryKey={card.entryKey}
            pronunciation={card.pronunciation}
            definition={stripParentheses(card.definition ?? "")}
            iconId={card.iconId}
            background={COLORS.cardFace}
        />
    </g>
);

/**
 * The bin's rating number and the deck's dotted outline (SortBinPrint, shared with the Deck
 * Tower's Add Cards button), printed flat on the platform's top (z 0). The deck's first card
 * covers both completely.
 */
const NumberPrint: React.FC<{ number: number; ink: string }> = ({ number, ink }) => (
    <g className="sort-bins__number" transform={faceTransform(proj, 0, SORT_BIN_NUMBER_AT)}>
        <SortBinPrint number={number} ink={ink} />
    </g>
);

/**
 * Card stock (palette `ISO.card`): the top card's cream face and beige walls. A layer
 * UNDER the top shows only its walls and the sliver of its top in the seam above it, so
 * its top takes the stock's seam tone (`ISO.cardSeam`) and the seams read as lines.
 */
const TOP_CARD_MATERIAL = ISO.card;
const UNDER_CARD_MATERIAL = { ...ISO.card, top: ISO.cardSeam };

/** The prism of deck layer `k` (0 = the bottom card). */
const layerGeometry = (k: number) => prism(proj, DECK, k * LAYER_PITCH, k * LAYER_PITCH + LAYER_SOLID);
/** The world z of the face of a deck whose top is layer `layersShown − 1`. */
const faceZ = (layersShown: number) => (layersShown - 1) * LAYER_PITCH + LAYER_SOLID;

/**
 * One deck's top card: its card-stock slab with the rim light, and its face — the real
 * mini card of `card` (DeckFace). `layersShown` is the deck's height in layers (≥ 1).
 */
const TopCard: React.FC<{ card: DiscoverCard | undefined; layersShown: number }> = ({ card, layersShown }) => (
    <>
        <IsoSolid className="sort-bins__layer" geometry={layerGeometry(layersShown - 1)} material={TOP_CARD_MATERIAL} roundedEdge={TOP_EDGE_LIGHT} />
        {card && <DeckFace card={card} z={faceZ(layersShown)} />}
    </>
);

// Memoized: a highlight change re-renders only the bins whose `active` flipped.
const SortBin = memo(function SortBin({ spec, number, cards, active, hoverCard, topCardHeld, topCardPressed, look }: SortBinProps) {
    const count = cards.length;
    const shown = Math.min(count, MAX_LAYERS);
    // The platform takes the band colour through the tower's wash (SortLook.wash), so it is
    // lit like the Deck Tower's scene by day and night.
    const wash = look.wash;
    const tone = useMemo(() => platformTone(wash(spec.color)), [spec.color, wash]);
    const printInk = wash(PRINT_INK);
    const underLayers = useMemo(() => Array.from({ length: MAX_LAYERS }, (_, k) => layerGeometry(k)), []);

    // Each RISE in the count re-keys the top card's group, remounting it so its place
    // animation plays (state from the previous render, React's "adjust state while
    // rendering" pattern — no effect, no extra paint of the un-animated card).
    // `placingFrom` is the count BEFORE the rise, held until that animation ends: while
    // the new card is on its way down, the deck under it still shows its old top card
    // (its face too — `cards` still holds it), which the new card then covers.
    const [prevCards, setPrevCards] = useState(cards);
    const [placeKey, setPlaceKey] = useState(0);
    const [placingFrom, setPlacingFrom] = useState<number | null>(null);
    // The mirror for Undo taking ONE card back: `lifted` is the card taken off (gone from
    // `cards` by now, so kept here) and the deck height it sat at; it plays the place
    // animation backwards over the deck as it now stands — whose new top card, the one
    // under it, shows its own face — keyed by `liftKey` so back-to-back undos restart it.
    // Any other fall (several at once) just redraws.
    const [lifted, setLifted] = useState<{ card: DiscoverCard; from: number } | null>(null);
    const [liftKey, setLiftKey] = useState(0);
    // The HOVER GHOST (HoverGhost): the held card in iso over this bin's deck. Kept in
    // state rather than read straight off `hoverCard` so it can fade back out after the
    // card leaves (`leaving`); keyed by `ghostKey` so each arrival restarts the fade-in.
    // `prevHoverCard` is last render's `hoverCard`: a drop clears the hover AND grows the
    // deck in the same (batched) render, so a rise whose new top card is the card that
    // was just hovering here is a drop FROM the ghost — the set-down then falls from the
    // ghost's height (`placeFromHover`) and the ghost goes at once, with no fade.
    const [ghost, setGhost] = useState<{ card: DiscoverCard; leaving: boolean } | null>(null);
    const [ghostKey, setGhostKey] = useState(0);
    const [prevHoverCard, setPrevHoverCard] = useState(hoverCard);
    const [placeFromHover, setPlaceFromHover] = useState(false);
    // No animation runs under reduced motion, so nothing would end a hold or a fade-out.
    const animate = !prefersReducedMotion();
    let droppedFromHover = false;
    if (cards !== prevCards) {
        const prevCount = prevCards.length;
        setPrevCards(cards);
        if (count > prevCount) {
            droppedFromHover = prevHoverCard != null && cards[count - 1]?.id === prevHoverCard.id;
            setPlaceKey((k) => k + 1);
            setPlaceFromHover(droppedFromHover);
            setPlacingFrom(animate ? prevCount : null);
            setLifted(null);
            if (droppedFromHover) setGhost(null);
        } else if (count < prevCount) {
            // Undo mid-placement: drop the placement hold and lift the card off instead.
            setPlacingFrom(null);
            // A pickup (`topCardHeld`) is not an Undo: the card is in the hand, so it just
            // leaves the deck.
            const oneBack = animate && count === prevCount - 1 && !topCardHeld;
            if (oneBack) setLiftKey((k) => k + 1);
            setLifted(oneBack ? { card: prevCards[prevCount - 1], from: prevCount } : null);
        }
    }
    if (hoverCard !== prevHoverCard) {
        setPrevHoverCard(hoverCard);
        if (hoverCard) {
            // Arrived (or re-entered mid fade-out): a fresh fade-in.
            setGhost({ card: hoverCard, leaving: false });
            setGhostKey((k) => k + 1);
        } else if (!droppedFromHover) {
            // Left without dropping: fade the ghost back out.
            setGhost((g) => (g && animate ? { ...g, leaving: true } : null));
        }
    }
    const handleGhostEnd = (e: React.AnimationEvent<SVGGElement>) => {
        if (e.target === e.currentTarget && ghost?.leaving) setGhost(null);
    };
    const handlePlaceEnd = (e: React.AnimationEvent<SVGGElement>) => {
        if (e.target === e.currentTarget) setPlacingFrom(null);
    };
    const handleLiftEnd = (e: React.AnimationEvent<SVGGElement>) => {
        if (e.target === e.currentTarget) setLifted(null);
    };
    // The card being lifted off: the old top, at the old height.
    const liftedShown = lifted == null ? 0 : Math.min(lifted.from, MAX_LAYERS);

    // The old top card, still shown under the falling one. At the MAX_LAYERS cap the deck
    // doesn't grow, so the old top sits exactly where the new one lands.
    const oldShown = placingFrom == null ? null : Math.min(placingFrom, MAX_LAYERS);
    const underCount = oldShown == null ? shown - 1 : Math.min(oldShown, shown) - 1;

    const className = ["sort-bins__bin", active && "sort-bins__bin--active"].filter(Boolean).join(" ");
    return (
        <g
            className={className}
            role="img"
            aria-label={`${number}. ${spec.label}: ${count}`}
        >
            <IsoPlatform
                rect={PLATFORM}
                thickness={PLATFORM_THICKNESS}
                ground={{ z: -PLATFORM_THICKNESS - GROUND_GAP, color: look.ground }}
                tone={tone}
                floating
            >
                {/* The bare platform's number, under the deck: the first card covers it. */}
                <NumberPrint number={number} ink={printInk} />
                {underLayers.slice(0, Math.max(underCount, 0)).map((geometry, k) => (
                    <IsoSolid key={k} className="sort-bins__layer" geometry={geometry} material={UNDER_CARD_MATERIAL} />
                ))}
                {/* While a card is being placed: the deck as it was, old top face and all. */}
                {oldShown != null && oldShown > 0 && (
                    <g className="sort-bins__old-top">
                        <TopCard card={cards[(placingFrom ?? 0) - 1]} layersShown={oldShown} />
                    </g>
                )}
                {/* The press lift (`topCardPressed`), outside the place animation's group so
                    the two transforms compose. Keyed by the top card: when the pressed card
                    leaves for the hand, the card under it mounts at rest instead of riding
                    the lift's transition back down. */}
                <g
                    key={`press-${cards[count - 1]?.id ?? "none"}`}
                    className={topCardPressed ? "sort-bins__press sort-bins__press--lifted" : "sort-bins__press"}
                >
                    {/* The top card and its face, set down together (PLACE_DROP_PX). */}
                    <g
                        key={placeKey}
                        className={placeKey === 0 ? "sort-bins__top" : placeFromHover ? "sort-bins__top sort-bins__placed--from-hover" : "sort-bins__top sort-bins__placed"}
                        onAnimationEnd={handlePlaceEnd}
                    >
                        {shown > 0 && <TopCard card={cards[count - 1]} layersShown={shown} />}
                    </g>
                </g>
                {/* The held card, in iso, hovering where it will be set down from. */}
                {ghost && (
                    <g
                        key={`ghost-${ghostKey}`}
                        className={ghost.leaving ? "sort-bins__ghost sort-bins__ghost--leaving" : "sort-bins__ghost"}
                        onAnimationEnd={handleGhostEnd}
                    >
                        <g className="sort-bins__ghost-lift">
                            <TopCard card={ghost.card} layersShown={Math.min(count + 1, MAX_LAYERS)} />
                        </g>
                    </g>
                )}
                {/* Undo: the old top card lifting off the deck as it now stands. */}
                {lifted && liftedShown > 0 && (
                    <g key={`lift-${liftKey}`} className="sort-bins__lifted" onAnimationEnd={handleLiftEnd}>
                        <TopCard card={lifted.card} layersShown={liftedShown} />
                    </g>
                )}
            </IsoPlatform>
        </g>
    );
});

/**
 * Publishes the scene's scale as the CSS custom property `--sort-bins-units-per-px` on
 * `el`: how many SVG user units one SCREEN px is. Inside the SVG a CSS `px` is a user
 * unit, so a transform that must cover a screen distance (the page's per-bin entrance
 * slides one full screen width, `100vw`, like a card) multiplies by this. Set before
 * first paint and kept current as the scene resizes.
 */
function useUnitsPerScreenPx(ref: React.RefObject<SVGGElement | null>) {
    useLayoutEffect(() => {
        const el = ref.current;
        const svg = el?.ownerSVGElement;
        if (!el || !svg) return;
        const publish = () => {
            // getScreenCTM().a = screen px per user unit (no rotation or skew here).
            const scale = el.getScreenCTM()?.a;
            if (scale && scale > 0) el.style.setProperty("--sort-bins-units-per-px", String(1 / scale));
        };
        publish();
        const observer = new ResizeObserver(publish);
        observer.observe(svg);
        return () => observer.disconnect();
    }, [ref]);
}

/**
 * The scene y by which a carried card is fully iso: where a pointer coming up from the dock
 * first counts as over a platform of the bottom row — HIT_MARGIN past the lowest front
 * corner — so the bin's iso hover ghost never takes over from a half-turned card.
 */
const FULL_ISO_Y = Math.max(
    ...LAYOUT.origins.map((o) => o.y + proj.project(PLATFORM.x + PLATFORM.w, PLATFORM.y + PLATFORM.d, 0).y),
) + proj.project(HIT_MARGIN / Math.SQRT2, HIT_MARGIN / Math.SQRT2, 0).y;
/** px per world unit of an iso card's true (unforeshortened) size: the flat scale when there is no dock. */
const ISO_FLAT_SCALE = UNIT * Math.SQRT2;
/** An iso card's drawn height, scene px (carriedRaise). */
const ISO_CARD_HEIGHT = proj.project(DECK.w, DECK.d, 0).y;

/** What a drag's carried card is drawn from, fixed at pickup. */
interface CarriedDrag {
    card: DiscoverCard;
    pickup: React.ComponentProps<typeof CarriedCard>["pickup"];
    flatScale: number;
    initialPose: CarriedPose;
}

/** Distance (world units) from a floor point to a world rect; 0 inside it. */
function distanceToRect(x: number, y: number, r: WorldRect): number {
    const dx = Math.max(r.x - x, 0, x - (r.x + r.w));
    const dy = Math.max(r.y - y, 0, y - (r.y + r.d));
    return Math.hypot(dx, dy);
}

const SortBins: React.FC<SortBinsProps> = ({ bins, decks, look, hitTesterRef, onTopCardGrab, heldFromBinId = null, pressedBinId = null, className }) => {
    const sceneRef = useRef<SVGGElement>(null);
    // The CARRIED card (SortBinsHitTester → `carry`, CarriedCard.tsx). State set once per
    // drag; every later move goes straight to the component through `carriedRef`.
    const [carried, setCarried] = useState<CarriedDrag | null>(null);
    const carriedRef = useRef<CarriedCardHandle>(null);
    // The bin a held card is over (SortBinsHitTester → `highlight`). Local state, not a
    // prop, so a crossing re-renders this scene only.
    // `card` is the held card, drawn as the active bin's hover ghost.
    const [hover, setHover] = useState<{ binId: string | null; card: DiscoverCard | null }>({ binId: null, card: null });
    const activeBinId = hover.binId;
    useUnitsPerScreenPx(sceneRef);
    const fontEpoch = useFontLoadEpoch();
    // The active bin's speech bubble: its sentence, its tail on the bin's top (which rises
    // with its deck). Re-laid once web fonts load (fontEpoch).
    const activeIndex = bins.findIndex((b) => b.id === activeBinId);
    const activeSpec = activeIndex >= 0 ? bins[activeIndex] : null;
    // The decks as drawn: the held card (useBinCardMove) is off its deck while in the hand.
    // Memoized per hold, so a highlight change hands every SortBin the same arrays.
    const shownDecks = useMemo(() => {
        const from = heldFromBinId ? decks[heldFromBinId] : undefined;
        if (!heldFromBinId || !from || from.length === 0) return decks;
        return { ...decks, [heldFromBinId]: from.slice(0, -1) };
    }, [decks, heldFromBinId]);
    const activeCount = activeSpec ? shownDecks[activeSpec.id]?.length ?? 0 : 0;
    const bubble = useMemo(() => {
        const origin = LAYOUT.origins[activeIndex];
        if (!activeSpec || !origin) return null;
        const tip = bubbleTipFor(activeCount, hover.card != null);
        return layoutBubble(
            activeSpec.label,
            { x: origin.x + tip.x, y: origin.y + tip.y },
            activeSpec.emoticon,
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps -- fontEpoch re-measures with the loaded font
    }, [activeSpec, activeIndex, activeCount, hover.card, fontEpoch]);
    // Where the bubble layer is portalled (BUBBLE_LAYER_Z), and the scene's user space →
    // the layer's user space, both read whenever a bubble appears or changes — so the
    // portalled bubble lands exactly where it would inside the scene. The host is looked
    // up then, NOT on mount: during the page's entrance the bins area itself carries a
    // transform (CHROME_ENTRANCE_SX) and would be mistaken for the stacking root. A new
    // host re-runs this effect once its layer has mounted. The map is composed from both
    // screen CTMs, so the host's own transform cancels out. Layout effects re-render
    // before paint, so the bubble never flashes misplaced.
    const [layerHost, setLayerHost] = useState<HTMLElement | null>(null);
    const layerRef = useRef<SVGSVGElement>(null);
    const [sceneToLayer, setSceneToLayer] = useState<string | null>(null);
    useLayoutEffect(() => {
        if (!bubble && !carried) return;
        const host = stackingRootOf(sceneRef.current?.ownerSVGElement ?? null);
        if (host !== layerHost) return setLayerHost(host);
        const scene = sceneRef.current?.getScreenCTM();
        const layer = layerRef.current?.getScreenCTM();
        if (!scene || !layer) return setSceneToLayer(null);
        const m = layer.inverse().multiply(scene);
        setSceneToLayer(`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`);
    }, [bubble, carried, layerHost]);

    // The drop hit test (SortBinsHitTester). `bins` is read through a ref so the tester
    // object stays stable for the page.
    const binsRef = useRef(bins);
    binsRef.current = bins;
    useLayoutEffect(() => {
        let screenToScene: DOMMatrix | null = null;
        // The dock pickup in scene px: the press's height, the card centre's offset from the
        // press (both at the regular face's size, which the card takes in the hand), and
        // `resize` = its dock size over that. Null for a card picked up off a bin.
        let dock: { startY: number; offsetX: number; offsetY: number; flatScale: number; resize: number } | null = null;
        const toScene = (m: DOMMatrix, x: number, y: number) => new DOMPoint(x, y).matrixTransform(m);
        const binAt = (clientX: number, clientY: number): string | null => {
            if (!screenToScene) return null;
            const p = toScene(screenToScene, clientX, clientY);
            let best: string | null = null;
            let bestDist = HIT_MARGIN;
            binsRef.current.forEach((spec, i) => {
                const origin = LAYOUT.origins[i];
                if (!origin) return;
                // Invert the floor projection (z 0): screen x = (x − y)·u, y = (x + y)·u·slope.
                const a = (p.x - origin.x) / UNIT;
                const b = (p.y - origin.y) / (proj.project(1, 1, 0).y / 2);
                const dist = distanceToRect((a + b) / 2, (b - a) / 2, PLATFORM);
                if (dist <= bestDist) {
                    bestDist = dist;
                    best = spec.id;
                }
            });
            return best;
        };
        hitTesterRef.current = {
            snapshot: (pickup) => {
                screenToScene = sceneRef.current?.getScreenCTM()?.inverse() ?? null;
                dock = null;
                if (!screenToScene || !pickup) return;
                const press = toScene(screenToScene, pickup.pointerX, pickup.pointerY);
                const center = toScene(screenToScene, pickup.centerX, pickup.centerY);
                const resize = MINI_CARD_DIMENSIONS[pickup.size].width / MINI_CARD_WIDTH;
                dock = {
                    startY: press.y,
                    offsetX: (center.x - press.x) / resize,
                    offsetY: (center.y - press.y) / resize,
                    // `a` = scene units per client px (the scene is never rotated or skewed).
                    flatScale: (pickup.width * screenToScene.a) / resize / DECK.w,
                    resize,
                };
            },
            binAt,
            carry: (clientX, clientY, card) => {
                if (card == null || !screenToScene) {
                    setCarried((prev) => (prev === null ? prev : null));
                    return false;
                }
                const p = toScene(screenToScene, clientX, clientY);
                const tilt = dock ? carriedTiltAt(p.y, dock.startY, FULL_ISO_Y) : 1;
                const flatScale = dock?.flatScale ?? ISO_FLAT_SCALE;
                // Above the pointer, so the finger does not cover it. Sideways, the flat card
                // hangs from where it was grabbed and eases to centred as it turns.
                const raise = carriedRaise(tilt, DECK.d * flatScale, ISO_CARD_HEIGHT, HELD_CLEARANCE_PX * screenToScene.a);
                const pose: CarriedPose = {
                    x: p.x + (dock ? dock.offsetX * (1 - tilt) : 0),
                    y: p.y - raise,
                    tilt,
                };
                carriedRef.current?.moveTo(pose);
                // Read on the first move only: the card starts where it lay and rises from there.
                const pickup = dock
                    ? { scale: dock.resize, grabX: -dock.offsetX, grabY: -dock.offsetY, rise: raise + dock.offsetY }
                    : { scale: 1, grabX: 0, grabY: 0, rise: raise };
                setCarried((prev) => (prev?.card === card ? prev : { card, pickup, flatScale, initialPose: pose }));
                return true;
            },
            // Stable; returns the previous state when nothing changed, so React bails out
            // and the drag handler can call it on every move.
            highlight: (binId, card) => {
                const nextCard = binId ? card ?? null : null;
                setHover((prev) => (prev.binId === binId && prev.card === nextCard ? prev : { binId, card: nextCard }));
            },
        };
        return () => { hitTesterRef.current = null; };
    }, [hitTesterRef]);
    return (
        // Pinned to the BOTTOM of its box ("xMidYMax"), so the platforms sit just above the
        // on-deck cards however tall the screen; the spare height goes above, under the toolbar.
        <IsoScene proj={proj} viewBox={LAYOUT.viewBox} preserveAspectRatio="xMidYMax meet" className={className} style={{ width: "100%", height: "100%", overflow: "visible" }}>
            <style>{BIN_CSS}</style>
            <g ref={sceneRef} className="sort-bins__scene">
                {/* Drawn farthest first (DRAW_ORDER); the slot class keeps the bin's
                    `bins` index, which the page's entrance stagger keys on. */}
                {DRAW_ORDER.filter((i) => i < bins.length).map((i) => {
                    const spec = bins[i];
                    const origin = LAYOUT.origins[i];
                    return (
                        <g key={spec.id} transform={`translate(${origin.x.toFixed(2)} ${origin.y.toFixed(2)})`}>
                            {/* The entrance hook: the page animates this group per bin
                                (`.sort-bins__bin-slot--<index>`). Its own element because a CSS
                                transform on the outer <g> would replace its `transform`
                                attribute, and the bin's <g> below owns the active-scale
                                transform. */}
                            <g className={`sort-bins__bin-slot sort-bins__bin-slot--${i}`}>
                                {/* The pickup layer: a press on a bin holding cards picks its
                                    top card back up (onTopCardGrab → useBinCardMove). A
                                    persistent group, so the page can capture the pointer
                                    on it while the card's own shapes unmount. */}
                                <g
                                    className="sort-bins__grab"
                                    onPointerDown={onTopCardGrab && (decks[spec.id]?.length ?? 0) > 0 ? (e) => onTopCardGrab(spec.id, e) : undefined}
                                >
                                    {/* The toy layer: grab an EMPTY platform and it gives a
                                        little (rubber band), then springs back on release.
                                        Between the slot (entrance) and the bin (active scale)
                                        so its offset composes with both (ToyPlatformDrag). */}
                                    <ToyPlatformDrag className="sort-bins__toy" disabled={!!onTopCardGrab && (decks[spec.id]?.length ?? 0) > 0}>
                                        <SortBin
                                            spec={spec}
                                            number={i + 1}
                                            cards={shownDecks[spec.id] ?? NO_CARDS}
                                            active={activeBinId === spec.id}
                                            hoverCard={activeBinId === spec.id ? hover.card : null}
                                            topCardHeld={heldFromBinId === spec.id}
                                            topCardPressed={pressedBinId === spec.id}
                                            look={look}
                                        />
                                    </ToyPlatformDrag>
                                </g>
                            </g>
                        </g>
                    );
                })}
            </g>
            {/* The held card's target says its sentence, over the page's header and
                toolbar but under the held card (BUBBLE_LAYER_Z). Keyed by bin, so moving
                to another bin pops a fresh one. */}
            {layerHost && createPortal(
                <>
                    <svg
                        ref={layerRef}
                        className="sort-bins__bubble-layer"
                        aria-hidden
                        style={{ position: layerHost === document.body ? "fixed" : "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none", zIndex: BUBBLE_LAYER_Z }}
                    >
                        {bubble && activeSpec && sceneToLayer && (
                            <g transform={sceneToLayer}>
                                <SpeechBubble key={activeSpec.id} layout={bubble} />
                            </g>
                        )}
                    </svg>
                    {/* The carried card's own layer, over the on-deck cards (CARRIED_LAYER_Z):
                        it leaves from among them. The same
                        box as the bubble layer, so `sceneToLayer` maps into it too. Over a bin
                        the card fades out as the bin's hover ghost fades in (the ghost marks
                        where it will land). React context crosses the portal, so the iso pieces
                        still read this IsoScene's projector and palette. */}
                    <svg
                        className="sort-bins__carried-layer"
                        aria-hidden
                        style={{ position: layerHost === document.body ? "fixed" : "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none", zIndex: CARRIED_LAYER_Z }}
                    >
                        {carried && sceneToLayer && (
                            <g transform={sceneToLayer}>
                                <CarriedCard
                                    key={carried.card.id}
                                    ref={carriedRef}
                                    card={carried.card}
                                    pickup={carried.pickup}
                                    initialPose={carried.initialPose}
                                    unit={UNIT}
                                    flatScale={carried.flatScale}
                                    thickness={LAYER_SOLID}
                                    groundShadow={look.groundShadow}
                                    overBin={activeBinId !== null}
                                />
                            </g>
                        )}
                    </svg>
                </>,
                layerHost,
            )}
        </IsoScene>
    );
};

export default memo(SortBins);
