import { COLORS } from "../theme/colors";
import { keycapPressSx } from "../theme/keycapPress";
import { roundedEdgeFillet, roundedEdgeRimLight } from "../theme/roundedEdge";
import { shadeHex } from "../theme/shadeHex";
import { FLP_CARD_PANEL_RADIUS_RATIO, FLP_CARD_STOCK_INSET_RATIO } from "../theme/cardStockRatios";
import { MINI_CARD_DIMENSIONS, type MiniCardSize } from "./miniCardFace";

/**
 * miniCardStock — the Deck Tower's CARD STOCK on a mini card (cream rim + inset beige
 * panel) drawn as one thick panel: a wall (4px; 6px on the `large` face — STOCK_DEPTH), a cast shadow on the ground, no outline;
 * the grey "already sorted" variant; and the pushed-back press of a card whose tap opens
 * something.
 *
 * Shared (src/components) since 2026-12-07 — acp and td's cards page both draw it — it used to live in features/discover/sortCardStock.ts (acp's
 * pack; that file keeps the levitation bob and re-exports the rest) and
 * features/deckTower/towerCardStock.ts (td's cards page; deleted).
 *
 * Drawn by:
 *   - discover/AddCardsPage → DraggableCard (the on-deck pack; adds drag lift + hover raise)
 *   - discover/CarriedCard (its SVG twin in the hand; reads `STOCK_DEPTH`)
 *   - discover/SkippedCardsSheet → RecyclableSkippedCard (the hidden skipped-cards grid)
 *   - deckTower/TowerCardsPage + cardView/TowerCardView (`TOWER_CARD_STOCKS`, through
 *     MiniVocabCard `stock`; no levitation; pushed back on press)
 *   - cardIcons/editor/DesignUseTray (`TOWER_CARD_STOCKS.compact`, the icon editor's
 *     saved-design previews, on the white CardEditPanel; the pick wears
 *     `selectedTowerCardStock`, an ink ring traced round the slab)
 *   - studyChallenge/ChallengeWordCard (`towerCardStockSx`, pressable only while
 *     strikeable; on the white ChallengeSheet and View Challenge's paper ground)
 *   - ProvisionalCardGrid (`STILL_CARD_STOCKS`: read-only lent-card previews, no press)
 *   - community/CommunityDesignCard (`TOWER_CARD_STOCKS`, through MiniVocabCard `stock`;
 *     the Community rows' design tiles, cast shadow off the Tier 2 look's ground)
 *
 * Layer: shared styling helper (src/components) — pure values, no React.
 * Docs: docs/SORT_CARDS_REQUIREMENTS.md § 4.5 (card stock), § 5.1a (skipped sheet);
 *       docs/TOWER_STYLE_SHIFT.md § "Card stock"; docs/DECK_TOWER.md § "The cards page";
 *       docs/COMMUNITY_PAGE.md § Look.
 */

/**
 * The card stock is drawn as ONE THICK PANEL (user request 2026-11-05) — a cream face
 * standing on a solid wall, a cast shadow beneath.
 * It replaced a thin stock (unoutlined 2px wall, inset ring on the face only, a flat
 * hard-edged cast shadow) that read as a STACK of cards: the ring stopped at the face,
 * splitting face from wall, and the flat shadow was the card's rounded outline again a
 * few px further out — a second card behind. Its pieces, as box-shadows (first-listed
 * paints on top):
 *   1. the WALL — the card's thickness, seen below and to the right of the face, as
 *      the bins' iso cards show their front and right walls. box-shadow cannot slant,
 *      so it is the face's outline stepped 1px at a time along the (1, 1) extrusion
 *      vector, one copy per px of the size's `wall` (STOCK_DEPTH), so it stays continuous;
 *   2. a CAST SHADOW on the ground in the caller's `groundShadow` (the iso shadow
 *      rule's tone for that ground), falling down-right past the wall like the tower's
 *      own shadows. Kept near-solid — a 2px blur only softens its edge so it does not
 *      read as another card. A wide soft blur was tried 2026-11-05 and vanished: the
 *      tone is only `SHADOW_DEPTH` (10%) darker than the ground (deckTower/iso/light.ts
 *      → `shadowTone`), and a 10px blur spread that faint step out to nothing. A sorted
 *      card has none — see SORTED_STOCK.
 */
const PANEL_WALL_PX = 4;
/*
 * NO OUTLINE (user call 2026-11-06). The stock used to carry a 1px `textFaint` line round
 * the whole silhouette (face + wall); it was tried across td's iso scene and filter keys,
 * disliked, and removed everywhere. The panel's edge is its wall and cast shadow, the
 * tower style's rule (docs/TOWER_STYLE_SHIFT.md: "Edge — drawn by the object's own wall,
 * rim or shadow"). It is an exception to CLAUDE.md "Buttons & cards", like the rest of the
 * tower world.
 */
/** How far the cast shadow reaches past the wall, right and down, and its blur, px (at rest). */
const PANEL_SHADOW_REACH_PX = 4;
const PANEL_SHADOW_BLUR_PX = 2;
/**
 * A held card is lifted further off the ground, so its shadow falls further away and
 * softer: at full lift (`lift` = 1) the reach and blur are HELD_SHADOW_GROWTH × their
 * resting values. DraggableCard springs `lift` 0 → 1 on pickup and back on a miss.
 */
const HELD_SHADOW_GROWTH = 2.5;

/**
 * The slab's DEPTH, per face size, px. The `large` face (the big preview: td's cards page
 * and the Community rows at two per row, acp's single-card pack, the card view's zoom
 * ghost) is the regular card enlarged — its corner radius and mastery strip scale by
 * LARGE_FACE_SCALE (146 / 92 ≈ 1.59, miniCardFace.ts) — so its thickness grows too, or
 * the bigger card reads as a thinner one (user report 2026-12-10: at a flat 4px the large
 * wall was 2.7% of its width vs the regular's 4.3%). ×1.5 rather than ×1.59: the wall is
 * drawn in whole 1px steps, so 6px. `compact` keeps the regular depth, as it keeps the
 * regular chrome unscaled.
 *   wall  — the panel's thickness (the (1, 1) extrusion);
 *   reach — how far the resting cast shadow falls past the wall;
 *   blur  — the resting cast shadow's blur;
 *   sink  — how far a pressed card moves back toward its shadow (cardStockPressSx).
 */
interface StockDepth {
    wall: number;
    reach: number;
    blur: number;
    sink: number;
}
const REGULAR_DEPTH: StockDepth = {
    wall: PANEL_WALL_PX,
    reach: PANEL_SHADOW_REACH_PX,
    blur: PANEL_SHADOW_BLUR_PX,
    sink: 2,
};
export const STOCK_DEPTH: Record<MiniCardSize, StockDepth> = {
    regular: REGULAR_DEPTH,
    compact: REGULAR_DEPTH,
    large: { wall: 6, reach: 6, blur: 3, sink: 3 },
    micro: REGULAR_DEPTH,
};

/**
 * An already-sorted card: the card stock's three tones translated into greys, keeping the
 * stock's light rim → deeper panel → deeper-still wall order, so the wall reads as the
 * card's own edge. (The wall used to be the SAME grey as the face, `COLORS.header`, and
 * a wall the face's colour reads as a second card stacked behind — user report 2026-10-29.)
 * The wall is the panel darkened one iso step, exactly how `COLORS.cardWall` is derived
 * from `cardBeige` (`shadeHex(…, 0.07)`); rim and panel are framework greys.
 */
export const SORTED_STOCK = {
    rim: COLORS.header,
    panel: COLORS.card,
    wall: shadeHex(COLORS.card, 0.07),
} as const;
/** How faint a sorted card's print (icon, word, definition) is, under its grayscale. */
export const SORTED_PRINT_OPACITY = 0.4;

/** The wall's 1px steps, 1…wallPx. */
const wallSteps = (wallPx: number) => Array.from({ length: wallPx }, (_, i) => i + 1);
/**
 * The panel's wall with a hairline ROUNDED perimeter (theme/roundedEdge.ts, user request
 * 2026-11-08 — the td filter keys' edge): a 1px rim light on the cream rim's top-left edge
 * and a 0.5px fillet, half-way between the rim and wall colours, over the wall's first
 * step. `face` is the rim the wall stands under (cream, or the sorted grey).
 */
const panelWall = (face: string, wall: string, depth: StockDepth) => [
    roundedEdgeRimLight(face),
    roundedEdgeFillet(face, wall),
    ...wallSteps(depth.wall).map((k) => `${k}px ${k}px 0 ${wall}`),
];
export const panelCastShadow = (groundShadow: string, lift: number, depth: StockDepth) => {
    const growth = 1 + (HELD_SHADOW_GROWTH - 1) * lift;
    const offset = (depth.wall + depth.reach * growth).toFixed(2);
    const blur = (depth.blur * growth).toFixed(2);
    return `${offset}px ${offset}px ${blur}px ${groundShadow}`;
};

/**
 * The stock's whole box-shadow: wall and cast shadow (at `lift`), at `size`'s depth
 * (STOCK_DEPTH). A sorted card is GROUNDED — it stands on the ground rather than floating
 * over it, so it casts no shadow and never lifts; its wall is in SORTED_STOCK's grey.
 */
export const cardStockShadow = (sorted: boolean, groundShadow: string, lift = 0, size: MiniCardSize = "regular") => {
    const depth = STOCK_DEPTH[size];
    return (
        sorted
            ? panelWall(SORTED_STOCK.rim, SORTED_STOCK.wall, depth)
            : [...panelWall(COLORS.cardFace, COLORS.cardWall, depth), panelCastShadow(groundShadow, lift, depth)]
    ).join(", ");
};

/**
 * A card-stock card PUSHED BACK — held under the finger, it stops FLOATING but is not
 * flattened: the panel keeps its whole wall (it is still a thick card), and
 * only the cast shadow — the gap between the card and the ground, the thing that reads as
 * levitation — is gone. The face moves the size's `sink` (STOCK_DEPTH) down-right, toward where its shadow
 * fell, so the card reads as pushed back onto the ground rather than merely un-shadowed.
 * (A first version sank the face the full wall depth onto a bare outline; flush was too far
 * — user call 2026-11-06.) This is the `sorted` silhouette in the live wall colour.
 *
 * The press of a card-stock card whose tap OPENS something (td's cards page → the cdp,
 * through MiniVocabCard `stock`): the app's raised-key press (theme/keycapPress.ts —
 * snaps, min held time from the app-wide delegate), pushed back diagonally (the light's
 * (1, 1) direction, the way the wall and shadow fall) rather than straight down. The tap's action fires on release (`click`), so the card
 * is down while held and the page changes as the finger lifts.
 *
 * Moves through `transform`. These cards are useScrollStretch track elements
 * (MiniVocabCardGrid), but the stretch writes the separate `translate` property, so the
 * two compose. (A press that moves past the delegate's drag slop — a scroll — lets the
 * card up at once anyway.)
 *
 * Spread AFTER any `&:hover` shadow: on touch, `:hover` sticks after a tap, and the
 * pressed selectors share its specificity, so the later one wins.
 */
export const cardStockPressSx = (groundShadow: string, size: MiniCardSize = "regular") => {
    const depth = STOCK_DEPTH[size];
    return keycapPressSx({
        restShadow: cardStockShadow(false, groundShadow, 0, size),
        pressedShadow: panelWall(COLORS.cardFace, COLORS.cardWall, depth).join(", "),
        pressedX: depth.sink,
        pressedY: depth.sink,
    });
};

/**
 * The Deck Tower's CARD STOCK on a mini card (docs/TOWER_STYLE_SHIFT.md § "Card stock"):
 * the face is the cream rim (`COLORS.cardFace`, passed as MiniCard `background`) with the
 * beige printed panel inset in it — `FLP_CARD_STOCK_INSET_RATIO` of the card's width in
 * from every edge, corners `FLP_CARD_PANEL_RADIUS_RATIO`, the ratios CardFaceSide paints
 * every flp face with — plus the thick-panel box-shadow above. The panel is a `::before`,
 * so it paints FIRST: MiniCard's icon layer, icon and text all sit over it.
 */
export const sortCardStockSx = (size: MiniCardSize, sorted: boolean, groundShadow: string) => {
    const width = MINI_CARD_DIMENSIONS[size].width;
    const panelInset = `${width * FLP_CARD_STOCK_INSET_RATIO}px`;
    const panelRadius = `${width * FLP_CARD_PANEL_RADIUS_RATIO}px`;
    return {
        boxShadow: cardStockShadow(sorted, groundShadow, 0, size),
        // The printed panel as a clip shape, under the same name `CardFaceSide` gives the
        // big face's: `CardIconLayer` reads it, so an advanced layout's icons are cut at the
        // panel's edge instead of painting over the cream rim — the mini mirrors the big
        // preview. (The mini's word/definition sit at fixed insets inside the panel already.)
        "--card-panel-clip": `inset(${panelInset} round ${panelRadius})`,
        "&::before": {
            content: '""',
            position: "absolute",
            inset: panelInset,
            borderRadius: panelRadius,
            // `--mini-card-panel` lets a card with its OWN colour (an advanced-layout vet
            // card's `cardColor`, set by MiniVocabCard `stock`) fill the panel while the rim
            // stays cream — the flp card stock's rule (CardFaceSide). Unset on
            // every acp card, so they keep the beige.
            backgroundColor: sorted ? SORTED_STOCK.panel : `var(--mini-card-panel, ${COLORS.cardBeige})`,
            pointerEvents: "none",
        },
    } as const;
};

/**
 * The cards' cast-shadow colour: a CSS variable set from the sky on whatever holds the
 * cards — TowerCardsPage's root, the card view's zoom ghost — so a sky that changes
 * every frame (a pan's blend) never re-renders a card.
 */
export const GROUND_SHADOW_VAR_NAME = "--tower-cards-ground-shadow";
/** The var itself, for a `box-shadow` that reads it (the stock below, the shared FilterKeycaps). */
export const GROUND_SHADOW_VAR = `var(${GROUND_SHADOW_VAR_NAME})`;

/**
 * The stock every card is printed on — acp's thick panel (sortCardStock
 * `sortCardStockSx`: wall + cast shadow; `cardStockPressSx`: pushed back on
 * press). Also the stock of the card view's zoom ghost (cardView/TowerCardView), so the
 * ghost is exactly the tapped tile. Its `&:hover` keeps the panel's shadow: the flat
 * face's hover elevation would replace the wall and shadow on a desktop hover.
 *
 * `pressable` false drops the press for a card whose tap does nothing (a read-only
 * preview): a card that sinks under the finger promises an action it does not have.
 *
 * The cast shadow reads `GROUND_SHADOW_VAR`, so whatever HOLDS the cards must set
 * `GROUND_SHADOW_VAR_NAME` to `shadowTone(<its ground>)` (theme/shadeHex.ts). Unset, the
 * var is invalid and the browser drops the whole box-shadow — the card loses its wall too.
 */
export const towerCardStockSx = (size: MiniCardSize, pressable = true) => ({
    ...sortCardStockSx(size, false, GROUND_SHADOW_VAR),
    "&:hover": { boxShadow: cardStockShadow(false, GROUND_SHADOW_VAR, 0, size) },
    // Pressed, the card is pushed back flush with the sky (no wall, no shadow); the card
    // view opens on release. After `&:hover`, so a sticky touch hover cannot mask the press.
    ...(pressable ? cardStockPressSx(GROUND_SHADOW_VAR, size) : {}),
    // No mastery-strip override: the strip used to span the card (8px in) and was
    // squeezed in here off the cream rim; since 2026-11-29 MiniCard draws it as a short
    // centred bar (MINI_CARD_BAR_STRIP, miniCardFace.ts) that sits well inside the panel.
});

const towerCardStock = (size: MiniCardSize, pressable: boolean) => ({
    rim: COLORS.cardFace,
    sx: towerCardStockSx(size, pressable),
});

/**
 * One stock per face size, built once at module level so each identity never changes —
 * every memoized card receives it. `compact` is the icon editor's design tray.
 */
export const TOWER_CARD_STOCKS: Record<MiniCardSize, ReturnType<typeof towerCardStock>> = {
    regular: towerCardStock("regular", true),
    large: towerCardStock("large", true),
    compact: towerCardStock("compact", true),
    micro: towerCardStock("micro", true),
};

/**
 * A SELECTED card stock (the icon editor's design tray, docs/CARD_ICON_LAYOUT.md § "Use
 * mode"): the stock's wall and cast shadow plus an ink outline `ringPx` wide that traces the
 * whole slab — the face AND its diagonal wall — so the ring hugs the thick panel. A plain
 * rectangle around the card cannot: the slab is a face stepped down-right, so a box ring
 * leaves empty corners top-right and bottom-left (user report 2026-12-07).
 *
 * How: under the wall, the same (k, k) copies again with a `ringPx` SPREAD in the ring colour;
 * the face and wall paint over all but the `ringPx` band outside their union. Listed after the
 * wall so they paint beneath it, and before the cast shadow so the ring sits over the shadow.
 * Applied at rest and on hover; a press still swaps to the pushed-back stock (no ring while
 * the finger is down).
 */
export const cardStockSelectedShadow = (ring: string, groundShadow: string, ringPx = 2, size: MiniCardSize = "regular") => {
    const depth = STOCK_DEPTH[size];
    return [
        ...panelWall(COLORS.cardFace, COLORS.cardWall, depth),
        `0 0 0 ${ringPx}px ${ring}`,
        ...wallSteps(depth.wall).map((k) => `${k}px ${k}px 0 ${ringPx}px ${ring}`),
        panelCastShadow(groundShadow, 0, depth),
    ].join(", ");
};

/** td's stock for `size`, SELECTED: ringed in `ring` (see cardStockSelectedShadow). */
export const selectedTowerCardStock = (size: MiniCardSize, ring: string, ringPx = 2) => {
    const shadow = cardStockSelectedShadow(ring, GROUND_SHADOW_VAR, ringPx, size);
    return {
        rim: COLORS.cardFace,
        // Overriding `&:hover` in place keeps its position BEFORE the press rules, so a
        // press still wins over a sticky touch hover.
        sx: { ...towerCardStockSx(size, true), boxShadow: shadow, "&:hover": { boxShadow: shadow } },
    };
};

/** The same stocks without the press, for read-only previews (ProvisionalCardGrid). */
export const STILL_CARD_STOCKS: Record<MiniCardSize, ReturnType<typeof towerCardStock>> = {
    regular: towerCardStock("regular", false),
    large: towerCardStock("large", false),
    compact: towerCardStock("compact", false),
    micro: towerCardStock("micro", false),
};

/**
 * Room a stock card of `size` needs right and below its box, px: the wall plus the
 * resting cast shadow's reach and blur. A scroll container (which clips both axes) pads
 * by this so the slab is not cut off. The constants below are the regular/compact depth —
 * their callers (ProvisionalCardGrid, DesignUseTray) draw only those sizes.
 */
export const cardStockOverhangPx = (size: MiniCardSize) => {
    const depth = STOCK_DEPTH[size];
    return depth.wall + depth.reach + depth.blur;
};
export const CARD_STOCK_OVERHANG_PX = cardStockOverhangPx("regular");
/**
 * The wall alone at `size`, px — how far the slab's silhouette reaches right and below its
 * face box (the (1, 1) extrusion; box-shadow, so outside the element's measured rect).
 * Read by a selection ring that must enclose the whole slab, and by td's card view, whose
 * zoom lands the WHOLE keycap (face + wall) on the hero (TowerCardView → `zoom`).
 */
export const cardStockWallPx = (size: MiniCardSize) => STOCK_DEPTH[size].wall;
/** The regular/compact wall, px (cardStockWallPx). */
export const CARD_STOCK_WALL_PX = cardStockWallPx("regular");
