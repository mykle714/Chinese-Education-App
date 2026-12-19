/**
 * flameGlyph.ts — the filled `local_fire_department` glyph (Material Symbols Rounded, weight
 * 400) as an SVG path in its native `0 -960 960 960` box, for flames drawn as SVG rather
 * than with the icon font. Pixel-identical to `<Icon name="local_fire_department" fill={1}>`.
 *
 * Layer: client constants (minute-points feature). Used by BracketFlame.tsx and the Deck
 * Tower's floor print (src/features/deckTower/TowerBankPrint.tsx).
 */
export const FILLED_FLAME_GLYPH =
    "M160-400q0-116 71.5-225T428-811q17-11 34.5-.5T480-780v72q0 34 23.5 57t57.5 23q18 0 33.5-7.5T622-658q8-9 18-12.5t19 2.5q66 45 103.5 116T800-400q0 95-49 171.5T622-113q23-26 35.5-58t12.5-67q0-38-14-71.5T615-370L480-502 346-370q-28 27-42 60.5T290-238q0 35 12.5 67t35.5 58q-80-39-129-115.5T160-400Zm320-18 92 90q18 18 28 41t10 49q0 53-38 90.5T480-110q-54 0-92-37.5T350-238q0-26 9.5-49t28.5-41l92-90Z";

/** The side of the glyph's square box; the box spans x 0..960 and y -960..0. */
export const FLAME_GLYPH_BOX = 960;
/** The flame's visible sides within that box: a sixth of it is empty on each side. */
export const FLAME_INK_X = { left: 160, right: 800 };
