import { COLORS } from "./colors";

/**
 * roundedEdge — the hairline ROUNDED PERIMETER of an extruded tower-style object (a face
 * standing on a diagonal box-shadow wall stepped 1px along (1, 1)). Instead of a hard
 * corner where face meets wall, the edge reads as a tiny fillet:
 *
 *  - FILLET: one copy of the face outline ROUNDED_EDGE_FILLET_PX along (1, 1), coloured
 *    half-way from face to wall. List it BEFORE the wall copies (box-shadows paint
 *    first-listed on top) so it sits over the wall's first step.
 *  - RIM LIGHT: a crisp 1px inset highlight on the face's top-left edge — the rounded
 *    perimeter catching the (−1, −1) light the walls are shaded against. It is an inset
 *    shadow, so it paints over the face's background but under its children.
 *
 * The wall itself stays the caller's solid wall colour, so the side still reads as a side.
 * Every colour derives from the caller's face + wall pair (and `COLORS.white`), so nothing
 * leaves the framework. The blends are CSS `color-mix(in srgb, …)` rather than `mixHex`
 * so a caller may pass CSS variables — the footer slab's colours are `footerVar(…)`
 * (src/theme/footerChrome.ts), which turn slate on the Dark theme; the browser resolves the mix.
 *
 * ── Three wall shapes ──
 *  - DIAGONAL, outset (the tower style's extrusion: td filter keys, card stock, footer slab):
 *    `roundedEdgeFillet` + `roundedEdgeRimLight` (top-left).
 *  - DIAGONAL, inset (a key set INTO a slab, its wall drawn inside its own box: the footer's
 *    active tab): `roundedEdgeInsetFillet`, listed AFTER the inset wall steps so they cover
 *    all but its last 0.5px, + `roundedEdgeRimLight`.
 *  - STRAIGHT lip (`0 Npx 0 wall` — the wall seen head-on below the face: the flp plates,
 *    the eip keys, the acp / Dictionary / tone-keyboard keycaps, Match Speed cards):
 *    `roundedEdgeFilletDown` + `roundedEdgeRimLightTop` (top edge only — head-on, the light
 *    is straight above the wall, so there is no lit left side). A key with an inset 1px
 *    outline ring passes `insideRingPx` 1 and lists the ring FIRST, so the highlight shows
 *    as the 1px just inside the outline.
 * The standard: every rectangular raised object takes the edge — docs/designGuidelines.md
 * § Buttons → "The rounded edge".
 *
 * History (2026-11-08, on the td filter keys): a full-depth quarter-round turned the wall
 * face-coloured (head-on, most of a quarter-round faces the viewer) and it stopped reading
 * as a side; 2px and 1px fillets plus an inset shade on the face read as too big. 0.5px is
 * the smallest round that still shows (on a 1x desktop screen it may round away, leaving
 * only the rim light).
 *
 * Used by: src/components/FilterKeycaps.tsx (`keyShadow`; td's filter keys),
 *          src/features/discover/sortCardStock.ts (`cardStockShadow`, the pressed stock),
 *          src/components/MobileFooter.tsx (`slabLipShadow`, the footer slab),
 *          src/features/beginnerKeyboard/KeyPreview.tsx (the key-press balloon — an SVG keyhole
 *          painted with `rimLightColor`, mirroring keycapStyle's HELD key: no lip, no fillet),
 *          src/features/deckTower/iso/IsoSolid.tsx (`roundedEdge` — the SVG form of the same edge
 *          on the iso solids: cards, raised plates, the notebook, the lever base, the acp bins'
 *          top layers; it reuses these constants).
 *   Inset: no current users (the footer's active tab dropped its keycap lip 2026-11-10).
 *   Straight lip: theme/towerPlate.ts (`restShadow` — flp plate buttons, game-break plates),
 *          gameBreak/GameBreakToken.tsx (the game token), FlashcardsLearnPage/EipAddKey.tsx
 *          (full thickness; rim light only — outlined keys skip the fillet). NOT the half
 *          keycap (theme/halfKeycap.ts — every Reader key, incl. reading/ReaderMoreInfoKey.tsx),
 *          which draws no rounded edge: its rim light read as a side on a 2px lip (2026-11-27),
 *          FlashcardsLearnPage/EipEntryHeader.tsx (headword tile), discover/AddCardsPage.tsx
 *          (`keycapShadow`), dictionary/DictionaryPageParts.tsx (`Keycap`),
 *          beginnerKeyboard/keycapStyle.ts (`keycapShadow`, every bk key), games/match-speed/
 *          MatchSpeedCard.tsx (`keyShadow`).
 * Docs: docs/designGuidelines.md § Buttons → "The rounded edge"; docs/DECK_TOWER.md § "The filter keys", § "Footer"; docs/TOWER_STYLE_SHIFT.md § "Card stock";
 *       docs/ISO_ART_FRAMEWORK.md § "The rounded edge";
 *       docs/SORT_CARDS_REQUIREMENTS.md § 4.5.
 */

/** The fillet's depth along (1, 1), px. Constant whatever the wall's depth. */
export const ROUNDED_EDGE_FILLET_PX = 0.5;
/** How much white the rim light mixes into the face colour, %. */
export const RIM_LIGHT_WHITE_PCT = 45;
/** The rim light's width inside the face's edge, px. */
export const RIM_LIGHT_PX = 1;

/**
 * The fillet box-shadow — list it before the wall steps. Omit it when there is no wall.
 * `face` / `wall` may be hex or CSS variables.
 */
export const roundedEdgeFillet = (face: string, wall: string) =>
    `${ROUNDED_EDGE_FILLET_PX}px ${ROUNDED_EDGE_FILLET_PX}px 0 ${filletColor(face, wall)}`;

/**
 * The rim-light inset box-shadow on the face's top-left edge. `face` may be a CSS variable.
 * `insideRingPx` pushes it inside an inset outline ring of that width (list the ring first,
 * so it covers the overlap) — as `roundedEdgeRimLightTop` does for straight-lip keys.
 */
export const roundedEdgeRimLight = (face: string, insideRingPx = 0) =>
    `inset ${RIM_LIGHT_PX + insideRingPx}px ${RIM_LIGHT_PX + insideRingPx}px 0 0 ${rimLightColor(face)}`;

/**
 * The rim light's colour: the face mixed RIM_LIGHT_WHITE_PCT toward white. Exported for SVG
 * forms that paint the edge themselves (beginnerKeyboard/KeyPreview.tsx, the key-press balloon).
 */
export const rimLightColor = (face: string) => `color-mix(in srgb, ${face} ${100 - RIM_LIGHT_WHITE_PCT}%, ${COLORS.white})`;
/** The fillet's colour: half-way from face to wall. */
const filletColor = (face: string, wall: string) => `color-mix(in srgb, ${face}, ${wall})`;

/**
 * The fillet for a DIAGONAL wall drawn INSIDE the key's box (inset steps `inset -k px -k px`,
 * k = 1…wallPx): one step past the wall, list it AFTER the steps. Omit it when `wallPx` is 0.
 */
export const roundedEdgeInsetFillet = (face: string, wall: string, wallPx: number) =>
    `inset ${-(wallPx + ROUNDED_EDGE_FILLET_PX)}px ${-(wallPx + ROUNDED_EDGE_FILLET_PX)}px 0 ${filletColor(face, wall)}`;

/** The fillet for a STRAIGHT lip (`0 Npx 0 wall`) — list it before the lip; omit it when the lip is 0. */
export const roundedEdgeFilletDown = (face: string, wall: string) =>
    `0 ${ROUNDED_EDGE_FILLET_PX}px 0 ${filletColor(face, wall)}`;

/**
 * The rim light for a STRAIGHT-lip key: the face's top edge only. `insideRingPx` pushes it
 * below an inset outline ring of that width (list the ring first, so it covers the overlap).
 */
export const roundedEdgeRimLightTop = (face: string, insideRingPx = 0) =>
    `inset 0 ${RIM_LIGHT_PX + insideRingPx}px 0 0 ${rimLightColor(face)}`;

/**
 * THE SOFT EDGE (soft-shape experiment, 2026-12-25; only the `/soft-shapes` test page turns it on): a WIDE fillet round the top face of a
 * diagonal-wall object, in place of the 1px rim light — the face rolls over into its wall
 * rather than meeting it at a line. Two blurred inset shadows: a highlight along the lit
 * top-left edges and the wall's tone along the bottom-right ones. Blurred, so neither reads
 * as a second outline (the reason the hairline was dropped from the floating plates).
 * `fillPx` is about how far in from the edge the roll reaches. The iso scene's form of the
 * same thing is iso/geometry.ts → `filletedPrism`.
 * Used by, when passed `softEdgePx`: theme/floatingPlate.ts (the soft menu keys).
 */
export const softEdge = (face: string, wall: string, fillPx: number) => {
    const offset = fillPx / 2;
    return [
        `inset ${offset}px ${offset}px ${offset}px ${rimLightColor(face)}`,
        `inset ${-offset}px ${-offset}px ${fillPx}px ${wall}`,
    ];
};
