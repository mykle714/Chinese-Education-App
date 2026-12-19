import { HEADWORD_TILE_MIN } from "./EipEntryHeader";
import { SPEAKER_BUTTON_SIZE } from "../../../components/SpeakerButton";
import { KEY_LIP, SWITCH_KEY_HEIGHT, SWITCH_KEY_WIDTH } from "../../beginnerKeyboard/keycapStyle";

/**
 * eipBandLayout — the geometry of the eip's tinted upper band, shared by its two FACES: the
 * word face (EipUpperPanel) and the compare face (compare/CompareBand), which is laid over
 * it. Both must put their pinned corner control and title row on the same pixels.
 *
 * Layer: feature layout constants (src/features/flashcards). Pure.
 * Depended on by: EipUpperPanel, EipBandCaret, EipBandTitle, compare/CompareBand.
 * Docs: docs/EIP_SHEET_GESTURES.md § Telescope; docs/WORD_COMPARE_FEATURE.md § Layout.
 */

// Vertical rhythm (2026-10-29, tightened from the design's `.eip{gap:14px}`):
//   TRAIL_TOP_PAD  space above the trail row — at the open height it is the gap between the
//                  panel's top edge and the trail (the sheet itself has no top padding,
//                  `edgePadding={false}`); at max it adds to the title row's own 8px.
//   HEADER_GAP     trail row → entry header.
//   HEADER_BOTTOM_PAD  entry header → the shelf's lip (owned here since 2026-11-05; it was
//                  the `padding-bottom` InfoCardSection passed to EipEntryHeader).
export const TRAIL_TOP_PAD = 10;
export const HEADER_GAP = 6;
export const HEADER_BOTTOM_PAD = 17;
// The trail row is as tall as the design's 36px round buttons, so the caret and the Add
// key sit on one line whatever the trail holds.
export const TRAIL_ROW_HEIGHT = 36;
// The empty band above and below the row's tallest buttons (the 30px speaker and Add key;
// the crumbs are shorter), which the overstretch also closes.
export const TRAIL_ROW_SLACK = (TRAIL_ROW_HEIGHT - SPEAKER_BUTTON_SIZE) / 2;

// OVERSTRETCH (SheetPanel `squeezeOnOverstretch`, 2026-11-05). Pulled past max, the panel
// gives up EVERY vertical gap below the title row (`squeezable` = the three above, plus
// the trail row's slack around its 30px buttons, TRAIL_ROW_SLACK above and below). No
// component changes height, and the TITLE ROW ("More Info" + flame, and the pinned caret)
// is not affected at all: it stays put while the rows below it close up toward the shelf.
// The keycap's 4px bottom margin is NOT spacing — it holds the keycap's lip — so it stays.
// The squeeze is a fraction `--sheet-squeeze` (0 → 1, rubber-banded) of `squeezable`.
//
// Applied as a relative `top` offset, not padding, so the content's layout height (which
// SheetPanel measures) never changes; and not a transform, which would make the trail row
// a containing block for any `position: fixed` popup inside it. In frame coordinates the
// shrinking frame lifts the bottom-anchored content by the whole squeeze
// S = squeezable·f, so each row is pushed back DOWN by the gaps BELOW it:
//   title  +S              → does not move
//   trail  +(below+bottom)·f → its buttons close up on the title (TRAIL_TOP_PAD + top slack)
//   header +bottom·f        → closes up on the trail (bottom slack + HEADER_GAP), and the
//                             shelf closes up on it (HEADER_BOTTOM_PAD)
// The trail row keeps its 36px box: shifting the BOX by less than the shelf moves its
// buttons, so its slack closes without the row (or anything in it) changing height.
// With no header row, both header gaps drop out. With an Add key the
// row's bottom slack stays: the key's lip hangs into it (the same reason the headword
// keycap keeps its 4px margin).
/** Pushes a row down by `px` × the live squeeze fraction. */
export const squeezeShift = (px: number) => ({
    position: "relative" as const,
    top: `calc(${px}px * var(--sheet-squeeze, 0))`,
    transition: "top var(--sheet-telescope-transition, 0ms) ease-out",
});

// The compare face's pinned back arrow (EipBandCaret `kind="back"`), top-left. Its top sits
// this far below the frame's top: centred on the trail row at the open height, and on
// PageHeader's leaf `padTop` (27) at max.
export const CARET_GLYPH_PX = 22;
export const CARET_OPEN_TOP = TRAIL_TOP_PAD + TRAIL_ROW_HEIGHT / 2 - CARET_GLYPH_PX / 2;
export const CARET_TRAVEL = 27 - CARET_OPEN_TOP;
// The tap target around the glyph, and how far it overhangs the glyph on each side.
export const CARET_HIT_PX = 40;
export const CARET_HIT_OVERHANG = (CARET_HIT_PX - CARET_GLYPH_PX) / 2;

// The word face's down key (PanelDownKey), pinned TOP-RIGHT on the same two lines, centred
// with its lip counted as part of it.
export const DOWN_KEY_OPEN_TOP = Math.round(TRAIL_TOP_PAD + (TRAIL_ROW_HEIGHT - SWITCH_KEY_HEIGHT - KEY_LIP) / 2);
export const DOWN_KEY_TRAVEL = 27 - DOWN_KEY_OPEN_TOP;

// The trail row's leading cluster, in px from the panel gutter: speaker · compare · trail.
// The speaker's ink starts on the gutter, the trail on a one-character headword keycap's right
// edge (the gloss's line), and compare sits midway between what the eye sees on each side.
export const TRAIL_ROW_GAP = 6;
export const TRAIL_LEFT = HEADWORD_TILE_MIN;
const SPEAKER_INK_HALF = 8;                             // half of the 20px volume glyph's ink.
export const SPEAKER_CENTER = SPEAKER_INK_HALF;
export const COMPARE_CENTER = (SPEAKER_CENTER + SPEAKER_INK_HALF + TRAIL_LEFT) / 2;

// The trail row's RIGHT end keeps clear of the down key at the open height. Toward max the key
// rides up to the title row and the row's right end slides out to `endPx`. The slide waits for
// the first half of the travel: until then the two still share a line, and the Add key would
// slide in behind the down key.
const DOWN_KEY_RESERVE = SWITCH_KEY_WIDTH + TRAIL_ROW_GAP;
/** The trail row's right margin: the down key's reserve at the open height → `endPx` at max. */
export const trailRightMargin = (endPx: number) =>
    `calc(${DOWN_KEY_RESERVE}px + ${endPx - DOWN_KEY_RESERVE}px * max(0, 2 * var(--sheet-telescope-t, 0) - 1))`;
