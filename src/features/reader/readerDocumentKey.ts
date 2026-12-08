import { COLORS, RAMP, type RampHue } from "../../theme/colors";
import { halfKeycapSx } from "../../theme/halfKeycap";
import type { RowTones } from "../../components/primitives/Row";
import type { Tier2Look } from "../../timeOfDay/tier2Look";

/**
 * readerDocumentKey — the `/reader` home's DOCUMENT KEY: a document (grid card or list
 * row) drawn as a whole half keycap in the document's hue (readerListOrder.ts →
 * `readerDocumentHue`: its collection's hue — purple = a document (own or built-in),
 * yellow = a journal entry; ReaderStoryCollection.tsx draws the Adventures collection's stories in green).
 * Owner's call 2026-11-27: "all the reader home buttons including
 * documents should be restyled like this … redo the grid style documents".
 *
 *   face    RAMP[hue].mid          (the colour the old icon tile / row avatar wore)
 *   lip     RAMP[hue].mark, 2px    (theme/halfKeycap.ts; the hued-key pairing of
 *                                   beginnerKeyboard/keycapStyle.ts → `hueKeySx`)
 *   ring    the look's `outline`   (the app's 1px button outline, inset)
 *   corner  16px                   (the Row's / the old grid card's, not the 10px small-key
 *                                   corner: a card-sized key keeps a card's corner)
 *   press   the snap press — 2px down onto the lip
 *
 * The face is a pastel, so it is the same by day and by night (pastels stay pastel on
 * slate), and everything ON it is ink (COLORS.onSurface), never the look's ink, which is
 * light at night. Since the whole card is the hue, the icon sits bare on it: no inner
 * pastel tile, no avatar box.
 *
 * Read by: ReaderDocumentGrid.tsx (grid cards), ReaderStoryCollection.tsx (story keys), TextSidebar.tsx (list rows, via `Row`
 * `tones` + `sx`). Layer: feature style helper (src/features/reader). Pure.
 * Docs: docs/USER_DOCUMENT_FEATURE_SUMMARY.md § "List views".
 */

/** A document key's corner, px — the Row's 16px. Also SwipeToDeleteRow's clip radius. */
export const DOCUMENT_KEY_RADIUS_PX = 16;

/** The document key's face, ring, lip and press. Spread into the card / row `sx`. */
export const documentKeySx = (hue: RampHue, look: Tier2Look) => ({
    ...halfKeycapSx({ face: RAMP[hue].mid, lip: RAMP[hue].mark, outline: look.outline, radiusPx: DOCUMENT_KEY_RADIUS_PX }),
    // A touch darker under a hovering mouse; the face colour itself never changes.
    "&:hover": { filter: "brightness(0.97)" },
});

/**
 * `Row` `tones` for a document key row: ink text on the pastel face. (`surface` and
 * `line` are overridden by `documentKeySx` in the row's `sx`; they are set to match.)
 */
export const documentKeyRowTones = (hue: RampHue): RowTones => ({
    surface: RAMP[hue].mid,
    line: "transparent",
    ink: COLORS.onSurface,
    ink2: COLORS.iconColor,
    muted: COLORS.textSecondary,
});
